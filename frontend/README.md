# Mountain Foods Frontend (`frontend/`)

React 19 + Vite 6 + React Router 7 + Tailwind CSS v4 storefront and Admin Console featuring an Alpine Slate, Warm Terracotta, and frosted-glass design system.

## Folder Structure
```text
frontend/
├── index.html                          # Plus Jakarta Sans font & page title
├── package.json                        # React, React Router, Vite, Tailwind CSS v4 scripts
├── vite.config.js                      # Vite + React + Tailwind plugin configuration
├── .env.example                        # Optional VITE_API_BASE_URL override
└── src/
    ├── App.jsx                         # Storefront (<Layout />) and isolated /admin route definitions
    ├── index.css                       # Global ambient gradient canvas, focus rings, CSS keyframes
    ├── main.jsx                        # React DOM root mount
    ├── services/api.js                 # Fetch wrapper, Bearer auth storage, resolveImageUrl, formatRupees
    ├── context/
    │   ├── AuthContext.jsx             # JWT session state (`login`, `signup`, `logout`, `isAdmin`)
    │   └── CartContext.jsx             # `guest_cart` localStorage sync, Cart Drawer, toast triggers
    ├── components/
    │   ├── AccountDropdown.jsx         # Animated customer/admin hover menus (`AccountDropdown`, `GuestAccountDropdown`)
    │   ├── AdminKpiRow.jsx             # 4 live Admin KPI cards (Total Revenue featured)
    │   ├── AdminOrdersTable.jsx        # Order fulfillment table with inline PATCH status selector
    │   ├── AdminOverviewPanel.jsx      # Recent orders & low-stock alert restock cards
    │   ├── AdminPreviewNotice.jsx      # Operator notice shown on customer-only routes
    │   ├── AdminProductForm.jsx        # Modal product create/edit form with live image preview
    │   ├── AdminProductModal.jsx       # Frosted-glass modal dialog wrapper
    │   ├── AdminProductsPanel.jsx      # Category quick-create bar & bordered inventory table
    │   ├── AdminRoute.jsx              # Role guard redirecting guests & rendering 403 for customers
    │   ├── AdminSidebar.jsx            # Sticky frosted desktop rail & collapsible mobile drawer
    │   ├── CartDrawer.jsx              # Slide-over cart drawer with animated Rs. 2,500 free-delivery bar
    │   ├── CartItemRow.jsx             # Linked cart item row with stepper & remove button
    │   ├── CategoryMegaMenu.jsx        # Two-column hover category menu + Pantry Essentials Bundle CTA
    │   ├── HeroBanner.jsx              # Alpine Slate hero, 2x2 category mosaic, interactive trust strip
    │   ├── Icons.jsx                   # Uniform 1.5px-stroke inline SVG icon set
    │   ├── Layout.jsx                  # Frosted sticky header, search bar, Admin Preview banner, footer
    │   ├── PaginationBar.jsx           # 12-item catalog pagination controls
    │   └── ProductCard.jsx             # Pack-size pill, corner quick-add / stepper, /products/:id link
    └── pages/
        ├── StorefrontPage.jsx          # Hero, category/bundle filters, search, paginated 4-col grid
        ├── ProductDetailPage.jsx       # Breadcrumb, 2-col product gallery/details, related products
        ├── CartPage.jsx                # Full cart view, free-delivery bar, guest checkout handoff
        ├── AuthPage.jsx                # Frosted Login/Sign Up card (locks to Admin Sign In on /admin)
        ├── CheckoutPage.jsx            # 3-step checkout confirmation & POST /orders submission
        ├── MyOrdersPage.jsx            # Customer order history with 4-step fulfillment tracker
        └── AdminDashboardPage.jsx      # Two-column SaaS console (Overview, Products, Orders)
```

## Routes
| Path | Access | Component |
| :--- | :--- | :--- |
| `/` | Public | `StorefrontPage` (category filters, search, 12-item pagination) |
| `/products/:id` | Public | `ProductDetailPage` (stock-capped quantity selector, related items) |
| `/cart` | Public (`AdminPreviewNotice` for admin) | `CartPage` (guest_cart persisted across `/login?redirect=/checkout`) |
| `/login`, `/signup` | Public (login-only on `?redirect=/admin`) | `AuthPage` |
| `/checkout` | Customer (`403` / `AdminPreviewNotice` for admin) | `CheckoutPage` |
| `/orders` | Customer (`AdminPreviewNotice` for admin) | `MyOrdersPage` |
| `/admin` | Admin only (`AdminRoute`) | `AdminDashboardPage` |

## Environment & Commands
Copy `.env.example` to `.env` if your FastAPI backend is not running at `http://127.0.0.1:8000`:
```powershell
Set-Location frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # Production bundle -> frontend/dist/
```
