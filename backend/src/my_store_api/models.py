from datetime import UTC, date, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any

from sqlalchemy import DateTime, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, Relationship, SQLModel


# WHY utc_now: Always stores timezone-aware UTC timestamps for `created_at`,
# `ordered_at`, `delivered_at`, and soft-delete `deleted_at` columns.
def utc_now() -> datetime:
    return datetime.now(UTC)


class UserRole(StrEnum):
    customer = "customer"
    admin = "admin"


class OrderStatus(StrEnum):
    pending = "pending"
    confirmed = "confirmed"
    out_for_delivery = "out_for_delivery"
    delivered = "delivered"
    cancelled = "cancelled"


class PaymentMethod(StrEnum):
    cash = "cash"
    card = "card"
    jazzcash = "jazzcash"
    easypaisa = "easypaisa"


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(sa_type=Text)
    email: str = Field(sa_type=Text, unique=True, index=True)
    hashed_password: str = Field(sa_type=Text)
    role: UserRole = Field(default=UserRole.customer, sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
    # WHY deleted_at: Preserves historical orders tied to deactivated accounts.
    deleted_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )


class City(SQLModel, table=True):
    __tablename__ = "cities"

    city_id: int | None = Field(default=None, primary_key=True)
    name: str = Field(sa_type=Text, unique=True)
    province: str = Field(sa_type=Text)


class Category(SQLModel, table=True):
    __tablename__ = "categories"

    category_id: int | None = Field(default=None, primary_key=True)
    # WHY unique=True: Prevents duplicate store categories in PostgreSQL.
    name: str = Field(sa_type=Text, unique=True)
    # WHY deleted_at: Enables soft delete so historical products remain linked.
    deleted_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )


class Supplier(SQLModel, table=True):
    __tablename__ = "suppliers"

    supplier_id: int | None = Field(default=None, primary_key=True)
    name: str = Field(sa_type=Text, unique=True)
    city_id: int = Field(foreign_key="cities.city_id")
    phone: str = Field(sa_type=Text)


class Product(SQLModel, table=True):
    __tablename__ = "products"

    product_id: int | None = Field(default=None, primary_key=True)
    sku: str = Field(sa_type=Text, unique=True)
    name: str = Field(sa_type=Text)
    category_id: int = Field(foreign_key="categories.category_id")
    supplier_id: int = Field(foreign_key="suppliers.supplier_id")
    unit_price: Decimal = Field(max_digits=10, decimal_places=2)
    stock_quantity: int = Field(default=0)
    is_discontinued: bool = False
    attributes: dict[str, Any] = Field(default_factory=dict, sa_type=JSONB)
    image_url: str | None = Field(default=None, sa_type=Text)
    image_alt: str | None = Field(default=None, sa_type=Text)
    added_on: date = Field(default_factory=date.today)
    # WHY deleted_at: Soft delete keeps past order_items and reviews intact.
    deleted_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )


class Customer(SQLModel, table=True):
    __tablename__ = "customers"

    customer_id: int | None = Field(default=None, primary_key=True)
    full_name: str = Field(sa_type=Text)
    email: str = Field(sa_type=Text, unique=True)
    phone: str | None = Field(default=None, sa_type=Text)
    city_id: int = Field(foreign_key="cities.city_id")
    referred_by: int | None = Field(
        default=None, foreign_key="customers.customer_id", ondelete="SET NULL"
    )
    signed_up_at: datetime = Field(sa_type=DateTime(timezone=True))
    is_active: bool = True
    deleted_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )


class Rider(SQLModel, table=True):
    __tablename__ = "riders"

    rider_id: int | None = Field(default=None, primary_key=True)
    full_name: str = Field(sa_type=Text)
    city_id: int = Field(foreign_key="cities.city_id")
    vehicle: str = Field(sa_type=Text)
    hired_on: date


class DiscountCode(SQLModel, table=True):
    __tablename__ = "discount_codes"

    code: str = Field(sa_type=Text, primary_key=True)
    percent_off: int
    valid_from: date
    valid_to: date


class Order(SQLModel, table=True):
    __tablename__ = "orders"

    order_id: int | None = Field(default=None, primary_key=True)
    # WHY nullable user_id & customer_id: New authenticated storefront orders
    # link to `users.id`, while legacy seeded orders link to `customers`.
    user_id: int | None = Field(
        default=None, foreign_key="users.id", index=True
    )
    customer_id: int | None = Field(
        default=None, foreign_key="customers.customer_id"
    )
    ordered_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
    status: OrderStatus = Field(default=OrderStatus.pending, sa_type=Text)
    rider_id: int | None = Field(
        default=None, foreign_key="riders.rider_id", ondelete="SET NULL"
    )
    discount_code: str | None = Field(
        default=None, sa_type=Text, foreign_key="discount_codes.code"
    )
    delivery_fee: Decimal = Field(
        default=Decimal("0"), max_digits=10, decimal_places=2
    )
    delivered_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )
    # WHY deleted_at: Enables soft delete without erasing order/payment history.
    deleted_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )

    user: User | None = Relationship()
    customer: Customer | None = Relationship()
    # WHY cascade_delete=True: Lets PostgreSQL ON DELETE CASCADE remove child
    # `order_items` cleanly without setting their non-nullable PK to NULL.
    items: list[OrderItem] = Relationship(
        back_populates="order", cascade_delete=True
    )

    @property
    def customer_name(self) -> str:
        if self.user is not None:
            return self.user.name
        if self.customer is not None:
            return self.customer.full_name
        return "Guest"

    @property
    def items_total(self) -> Decimal:
        return sum((item.line_total for item in self.items), Decimal("0"))


class OrderItem(SQLModel, table=True):
    __tablename__ = "order_items"

    order_id: int | None = Field(
        default=None,
        foreign_key="orders.order_id",
        primary_key=True,
        ondelete="CASCADE",
    )
    product_id: int = Field(foreign_key="products.product_id", primary_key=True)
    quantity: int
    unit_price: Decimal = Field(max_digits=10, decimal_places=2)

    order: Order = Relationship(back_populates="items")
    product: Product = Relationship()

    @property
    def product_name(self) -> str:
        return self.product.name

    @property
    def line_total(self) -> Decimal:
        return self.unit_price * self.quantity


class Payment(SQLModel, table=True):
    __tablename__ = "payments"

    payment_id: int | None = Field(default=None, primary_key=True)
    order_id: int = Field(
        foreign_key="orders.order_id", unique=True, ondelete="CASCADE"
    )
    method: PaymentMethod = Field(sa_type=Text)
    amount: Decimal = Field(max_digits=10, decimal_places=2, ge=0)
    paid_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


class Review(SQLModel, table=True):
    __tablename__ = "reviews"

    review_id: int | None = Field(default=None, primary_key=True)
    order_id: int = Field(foreign_key="orders.order_id", ondelete="CASCADE")
    product_id: int = Field(foreign_key="products.product_id")
    rating: int = Field(ge=1, le=5)
    body: str | None = Field(default=None, sa_type=Text)
    details: dict[str, Any] = Field(default_factory=dict, sa_type=JSONB)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
