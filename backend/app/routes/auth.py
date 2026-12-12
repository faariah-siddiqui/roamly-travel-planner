
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from app.database import supabase

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


class AuthRequest(BaseModel):
    email: EmailStr
    password: str


class ResendRequest(BaseModel):
    email: EmailStr


@router.post("/register")
def register(request: AuthRequest):
    try:
        response = supabase.auth.sign_up({
            "email": request.email,
            "password": request.password,
            "options": {
                "email_redirect_to": "http://192.168.1.24:5173"
            }
        })

        return {
            "message": "Registration successful. Please verify your email.",
            "user_id": response.user.id if response.user else None,
            "email": response.user.email if response.user else None
        }

    except Exception as e:
        print("Registration error:", str(e))
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.post("/login")
def login(request: AuthRequest):
    try:
        response = supabase.auth.sign_in_with_password({
            "email": request.email,
            "password": request.password
        })

        return {
            "message": "Login successful",
            "user_id": response.user.id,
            "email": response.user.email,
            "access_token": response.session.access_token
        }

    except Exception as e:
        print("Login error:", str(e))
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )


@router.post("/resend-verification")
def resend_verification(request: ResendRequest):
    try:
        supabase.auth.resend({
            "type": "signup",
            "email": request.email
        })

        return {
            "message": "Verification email sent. Please check your inbox."
        }

    except Exception as e:
        print("Resend verification error:", repr(e))
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )
