import os
from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
    GEMINI_API_KEY: str = Field(default="")
    MONGODB_URI: str = Field(default="")
    DATABASE_NAME: str = Field(default="docutrust")
    JWT_SECRET: str = Field(default="8e847c2a71bf68a18357f8976b911c0fcd14c330f6bbbe83cd06981cfb2661d4")
    JWT_ALGORITHM: str = Field(default="HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=1440)
    STORAGE_DIR: str = Field(default="./storage")
    PORT: int = Field(default=8000)
    HOST: str = Field(default="0.0.0.0")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

# Ensure directories exist
os.makedirs(settings.STORAGE_DIR, exist_ok=True)
os.makedirs(os.path.join(settings.STORAGE_DIR, "vector_store"), exist_ok=True)
os.makedirs(os.path.join(settings.STORAGE_DIR, "uploads"), exist_ok=True)
