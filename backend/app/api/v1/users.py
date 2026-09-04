from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import User
from app.schemas.schemas import UserOut
from app.core.security import get_current_user, require_roles

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("", response_model=List[UserOut], summary="List Users (Admin Only)")
def list_users(
    db: Session = Depends(get_db),
    _current_user = Depends(require_roles(["ADMIN", "NATIONAL_ADMIN", "STATE_OFFICER"]))
):
    users = db.query(User).all()
    return [UserOut.model_validate(u) for u in users]

@router.get("/{user_id}", response_model=UserOut, summary="Get User Details")
def get_user(user_id: int, db: Session = Depends(get_db), _current_user = Depends(get_current_user)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return UserOut.model_validate(user)
