# Google Sheets Mode — Setup Guide

Use this if you'd rather manage your product catalog in a spreadsheet than an admin form. In this mode, `products` are read from and written to a Google Sheet; reviews, orders, and admin login still use the local JSON store.

## 1. Create the sheet

Create a new Google Sheet with **exactly these column headers in row 1**, in this order:

| id | name | slug | description | price | discount_price | stock | category | sizes | images | is_visible | is_featured |
|----|------|------|--------------|-------|------------------|-------|----------|-------|--------|------------|-------------|

Notes:
- `images` — comma-separated URLs or paths, e.g. `https://example.com/a.jpg,https://example.com/b.jpg`
- `sizes` — comma-separated, e.g. `S,M,L,XL`
- `category` — one of `men`, `women`, `new-arrivals` (or any custom value you also add to the frontend filters)
- `is_visible` / `is_featured` — `1` or `0`
- Leave `id` blank for new rows you add manually; the admin panel will assign one when it creates rows through the API. If you're adding rows directly in the sheet, give each a unique number.

## 2. Create a Google Cloud service account

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → create or select a project.
2. Enable the **Google Sheets API** for that project.
3. Go to **IAM & Admin → Service Accounts → Create Service Account**.
4. Give it any name (e.g. `prime-layer-sheets`), no special roles needed.
5. Open the new service account → **Keys → Add Key → Create new key → JSON**. Download the file.
6. From the downloaded JSON, copy:
   - `client_email` → this is your `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `private_key` → this is your `GOOGLE_PRIVATE_KEY` (keep the `\n` characters as-is)

## 3. Share the sheet with the service account

Open your Google Sheet → **Share** → paste the service account's email address (the `client_email` from above) → give it **Editor** access.

## 4. Configure `.env`

```
DATA_MODE=sheets
GOOGLE_SHEET_ID=          # the long ID in the sheet's URL, between /d/ and /edit
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nXXXX...\n-----END PRIVATE KEY-----\n"
```

Keep the quotes around `GOOGLE_PRIVATE_KEY` and the literal `\n` sequences — the app converts them back to real newlines automatically.

## 5. Restart the server

```bash
npm start
```

Products will now load from the sheet. Adding a product through the admin panel appends a row; editing/deleting updates or removes that row; updating stock from an order writes the new stock value back to the sheet.

## CSV import/export still works in this mode too

The CSV import/export buttons in Admin → Products read/write through the same adapter, so they work identically whether you're in `database`, `sheets`, or `json` mode — useful for bulk-editing your sheet's contents offline in Excel and re-importing.
