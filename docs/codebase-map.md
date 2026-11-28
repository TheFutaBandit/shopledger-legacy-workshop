# Day one codebase notes

## What the app does

ShopLedger is a small shop POS and Khata ledger. Staff can browse products, place and cancel orders, record customer settlements, and view inventory, sales, and GST reports. Orders and account data are stored in `data/db.json`; invoices are rendered as printable HTML.

## Repository map

- `server.js`: Express setup, static UI, router mounting, and printable invoice route.
- `routes/`: HTTP endpoints for products, orders, customers, settlements, pricing preview, and reports.
- `lib/`: business logic for orders, inventory, pricing, coupons, GST, ledger balances, invoices, dates, persistence, and reports.
- `public/`: browser interface (`index.html`, `js/app.js`, and `css/style.css`).
- `config.js`: port, shop details, GST slabs, inventory defaults, and legacy coupon definitions.
- `data/db.json`: local JSON database and workshop fixture data.
- `docs/shopledger-architecture.svg`: request and module architecture diagram.
- `test/`: Node built-in characterization and regression tests.

## Order placement walkthrough

`POST /api/orders` resolves requested product IDs and quantities, checks sellable stock, validates a coupon, calculates subtotal/discount/tax/total with `lib/pricing.js`, and checks Khata credit when applicable. It then deducts stock, appends the order and audit entry, persists the database, and returns the order. The printable invoice route loads an order and renders figures from its saved line items.

## Known behavior and risks

### Confirmed from the code and fixture

- The order path applies HSN GST slabs, apportions coupon discounts across items, and respects coupon caps in `lib/pricing.js`.
- Before the invoice fix, `lib/invoice.js` used an 18% fallback for lines without `gstRate`, discounted percentage coupons against gross plus tax, and did not cap invoice discounts. In the supplied fixture this made #1002 show ₹183.60 GST instead of ₹45.90 and #1004 show ₹403.20 instead of ₹104.50.
- The checked-in `data/db.json` is the application's active persistence file. Route tests must not call write operations against it.
- There was no test suite; `npm test` was a placeholder that always exited with an error.

### Suspected; verify before changing

- `lib/orders.js` compares `DD/MM/YYYY` dates as strings when sorting and applying date ranges; chronology may be wrong across months and years.
- `lib/inventory.js` rejects an order when requested quantity equals sellable stock (`>=`), although the error says that amount is available.
- Settlement input is passed from the request body without numeric normalization before ledger arithmetic; inspect validation before changing it.
- `config.js` contains a static admin key and `GET /api/admin/export` accepts it as a query parameter. Confirm deployment assumptions before changing the workshop behavior.

## Ticket selected

Ticket 1: align printable invoice figures and GST breakdown with the values recorded by the order calculation. The invoice now delegates to `lib/pricing.js`, so both paths use the same slab lookup, discount apportionment, coupon cap, and rounding.
