from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Any

from pydantic import StringConstraints
from sqlmodel import Field, SQLModel

from .models import OrderStatus, UserRole

NameText = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=2),
]
EmailText = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=5),
]


# ----------------------------------------------------------------------------
# AUTH & USER SCHEMAS
# ----------------------------------------------------------------------------


class SignupRequest(SQLModel):
    name: NameText
    email: EmailText
    password: str = Field(min_length=6)


class LoginRequest(SQLModel):
    email: EmailText
    password: str = Field(min_length=1)


class UserRead(SQLModel):
    id: int
    name: str
    email: str
    role: UserRole


class AuthResponse(SQLModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


# ----------------------------------------------------------------------------
# CATEGORY & SUPPLIER SCHEMAS
# ----------------------------------------------------------------------------


class CategoryCreate(SQLModel):
    name: NameText


class CategoryRead(SQLModel):
    category_id: int
    name: str


class SupplierRead(SQLModel):
    supplier_id: int
    name: str
    city_id: int
    phone: str


# ----------------------------------------------------------------------------
# PRODUCT SCHEMAS
# ----------------------------------------------------------------------------


class ProductCreate(SQLModel):
    name: NameText
    category_id: int = Field(gt=0)
    supplier_id: int | None = Field(default=None, gt=0)
    sku: str | None = Field(default=None, min_length=3)
    unit_price: Decimal = Field(max_digits=10, decimal_places=2, gt=0)
    stock_quantity: int = Field(default=0, ge=0)
    is_discontinued: bool = False
    attributes: dict[str, Any] = Field(default_factory=dict)
    image_url: str | None = None
    image_alt: str | None = None


class ProductReplace(SQLModel):
    name: NameText
    category_id: int = Field(gt=0)
    supplier_id: int | None = Field(default=None, gt=0)
    unit_price: Decimal = Field(max_digits=10, decimal_places=2, gt=0)
    stock_quantity: int = Field(default=0, ge=0)
    is_discontinued: bool | None = None
    attributes: dict[str, Any] | None = None
    image_url: str | None = None
    image_alt: str | None = None


class ProductRead(SQLModel):
    product_id: int
    sku: str
    name: str
    category_id: int
    supplier_id: int | None = None
    unit_price: Decimal
    stock_quantity: int
    is_discontinued: bool
    attributes: dict[str, Any]
    image_url: str | None
    image_alt: str | None
    added_on: date


# ----------------------------------------------------------------------------
# ORDER SCHEMAS
# ----------------------------------------------------------------------------


class OrderItemCreate(SQLModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class OrderCreate(SQLModel):
    # WHY omit delivery_fee: Server computes delivery fees to prevent tampering.
    items: list[OrderItemCreate] = Field(min_length=1)


class OrderStatusUpdate(SQLModel):
    status: OrderStatus


class OrderItemRead(SQLModel):
    product_id: int
    product_name: str
    quantity: int
    unit_price: Decimal
    line_total: Decimal


class OrderRead(SQLModel):
    order_id: int
    user_id: int | None
    customer_id: int | None
    customer_name: str
    status: OrderStatus
    ordered_at: datetime
    delivered_at: datetime | None
    delivery_fee: Decimal


class OrderDetail(OrderRead):
    items: list[OrderItemRead]
    items_total: Decimal
