import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";
test("Private local CSV workflow", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "pocketa-"));
  const port = 34219,
    base = "http://127.0.0.1:" + port,
    code = randomUUID();
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        ADMIN_SETUP_CODE: code,
        SESSION_SECRET: randomUUID(),
        DATA_DIR: dir,
        BLOB_READ_WRITE_TOKEN: "",
        VERCEL: "",
      },
    },
  );
  t.after(() => server.kill());
  for (let i = 0; i < 70; i++) {
    try {
      if ((await fetch(base)).ok) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  function client() {
    let cookie = "";
    return async (d, status = 200) => {
      const res = await fetch(base + "/api", {
        method: "POST",
        headers: {
          "X-Budget": "1",
          "Content-Type": "application/json",
          cookie,
        },
        body: JSON.stringify(d),
      });
      cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
      const json = await res.json();
      assert.equal(res.status, status, json?.error || d.action);
      return json;
    };
  }
  const admin = client(),
    user = client(),
    other = client(),
    password = "abcdefgh";
  const register = (login, code = "") => ({
    action: "register",
    login,
    name: login,
    code,
    password,
  });
  await admin(register("manager", code));
  for (const login of ["x", "My User ID @ home", "a".repeat(33)]) {
    const account = client();
    await account(register(login));
    await account({ action: "logout" });
    await account({ action: "login", login, password });
  }
  await user({ ...register("unused"), login: " " }, 400);
  await user(register("X"), 400);
  await user({ ...register("member"), password: "abcdefg" }, 400);
  let s = await user(register("member"));
  const uid = s.me.id;
  await other(register("guest"));
  await other({ action: "load", owner: uid }, 400);
  await user(
    {
      action: "category",
      revision: s.revision,
      name: "Travel",
      icon: "Transport",
    },
    400,
  );
  const period = {
    action: "period",
    revision: s.revision,
    budget: "35000",
    limit_c0: "10000",
    title: "Family",
    start: "2026-11-15",
    end: "2026-12-17",
  };
  s = await user(period);
  await user(period, 400);
  const expense = {
    action: "expense",
    revision: s.revision,
    period: s.periods[0].id,
    category: "c0",
    amount: "600.25",
    purpose: 'test, "note"\nsecond line',
  };
  await user({ ...expense, date: "2027-01-01" }, 400);
  s = await user(expense);
  assert.equal(s.expenses[0].purpose, expense.purpose);
  assert.equal(s.expenses[0].amount, 60025);
  const managed = await admin({ action: "load", owner: uid });
  assert.equal(managed.users.length, 6);
  assert.ok(!JSON.stringify(managed).includes("hash"));
  await admin({
    ...expense,
    owner: uid,
    revision: managed.revision,
    id: s.expenses[0].id,
    amount: "900",
  });
  s = await user({ action: "load" });
  assert.equal(s.expenses[0].amount, 90000);
  const categories = await admin({
    action: "category",
    owner: uid,
    revision: s.revision,
    name: "Travel",
    icon: "Transport",
  });
  assert.ok(categories.categories.some((c) => c.name === "Travel"));
  assert.ok(
    !(await readFile(path.join(dir, "accounts.csv"), "utf8")).includes(
      password,
    ),
  );
  await user({ action: "logout" });
  assert.equal(await user({ action: "load" }), null);
  assert.equal(
    (await user({ action: "login", login: "member", password })).expenses
      .length,
    1,
  );
  const guest = await other({ action: "load" });
  const changePassword = {
    action: "profile",
    login: "guest",
    name: "guest",
    current: password,
    revision: guest.revision,
  };
  await other({ ...changePassword, password: "1234567" }, 400);
  const updated = await other({ ...changePassword, password: "12345678" });
  const reset = {
    action: "profile",
    login: "guest",
    name: "guest",
    owner: guest.me.id,
    revision: updated.revision,
  };
  await admin({ ...reset, password: "short" }, 400);
  await admin({ ...reset, password: "onlytext" });
  assert.equal(await other({ action: "load" }), null);
  await other({ action: "login", login: "guest", password: "onlytext" });
  if (!process.env.UI_TEST) return;
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 1360, height: 900 },
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(base);
  const signedOut = async () => {
    await page.locator(".entry input[name=login]").waitFor();
    assert.equal(await page.locator(".shell, .hero, aside, .row").count(), 0);
  };
  await signedOut();
  await page.screenshot({ path: ".test-data-desktop.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".test-data-phone.png" });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await signedOut();
  await page.fill("[name=login]", "member");
  await page.fill("[name=password]", password);
  await page.locator("form .primary").click();
  await page.getByText("Family", { exact: true }).first().waitFor();
  await page.getByText("Add expense", { exact: true }).click();
  await page.selectOption("form [name=category]", "c0");
  await page.fill("[name=amount]", "45");
  await page.locator("form .primary").click();
  await page.locator(".stats").getByText("৳945").waitFor();
  await page.reload();
  await page.locator(".stats").getByText("৳945").waitFor();
  await page.getByLabel("Menu", { exact: true }).click();
  await page.locator("nav").getByText("Expenses").click();
  await page.locator(".row").first().click();
  await page.getByText("Void expense", { exact: true }).click();
  await page.getByText("Confirm void").click();
  await page.getByText("Voided expenses (1)").click();
  await page.locator("details .row").click();
  await page.locator("form .primary").click();
  await page.getByText("Expenses · ৳945").waitFor();
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.getByText("Sign out", { exact: true }).click();
  await page.locator("form .primary").click();
  await signedOut();
  await page.reload();
  await signedOut();
  await page.locator(".entry .link").click();
  await page.fill("[name=login]", "fresh");
  await page.fill("[name=name]", "New user");
  await page.fill("[name=password]", password);
  await page.locator("form .primary").click();
  await page.locator(".welcome .primary").click();
  await page.fill("[name=title]", "New period");
  await page.fill("[name=start]", "2026-12-01");
  await page.fill("[name=end]", "2026-12-31");
  await page.fill("[name=budget]", "35000");
  await page.fill("[name=limit_c0]", "10000");
  await page.locator("form .primary").click();
  await page.locator(".stats strong").filter({ hasText: "৳35,000" }).waitFor();
});
