# Learning FinSight

## First walkthrough

1. Create a local account, load an example month, add Books for ₹450.25 and set an ₹18,000 limit to reveal overspending.
2. Open public/app.js and trace the handler. server.js resolves a session to an owner, queries that month and sends rows to the browser. The UI groups negative values by category and compares their total to the cap.
3. Follow the data. users holds unique names, salts and password hashes. entries stores owner, month, category and signed integer paise. limits allows one cap per owner and month.
4. Read test.cjs and change a sample input. Predict the result before running it.

## One-minute pitch

I built FinSight to help users track income, spot spending patterns and set a limit in Indian rupees. Express routes requests in Node 24. SQLite stores the ledger and browser JavaScript builds category bars. server.js resolves a session to an owner, queries that month and sends rows to the browser. The UI groups negative values by category and compares their total to the cap. Rounding can drift when adding decimal amounts. Convert once to paise and aggregate integers. For a quick demo, here is what I would do. Create a local account, load an example month, add Books for ₹450.25 and set an ₹18,000 limit to reveal overspending. I used browser automation to check the main workflow and a narrow screen. Sessions expire after an hour or restart. Entries are append-only. I would add reversals and rate limiting before deployment.

## Interview practice

### 1. What problem does it solve?

Track income, spot spending patterns and set a limit in Indian rupees.

### 2. Who would use it?

Create a local account, load an example month, add Books for ₹450.25 and set an ₹18,000 limit to reveal overspending.

### 3. What technologies did you choose?

Express routes requests in Node 24. SQLite stores the ledger and browser JavaScript builds category bars.

### 4. Where do you start reading?

Start with public/index.html and locate the control for the demo. Find its event handler in public/app.js.

### 5. How does data move?

server.js resolves a session to an owner, queries that month and sends rows to the browser. The UI groups negative values by category and compares their total to the cap.

### 6. What gets stored?

users holds unique names, salts and password hashes. entries stores owner, month, category and signed integer paise. limits allows one cap per owner and month.

### 7. How does the UI communicate?

server.js accepts JSON POST /api/register and /api/auth with user and password. Send the session cookie to GET /api/ledger?month=2026-01 for rows and budget. POST /api/entry takes month, category, kind (Income or Expense) and decimal string amount. POST /api/budget takes month and amount. POST /api/demo takes month. POST /api/logout closes the session. Invalid input returns 400 and missing sessions return 401.

### 8. What was a tricky part?

Rounding can drift when adding decimal amounts. Convert once to paise and aggregate integers.

### 9. How are passwords checked?

scrypt derives a hash with the stored random salt. The server compares equal-length buffers using timingSafeEqual.

### 10. How do you prevent cross-account reads?

Every ledger query takes the owner from the session. The test signs in as a second user and checks the empty state.

### 11. Why bind SQL parameters?

Category text stays data even if it contains SQL punctuation.

### 12. How would you reproduce the demo?

Create a local account, load an example month, add Books for ₹450.25 and set an ₹18,000 limit to reveal overspending.

### 13. How do you test the interface?

Run node test.cjs. Playwright starts the app, drives Edge, checks for uncaught page errors and checks horizontal overflow at 390 pixels.

### 14. What is a limitation?

Sessions expire after an hour or restart. Entries are append-only.

### 15. What would you build next?

I would add reversals and rate limiting before deployment.


## Release walkthrough

Filter the selected month by category and export visible transactions as CSV. Monthly totals always reflect the complete month. Category cells are quoted and formula-like values receive a leading apostrophe.
