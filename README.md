# Prime Layer Store

A complete, production-ready eCommerce website for a modern fashion brand — built with **Node.js + Express**, a vanilla **HTML/CSS/JS** frontend, and a swappable data layer that supports **MySQL**, **Google Sheets**, or zero-setup **local JSON** storage.

---

## ✨ Features

- **Home page** — hero banner, categories (Men / Women / New Arrivals), featured products, search
- **Dedicated product pages** at clean URLs like `/product/black-shirt`, with image gallery, discount pricing, live stock status, size selection, Add to Bag, **WhatsApp ordering**, related products, and customer reviews
- **Review system** — customers submit name/rating/comment; reviews are hidden until an admin approves them
- **Admin panel** (`/admin`) — secure session-based login, full product CRUD with image upload, stock management, order management, review moderation, CSV import/export
- **Cart + checkout** — localStorage cart, guest checkout form, server-side stock validation, order stored in the database
- **Three interchangeable data backends** — MySQL, Google Sheets, or local JSON — switched with one `.env` variable, no code changes required

---

## 🧱 Tech Stack

| Layer    | Choice |
|----------|--------|
| Frontend | HTML5, CSS3, vanilla JavaScript (mobile-first, no framework/build step) |
| Backend  | Node.js + Express |
| Data     | MySQL **or** Google Sheets **or** local JSON file (`DATA_MODE` in `.env`) |
| Auth     | Session-based (express-session) + bcrypt password hashing |
| Uploads  | Multer (local disk storage under `/api/uploads`) |

---

## 📁 Folder Structure

```
prime-layer-store/
├── api/                      # Backend (Node/Express)
│   ├── server.js             # App entrypoint
│   ├── routes/                # products, reviews, orders, auth, admin
│   ├── middleware/            # auth guard, image upload (multer)
│   ├── database/
│   │   ├── schema.sql         # MySQL schema (products, users, orders, reviews, admin)
│   │   ├── adapter.js         # picks json / database / sheets backend
│   │   ├── jsonAdapter.js     # zero-setup local storage
│   │   ├── dbAdapter.js       # MySQL implementation
│   │   ├── sheetsAdapter.js   # Google Sheets implementation
│   │   └── seed.js            # creates admin user + sample products
│   ├── utils/slug.js          # auto slug generation
│   └── uploads/products/      # uploaded product images
├── public/                    # Frontend (static, served by Express)
│   ├── index.html             # Home page
│   ├── category.html          # Shop / category / search results
│   ├── product.html           # Product page shell (slug read from URL)
│   ├── cart.html / checkout.html
│   ├── 404.html
│   ├── assets/{css,js,img}/
│   └── admin/                 # Admin panel (static HTML + JS, protected by session API)
│       ├── login.html
│       ├── dashboard.html
│       ├── products.html
│       ├── orders.html
│       ├── reviews.html
│       └── assets/js/
├── docs/                      # Deployment & Google Sheets guides
├── .env.example
└── package.json
```

---

## 🚀 Quick Start (local)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Leave DATA_MODE=json for zero-setup local testing (recommended first run)

# 3. Seed an admin user + sample products
npm run seed

# 4. Start the server
npm run dev          # auto-restarts on file changes (nodemon)
# or
npm start

# 5. Open the site
# Storefront:    http://localhost:4000
# Admin login:   http://localhost:4000/admin/login.html
#   username/password come from .env (ADMIN_USERNAME / ADMIN_PASSWORD)
```

With `DATA_MODE=json` everything works immediately — no MySQL install required. Product/order/review data is stored in `api/database/data.json`. This is great for development and demos; switch to MySQL for production (see below).

---

## 🗄️ Data Modes

Set `DATA_MODE` in `.env` to one of:

### `json` (default — zero setup)
Stores everything in `api/database/data.json`. Good for local development, demos, or very small stores. Not recommended for multi-instance production hosting.

### `database` (MySQL — recommended for production)
1. Create the database and tables:
   ```bash
   mysql -u root -p < api/database/schema.sql
   ```
2. Fill in `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` in `.env`
3. Set `DATA_MODE=database`
4. Run `npm run seed` to create the admin user and sample products

Tables created: `products`, `users`, `orders`, `reviews`, `admin`.

### `sheets` (Google Sheets — for store owners who prefer spreadsheets)
Products live in a Google Sheet; stock can be updated directly from the sheet or from the admin panel (writes back to the sheet). Reviews, orders, and the admin login still use the local JSON store, since a spreadsheet is a poor fit for those. See **`docs/google-sheets-setup.md`** for the full walkthrough, including the exact column headers required.

### CSV / Excel import & export (works in every mode)
- **Export**: Admin → Products → "Export CSV" downloads all products as a `.csv` file (opens directly in Excel).
- **Import**: Admin → Products → "Import CSV" uploads a `.csv` with the same columns to bulk-create or bulk-update products (matched by `slug`).

---

## 🔐 Admin Panel Security

- All `/api/admin/*` routes are protected by `requireAdmin` middleware, which checks a server-side session (`req.session.isAdmin`), not a token the client controls.
- Passwords are hashed with bcrypt — never stored in plain text.
- Login attempts are rate-limited (10 per 15 minutes per IP) to slow brute-force attempts.
- Session cookies are `httpOnly`; `secure` is auto-enabled when `NODE_ENV=production` (requires HTTPS).
- **Change the default admin password immediately** — set `ADMIN_PASSWORD` in `.env` before running `npm run seed` in any real deployment.
- The default in-memory session store is for **local development only**. For production with more than one server process, plug in a persistent store (e.g. `connect-mysql2-session`, already listed in `package.json`) — see the comment in `api/server.js`.

---

## 🛒 Order Flow

1. Customer adds items to cart (stored in `localStorage`, no login required)
2. Checkout page collects name, phone, address, city
3. On submit, the server **re-validates stock and price** (never trusts client-sent prices) and creates the order
4. Stock is automatically decreased for each ordered item
5. Customer can optionally tap "Confirm on WhatsApp" to message the store directly
6. Admin sees the order in **Admin → Orders** and can update its status (pending → confirmed → shipped → delivered)

---

## 💬 WhatsApp Integration

Set `WHATSAPP_NUMBER` in `.env` (international format, no `+`). The same number is hard-coded as a fallback in `public/assets/js/main.js` (`WHATSAPP_NUMBER` constant) — update both if you change it, since the frontend can't read `.env` directly. Every product page includes an "Order on WhatsApp" button that pre-fills a message with the product, size, quantity and link.

---

## 🚢 Deployment

See **`docs/deployment-guide.md`** for the full walkthrough: pushing to GitHub, why this project needs real Node hosting (not GitHub Pages, which is static-only), recommended hosting options, and how to point a custom domain at it.

---

## 🎨 Design

Editorial, gallery-style fashion layout (palette: warm bone background, ink black, clay/tan accent), serif display type (Fraunces) paired with Inter for body copy. Fully responsive, mobile-first, with a sticky header, mobile drawer nav, skeleton loading states, and subtle motion on hover/scroll. See `public/assets/css/style.css` for the full design-token system (`:root` variables at the top of the file).

---

## License

MIT — use this freely as the foundation for a real store.
