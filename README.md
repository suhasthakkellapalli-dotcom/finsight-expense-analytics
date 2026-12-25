# FinSight · Your monthly balance

Track income, spot spending patterns and set a limit in Indian rupees.

## Try this feature

Filter the selected month by category and export visible transactions as CSV. Monthly totals always reflect the complete month. Category cells are quoted and formula-like values receive a leading apostrophe.

## Quick demonstration

Create a local account, load an example month, add Books for ₹450.25 and set an ₹18,000 limit to reveal overspending.

![Example session](preview.png)

## Run locally

Open PowerShell in this folder. Install Node 24. LEDGER_DB optionally overrides ledger.sqlite. LEDGER_PORT overrides port 4311. LEDGER_PORT overrides port 4311.

```powershell
npm ci
npm start
```

Open http://127.0.0.1:4311 and stop the process with Ctrl+C. Keep this learning application local.

## Architecture and features

Express routes requests in Node 24. SQLite stores the ledger and browser JavaScript builds category bars.

server.js resolves a session to an owner, queries that month and sends rows to the browser. The UI groups negative values by category and compares their total to the cap.

- public/index.html defines controls and labels.
- public/style.css handles responsive cards and narrow screens.
- public/app.js handles user events, results and failures.
- test.cjs drives the browser and regenerates preview.png from example data.

### Data model

users holds unique names, salts and password hashes. entries stores owner, month, category and signed integer paise. limits allows one cap per owner and month.

### API

server.js accepts JSON POST /api/register and /api/auth with user and password. Send the session cookie to GET /api/ledger?month=2026-01 for rows and budget. POST /api/entry takes month, category, kind (Income or Expense) and decimal string amount. POST /api/budget takes month and amount. POST /api/demo takes month. POST /api/logout closes the session. Invalid input returns 400 and missing sessions return 401.

### Engineering decisions

Rounding can drift when adding decimal amounts. Convert once to paise and aggregate integers.

## Tests

Install Node 24 and Microsoft Edge. Stop the app first. Use the same terminal and runtime environment as above.

```powershell
npm ci
node test.cjs
```

## Limitations and next steps

Sessions expire after an hour or restart. Entries are append-only. I would add reversals and rate limiting before deployment.

See [interview guide](INTERVIEW.md).
