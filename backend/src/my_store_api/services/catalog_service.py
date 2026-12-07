from uuid import uuid4

from fastapi import HTTPException, status
from sqlmodel import Session

from .. import crud
from ..models import Category, Product
from ..schemas import CategoryCreate, ProductCreate, ProductReplace


def create_category(session: Session, payload: CategoryCreate) -> Category:
    if crud.get_category_by_name(session, payload.name) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Category '{payload.name}' already exists.",
        )

    # WHY restore archived: Re-creating a soft-deleted name avoids UNIQUE errors.
    archived = crud.get_archived_category_by_name(session, payload.name)
    if archived is not None:
        archived.name = payload.name
        archived.deleted_at = None
        return crud.save_category(session, archived)

    return crud.save_category(session, Category(name=payload.name))


def _require_category(session: Session, category_id: int) -> Category:
    category = crud.get_category(session, category_id)
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category #{category_id} not found.",
        )
    return category


def _resolve_supplier_id(session: Session, supplier_id: int | None) -> int:
    if supplier_id is not None:
        supplier = crud.get_supplier(session, supplier_id)
        if supplier is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Supplier #{supplier_id} not found.",
            )
        return supplier_id

    first = crud.get_first_supplier(session)
    if first is None or first.supplier_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No supplier available; please specify supplier_id.",
        )
    return first.supplier_id


def _default_product_image(category: Category) -> str:
    slug = category.name.strip().lower().replace(" ", "-")
    return f"/static/images/categories/{slug}.jpg"


def create_product(session: Session, payload: ProductCreate) -> Product:
    category = _require_category(session, payload.category_id)
    supplier_id = _resolve_supplier_id(session, payload.supplier_id)
    sku = payload.sku or f"PRD-{uuid4().hex[:8].upper()}"

    product = Product(
        name=payload.name,
        category_id=payload.category_id,
        supplier_id=supplier_id,
        sku=sku,
        unit_price=payload.unit_price,
        stock_quantity=payload.stock_quantity,
        is_discontinued=payload.is_discontinued,
        attributes=payload.attributes,
        image_url=payload.image_url or _default_product_image(category),
        image_alt=payload.image_alt or payload.name,
    )
    return crud.save_product(session, product)


def replace_product(
    session: Session, product: Product, payload: ProductReplace
) -> Product:
    category = _require_category(session, payload.category_id)
    supplier_id = _resolve_supplier_id(
        session, payload.supplier_id or product.supplier_id
    )
    product.name = payload.name
    product.category_id = payload.category_id
    product.supplier_id = supplier_id
    product.unit_price = payload.unit_price
    product.stock_quantity = payload.stock_quantity
    if payload.is_discontinued is not None:
        product.is_discontinued = payload.is_discontinued
    if payload.attributes is not None:
        product.attributes = payload.attributes
    product.image_url = payload.image_url or _default_product_image(category)
    product.image_alt = payload.image_alt or payload.name
    return crud.save_product(session, product)


def soft_delete_product(session: Session, product: Product) -> None:
    crud.delete_product(session, product)
