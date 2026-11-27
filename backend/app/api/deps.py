from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.db.base import get_db
from app.core.security import decode_token
from app.models.user import User

security = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    if credentials:
        payload = decode_token(credentials.credentials)
        if payload:
            user = db.query(User).filter(User.id == int(payload["sub"])).first()
            if user and user.is_active:
                return user

    # Direct dashboard access without login: fall back to demo admin user
    user = db.query(User).filter(User.email == "admin@netpulse.ai").first()
    if not user:
        from app.db.init_db import seed_demo_data
        seed_demo_data(db)
        user = db.query(User).filter(User.email == "admin@netpulse.ai").first()
    if not user:
        user = db.query(User).first()
    if not user:
        raise HTTPException(status_code=401, detail="No user available")
    return user


def require_role(allowed_roles: list[str]):
    def checker(current_user: User = Depends(get_current_user)):
        if not current_user.role or current_user.role.name not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return checker
