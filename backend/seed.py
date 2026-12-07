"""Idempotent local development seed script for Zaiqa Mart (my-store)."""

import os
from decimal import Decimal

from dotenv import load_dotenv
from sqlalchemy import func
from sqlmodel import Session, select

from my_store_api.config import BACKEND_DIR
from my_store_api.database import engine
from my_store_api.models import (
    Category,
    City,
    Product,
    Supplier,
    User,
    UserRole,
)
from my_store_api.services.auth_service import hash_password

SEED_PRODUCTS = [
    ("SEED-RIC-01", "Sunehri Sella Basmati Rice 5 kg", "Rice", "2450.00", 40),
    ("SEED-RIC-02", "Super Kernel Basmati Rice 5 kg", "Rice", "2750.00", 30),
    ("SEED-RIC-03", "Brown Organic Basmati Rice 1 kg", "Rice", "690.00", 25),
    ("SEED-SPC-01", "Zaiqa Red Chilli Powder 200 g", "Spices", "260.00", 50),
    ("SEED-SPC-02", "Zaiqa Turmeric Powder 200 g", "Spices", "210.00", 45),
    ("SEED-SPC-03", "Zaiqa Biryani Masala 50 g", "Spices", "120.00", 60),
    ("SEED-TEA-01", "Lahori Black Tea 900 g", "Tea", "1850.00", 35),
    ("SEED-TEA-02", "Lahori Cardamom Tea 450 g", "Tea", "1150.00", 30),
]


def _ensure_default_supplier(session: Session) -> Supplier:
    supplier = session.exec(select(Supplier).limit(1)).first()
    if supplier is not None:
        return supplier

    city = session.exec(select(City).limit(1)).first()
    if city is None:
        city = City(name="Karachi", province="Sindh")
        session.add(city)
        session.flush()
    assert city.city_id is not None

    supplier = Supplier(
        name="Zaiqa Mart Supply",
        city_id=city.city_id,
        phone="021-5550100",
    )
    session.add(supplier)
    session.flush()
    return supplier


def _upsert_user(
    session: Session,
    *,
    name: str,
    email: str,
    password: str,
    role: UserRole,
) -> None:
    existing = session.exec(
        select(User).where(func.lower(User.email) == email.lower())
    ).first()
    if existing is not None:
        existing.name = name
        existing.role = role
        existing.hashed_password = hash_password(password)
        existing.deleted_at = None
        session.add(existing)
        return

    user = User(
        name=name,
        email=email.lower(),
        hashed_password=hash_password(password),
        role=role,
    )
    session.add(user)


def _ensure_categories(session: Session) -> dict[str, Category]:
    categories_by_name: dict[str, Category] = {}
    for name in ("Rice", "Spices", "Tea"):
        cat = session.exec(
            select(Category).where(func.lower(Category.name) == name.lower())
        ).first()
        if cat is None:
            cat = Category(name=name)
            session.add(cat)
            session.flush()
        else:
            cat.deleted_at = None
            session.add(cat)
        categories_by_name[name] = cat
    return categories_by_name


def _ensure_products(
    session: Session,
    categories: dict[str, Category],
    supplier: Supplier,
) -> None:
    assert supplier.supplier_id is not None
    for sku, name, category_name, price, stock in SEED_PRODUCTS:
        existing = session.exec(select(Product).where(Product.sku == sku)).first()
        if existing is not None:
            # WHY restore deleted_at: Keeps seeding idempotent if a seeded SKU
            # was previously soft-deleted during manual or automated testing.
            if existing.deleted_at is not None:
                existing.deleted_at = None
                session.add(existing)
            continue
        category = categories[category_name]
        assert category.category_id is not None
        slug = category_name.lower().replace(" ", "-")
        product = Product(
            sku=sku,
            name=name,
            category_id=category.category_id,
            supplier_id=supplier.supplier_id,
            unit_price=Decimal(price),
            stock_quantity=stock,
            image_url=f"/static/images/categories/{slug}.jpg",
            image_alt=name,
        )
        session.add(product)


def seed() -> None:
    # WHY load_dotenv: Loads local dev seed passwords from `backend/.env` so
    # zero literal credentials are stored inside Python source files.
    load_dotenv(BACKEND_DIR / ".env")
    admin_pw = os.environ["SEED_ADMIN_PASSWORD"]
    user_pw = os.environ["SEED_USER_PASSWORD"]

    with Session(engine) as session:
        supplier = _ensure_default_supplier(session)
        _upsert_user(
            session,
            name="Store Admin",
            email="admin@store.com",
            password=admin_pw,
            role=UserRole.admin,
        )
        _upsert_user(
            session,
            name="Demo Customer",
            email="user@store.com",
            password=user_pw,
            role=UserRole.customer,
        )
        categories = _ensure_categories(session)
        _ensure_products(session, categories, supplier)
        session.commit()
    print("Seed complete: admin@store.com, user@store.com, 3 categories, 8 products.")


if __name__ == "__main__":
    seed()
