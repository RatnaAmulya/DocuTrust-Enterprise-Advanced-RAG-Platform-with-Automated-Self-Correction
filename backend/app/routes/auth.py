from datetime import timedelta
from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, EmailStr
from app.database import db
from app.security import get_password_hash, verify_password, create_access_token, get_current_user_id

router = APIRouter(prefix="/api/auth", tags=["auth"])

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(user_in: UserRegister):
    # Check if user exists
    existing = await db.get_user_by_email(user_in.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )
    
    hashed_password = get_password_hash(user_in.password)
    user_dict = {
        "email": user_in.email,
        "password_hash": hashed_password,
        "full_name": user_in.full_name
    }
    
    try:
        created_user = await db.create_user(user_dict)
        # Log activity
        await db.log_activity(created_user["id"], "auth_register", f"User registered: {created_user['email']}")
        
        # Omit password hash in response
        response_user = created_user.copy()
        response_user.pop("password_hash")
        return response_user
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )

@router.post("/login", response_model=Token)
async def login(credentials: UserLogin):
    user = await db.get_user_by_email(credentials.email)
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token = create_access_token(data={"sub": user["id"]})
    
    # Log activity
    await db.log_activity(user["id"], "auth_login", f"User logged in: {user['email']}")
    
    user_info = {
        "id": user["id"],
        "email": user["email"],
        "full_name": user["full_name"]
    }
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_info
    }

@router.get("/me")
async def get_me(user_id: str = Depends(get_current_user_id)):
    user = await db.get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    user_info = {
        "id": user["id"],
        "email": user["email"],
        "full_name": user["full_name"],
        "created_at": user.get("created_at")
    }
    return user_info
