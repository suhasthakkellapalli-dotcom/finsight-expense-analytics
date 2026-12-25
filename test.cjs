const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
(async () => {
  const child = spawn(...["node", ["server.js"]], {
    stdio: "inherit",
    env: { ...process.env, ...{ LEDGER_PORT: "14311", LEDGER_DB: ":memory:" } },
  });
  let browser;
  try {
    browser = await chromium.launch({ channel: "msedge" });
    const p = await browser.newPage();
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    const url = "http://127.0.0.1:14311";
    for (let i = 0; i < 60; i++) {
      if (child.exitCode !== null) throw Error("Server stopped");
      try {
        await p.goto(url);
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    const click = (id) => p.click("#" + id),
      fill = (id, v) => p.fill("#" + id, v),
      see = (t) => p.getByText(t, { exact: false }).first().waitFor();
    assert.equal((await p.request.get(url + "/api/ledger")).status(), 401);
    async function login(name, id) {
      await fill("user", name);
      await fill("pw", "test-only-123");
      await click(id);
    }
    await login("Student", "register");
    await click("demo");
    await see("Salary");
    await fill("category", "Books");
    await fill("amount", "450.25");
    await click("entry button");
    await see("Books");
    await fill("limit", "18000");
    await click("budget button");
    await see("Over budget");
    await fill("search", "books");
    assert.equal(await p.locator("#list .item").count(), 1);
    const [csv] = await Promise.all([
      p.waitForEvent("download"),
      click("export"),
    ]);
    assert.equal(
      require("fs").readFileSync(await csv.path(), "utf8"),
      'Category,Amount INR\r\n"Books",-450.25',
    );
    await fill("search", "zzz");
    await see("No matching categories");
    await fill("search", "");
    await p.screenshot({ path: "preview.png", fullPage: true });
    assert.equal(
      (
        await p.request.post(url + "/api/entry", {
          data: { month: "2026-01", amount: "-3" },
        })
      ).status(),
      400,
    );
    await click("logout");
    await login("Other", "register");
    await see("No transactions");
    await click("logout");
    await login("Student", "auth button");
    await see("Books");
    await p.setViewportSize({ width: 390, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(child.exitCode, null);
    assert.deepEqual(errors, []);
    console.log("PASS FinSight");
  } finally {
    child.kill();
    await browser?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

