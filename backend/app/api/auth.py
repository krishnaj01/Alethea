from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.auth import verify_google_id_token, create_session_token, get_current_user
from app.core.database import get_db
from app.models import User

router = APIRouter()


class GoogleLoginRequest(BaseModel):
    id_token: str  # the ID token returned by Google Identity Services on the frontend


class UserOut(BaseModel):
    id: str
    email: str
    name: str | None = None
    picture: str | None = None

    class Config:
        from_attributes = True


class LoginResponse(BaseModel):
    access_token: str
    user: UserOut


@router.post("/auth/google", response_model=LoginResponse)
def login_with_google(body: GoogleLoginRequest, db: Session = Depends(get_db)):
    claims = verify_google_id_token(body.id_token)

    google_sub = claims["sub"]
    email = claims.get("email")
    name = claims.get("name")
    picture = claims.get("picture")

    user = db.query(User).filter(User.google_sub == google_sub).first()
    if user is None:
        user = User(google_sub=google_sub, email=email, name=name, picture=picture)
        db.add(user)
    else:
        # Keep profile info fresh on every login
        user.email = email
        user.name = name
        user.picture = picture
    db.commit()
    db.refresh(user)

    token = create_session_token(user)
    return LoginResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/auth/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)
