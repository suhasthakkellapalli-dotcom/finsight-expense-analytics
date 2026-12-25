"use strict";
const $ = (id) => document.getElementById(id);
const show = (message) => ($("status").textContent = message);
function element(tag, text, cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}
function bind(id, fn) {
  const node = $(id);
  node.addEventListener(
    node.tagName === "FORM" ? "submit" : "click",
    async (event) => {
      event.preventDefault();
      const button = event.submitter || node;
      button.disabled = true;
      show("Working…");
      try {
        await fn();
        if ($("status").textContent === "Working…") show("");
      } catch (error) {
        show(error.message);
      } finally {
        button.disabled = false;
      }
    },
  );
}
async function api(path, data) {
  const res = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const result = await res.json();
  if (!res.ok) throw Error(result.error);
  return result;
}

$("month").value = new Date().toLocaleDateString("sv-SE").slice(0, 7);
const money = (n) =>
  (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
async function refresh() {
  const month = $("month").value;
  const { rows, budget } = await api("ledger?month=" + month);
  if (month !== $("month").value) return;
  $("login").hidden = true;
  $("desk").hidden = false;
  const groups = new Map();
  let income = 0,
    spent = 0;
  $("list").replaceChildren();
  for (const { category, cents } of rows) {
    if (cents > 0) income += cents;
    else {
      spent -= cents;
      groups.set(category, (groups.get(category) || 0) - cents);
    }
    const line = element("div", category, "item row");
    line.append(element("b", money(cents)));
    $("list").append(line);
  }
  if (!rows.length) $("list").textContent = "No transactions this month.";
  $("demo").hidden = !!rows.length;
  $("stats").replaceChildren();
  for (const [label, value] of [
    ["Balance", income - spent],
    ["Income", income],
    ["Expenses", spent],
  ]) {
    const card = element("article", "");
    card.append(element("small", label), element("strong", money(value)));
    $("stats").append(card);
  }
  $("bars").replaceChildren();
  for (const [name, value] of groups) {
    const bar = document.createElement("progress");
    bar.max = spent;
    bar.value = value;
    $("bars").append(element("div", name + " · " + money(value)), bar);
  }
  $("limit").value = budget ? budget / 100 : "";
  if (budget)
    $("bars").append(
      element(
        "b",
        spent > budget
          ? "Over budget by " + money(spent - budget)
          : money(budget - spent) + " left",
      ),
    );
}
for (const id of ["auth", "register"])
  bind(id, async () => {
    await api(id, { user: $("user").value, password: $("pw").value });
    $("auth").reset();
    await refresh();
  });
for (const id of ["entry", "budget", "demo"])
  bind(id, async () => {
    await api(id, {
      month: $("month").value,
      category: $("category").value,
      amount: $(id === "budget" ? "limit" : "amount").value,
      kind: $("kind").value,
    });
    $("entry").reset();
    await refresh();
  });
bind("logout", async () => {
  await api("logout", {});
  location.reload();
});
$("month").onchange = () => refresh().catch((e) => show(e.message));
refresh().catch((e) => {
  if (e.message !== "Sign in first") show(e.message);
});
