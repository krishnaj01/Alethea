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
import re
import threading
import time
from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from google.auth import exceptions as google_exceptions
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models import User

bearer_scheme = HTTPBearer(auto_error=False)

# (connect, read) seconds for fetching Google's public signing certs. Without
# this, google-auth waits up to 120s, so a network hiccup looks like a login
# request that hangs forever instead of a clear error.
GOOGLE_CERTS_TIMEOUT = (5, 10)
# Used when Google's response has no Cache-Control max-age (it normally does,
# typically several hours -- the certs rotate rarely).
GOOGLE_CERTS_DEFAULT_TTL_SECONDS = 60 * 60

_MAX_AGE_RE = re.compile(r"max-age=(\d+)")


class _CachingGoogleRequest(google_requests.Request):
    """google-auth transport that applies a timeout to every call and caches
    successful GET responses (i.e. Google's public certs) for as long as
    Google's Cache-Control header allows. verify_oauth2_token otherwise
    re-downloads the certs on every single login."""

    def __init__(self):
        super().__init__()
        self._cache: dict[str, tuple[float, object]] = {}  # url -> (expires_at, response)
        self._lock = threading.Lock()

    def __call__(self, url, method="GET", body=None, headers=None, timeout=None, **kwargs):
        timeout = timeout or GOOGLE_CERTS_TIMEOUT
        if method != "GET":
            return super().__call__(url, method=method, body=body, headers=headers, timeout=timeout, **kwargs)

        now = time.monotonic()
        with self._lock:
            cached = self._cache.get(url)
            if cached and cached[0] > now:
                return cached[1]

        response = super().__call__(url, method=method, body=body, headers=headers, timeout=timeout, **kwargs)

        if response.status == 200:
            match = _MAX_AGE_RE.search(response.headers.get("cache-control", ""))
            ttl = int(match.group(1)) if match else GOOGLE_CERTS_DEFAULT_TTL_SECONDS
            with self._lock:
                self._cache[url] = (now + ttl, response)

        return response


_google_request = _CachingGoogleRequest()


def verify_google_id_token(token: str) -> dict:
    """Verifies a Google ID token and returns its decoded claims.
    Raises HTTPException(401) if invalid or not issued for our client,
    or 503 if Google's signing certs couldn't be fetched."""
    try:
        claims = id_token.verify_oauth2_token(
            token, _google_request, settings.GOOGLE_CLIENT_ID
        )
    except google_exceptions.TransportError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Couldn't reach Google to verify sign-in, please try again: {exc}",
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
