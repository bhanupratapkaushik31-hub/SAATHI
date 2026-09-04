from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import UserRegister, UserLogin, Token, RefreshTokenRequest, UserOut
from app.services.auth_service import auth_service
from app.core.security import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED, summary="Register New User")
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    """Registers a new administrative, counsellor, or officer user account."""
    return auth_service.register(db, user_in)

@router.post("/login", response_model=Token, summary="User Login & JWT Issuance")
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """Authenticates username and password and returns JWT access & refresh tokens."""
    return auth_service.login(db, credentials)

@router.post("/refresh", response_model=Token, summary="Refresh Access Token")
def refresh_token(payload: RefreshTokenRequest, db: Session = Depends(get_db)):
    """Exchanges a valid refresh token for a newly issued access token."""
    return auth_service.refresh(db, payload.refresh_token)

@router.get("/me", response_model=UserOut, summary="Get Current Authenticated User")
def get_current_profile(current_user = Depends(get_current_user)):
    """Returns profile and jurisdiction metadata of the authenticated caller."""
    return UserOut.model_validate(current_user)
