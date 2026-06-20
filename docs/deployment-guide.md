# Deployment Guide

This is a **Node.js application**, not a static site — it needs a server that can run `node`, because the admin panel, cart, checkout, and product API all require backend logic (sessions, file uploads, database access). That means **GitHub Pages alone cannot host the working store** (GitHub Pages only serves static files). This guide covers both pushing your code to GitHub *and* deploying it somewhere that can actually run it.

---

## 1. Push the project to GitHub

```bash
cd prime-layer-store
git init
git add .
git commit -m "Initial commit: Prime Layer Store"

# Create a new repo on github.com first, then:
git remote add origin https://github.com/<your-username>/prime-layer-store.git
git branch -M main
git push -u origin main
```

**Important:** add a `.gitignore` (already included) so you never commit:
- `.env` (your real secrets)
- `node_modules/`
- `api/database/data.json` (local dev data)
- `api/uploads/products/*` (uploaded images, unless you want to version them)

---

## 2. Where to deploy the backend

Pick any host that runs Node.js. Good free/cheap options:

| Host | Notes |
|------|-------|
| **Render** | Free web service tier, auto-deploys from GitHub, easy MySQL add-on or use PlanetScale/Railway for DB |
| **Railway** | One-click Node + MySQL, generous free tier |
| **Fly.io** | Good for small full-stack apps, free allowance |
| **A VPS (DigitalOcean, Hetzner, etc.)** | Full control; run with `pm2` or a `systemd` service behind Nginx |

General steps for any of them:
1. Connect your GitHub repo.
2. Set the **build command**: `npm install`
3. Set the **start command**: `npm start`
4. Add environment variables from `.env.example` in the host's dashboard (never upload your real `.env` file).
5. If using MySQL, provision a database (the host's add-on, or PlanetScale/Railway/RDS) and set `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, then run `schema.sql` against it once (most hosts give you a console or you can run it locally pointed at the remote DB).
6. After first deploy, run the seed script once (`npm run seed`) via the host's shell/console, or temporarily call it from a one-off script, to create your admin account.

---

## 3. Optional: GitHub Pages for a "coming soon" / marketing page only

If you specifically want something live on GitHub Pages (e.g. while your backend host spins up), you can publish a **static teaser page** there — it just can't run the cart/checkout/admin logic. To do this:

1. In repo settings → Pages → set source to a `gh-pages` branch or `/docs` folder.
2. Put a simple static `index.html` (hero + "Shop is launching soon, full site at: https://your-backend-host-url") in that folder.
3. Point your real domain's main traffic at your Node host (step 2 above) instead, once it's live.

This is optional — most stores just use a single Node host for everything (step 2), which is simpler and is what's recommended here.

---

## 4. Custom domain

Once deployed to your Node host:
1. In your host's dashboard, add your custom domain (e.g. `primelayerstore.com`).
2. At your domain registrar, add the CNAME/A record the host gives you.
3. Enable HTTPS (most hosts do this automatically via Let's Encrypt).
4. Set `NODE_ENV=production` and `APP_URL=https://primelayerstore.com` in your environment variables — this also enables secure (`HTTPS`-only) session cookies.

---

## 5. Production checklist

- [ ] Changed `ADMIN_USERNAME` / `ADMIN_PASSWORD` from the defaults
- [ ] Set a long random `SESSION_SECRET`
- [ ] Set `DATA_MODE=database` and ran `schema.sql` against a real MySQL instance
- [ ] Swapped the default in-memory session store for a persistent one if running more than one server instance (see comment in `api/server.js`)
- [ ] Set `NODE_ENV=production`
- [ ] Confirmed `WHATSAPP_NUMBER` is correct in both `.env` and `public/assets/js/main.js`
- [ ] Uploaded product images load correctly behind your host's file storage (note: some hosts wipe local disk on redeploy — consider an object storage bucket like S3/Cloudflare R2 for `api/uploads` if so)
- [ ] Tested placing a real order end-to-end and confirming stock decreases
