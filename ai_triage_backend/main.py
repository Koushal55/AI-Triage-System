from fastapi import FastAPI, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware  # <--- CRITICAL IMPORT
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List, Optional
from jose import JWTError, jwt

# Custom modules
from database import SessionLocal, engine, Base
from models import TicketDB, UserDB
from ai_service import determine_priority
from auth import get_password_hash, verify_password, create_access_token

# 1. DATABASE SETUP
Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

app = FastAPI()

# ---------------------------------------------------------
# 2. CORS SETUP (Fixes the 405 Error)
# ---------------------------------------------------------
origins = [
    "http://localhost:5173",  # Your Frontend
    "http://127.0.0.1:5173",
    "*"                       # Allow all (for testing)
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],  # Allow GET, POST, OPTIONS, PATCH, etc.
    allow_headers=["*"],
)

# 3. WEBSOCKET MANAGER
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)
    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

# 4. SECURITY SETUP
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, "supersecretkey", algorithms=["HS256"])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = db.query(UserDB).filter(UserDB.username == username).first()
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# 5. DATA MODELS
class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "user"

class TicketCreate(BaseModel):
    title: str
    description: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TicketResponse(TicketCreate):
    id: int
    priority: str
    confidence: float
    status: str
    class Config:
        from_attributes = True

# ---------------------------------------------------------
# 6. API ROUTES
# ---------------------------------------------------------

@app.post("/signup")
def signup(user: UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(UserDB).filter(UserDB.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_pw = get_password_hash(user.password)
    new_user = UserDB(username=user.username, hashed_password=hashed_pw, role=user.role)
    db.add(new_user)
    db.commit()
    return {"message": "User created successfully"}

@app.post("/token", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(UserDB).filter(UserDB.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    access_token = create_access_token(data={"sub": user.username, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/tickets", response_model=TicketResponse)
async def create_ticket(ticket: TicketCreate, db: Session = Depends(get_db), current_user: UserDB = Depends(get_current_user)):
    # AI Logic
    ai_result = determine_priority(ticket.description)
    
    status = "TRIAGED"
    if ai_result["confidence"] < 0.7:
        status = "PENDING_REVIEW"

    db_ticket = TicketDB(
        title=ticket.title,
        description=ticket.description,
        priority=ai_result["priority"],
        confidence=ai_result["confidence"],
        status=status,
        owner=current_user.username  # <--- SAVE THE OWNER
    )
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)

    # Websocket Alert
    if ai_result["priority"] in ["High", "CRITICAL"]:
        await manager.broadcast(f"🚨 ALERT: New {ai_result['priority']} Ticket from {current_user.username}!")
    
    return db_ticket

@app.get("/tickets")
def read_tickets(db: Session = Depends(get_db), current_user: UserDB = Depends(get_current_user)):
    # LOGIC: Admins see all. Users see only their own.
    if current_user.role == "admin":
        return db.query(TicketDB).all()
    else:
        return db.query(TicketDB).filter(TicketDB.owner == current_user.username).all()

@app.patch("/tickets/{ticket_id}")
def update_status(ticket_id: int, status: str, db: Session = Depends(get_db), current_user: UserDB = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    db_ticket = db.query(TicketDB).filter(TicketDB.id == ticket_id).first()
    if not db_ticket:
        raise HTTPException(status_code=404, detail="Not found")
        
    db_ticket.status = status
    db.commit()
    return {"message": "Status updated"}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)