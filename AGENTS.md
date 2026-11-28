# ShopLedger contributor notes

## Stack and map

- Node.js with CommonJS modules and Express; browser UI is plain HTML, CSS, and JavaScript.
- `server.js` mounts the routers in `routes/`, serves `public/`, and serves printable invoices.
- `routes/` handles HTTP input and responses. `lib/` contains order, inventory, pricing, tax, coupon, ledger, invoice, and reporting logic.
- `data/db.json` is the application's JSON-file database. `lib/store.js` reads and writes it.
- The order creation path is `routes/orders.js` → `lib/inventory.js` → `lib/coupons.js` and `lib/pricing.js` → `lib/ledger.js` (for Khata) → `lib/orders.js` → `lib/store.js`.

## Working rules

1. Add or update characterization tests before changing business behavior.
2. Change only the behavior required by the ticket; keep the existing CommonJS style and avoid unrelated refactors.
3. Never run tests or experiments that write to `data/db.json`. Use in-memory fixtures or read-only copies.
4. Do not add dependencies without a clear need; use Node's built-in test runner.

## Verification

Run `npm test` from this directory. Tests must not mutate the checked-in database file.
