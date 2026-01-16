# auth.py
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta

# SECRET KEY (In real life, hide this in .env!)
SECRET_KEY = "supersecretkey"
ALGORITHM = "HS256"

# Password Hasher
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password):
    """Turns 'password123' into scrambled text"""
    return pwd_context.hash(password)

def verify_password(plain_password, hashed_password):
    """Checks if the password matches the scrambled text"""
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    """Creates the JWT (The digital ID card)"""
    to_encode = data.copy()
    # Token expires in 30 minutes
    expire = datetime.utcnow() + timedelta(minutes=30)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)