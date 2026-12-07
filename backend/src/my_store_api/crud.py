from sqlalchemy import func, text
from sqlalchemy.orm import selectinload
from sqlmodel import Session, col, select

from .models import (
    Category,
    City,
    Customer,
    Order,
    OrderItem,
    OrderStatus,
    Product,
    Supplier,
    User,
    utc_now,
)


def check_database_connection(session: Session) -> bool:
    """Run a lightweight `SELECT 1` query to confirm PostgreSQL is reachable."""
    result = session.exec(text("SELECT 1")).first()  # type: ignore[call-overload]
    return result is not None


def get_user_by_email(session: Session, email: str) -> User | None:
    # WHY func.lower + deleted_at IS NULL: Enforces case-insensitive login and
    # duplicate checks while ignoring soft-deleted accounts.
    statement = select(User).where(
        func.lower(User.email) == email.strip().lower(),
        col(User.deleted_at).is_(None),
    )
    return session.exec(statement).first()


def get_user_by_id(session: Session, user_id: int) -> User | None:
    user = session.get(User, user_id)
    if user is None or user.deleted_at is not None:
        return None
    return user


def save_user(session: Session, user: User) -> User:
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def list_categories(session: Session) -> list[Category]:
    statement = (
        select(Category)
        .where(col(Category.deleted_at).is_(None))
        .order_by(col(Category.category_id))
    )
    return list(session.exec(statement).all())


def get_category(session: Session, category_id: int) -> Category | None:
    category = session.get(Category, category_id)
    if category is None or category.deleted_at is not None:
        return None
    return category


def get_category_by_name(session: Session, name: str) -> Category | None:
    # WHY func.lower: Matches names case-insensitively without wildcard risks.
    statement = select(Category).where(
        func.lower(Category.name) == name.lower(),
        col(Category.deleted_at).is_(None),
    )
    return session.exec(statement).first()


def get_archived_category_by_name(
    session: Session, name: str
) -> Category | None:
    statement = select(Category).where(
        func.lower(Category.name) == name.lower(),
        col(Category.deleted_at).is_not(None),
    )
    return session.exec(statement).first()


def save_category(session: Session, category: Category) -> Category:
    session.add(category)
    session.commit()
    session.refresh(category)
    return category


def list_suppliers(session: Session) -> list[Supplier]:
    statement = select(Supplier).order_by(col(Supplier.supplier_id))
    return list(session.exec(statement).all())


def get_supplier(session: Session, supplier_id: int) -> Supplier | None:
    return session.get(Supplier, supplier_id)


def get_first_supplier(session: Session) -> Supplier | None:
    statement = select(Supplier).order_by(col(Supplier.supplier_id)).limit(1)
    return session.exec(statement).first()


def list_products(
    session: Session,
    *,
    category_id: int | None = None,
    search: str | None = None,
    in_stock: bool | None = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Product]:
    statement = select(Product).where(col(Product.deleted_at).is_(None))
    if category_id is not None:
        statement = statement.where(Product.category_id == category_id)
    if search is not None:
        statement = statement.where(col(Product.name).ilike(f"%{search}%"))
    if in_stock is True:
        statement = statement.where(Product.stock_quantity > 0)
    if in_stock is False:
        statement = statement.where(Product.stock_quantity == 0)

    ordered = statement.order_by(col(Product.product_id)).offset(offset).limit(limit)
    return list(session.exec(ordered).all())


def get_product(session: Session, product_id: int) -> Product | None:
    product = session.get(Product, product_id)
    if product is None or product.deleted_at is not None:
        return None
    return product


def get_product_for_update(
    session: Session, product_id: int
) -> Product | None:
    # WHY with_for_update: Locks product rows during checkout stock deduction.
    statement = (
        select(Product)
        .where(
            Product.product_id == product_id,
            col(Product.deleted_at).is_(None),
        )
        .with_for_update()
    )
    return session.exec(statement).first()


def save_product(session: Session, product: Product) -> Product:
    session.add(product)
    session.commit()
    session.refresh(product)
    return product


def delete_product(session: Session, product: Product) -> None:
    # WHY soft delete: Preserves historical `order_items` and `reviews` rows.
    product.deleted_at = utc_now()
    session.add(product)
    session.commit()


def _order_base_statement():
    # WHY selectinload: Batches user, customer, and item queries to avoid N+1.
    return (
        select(Order)
        .options(
            selectinload(Order.user),  # type: ignore[arg-type]
            selectinload(Order.customer),  # type: ignore[arg-type]
            selectinload(Order.items).selectinload(OrderItem.product),  # type: ignore[arg-type]
        )
        .where(col(Order.deleted_at).is_(None))
    )


def list_orders(
    session: Session,
    *,
    user_id: int | None = None,
    order_status: OrderStatus | None = None,
    city: str | None = None,
    limit: int = 20,
    offset: int = 0,
) -> list[Order]:
    statement = _order_base_statement()
    if user_id is not None:
        statement = statement.where(Order.user_id == user_id)
    if order_status is not None:
        statement = statement.where(Order.status == order_status)
    if city is not None:
        statement = (
            statement.join(Customer)
            .join(City)
            .where(City.name == city, col(Customer.deleted_at).is_(None))
        )
    ordered = statement.order_by(col(Order.order_id).desc()).offset(offset).limit(limit)
    return list(session.exec(ordered).all())


def get_order(session: Session, order_id: int) -> Order | None:
    statement = _order_base_statement().where(Order.order_id == order_id)
    return session.exec(statement).first()


def save_order(session: Session, order: Order) -> Order:
    session.add(order)
    session.commit()
    assert order.order_id is not None
    loaded = get_order(session, order.order_id)
    assert loaded is not None
    return loaded
