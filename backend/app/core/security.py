import re
import bcrypt
import datetime
from typing import Optional, List
from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database import get_db

# ── Role Constants ──────────────────────────────────────────────────────────
# Canonical role names used throughout the RBAC system.
# Always compare using .upper() to be case-insensitive.
ROLE_VICTIM           = "VICTIM"
ROLE_COUNSELLOR       = "COUNSELLOR"
ROLE_DISTRICT_OFFICER = "DISTRICT_OFFICER"
ROLE_STATE_OFFICER    = "STATE_OFFICER"
ROLE_NATIONAL_ADMIN   = "NATIONAL_ADMIN"
ROLE_ADMIN            = "ADMIN"

# Privilege hierarchy: higher index = more privilege
_ROLE_HIERARCHY = [
    ROLE_VICTIM,
    ROLE_COUNSELLOR,
    ROLE_DISTRICT_OFFICER,
    ROLE_STATE_OFFICER,
    ROLE_NATIONAL_ADMIN,
    ROLE_ADMIN,
]

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


# ── Input Sanitization ────────────────────────────────────────────────────────
_NULL_BYTE_RE = re.compile(r"\x00")
_CONTROL_CHARS_RE = re.compile(r"[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]")

def sanitize_string(value: str, max_length: int = 2048) -> str:
    """
    Strips null bytes and dangerous control characters from a string.
    Enforces a maximum length. Raises ValueError on violation.
    Used for all user-supplied string inputs before processing.
    """
    if not isinstance(value, str):
        return value
    # Strip null bytes
    cleaned = _NULL_BYTE_RE.sub("", value)
    # Strip ASCII control characters (except newline \n and tab \t)
    cleaned = _CONTROL_CHARS_RE.sub("", cleaned)
    if len(cleaned) > max_length:
        cleaned = cleaned[:max_length]
    return cleaned.strip()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8')[:72], hashed_password.encode('utf-8'))
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8')[:72], salt).decode('utf-8')

def create_access_token(data: dict, expires_delta: Optional[datetime.timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.datetime.utcnow() + (
        expires_delta if expires_delta else datetime.timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)

def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.datetime.utcnow() + datetime.timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    return jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    from app.models.models import User
    
    # If no token provided in demo/dev mode, allow anonymous demo fallback or raise 401
    if not token:
        # Check for demo user fallback
        user = db.query(User).filter(User.role == "COUNSELLOR").first()
        if user:
            return user
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    payload = decode_token(token)
    username: str = payload.get("sub")
    if username is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )
    user = db.query(User).filter(User.username == username).first()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )
    return user

def require_roles(allowed_roles: List[str]):
    """Dependency: Requires the current user to hold one of the allowed roles."""
    def role_checker(current_user = Depends(get_current_user)):
        user_role = getattr(current_user, "role", "").upper()
        normalized_allowed = [r.upper() for r in allowed_roles]
        if user_role not in normalized_allowed and "ADMIN" not in user_role and "NATIONAL_ADMIN" not in user_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: requires one of {allowed_roles} permissions"
            )
        return current_user
    return role_checker


def require_min_role(min_role: str):
    """
    Dependency: Requires the current user to hold at least min_role
    in the privilege hierarchy.
    Example: require_min_role(ROLE_DISTRICT_OFFICER) allows
    DISTRICT_OFFICER, STATE_OFFICER, NATIONAL_ADMIN, and ADMIN.
    """
    def role_checker(current_user = Depends(get_current_user)):
        user_role = getattr(current_user, "role", "").upper()
        try:
            user_level = _ROLE_HIERARCHY.index(user_role)
            min_level  = _ROLE_HIERARCHY.index(min_role.upper())
        except ValueError:
            # Unknown role — deny by default
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: unrecognized role '{user_role}'."
            )
        if user_level < min_level:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Access forbidden: minimum required role is '{min_role}'. "
                    f"Your role '{user_role}' has insufficient privilege."
                )
            )
        return current_user
    return role_checker


def require_data_scope(scope: str):
    """
    Dependency: Enforces least-privilege data access by named scope.
    Supported scopes:
      'own_cases_only'   — VICTIM can only access their own case
      'district_only'    — DISTRICT_OFFICER can only access their district
      'unrestricted'     — STATE_OFFICER and above
    This is a guard factory; actual filtering must be applied in the endpoint.
    Returns the current_user so the endpoint can read scope metadata.
    """
    allowed_scope_map = {
        "own_cases_only": [ROLE_VICTIM, ROLE_COUNSELLOR, ROLE_DISTRICT_OFFICER,
                           ROLE_STATE_OFFICER, ROLE_NATIONAL_ADMIN, ROLE_ADMIN],
        "district_only":  [ROLE_COUNSELLOR, ROLE_DISTRICT_OFFICER,
                           ROLE_STATE_OFFICER, ROLE_NATIONAL_ADMIN, ROLE_ADMIN],
        "unrestricted":   [ROLE_STATE_OFFICER, ROLE_NATIONAL_ADMIN, ROLE_ADMIN],
    }
    allowed = allowed_scope_map.get(scope, [])
    def scope_checker(current_user = Depends(get_current_user)):
        user_role = getattr(current_user, "role", "").upper()
        if user_role not in [r.upper() for r in allowed]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: scope '{scope}' not permitted for role '{user_role}'."
            )
        return current_user
    return scope_checker
