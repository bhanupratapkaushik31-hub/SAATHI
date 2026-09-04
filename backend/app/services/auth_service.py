from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import User, AuditLog
from app.schemas.schemas import UserRegister, UserLogin, Token, UserOut
from app.core.security import verify_password, get_password_hash, create_access_token, create_refresh_token, decode_token

class AuthService:
    def register(self, db: Session, user_in: UserRegister) -> UserOut:
        existing = db.query(User).filter(User.username == user_in.username).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered."
            )
        
        user = User(
            username=user_in.username,
            email=user_in.email,
            phone=user_in.phone,
            hashed_password=get_password_hash(user_in.password),
            role=user_in.role.upper(),
            full_name=user_in.full_name,
            district=user_in.district or "Varanasi",
            state=user_in.state or "Uttar Pradesh",
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # Audit Log
        audit = AuditLog(
            user_id=user.id,
            actor_name=user.full_name,
            actor_role=user.role,
            action="USER_REGISTERED",
            resource=f"User/{user.id}",
            details=f"User {user.username} registered with role {user.role}"
        )
        db.add(audit)
        db.commit()

        return UserOut.model_validate(user)

    def login(self, db: Session, credentials: UserLogin) -> Token:
        user = db.query(User).filter(User.username == credentials.username).first()
        if not user or not verify_password(credentials.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect username or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is deactivated."
            )

        token_data = {"sub": user.username, "role": user.role, "user_id": user.id}
        access_token = create_access_token(token_data)
        refresh_token = create_refresh_token(token_data)

        # Audit Log
        audit = AuditLog(
            user_id=user.id,
            actor_name=user.full_name,
            actor_role=user.role,
            action="USER_LOGIN",
            resource=f"User/{user.id}",
            details="User successfully authenticated via password"
        )
        db.add(audit)
        db.commit()

        return Token(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer",
            role=user.role,
            full_name=user.full_name,
            district=user.district,
            state=user.state
        )

    def refresh(self, db: Session, refresh_token_str: str) -> Token:
        payload = decode_token(refresh_token_str)
        if payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type for refresh",
            )
        username = payload.get("sub")
        user = db.query(User).filter(User.username == username).first()
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or deactivated",
            )
        
        token_data = {"sub": user.username, "role": user.role, "user_id": user.id}
        new_access = create_access_token(token_data)
        return Token(
            access_token=new_access,
            refresh_token=refresh_token_str,
            token_type="bearer",
            role=user.role,
            full_name=user.full_name,
            district=user.district,
            state=user.state
        )

auth_service = AuthService()
