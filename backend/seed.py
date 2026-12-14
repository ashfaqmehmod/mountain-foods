"""Idempotent local development seed script for Mountain Foods (my-store)."""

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
    ListingStatus,
    Product,
    ProductCondition,
    Shop,
    Supplier,
    User,
    UserRole,
    utc_now,
)
from my_store_api.services.auth_service import hash_password

SEED_CITIES = [
    ("Karachi", "Sindh"),
    ("Lahore", "Punjab"),
    ("Islamabad", "Islamabad Capital Territory"),
    ("Rawalpindi", "Punjab"),
    ("Faisalabad", "Punjab"),
    ("Multan", "Punjab"),
    ("Peshawar", "Khyber Pakhtunkhwa"),
    ("Quetta", "Balochistan"),
]

LEGACY_GROCERY_CATEGORIES = (
    "Rice",
    "Flour",
    "Cooking Oil",
    "Spices",
    "Lentils",
    "Tea",
    "Dairy",
    "Snacks",
    "Beverages",
    "Household",
    "Frozen Food",
    "Dry Fruits",
    "Wild Honey",
    "Organic Herbs",
)

SEED_CATEGORIES = (
    "Electronics",
    "Mobiles & Tablets",
    "Books & Study",
    "Home & Kitchen",
    "Fashion & Apparel",
    "Sports & Fitness",
    "Gaming",
    "Tools & DIY",
    "Groceries & Pantry",
    "Others",
)

SEED_PRODUCTS = [
    (
        "MF-DRY-01",
        "Hunza Sun-Dried Apricots 500 g",
        "Dry Fruits",
        "1450.00",
        35,
        "/static/images/products/hunza-apricots.jpg",
    ),
    (
        "MF-DRY-02",
        "Gilgit Roasted Almonds 500 g",
        "Dry Fruits",
        "1890.00",
        28,
        "/static/images/products/gilgit-almonds.jpg",
    ),
    (
        "MF-DRY-03",
        "Chitral Walnut Kernels 400 g",
        "Dry Fruits",
        "1650.00",
        22,
        "/static/images/categories/dry-fruits.jpg",
    ),
    (
        "MF-HNY-01",
        "Karakoram Wild Sidr Honey 500 g",
        "Wild Honey",
        "2850.00",
        20,
        "/static/images/products/sidr-honey.jpg",
    ),
    (
        "MF-HNY-02",
        "Swat Valley Acacia Honey 500 g",
        "Wild Honey",
        "1950.00",
        26,
        "/static/images/categories/wild-honey.jpg",
    ),
    (
        "MF-HRB-01",
        "Himalayan Pink Rock Salt 1 kg",
        "Organic Herbs",
        "320.00",
        75,
        "/static/images/products/himalayan-pink-salt.jpg",
    ),
    (
        "MF-HRB-02",
        "Kashmiri Saffron Threads 2 g",
        "Organic Herbs",
        "2400.00",
        15,
        "/static/images/products/kashmiri-saffron.jpg",
    ),
    (
        "MF-HRB-03",
        "Mountain Dried Mint & Oregano 100 g",
        "Organic Herbs",
        "390.00",
        40,
        "/static/images/categories/organic-herbs.jpg",
    ),
    (
        "SEED-RIC-01",
        "Mountain Valley Sella Basmati Rice 5 kg",
        "Rice",
        "2450.00",
        40,
        "/static/images/categories/rice.jpg",
    ),
    (
        "SEED-RIC-02",
        "Super Kernel Aged Basmati Rice 5 kg",
        "Rice",
        "2750.00",
        30,
        "/static/images/categories/rice.jpg",
    ),
    (
        "SEED-RIC-03",
        "Organic Brown Basmati Rice 1 kg",
        "Rice",
        "690.00",
        25,
        "/static/images/categories/rice.jpg",
    ),
    (
        "SEED-SPC-01",
        "Mountain Foods Red Chilli Powder 200 g",
        "Spices",
        "260.00",
        50,
        "/static/images/categories/spices.jpg",
    ),
    (
        "SEED-SPC-02",
        "Mountain Foods Turmeric Powder 200 g",
        "Spices",
        "210.00",
        45,
        "/static/images/categories/spices.jpg",
    ),
    (
        "SEED-SPC-03",
        "Mountain Foods Garam Masala 100 g",
        "Spices",
        "240.00",
        60,
        "/static/images/categories/spices.jpg",
    ),
    (
        "SEED-TEA-01",
        "Highland Black Tea 900 g",
        "Tea",
        "1850.00",
        35,
        "/static/images/categories/tea.jpg",
    ),
    (
        "SEED-TEA-02",
        "Kashmiri Kahwa Green Tea 250 g",
        "Tea",
        "980.00",
        30,
        "/static/images/products/mountain-green-tea.jpg",
    ),
    (
        "MF-FLR-01",
        "Stone-Ground Chakki Atta 5 kg",
        "Flour",
        "880.00",
        45,
        "/static/images/categories/flour.jpg",
    ),
    (
        "MF-FLR-02",
        "Organic Multigrain Flour 2 kg",
        "Flour",
        "620.00",
        32,
        "/static/images/categories/flour.jpg",
    ),
    (
        "MF-OIL-01",
        "Cold-Pressed Mustard Oil 1 L",
        "Cooking Oil",
        "790.00",
        38,
        "/static/images/categories/cooking-oil.jpg",
    ),
    (
        "MF-OIL-02",
        "Pure Mountain Desi Ghee 500 g",
        "Cooking Oil",
        "1680.00",
        24,
        "/static/images/categories/cooking-oil.jpg",
    ),
    (
        "MF-LNT-01",
        "Organic Red Masoor Daal 1 kg",
        "Lentils",
        "460.00",
        50,
        "/static/images/categories/lentils.jpg",
    ),
    (
        "MF-LNT-02",
        "Mountain Chana Daal 1 kg",
        "Lentils",
        "420.00",
        48,
        "/static/images/categories/lentils.jpg",
    ),
    (
        "MF-DRY-10",
        "Farm Fresh Highland Butter 250 g",
        "Dairy",
        "580.00",
        25,
        "/static/images/categories/dairy.jpg",
    ),
    (
        "MF-SNK-01",
        "Roasted Trail Mix with Mulberries 250 g",
        "Snacks",
        "740.00",
        36,
        "/static/images/categories/snacks.jpg",
    ),
    (
        "MF-BEV-01",
        "Hunza Apricot Nectar Juice 1 L",
        "Beverages",
        "490.00",
        42,
        "/static/images/categories/beverages.jpg",
    ),
    (
        "MF-HSH-01",
        "Natural Pine Surface Cleaner 1 L",
        "Household",
        "540.00",
        30,
        "/static/images/categories/household.jpg",
    ),
    (
        "MF-FRZ-01",
        "Whole Wheat Layered Parathas 10 Pack",
        "Frozen Food",
        "680.00",
        28,
        "/static/images/categories/frozen-food.jpg",
    ),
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
        name="Mountain Foods Supply",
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
    city_id: int | None = None,
) -> User:
    existing = session.exec(
        select(User).where(func.lower(User.email) == email.lower())
    ).first()
    if existing is not None:
        existing.name = name
        existing.role = role
        existing.hashed_password = hash_password(password)
        existing.deleted_at = None
        if city_id is not None and existing.city_id is None:
            existing.city_id = city_id
        session.add(existing)
        session.flush()
        return existing

    user = User(
        name=name,
        email=email.lower(),
        hashed_password=hash_password(password),
        role=role,
        city_id=city_id,
    )
    session.add(user)
    session.flush()
    return user


def _ensure_cities(session: Session) -> dict[str, City]:
    cities_by_name: dict[str, City] = {}
    for name, province in SEED_CITIES:
        city = session.exec(
            select(City).where(func.lower(City.name) == name.lower())
        ).first()
        if city is None:
            city = City(name=name, province=province)
            session.add(city)
            session.flush()
        cities_by_name[name] = city
    return cities_by_name


def _ensure_shop(
    session: Session,
    *,
    owner: User,
    name: str,
    slug: str,
    city_id: int | None,
    bio: str,
) -> Shop:
    assert owner.id is not None
    existing = session.exec(select(Shop).where(Shop.owner_id == owner.id)).first()
    if existing is not None:
        return existing
    shop = Shop(
        owner_id=owner.id,
        name=name,
        slug=slug,
        city_id=city_id,
        bio=bio,
    )
    session.add(shop)
    session.flush()
    return shop


SWAP_SEED_LISTINGS = [
    (
        "SWP-DEMO-01",
        "Keychron K2 Mechanical Keyboard",
        "Electronics",
        "14500.00",
        ProductCondition.like_new,
        "Wireless noise-cancelling headphones or ergonomic mouse",
        "/static/images/categories/snacks.jpg",
        "user",
    ),
    (
        "SWP-DEMO-02",
        "Sony WH-CH720N Wireless Headphones",
        "Electronics",
        "15000.00",
        ProductCondition.good,
        "Mechanical keyboard or portable SSD 1TB",
        "/static/images/categories/beverages.jpg",
        "trader",
    ),
    (
        "SWP-DEMO-03",
        "Algorithm Design & Clean Code Book Set",
        "Books & Study",
        "4500.00",
        ProductCondition.like_new,
        "Scientific calculator or desk study lamp",
        "/static/images/categories/rice.jpg",
        "user",
    ),
    (
        "SWP-DEMO-04",
        "Karakoram Wild Sidr Honey 500 g",
        "Groceries & Pantry",
        "2850.00",
        ProductCondition.new,
        "Organic saffron, dry fruits, or coffee beans",
        "/static/images/products/sidr-honey.jpg",
        "trader",
    ),
    (
        "SWP-DEMO-05",
        "Hunza Sun-Dried Apricots & Almonds Gift Box",
        "Groceries & Pantry",
        "3200.00",
        ProductCondition.new,
        "Wild mountain honey or green tea gift pack",
        "/static/images/products/hunza-apricots.jpg",
        "user",
    ),
    (
        "SWP-DEMO-06",
        "Kashmiri Kahwa Green Tea Artisan Tin",
        "Groceries & Pantry",
        "1200.00",
        ProductCondition.new,
        "Himalayan pink salt or ceramic teapot",
        "/static/images/products/mountain-green-tea.jpg",
        "trader",
    ),
]


def _ensure_swap_listings(
    session: Session,
    *,
    categories: dict[str, Category],
    shops_by_key: dict[str, tuple[User, Shop]],
) -> None:
    now = utc_now()
    for sku, name, cat_name, price, cond, want, img, owner_key in SWAP_SEED_LISTINGS:
        if session.exec(select(Product).where(Product.sku == sku)).first():
            continue
        owner, shop = shops_by_key[owner_key]
        cat = categories[cat_name]
        assert cat.category_id is not None and shop.shop_id is not None
        session.add(
            Product(
                sku=sku,
                name=name,
                category_id=cat.category_id,
                shop_id=shop.shop_id,
                owner_id=owner.id,
                description=f"{name} in {cond.value.replace('_', ' ')} condition.",
                condition=cond,
                estimated_value_pkr=Decimal(price),
                unit_price=Decimal(price),
                stock_quantity=1,
                desired_exchange=want,
                listing_status=ListingStatus.active,
                user_approved_at=now,
                published_at=now,
                image_url=img,
                image_alt=name,
            )
        )


def _ensure_categories(session: Session) -> dict[str, Category]:
    now = utc_now()
    for legacy_name in LEGACY_GROCERY_CATEGORIES:
        legacy_cat = session.exec(
            select(Category).where(func.lower(Category.name) == legacy_name.lower())
        ).first()
        if legacy_cat is not None and legacy_cat.deleted_at is None:
            legacy_cat.deleted_at = now
            session.add(legacy_cat)

    categories_by_name: dict[str, Category] = {}
    for name in SEED_CATEGORIES:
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
    for sku, name, category_name, price, stock, image_url in SEED_PRODUCTS:
        category = categories.get(category_name, categories["Others"])
        assert category.category_id is not None
        existing = session.exec(select(Product).where(Product.sku == sku)).first()
        if existing is not None:
            # WHY update metadata & restore: Refreshes rebranded names/images
            # and recovers any seeded SKU soft-deleted during manual testing.
            existing.name = name
            existing.category_id = category.category_id
            existing.image_url = image_url
            existing.image_alt = name
            existing.deleted_at = None
            session.add(existing)
            continue
        product = Product(
            sku=sku,
            name=name,
            category_id=category.category_id,
            supplier_id=supplier.supplier_id,
            unit_price=Decimal(price),
            stock_quantity=stock,
            image_url=image_url,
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
        cities = _ensure_cities(session)
        karachi_id = cities["Karachi"].city_id
        lahore_id = cities["Lahore"].city_id
        supplier = _ensure_default_supplier(session)
        _upsert_user(
            session,
            name="Store Admin",
            email="admin@store.com",
            password=admin_pw,
            role=UserRole.admin,
            city_id=karachi_id,
        )
        demo_user = _upsert_user(
            session,
            name="Demo Customer",
            email="user@store.com",
            password=user_pw,
            role=UserRole.customer,
            city_id=karachi_id,
        )
        trader_user = _upsert_user(
            session,
            name="Lahore Swap Trader",
            email="trader@swappoint.pk",
            password=user_pw,
            role=UserRole.customer,
            city_id=lahore_id,
        )
        categories = _ensure_categories(session)
        _ensure_products(session, categories, supplier)
        shop_user = _ensure_shop(
            session,
            owner=demo_user,
            name="Karachi Swap Corner",
            slug="karachi-swap-corner",
            city_id=karachi_id,
            bio="Tech accessories, study books, and highland pantry swaps.",
        )
        shop_trader = _ensure_shop(
            session,
            owner=trader_user,
            name="Lahore Tech & Pantry",
            slug="lahore-tech-pantry",
            city_id=lahore_id,
            bio="Audio gear, mountain honey, and quality everyday swaps.",
        )
        _ensure_swap_listings(
            session,
            categories=categories,
            shops_by_key={
                "user": (demo_user, shop_user),
                "trader": (trader_user, shop_trader),
            },
        )
        session.commit()
    print(
        f"Seed complete: {len(cities)} cities, {len(categories)} categories, "
        f"{len(SEED_PRODUCTS) + len(SWAP_SEED_LISTINGS)} products/listings."
    )


if __name__ == "__main__":
    seed()
