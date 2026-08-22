"""
Auth flow:
1. Frontend uses Google Identity Services / @react-oauth/google to get a
   Google ID token (this happens entirely client-side, in the browser).
2. Frontend POSTs that ID token to our /api/auth/google endpoint.
3. We verify the ID token's signature against Google's public keys and
   confirm it was issued for OUR client ID (`google.oauth2.id_token.verify_oauth2_token`).
4. We look up/create a User row keyed on the token's `sub` (Google's stable
   per-account id) and email.
5. We issue our OWN short-lived JWT ("session token") for the frontend to
   send back as `Authorization: Bearer <token>` on every future request.
   We do NOT re-verify with Google on every request -- that would be slow
   and add an external dependency to every call. Our JWT is the session.
"""
from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models import User

bearer_scheme = HTTPBearer(auto_error=False)


def verify_google_id_token(token: str) -> dict:
    """Verifies a Google ID token and returns its decoded claims.
    Raises HTTPException(401) if invalid or not issued for our client."""
    try:
        claims = id_token.verify_oauth2_token(
            token, google_requests.Request(), settings.GOOGLE_CLIENT_ID
        )
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=f"Invalid Google token: {exc}")

    if claims.get("aud") != settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=401, detail="Token was not issued for this app")

    return claims


def create_session_token(user: User) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.JWT_EXPIRE_MINUTES)
    payload = {"sub": user.id, "email": user.email, "exp": expire}
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """FastAPI dependency -- protects any route with `user = Depends(get_current_user)`."""
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        user_id = payload.get("sub")
        if user_id is None:
            raise JWTError("missing sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired session")

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")

    return user
