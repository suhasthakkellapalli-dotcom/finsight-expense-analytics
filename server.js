const express = require("express");
const { DatabaseSync } = require("node:sqlite");
const { randomBytes, scryptSync, timingSafeEqual } = require("node:crypto");
const app = express(),
  db = new DatabaseSync(process.env.LEDGER_DB || "ledger.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt TEXT,hash BLOB); CREATE TABLE IF NOT EXISTS entries(owner TEXT,month TEXT,category TEXT,cents INTEGER); CREATE TABLE IF NOT EXISTS limits(owner TEXT,month TEXT,cents INTEGER,PRIMARY KEY(owner,month))",
);
const sessions = new Map();
const random = () => randomBytes(32).toString("hex");
app.use(express.static("public"), express.json({ limit: "4kb" }));
app.use("/api/:action", (req, res) => {
  res.set("Cache-Control", "no-store");
  const fail = (error, status = 400) => res.status(status).json({ error });
  const action = req.params.action;
  const token = req.headers.cookie?.match(/(?:^|; )fsid=([a-f0-9]+)/)?.[1];
  if (req.method !== "POST" || !req.is("application/json")) {
    if (action !== "ledger" || req.method !== "GET")
      return fail("Expected JSON POST");
  }
  const { user, password, category, amount, kind } = req.body || {};
  if (["register", "auth"].includes(action)) {
    if (
      typeof user !== "string" ||
      !/^[a-zA-Z0-9_]{3,32}$/.test(user) ||
      typeof password !== "string" ||
      password.length < 10 ||
      password.length > 128
    )
      return fail(
        "Use 3–32 letters, digits or underscores and a 10–128 character password.",
      );
    const old = db.prepare("SELECT * FROM users WHERE name=?").get(user);
    const salt = old?.salt || random(),
      hash = scryptSync(password, salt, 64);
    if (action === "register") {
      if (old) return fail("Name already taken");
      db.prepare("INSERT INTO users VALUES(?,?,?)").run(user, salt, hash);
    } else if (!old || !timingSafeEqual(hash, old.hash))
      return fail("Invalid credentials", 401);
    const key = random();
    sessions.delete(token);
    sessions.set(key, { owner: user, expires: Date.now() + 3600000 });
    return res
      .cookie("fsid", key, {
        httpOnly: true,
        sameSite: "strict",
        maxAge: 3600000,
      })
      .json({});
  }
  const session = sessions.get(token);
  if (!session || session.expires < Date.now())
    return fail("Sign in first", 401);
  if (action === "logout") {
    sessions.delete(token);
    return res.clearCookie("fsid").json({});
  }
  const owner = session.owner,
    month = req.body?.month ?? req.query.month;
  if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[012])$/.test(month))
    return fail("Choose a month");
  const rows = db
    .prepare(
      "SELECT category,cents FROM entries WHERE owner=? AND month=? ORDER BY rowid DESC",
    )
    .all(owner, month);
  if (action === "ledger")
    return res.json({
      rows,
      budget: db
        .prepare("SELECT cents FROM limits WHERE owner=? AND month=?")
        .get(owner, month)?.cents,
    });
  const add = db.prepare("INSERT INTO entries VALUES(?,?,?,?)");
  if (action === "demo" && !rows.length) {
    for (const [label, value] of [
      ["Salary", 4500000],
      ["Rent", -1200000],
      ["Food", -560000],
      ["Transit", -240000],
    ])
      add.run(owner, month, label, value);
  } else {
    if (
      typeof amount !== "string" ||
      !/^\d{1,9}(\.\d{1,2})?$/.test(amount) ||
      Number(amount) <= 0
    )
      return fail("Enter a positive amount with up to two decimal places");
    const cents = Math.round(Number(amount) * 100);
    if (action === "budget")
      db.prepare("INSERT OR REPLACE INTO limits VALUES(?,?,?)").run(
        owner,
        month,
        cents,
      );
    else if (
      action === "entry" &&
      typeof category === "string" &&
      category.trim() &&
      category.length <= 36 &&
      ["Expense", "Income"].includes(kind)
    )
      add.run(
        owner,
        month,
        category.trim(),
        kind === "Income" ? cents : -cents,
      );
    else return fail("Check transaction details");
  }
  res.json({});
});
app.use((err, req, res, next) =>
  res.status(400).json({ error: "Cannot process request" }),
);
app.listen(Number(process.env.LEDGER_PORT || 4311), "127.0.0.1");

