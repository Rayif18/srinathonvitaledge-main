from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import httpx
from urllib.parse import urlparse
import base64
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

security = HTTPBearer()

# Trusted domains for link verification
TRUSTED_DOMAINS = [
    'amazon.in', 'amazon.com', 'flipkart.com', 
    'myntra.com', 'snapdeal.com', 'ajio.com'
]

# Models
class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(..., min_length=8)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    role: str = "user"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProductCreate(BaseModel):
    name: str = Field(..., max_length=200)
    description: str = Field(..., max_length=1000)
    category: str = Field(..., pattern="^(Electronics|Fashion|Home|Books|Other)$")
    purchase_link: str
    image_data: Optional[str] = None  # base64 encoded image

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    category: str
    image_url: Optional[str] = None
    purchase_link: str
    uploaded_by: str
    uploaded_by_username: str
    verification_status: str = "verified"
    verification_error: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    views: int = 0

class LinkVerification(BaseModel):
    url: str
    is_valid: bool
    error_message: Optional[str] = None

class AdminStats(BaseModel):
    total_products: int
    verified_products: int
    rejected_products: int
    success_rate: float
    total_users: int

# Utility Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        email = payload.get('email')
        
        if user_id is None or email is None:
            raise HTTPException(status_code=401, detail="Invalid token")
            
        # Get user from database
        user_doc = await db.users.find_one({'id': user_id}, {'_id': 0})
        if not user_doc:
            raise HTTPException(status_code=401, detail="User not found")
            
        return User(**user_doc)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def verify_link(url: str) -> LinkVerification:
    """Verify if the link is from a trusted domain and accessible"""
    try:
        # Validate URL format
        if not url.startswith('https://'):
            return LinkVerification(
                url=url, 
                is_valid=False, 
                error_message="Please enter a valid HTTPS URL starting with https://"
            )
        
        # Parse domain
        parsed_url = urlparse(url)
        domain = parsed_url.netloc.lower()
        
        # Remove www. prefix if present
        if domain.startswith('www.'):
            domain = domain[4:]
        
        # Check if domain is trusted
        if domain not in TRUSTED_DOMAINS:
            return LinkVerification(
                url=url,
                is_valid=False,
                error_message="Invalid domain. Only Amazon, Flipkart, Myntra, Snapdeal, and Ajio links are allowed."
            )
        
        # Test accessibility with HEAD request
        async with httpx.AsyncClient() as client:
            try:
                response = await client.head(url, timeout=10.0)
                if response.status_code < 400:
                    return LinkVerification(url=url, is_valid=True)
                else:
                    return LinkVerification(
                        url=url,
                        is_valid=False,
                        error_message="The provided link appears to be broken or inaccessible."
                    )
            except httpx.TimeoutException:
                return LinkVerification(
                    url=url,
                    is_valid=False,
                    error_message="The provided link appears to be broken or inaccessible."
                )
            except Exception:
                return LinkVerification(
                    url=url,
                    is_valid=False,
                    error_message="The provided link appears to be broken or inaccessible."
                )
                
    except Exception as e:
        return LinkVerification(
            url=url,
            is_valid=False,
            error_message="Please enter a valid HTTPS URL starting with https://"
        )

# Authentication Routes
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({
        '$or': [
            {'email': user_data.email},
            {'username': user_data.username}
        ]
    })
    
    if existing_user:
        if existing_user.get('email') == user_data.email:
            raise HTTPException(status_code=400, detail="Email already registered")
        else:
            raise HTTPException(status_code=400, detail="Username already taken")
    
    # Validate password strength
    if len(user_data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    
    if not re.search(r'[A-Z]', user_data.password) or not re.search(r'[a-z]', user_data.password) or not re.search(r'\d', user_data.password):
        raise HTTPException(status_code=400, detail="Password must contain uppercase, lowercase, and numbers")
    
    # Create user
    user = User(
        username=user_data.username,
        email=user_data.email
    )
    
    user_dict = user.model_dump()
    user_dict['password_hash'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create JWT token
    token = create_jwt_token(user.id, user.email)
    
    return {
        'token': token,
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': user.role
        }
    }

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    # Find user by email
    user_doc = await db.users.find_one({'email': login_data.email})
    
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Verify password
    if not verify_password(login_data.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user = User(**user_doc)
    token = create_jwt_token(user.id, user.email)
    
    return {
        'token': token,
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': user.role
        }
    }

@api_router.get("/auth/verify")
async def verify_token(current_user: User = Depends(get_current_user)):
    return {
        'user': {
            'id': current_user.id,
            'username': current_user.username,
            'email': current_user.email,
            'role': current_user.role
        }
    }

# Link Verification Routes
@api_router.post("/verify-link", response_model=LinkVerification)
async def verify_purchase_link(link_data: dict):
    url = link_data.get('url', '')
    if not url:
        raise HTTPException(status_code=400, detail="URL is required")
    
    verification = await verify_link(url)
    return verification

# Product Routes
@api_router.get("/products", response_model=List[Product])
async def get_products(skip: int = 0, limit: int = 20, category: Optional[str] = None, search: Optional[str] = None):
    query = {'verification_status': 'verified'}
    
    if category and category != 'All':
        query['category'] = category
    
    if search:
        query['$or'] = [
            {'name': {'$regex': search, '$options': 'i'}},
            {'description': {'$regex': search, '$options': 'i'}}
        ]
    
    products = await db.products.find(query, {'_id': 0}).skip(skip).limit(limit).to_list(limit)
    
    # Convert datetime strings back to datetime objects
    for product in products:
        if isinstance(product['created_at'], str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
    
    return products

@api_router.post("/products", response_model=Product)
async def create_product(product_data: ProductCreate, current_user: User = Depends(get_current_user)):
    # Verify the purchase link
    verification = await verify_link(product_data.purchase_link)
    
    if not verification.is_valid:
        raise HTTPException(status_code=400, detail=verification.error_message)
    
    # Handle image upload
    image_url = None
    if product_data.image_data:
        try:
            # For MVP, we'll store base64 images directly
            # In production, you'd upload to a cloud storage service
            image_url = f"data:image/jpeg;base64,{product_data.image_data}"
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid image data")
    
    # Create product
    product = Product(
        name=product_data.name,
        description=product_data.description,
        category=product_data.category,
        image_url=image_url,
        purchase_link=product_data.purchase_link,
        uploaded_by=current_user.id,
        uploaded_by_username=current_user.username
    )
    
    product_dict = product.model_dump()
    product_dict['created_at'] = product_dict['created_at'].isoformat()
    
    await db.products.insert_one(product_dict)
    
    return product

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    product_doc = await db.products.find_one({'id': product_id}, {'_id': 0})
    
    if not product_doc:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Increment views
    await db.products.update_one({'id': product_id}, {'$inc': {'views': 1}})
    product_doc['views'] = product_doc.get('views', 0) + 1
    
    # Convert datetime
    if isinstance(product_doc['created_at'], str):
        product_doc['created_at'] = datetime.fromisoformat(product_doc['created_at'])
    
    return Product(**product_doc)

# Admin Routes
@api_router.get("/admin/analytics", response_model=AdminStats)
async def get_admin_analytics(admin_user: User = Depends(get_admin_user)):
    total_products = await db.products.count_documents({})
    verified_products = await db.products.count_documents({'verification_status': 'verified'})
    rejected_products = await db.products.count_documents({'verification_status': 'rejected'})
    total_users = await db.users.count_documents({})
    
    success_rate = (verified_products / total_products * 100) if total_products > 0 else 0
    
    return AdminStats(
        total_products=total_products,
        verified_products=verified_products,
        rejected_products=rejected_products,
        success_rate=round(success_rate, 1),
        total_users=total_users
    )

@api_router.get("/admin/products", response_model=List[Product])
async def get_all_products_admin(admin_user: User = Depends(get_admin_user)):
    products = await db.products.find({}, {'_id': 0}).to_list(1000)
    
    # Convert datetime strings
    for product in products:
        if isinstance(product['created_at'], str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
    
    return products

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create admin user on startup
@app.on_event("startup")
async def create_admin_user():
    admin_email = "admin@vitaledge.com"
    admin_exists = await db.users.find_one({'email': admin_email})
    
    if not admin_exists:
        admin_user = User(
            username="admin",
            email=admin_email,
            role="admin"
        )
        
        admin_dict = admin_user.model_dump()
        admin_dict['password_hash'] = hash_password("Admin@123")
        admin_dict['created_at'] = admin_dict['created_at'].isoformat()
        
        await db.users.insert_one(admin_dict)
        logger.info("Admin user created successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()