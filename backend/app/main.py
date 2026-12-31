import os
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_
from passlib.context import CryptContext

from .database import Base, engine, get_db, SessionLocal
from .models import User, Product, Category
from .schemas import (
    RegisterRequest, LoginRequest, UserResponse,
    ProductRequest, ProductResponse, CategoryRequest, CategoryResponse
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.query(Category).count() == 0:
            db.add_all([
                Category(name="İçecekler", description="İçecek ürünleri"),
                Category(name="Gıda", description="Gıda ürünleri"),
                Category(name="Elektronik", description="Elektronik ürünler"),
                Category(name="Ofis Malzemeleri", description="Ofis ürünleri"),
            ])
            db.commit()
    yield

app = FastAPI(title="Northwind Store API", version="1.0.0", lifespan=lifespan)

allowed_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

@app.get("/")
def home():
    if FRONTEND_DIST.is_dir():
        return FileResponse(FRONTEND_DIST / "index.html")
    return {"message": "Northwind Store API çalışıyor."}

@app.post("/api/auth/register", response_model=UserResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Bu e-posta adresi zaten kayıtlı.")
    user = User(
        full_name=payload.full_name.strip(),
        email=email,
        password_hash=pwd_context.hash(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@app.post("/api/auth/login", response_model=UserResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not pwd_context.verify(payload.password, user.password_hash):
        raise HTTPException(status_code=400, detail="E-posta veya şifre hatalı.")
    return user

def product_result(product: Product):
    return ProductResponse(
        id=product.id,
        name=product.name,
        description=product.description,
        unit_price=float(product.unit_price),
        units_in_stock=product.units_in_stock,
        category_id=product.category_id,
        category_name=product.category.name if product.category else None,
    )

@app.get("/api/products", response_model=list[ProductResponse])
def get_products(search: str | None = Query(default=None), db: Session = Depends(get_db)):
    query = db.query(Product).options(joinedload(Product.category))
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(or_(Product.name.ilike(term), Product.description.ilike(term)))
    return [product_result(p) for p in query.order_by(Product.name).all()]

@app.get("/api/products/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).options(joinedload(Product.category)).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Ürün bulunamadı.")
    return product_result(product)

@app.post("/api/products", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductRequest, db: Session = Depends(get_db)):
    if payload.category_id is not None and not db.query(Category).filter(Category.id == payload.category_id).first():
        raise HTTPException(status_code=400, detail="Kategori bulunamadı.")
    data = payload.model_dump(by_alias=False)
    data["name"] = payload.name.strip()
    product = Product(**data)
    db.add(product)
    db.commit()
    db.refresh(product)
    product = db.query(Product).options(joinedload(Product.category)).filter(Product.id == product.id).first()
    return product_result(product)

@app.put("/api/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def update_product(product_id: int, payload: ProductRequest, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Ürün bulunamadı.")
    if payload.category_id is not None and not db.query(Category).filter(Category.id == payload.category_id).first():
        raise HTTPException(status_code=400, detail="Kategori bulunamadı.")
    for key, value in payload.model_dump(by_alias=False).items():
        setattr(product, key, value.strip() if key == "name" else value)
    db.commit()

@app.delete("/api/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Ürün bulunamadı.")
    db.delete(product)
    db.commit()

@app.get("/api/categories", response_model=list[CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    return db.query(Category).order_by(Category.name).all()

@app.post("/api/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryRequest, db: Session = Depends(get_db)):
    name = payload.name.strip()
    if db.query(Category).filter(Category.name.ilike(name)).first():
        raise HTTPException(status_code=400, detail="Bu kategori adı zaten mevcut.")
    category = Category(name=name, description=payload.description.strip() if payload.description else None)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category

@app.put("/api/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def update_category(category_id: int, payload: CategoryRequest, db: Session = Depends(get_db)):
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Kategori bulunamadı.")
    name = payload.name.strip()
    existing = db.query(Category).filter(Category.name.ilike(name), Category.id != category_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Bu kategori adı zaten mevcut.")
    category.name = name
    category.description = payload.description.strip() if payload.description else None
    db.commit()

@app.delete("/api/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, db: Session = Depends(get_db)):
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Kategori bulunamadı.")
    db.delete(category)
    db.commit()

if FRONTEND_DIST.is_dir():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(status_code=404, detail="Bulunamadı.")
        file_path = (FRONTEND_DIST / full_path).resolve()
        if full_path and file_path.is_file() and FRONTEND_DIST in file_path.parents:
            return FileResponse(file_path)
        return FileResponse(FRONTEND_DIST / "index.html")
