import time
import bcrypt
import jwt
from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session
from config import settings
from db import get_db
from models import User

SECRET = settings.jwt_secret


def hash_pw(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()


def check_pw(p: str, h: str) -> bool:
    return bcrypt.checkpw(p.encode(), h.encode())


def make_token(user_id: int) -> str:
    payload = {"sub": str(user_id), "exp": int(time.time()) + settings.jwt_expiry_days * 86400}
    return jwt.encode(payload, SECRET, algorithm="HS256")


def user_from_token(token: str, db: Session) -> User:
    try:
        data = jwt.decode(token, SECRET, algorithms=["HS256"])
        user = db.get(User, int(data["sub"]))
    except Exception:
        user = None
    if not user:
        raise HTTPException(401, "Invalid or expired token")
    return user


def current_user(authorization: str = Header(None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Missing bearer token")
    return user_from_token(authorization.split(" ", 1)[1].strip(), db)
