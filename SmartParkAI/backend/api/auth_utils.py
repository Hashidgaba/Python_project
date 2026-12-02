# ============================================================
# FILE: backend/api/auth_utils.py
# JWT Authentication & Password Security Utilities
# ============================================================
import os
from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from django.contrib.auth.hashers import check_password, make_password
from rest_framework import status
from rest_framework.response import Response

JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24


def get_jwt_secret():
    return os.getenv("JWT_SECRET", "smartpark_ai_super_secret_key_2026").strip()


def hash_password(raw_password: str) -> str:
    return make_password(raw_password)


def verify_password(raw_password: str, hashed_password: str) -> bool:
    return check_password(raw_password, hashed_password)


def generate_token(user_payload: dict) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "user_id": str(user_payload.get("id") or user_payload.get("_id")),
        "email": user_payload.get("email", ""),
        "name": user_payload.get("name", ""),
        "role": user_payload.get("role", "driver"),
        "iat": now,
        "exp": now + timedelta(hours=JWT_EXPIRY_HOURS),
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def decode_token(token: str):
    try:
        return jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
    except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
        return None


def get_request_user(request):
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ", 1)[1].strip()
    return decode_token(token)


def require_auth(role=None):
    def decorator(view_func):
        @wraps(view_func)
        def wrapped(request, *args, **kwargs):
            user = get_request_user(request)
            if not user:
                return Response(
                    {"detail": "Authentication required. Please log in."},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            if role and user.get("role") != role:
                return Response(
                    {"detail": f"Access denied. {role.capitalize()} privileges required."},
                    status=status.HTTP_403_FORBIDDEN,
                )
            request.auth_user = user
            return view_func(request, *args, **kwargs)

        return wrapped

    return decorator