# Mini Retail ERP + E-Commerce + POS Billing System

One MERN project (JavaScript only) with three roles on a single database:

- **Admin** - products, categories, counters, staff, customers, offers, inventory, sales, orders, payments, returns, reports, settings.
- **Seller** - bills customers at an assigned counter (POS), sees only their own sales, browses products read-only.
- **Customer** - public online store: browse, cart, checkout, order tracking, returns, addresses, profile.

Public signup **always** creates a Customer. Admin and Seller accounts can only be created by an admin.

## Status of verification (please read)

The project was written in an environment without network access to npm, MongoDB or a browser. So:

| Check | Result |
| --- | --- |
| `node --check` on every server file | passed |
| Dependency-free unit tests for pricing, tax, coupons, discount allocation, order status rules, helpers and CSV (`npm run test:unit` in `server/`) | **20 of 20 passed** |
| Client syntax (esbuild JSX parse) on all client files, undefined-identifier and import-path check | passed |
| API integration tests (`server/tests/api`), client component tests (`client/src/test`), Playwright e2e (`client/e2e`) | **written, not executed here** |
| `npm install`, booting the server, `vite build`, running the app against MongoDB | **not executed here** |

Run the commands below on your machine. If any of those steps fails, the error message will point to the exact file; please send it back.

## Tech stack

- **Client:** React 18, Vite, Tailwind CSS, Redux Toolkit, React Router, Axios, React Hook Form + Yup, Lucide, Recharts, react-hot-toast
- **Server:** Node.js, Express, MongoDB + Mongoose, JWT in HTTP-only cookies, bcryptjs, multer, Cloudinary (optional), express-validator, helmet, express-rate-limit, PDFKit, Day.js
- **Tests:** Jest + Supertest + mongodb-memory-server (API), Vitest + Testing Library (client), Playwright (e2e)

## Key design rules (implemented)

- **Money is integer paise**, calculated only on the server. The browser sends item IDs and quantities, never prices or totals. Client helpers only format values for display.
- **Atomic stock**: stock is decremented with a conditional update (`stock >= qty`), so it can never go negative. Every movement is written to a stock history with a unique index that blocks double counting.
- **MongoDB transactions** for checkout, POS billing, cancellation and returns (`USE_TRANSACTIONS=true`, default). This needs a replica set (see below).
- **Idempotency**: checkout, POS billing and returns accept an `Idempotency-Key` header; a retry or double click returns the original document instead of creating a second one.
- **Immutable invoice snapshots**: invoices store customer, product, price, discount and tax as they were at sale time.
- **Refunds are separate records** (Payment with `kind=REFUND`), calculated from the original invoice, and stay `PENDING` until an admin confirms the payout.
- **Online stock policy**: stock is deducted when an order is placed and restored if it is cancelled. COD stays unpaid until the order is delivered. Razorpay is only marked paid after server-side signature/webhook verification.
- **Order flow**: Pending, Confirmed, Processing, Shipped, Delivered. Cancelling is a separate action (admin until Shipped; customer only while Pending or Confirmed).
- **Reports** return their revenue definitions (gross sales, paid revenue, refunds, net revenue) with every response.

## Folder structure

```
retail-erp/
  docker-compose.yml        single-node MongoDB replica set
  README.md
  server/
    app.js  server.js  seed.js
    config/ controllers/ middleware/ models/ routes/ services/ utils/ validators/
    tests/unit/run.js       dependency-free unit tests
    tests/api/              Jest + Supertest flow tests
    uploads/                local image storage when Cloudinary is not configured
  client/
    src/
      app/ features/ hooks/ services/ utils/ routes/
      components/ (ui, common, forms, tables, modals, charts, layout)
      pages/ (auth, ecommerce, customer, profile, admin, inventory, sales, orders, reports, seller, pos)
      test/                 Vitest tests
    e2e/                    Playwright specs
```

## Prerequisites

- Node.js 18 or newer
- MongoDB **as a replica set** (needed for transactions). Easiest options: Docker (below) or a free MongoDB Atlas cluster.

## Setup

### 1. Database

With Docker:

```bash
docker compose up -d
```

This starts MongoDB 7 as the replica set `rs0` on port 27017. The default `MONGO_URI` in `.env.example` matches it.

With MongoDB Atlas: create a cluster, put its connection string in `MONGO_URI`.

If you truly cannot run a replica set, set `USE_TRANSACTIONS=false`. The app then falls back to conditional atomic updates with compensating rollback. That is safe against negative stock but less safe than real transactions, so use it only for local experiments.

### 2. Backend

```bash
cd server
cp .env.example .env        # then edit the values
npm install
npm run seed                # admin, settings and sample data
npm run dev                 # http://localhost:5000
```

Use long random values for `JWT_SECRET` and `COOKIE_SECRET`. Never commit `.env`.

### 3. Frontend

```bash
cd client
cp .env.example .env        # optional; leave VITE_API_URL empty in development
npm install
npm run dev                 # http://localhost:5173
```

In development, Vite proxies `/api` and `/uploads` to `http://localhost:5000`.

## Environment variables (server)

| Variable | Purpose |
| --- | --- |
| `PORT`, `NODE_ENV`, `CLIENT_URL` | Server port, environment, allowed browser origin (CORS) |
| `MONGO_URI` | MongoDB connection string (replica set) |
| `USE_TRANSACTIONS` | `true` (default) uses real transactions; `false` uses the atomic-update fallback |
| `JWT_SECRET`, `JWT_EXPIRES_IN`, `COOKIE_SECRET` | Authentication |
| `CLOUDINARY_*` | Optional. Without them, images are saved to `server/uploads` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Optional. Without them, Razorpay is hidden from customers |
| `SMTP_*` | Optional, not needed for core features |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_SELLER_PASSWORD` | Credentials used by `npm run seed` |

The client only has `VITE_API_URL` (optional, no secrets).

## Seed data

`npm run seed` creates the admin, default business settings and (unless `--minimal`) sample data: 5 categories, 10 products, 2 sellers, 3 counters and the coupons `SAVE10` and `SAVE200`.

| Role | Login | Password |
| --- | --- | --- |
| Admin | `admin@retail.local` | `Admin@12345` |
| Seller | `seller1@retail.local` / `seller2@retail.local` | `Seller@12345` |

Change these after the first login. Other seed commands: `npm run seed:reset` (wipes and reseeds), `node seed.js --minimal` (admin and settings only).

Customers sign up from the storefront.

## Using the app

- Storefront: `http://localhost:5173`
- Admin: log in as the admin, you are taken to `/admin`
- Seller POS: log in as a seller, open **New bill** (`/seller/pos`). A seller must be assigned to a counter by an admin first (the seed does this).

## Main API areas

All routes are under `/api`. Responses use `{ success, message, data }`; lists return `{ items, pagination: { page, limit, total, pages } }`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`, `GET /auth/me`, `PATCH /auth/change-password` |
| Users | `PATCH /users/me`, `/users/me/addresses` (CRUD), admin staff CRUD at `/users` |
| Catalogue | `/categories`, `/items` (list, facets, trending, CRUD, status) |
| Counters / customers | `/counters`, `/counters/my`, `/customers`, `/customers/:id/history` |
| Offers | `/offers` (admin), `GET /offers/public`, `POST /offers/validate` |
| Inventory | `/inventory`, `/inventory/stock-in`, `/inventory/adjustment`, `/inventory/history`, `/inventory/low-stock`, `/inventory/export` |
| POS / sales | `POST /sales/pos/preview`, `POST /sales/pos`, `GET /sales`, `/sales/:id/invoice?format=pdf&download=1`, `/sales/export` |
| Online orders | `POST /orders/quote`, `POST /orders`, `GET /orders/my`, `GET /orders`, `PATCH /orders/:id/status`, `PATCH /orders/:id/cancel`, `/orders/:id/invoice` |
| Payments | `GET /payments`, `POST /payments/:id/collect`, `POST /payments/:id/confirm-refund`, `POST /payments/verify`, `POST /payments/webhook` |
| Returns | `GET /returns/lookup?invoice=`, `POST /returns`, `GET /returns`, `PATCH /returns/:id/status` |
| Reports | `/reports/{dashboard,sales,products,customers,sellers,counters,inventory,payments}` with `from`, `to`, `period`, `format=csv` |
| Other | `/cart`, `/settings`, `/settings/public`, `/settings/pos`, `/notifications`, `/health` |

`POST /sales/pos`, `POST /orders` and `POST /returns` expect an `Idempotency-Key` header.

## Tests

```bash
# Server: fast, no database or install needed beyond Node
cd server && npm run test:unit

# Server: API integration tests (needs `npm install`; downloads an in-memory MongoDB replica set on first run)
cd server && npm test

# Client component tests
cd client && npm test

# Browser tests: start the API (seeded) and the client first, then
cd client && npx playwright install chromium && npm run test:e2e
```

## Production build

```bash
cd client && npm run build            # creates client/dist
cd ../server && NODE_ENV=production npm start
```

With `NODE_ENV=production` the server also serves `client/dist`, so one process serves the whole app. Set strong secrets, a real `MONGO_URI`, and `CLIENT_URL` to your site origin. Use Cloudinary (or a persistent disk for `server/uploads`) for images. Cookies are marked `secure` in production, so serve the site over HTTPS.

## Known limits

- Razorpay checkout is wired end to end but cannot be exercised without your own Razorpay test keys.
- Invoices are generated as PDF with PDFKit; the on-screen invoice is a printable HTML view.
- Email (SMTP) sending is optional and not used by the core flows.
