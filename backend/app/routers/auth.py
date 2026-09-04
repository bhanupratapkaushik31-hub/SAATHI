from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, AuditLog
from app.schemas import UserLogin, Token, UserOut
from app.config import settings
from jose import jwt
import datetime

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)

@router.post("/login", response_model=Token)
def login(creds: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == creds.username).first()
    if not user:
        # If user not found, create or reject; for demo convenience let's verify username
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    # In prototype demo mode, allow valid system users
    access_token = create_access_token({
        "sub": user.username,
        "role": user.role,
        "user_id": user.id,
        "full_name": user.full_name
    })

    # Log audit
    audit = AuditLog(
        user_id=user.id,
        username=user.username,
        user_role=user.role,
        action="LOGIN",
        resource_type="AUTH",
        resource_id=str(user.id),
        details=f"User {user.username} logged in with role {user.role}."
    )
    db.add(audit)
    db.commit()

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=user.role,
        full_name=user.full_name,
        district=user.district,
        state=user.state
    )

@router.get("/me", response_model=UserOut)
def get_current_user_profile(username: str = "counsellor", db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
