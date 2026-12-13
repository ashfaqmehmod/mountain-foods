# Swap Point Bruno Collection (`bruno/`)

Bruno API test collection covering health checks, static media assets, authentication, Swap Point AI listing/exchange workflows, moderation endpoints, and legacy storefront routes against `http://127.0.0.1:8000`.

## Collection Structure
```text
bruno/
├── bruno.json
├── environments/
│   └── Local.bru                         # Base URL (`http://127.0.0.1:8000`) & runtime tokens/IDs
├── Health/
│   ├── Root.bru                          # GET /
│   └── Health Check.bru                  # GET /health
├── Static/
│   └── Category Image.bru                # GET /static/images/categories/rice.jpg
├── Auth/
│   ├── Signup Customer.bru               # POST /auth/signup
│   ├── Login Customer.bru                # POST /auth/login (stores customer_token)
│   ├── Login Admin.bru                   # POST /auth/login (stores admin_token)
│   └── Get Me.bru                        # GET /auth/me
├── Storefront/
│   ├── List Categories.bru               # GET /categories
│   ├── List Products.bru                 # GET /products
│   ├── Filter Products by Category.bru   # GET /products?category_id=...
│   ├── Place Order (Customer).bru        # POST /orders (uses customer_token)
│   └── List My Orders.bru                # GET /orders/me
└── Admin/
    ├── Create Category (Admin).bru       # POST /admin/categories
    ├── Create Product (Admin).bru        # POST /admin/products
    ├── Update Product (Admin).bru        # PUT /admin/products/{id}
    ├── Delete Product (Admin).bru        # DELETE /admin/products/{id}
    ├── List All Orders (Admin).bru       # GET /admin/orders
    ├── Update Order Status (Admin).bru   # PATCH /admin/orders/{id}/status
    └── Customer Forbidden Check.bru      # Verifies 403 Forbidden for customer_token on /admin/*
```

## Usage Notes
- Select the **`Local`** environment (`environments/Local.bru`) before running requests, and set its secret variables `adminPassword` and `customerPassword` to match `SEED_ADMIN_PASSWORD` and `SEED_USER_PASSWORD` in `backend/.env`.
- Keep all `.bru` files saved as **UTF-8 without BOM** with explicit `assert` blocks so Bruno parses and validates responses cleanly.
