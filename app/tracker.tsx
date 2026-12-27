"use client";
import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  Shapes,
  ChartNoAxesColumn,
  Users,
  Settings,
  LogOut,
  Plus,
  CalendarDays,
  ChevronDown,
  ArrowRight,
  House,
  ShoppingBasket,
  CarFront,
  ShoppingBag,
  Zap,
  HeartPulse,
  Baby,
  PiggyBank,
  PawPrint,
  Popcorn,
  Package,
  Menu,
  X,
  Pencil,
  Copy,
  Download,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
  Ellipsis,
  Check,
  UserRound,
  WalletCards,
} from "lucide-react";
import {
  type State,
  type Period,
  type Expense,
  type Category,
  type Input,
  MIN_PASSWORD_LENGTH,
  icons,
} from "../lib/model";
const nav = [
  ["Overview", LayoutDashboard],
  ["Budgets", Wallet],
  ["Expenses", ArrowLeftRight],
  ["Categories", Shapes],
  ["Reports", ChartNoAxesColumn],
  ["Users", Users],
] as const;
const glyphs = [
  House,
  ShoppingBasket,
  CarFront,
  ShoppingBag,
  Zap,
  HeartPulse,
  Baby,
  PiggyBank,
  PawPrint,
  Popcorn,
  Package,
];
const colors = [
  "#149b79",
  "#efa439",
  "#7081e7",
  "#e98187",
  "#48aec8",
  "#ae81ce",
  "#de7746",
  "#59985c",
  "#b68966",
  "#7475c2",
  "#85959b",
];
const color = (c: Category) => colors[icons.indexOf(c.icon)];
function Badge({ c }: { c: Category }) {
  const Icon = glyphs[icons.indexOf(c.icon)];
  return (
    <i
      className="badge"
      style={{ background: color(c) + "19", color: color(c) }}
    >
      <Icon size={19} />
    </i>
  );
}
const fmt = (n: number) =>
  (n < 0 ? "−" : "") +
  "৳" +
  (Math.abs(n) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
const day = (s: string) =>
  s
    ? new Date(s + "T12:00:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Undated";
const range = (p: Period) => day(p.start) + " – " + day(p.end);
const sum = (es: Expense[]) => es.reduce((n, e) => n + e.amount, 0);
function Amount({
  name,
  value,
  required = false,
}: {
  name: string;
  value?: number;
  required?: boolean;
}) {
  return (
    <input
      name={name}
      required={required}
      type="number"
      inputMode="decimal"
      step="0.01"
      min={required ? "0.01" : "0"}
      placeholder="0.00"
      defaultValue={value ? value / 100 : ""}
    />
  );
}
function download(rows: (string | number)[][], file: string) {
  const csv = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" : "") +
            String(v).replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = file + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
async function request(d: Input): Promise<State | null> {
  const res = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Budget": "1" },
    body: JSON.stringify(d),
  });
  const value = await res.json();
  if (res.status === 401) return null;
  if (!res.ok) throw Error(value.error);
  return value;
}
function current(s: State) {
  const now = new Date(),
    today = new Date(+now - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  return (
    (s.periods.find((p) => p.start <= today && p.end >= today) || s.periods[0])
      ?.id || ""
  );
}

function AccountFields({
  modal,
  owner,
  other = false,
  admin = false,
}: {
  modal: string;
  owner?: State["owner"];
  other?: boolean;
  admin?: boolean;
}) {
  const auth = !owner;
  return (
    <>
      {modal !== "login" && (
        <label>
          Name
          <input
            required
            name="name"
            maxLength={80}
            defaultValue={auth ? "" : owner?.name}
          />
        </label>
      )}
      <label>
        User ID
        <input
          required
          name="login"
          autoComplete="username"
          defaultValue={auth ? "" : owner?.login}
        />
      </label>
      {modal !== "login" && (
        <div className="pair">
          <label>
            Email
            <input
              type="email"
              name="email"
              defaultValue={auth ? "" : owner?.email}
            />
          </label>
          <label>
            Phone
            <input
              type="tel"
              name="phone"
              defaultValue={auth ? "" : owner?.phone}
            />
          </label>
        </div>
      )}
      {!auth && !other && (
        <label>
          Current password
          <input
            required
            type="password"
            autoComplete="current-password"
            name="current"
          />
        </label>
      )}
      <label>
        {auth ? "Password" : "New password (optional)"}
        <input
          type="password"
          name="password"
          autoComplete={modal === "login" ? "current-password" : "new-password"}
          placeholder={
            modal === "login"
              ? ""
              : `At least ${MIN_PASSWORD_LENGTH} characters`
          }
          required={auth}
          minLength={modal === "login" ? 1 : MIN_PASSWORD_LENGTH}
          maxLength={128}
        />
      </label>
      {modal === "register" && (
        <details>
          <summary>First administrator setup</summary>
          <label>
            Setup code
            <input type="password" autoComplete="off" name="code" />
          </label>
        </details>
      )}
      {modal === "register" && (
        <small>
          Administrators can view and edit your profile, budgets and expenses.
        </small>
      )}
      {!auth && other && admin && (
        <label className="inline">
          <input type="checkbox" name="admin" defaultChecked={owner?.admin} />
          Administrator access
        </label>
      )}
    </>
  );
}

export default function Tracker() {
  const [session, setSession] = useState<State | null | undefined>(undefined);
  const [modal, open] = useState("login");
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  useEffect(() => {
    let active = true;
    request({ action: "load" })
      .then((data) => {
        if (active) setSession(data);
      })
      .catch((e) => {
        if (active) {
          fail(e.message);
          setSession(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "pocketa-session") location.reload();
    };
    const onPage = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPage);
    };
  }, []);
  function update(data: State | null) {
    setSession(data);
    open("login");
    fail("");
    try {
      localStorage.setItem("pocketa-session", String(Date.now()));
    } catch {}
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    fail("");
    try {
      update(
        await request({
          ...(Object.fromEntries(new FormData(e.currentTarget)) as Input),
          action: modal,
        }),
      );
    } catch (err) {
      fail((err as Error).message);
    } finally {
      wait(false);
    }
  }
  if (session)
    return <Workspace initial={session} signOut={() => update(null)} />;
  const login = modal === "login";
  return (
    <div className="entry">
      <section>
        <div className="brand">
          <i>
            <WalletCards size={23} />
          </i>
          Pocketa
        </div>
        {session === undefined ? (
          <p>Checking session…</p>
        ) : (
          <>
            <h1>{login ? "Sign in" : "Create account"}</h1>
            <form key={modal} onSubmit={submit}>
              <AccountFields modal={modal} />
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              <button className="primary" disabled={busy}>
                {busy ? "Please wait…" : login ? "Sign in" : "Create account"}
              </button>
              <button
                type="button"
                className="link"
                disabled={busy}
                onClick={() => {
                  fail("");
                  open(login ? "register" : "login");
                }}
              >
                {login ? "Create account" : "Already registered? Sign in"}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
function Workspace({
  initial,
  signOut,
}: {
  initial: State;
  signOut: () => void;
}) {
  const [s, set] = useState(initial),
    [page, go] = useState("Overview"),
    [pid, select] = useState(() => current(initial)),
    [modal, open] = useState(""),
    [id, edit] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [menu, toggle] = useState(false),
    [query, search] = useState(""),
    [filter, filterBy] = useState(""),
    [from, start] = useState(""),
    [to, end] = useState(""),
    [notice, tell] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const admin = s.me.admin,
    other = s.me.id !== s.owner.id;
  const p = s.periods.find((v) => v.id === pid) || s.periods[0];
  const all = s.expenses.filter((e) => !e.voided && e.period === p?.id);
  const voided = s.expenses.filter((e) => e.voided && e.period === p?.id);
  const total = sum(all),
    budget = p?.budget || 0,
    left = budget - total,
    pct = budget ? Math.round((total / budget) * 100) : 0;
  const cat = (id: string) => s.categories.find((c) => c.id === id)!;
  const rows = s.categories
    .map((c) => ({
      c,
      limit: p?.limits[c.id] || 0,
      spent: sum(all.filter((e) => e.category === c.id)),
    }))
    .filter((r) => r.spent || r.limit)
    .sort((a, b) => b.spent - a.spent || b.limit - a.limit);
  const allocated = rows.reduce((n, r) => n + r.limit, 0);
  const filtered = all.filter(
    (e) =>
      (!filter || e.category === filter) &&
      (!from || e.date >= from) &&
      (!to || (!!e.date && e.date <= to)) &&
      [e.purpose, cat(e.category).name]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const period = s.periods.find((v) => v.id === id),
    expense = s.expenses.find((v) => v.id === id),
    category = cat(id);
  const overview = page === "Overview",
    reports = page === "Reports";
  function show(name: string, key = "") {
    toggle(false);
    edit(key);
    fail("");
    open(name);
  }
  function navigate(name: string, c = "") {
    go(name);
    toggle(false);
    search("");
    filterBy(c);
    start("");
    end("");
    window.scrollTo(0, 0);
  }
  function replace(data: State | null) {
    if (!data) return signOut();
    const next = data;
    set(next);
    select(current(next));
    navigate("Overview");
  }

  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => tell(""), 2800);
      return () => clearTimeout(t);
    }
  }, [notice]);
  async function switchTo(owner: string) {
    wait(true);
    fail("");
    try {
      replace(await request({ action: "load", owner }));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function save(form: FormEvent<HTMLFormElement>) {
    form.preventDefault();
    if (busy) return;
    const d: Input = {
      ...(Object.fromEntries(new FormData(form.currentTarget)) as Input),
      action: modal === "copy" ? "period" : modal,
      id: modal === "copy" ? "" : id,
      revision: s.revision,
      owner: s.owner.id,
    };
    wait(true);
    fail("");
    try {
      const next = await request(d);
      if (!next) return signOut();
      else {
        set(next);
        if (d.action === "period")
          select(d.id || next.periods.find((v) => v.start === d.start)!.id);
        if (d.action === "expense") select(d.period);
      }
      show("");
      tell("Changes saved");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const add = (what: string) => (
    <button className="primary" onClick={() => show(what)}>
      <Plus size={18} />
      {
        {
          expense: "Add expense",
          period: "New budget",
          category: "Add category",
        }[what]
      }
    </button>
  );
  const account = () => show("profile");
  const expenseList = (es: Expense[]) => (
    <>
      {es.map((e) => (
        <button
          key={e.id}
          className="row"
          onClick={() => show("expense", e.id)}
        >
          <Badge c={cat(e.category)} />
          <span className="grow">
            {e.purpose || cat(e.category).name}
            <small>
              {cat(e.category).name} · {day(e.date)}
            </small>
          </span>
          <strong>{fmt(e.amount)}</strong>
          <ChevronRight size={16} />
        </button>
      ))}
      {!es.length && <p className="empty">No expenses to show.</p>}
    </>
  );
  const breakdown = rows.filter((r) => r.spent);
  const pieces =
    breakdown.length > 5
      ? [
          ...breakdown.slice(0, 4),
          {
            c: {
              id: "rest",
              name: "Remaining categories",
              icon: "Other",
              archived: false,
            },
            spent: breakdown.slice(4).reduce((n, r) => n + r.spent, 0),
          },
        ]
      : breakdown;
  let offset = 0;
  const title = (
    {
      login: "Sign in",
      register: "Create account",
      profile: "Edit profile",
      logout: "Sign out?",
      period: period ? "Edit budget" : "New budget",
      copy: "Copy budget",
      expense: expense?.voided
        ? "Restore expense"
        : expense
          ? "Edit expense"
          : "Add expense",
      category: category ? "Edit category" : "New category",
      void: "Void this expense?",
    } as Input
  )[modal];
  return (
    <div className="shell">
      {menu && (
        <button
          aria-label="Close navigation"
          className="shade"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={menu ? "open" : ""}>
        <div className="brand">
          <i>
            <WalletCards size={23} />
          </i>
          Pocketa
        </div>
        <nav>
          {nav.map(
            ([label, Icon]) =>
              (label !== "Users" || admin) && (
                <button
                  key={label}
                  className={page === label ? "active" : ""}
                  onClick={() => navigate(label)}
                >
                  <Icon size={20} />
                  {label}
                </button>
              ),
          )}
        </nav>
        <div className="bottom">
          <button
            onClick={() => {
              if (other) switchTo(s.me.id);
              else account();
            }}
          >
            <Settings size={19} />
            {other ? "My workspace" : "Settings"}
          </button>
          <button onClick={() => show("logout")}>
            <LogOut size={19} />
            Sign out
          </button>
          <button className="person" onClick={account}>
            <i>{s.owner.name.slice(0, 1).toUpperCase()}</i>
            <span className="grow">
              {s.owner.name}
              <small>
                {s.owner.admin ? "Administrator" : "Personal account"}
              </small>
            </span>
            <Ellipsis size={18} />
          </button>
        </div>
      </aside>
      <main>
        <div className="mobile">
          <button aria-label="Menu" onClick={() => toggle(true)}>
            <Menu />
          </button>
          <b>Pocketa</b>
          <button onClick={account}>
            <UserRound size={20} />
          </button>
        </div>
        {other && (
          <div className="alert">
            <span className="grow">
              Managing {s.owner.name} (@{s.owner.login})
            </span>
            <button onClick={account}>Edit profile</button>
            <button onClick={() => switchTo(s.me.id)}>
              Return to my account
            </button>
          </div>
        )}
        <header>
          <div>
            <h1>{page}</h1>
            <p>
              {overview
                ? "A snapshot of your budget and spending."
                : (
                    {
                      Budgets: "Plan your spending for each period.",
                      Expenses: "Review and update your spending.",
                      Reports: "Compare your spending against your plan.",
                      Categories: "Shared across all accounts.",
                      Users:
                        "Select a user to manage their profile and finances.",
                    } as Input
                  )[page]}
            </p>
          </div>
          <div className="tools">
            {p && (overview || reports || page === "Expenses") && (
              <label className="picker">
                <CalendarDays size={17} />
                <span>{p.title}</span>
                <ChevronDown size={15} />
                <select
                  aria-label="Budget period"
                  value={p.id}
                  onChange={(e) => {
                    select(e.target.value);
                    navigate(page);
                  }}
                >
                  {s.periods.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title} · {range(v)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {page === "Categories"
              ? admin && add("category")
              : page === "Users"
                ? null
                : page === "Budgets" || !p
                  ? add("period")
                  : !reports && add("expense")}
          </div>
        </header>
        {error && !modal && <p className="error">{error}</p>}
        {!p && !["Users", "Categories"].includes(page) && (
          <section className="welcome">
            <Wallet size={36} />
            <h2>Plan your first budget</h2>
            <p>
              Choose your dates, set a total and divide it across categories.
            </p>
            {add("period")}
          </section>
        )}
        {p && (overview || reports) && (
          <>
            <article className="hero">
              <svg
                className="waves"
                viewBox="0 0 720 240"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {Array.from({ length: 34 }, (_, i) => (
                  <path
                    key={i}
                    d={`M 0 ${260 + i * 3} C 250 ${230 - i * 8} 370 ${430 - i * 4} 550 ${135 - i * 4} S 790 ${65 + i * 3} 830 20`}
                    fill="none"
                    stroke="currentColor"
                  />
                ))}
              </svg>
              <div className="stats">
                <div>
                  <span>
                    <Wallet size={18} />
                    Available balance
                  </span>
                  <strong>{fmt(left)}</strong>
                </div>
                <div>
                  <span>
                    <ArrowDownLeft size={17} />
                    Total budget
                  </span>
                  <b>{fmt(budget)}</b>
                </div>
                <div>
                  <span>
                    <ArrowUpRight size={17} />
                    Total spent
                  </span>
                  <b>{fmt(total)}</b>
                </div>
              </div>
              <div className="track">
                <i
                  style={{
                    width: Math.min(pct, 100) + "%",
                    background: left < 0 ? "#ffab9b" : "",
                  }}
                />
              </div>
              <div className="between">
                <span>{pct}% spent</span>
                <span>{range(p)}</span>
              </div>
            </article>
            {reports && (
              <section className="summary">
                <span>
                  Allocated <b>{fmt(allocated)}</b>
                </span>
                <span>
                  Unallocated <b>{fmt(budget - allocated)}</b>
                </span>
                <span>
                  Expenses <b>{all.length}</b>
                </span>
                <button
                  className="link"
                  onClick={() =>
                    download(
                      [
                        ["Category", "Budget (BDT)", "Spent", "Remaining"],
                        ...rows.map((r) => [
                          r.c.name,
                          r.limit / 100,
                          r.spent / 100,
                          (r.limit - r.spent) / 100,
                        ]),
                        ["Overall", budget / 100, total / 100, left / 100],
                      ],
                      "summary",
                    )
                  }
                >
                  <Download size={16} />
                  Summary CSV
                </button>
              </section>
            )}
            <div className="grid">
              <section>
                <div className="between">
                  <h2>Category budgets</h2>
                  {overview ? (
                    <button
                      className="link"
                      onClick={() => navigate("Reports")}
                    >
                      View all <ArrowRight size={15} />
                    </button>
                  ) : (
                    <button
                      className="link"
                      onClick={() => show("period", p.id)}
                    >
                      Edit budget
                    </button>
                  )}
                </div>
                {rows
                  .slice(0, overview ? 5 : undefined)
                  .map(({ c, spent, limit }) => (
                    <button
                      className="budgetLine"
                      key={c.id}
                      onClick={() => navigate("Expenses", c.id)}
                    >
                      <Badge c={c} />
                      <div className="grow">
                        <div className="between">
                          <b>{c.name}</b>
                          <span>
                            <strong>{fmt(spent)}</strong> / {fmt(limit)}
                          </span>
                        </div>
                        <div className="track">
                          <i
                            style={{
                              width:
                                Math.min(100, (spent / (limit || 1)) * 100) +
                                "%",
                              background: color(c),
                            }}
                          />
                        </div>
                        {(reports || spent > limit) && (
                          <small className={spent > limit ? "danger" : ""}>
                            {fmt(Math.abs(limit - spent))}{" "}
                            {spent > limit ? "over budget" : "left"}
                          </small>
                        )}
                      </div>
                    </button>
                  ))}
                {!rows.length && (
                  <button className="link" onClick={() => show("period", p.id)}>
                    Set category limits
                  </button>
                )}
              </section>
              <section>
                <h2>Spending breakdown</h2>
                <div className="ring">
                  <svg viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="#edf1f0"
                      strokeWidth="15"
                    />
                    {pieces.map(({ c, spent }) => {
                      const length = (100 * spent) / total,
                        at = offset;
                      offset += length;
                      return (
                        <circle
                          key={c.id}
                          cx="60"
                          cy="60"
                          r="50"
                          pathLength={100}
                          fill="none"
                          stroke={color(c)}
                          strokeWidth="15"
                          strokeDasharray={
                            Math.max(
                              0.04,
                              length -
                                (pieces.length > 1
                                  ? Math.min(0.65, length * 0.15)
                                  : 0),
                            ) + " 100"
                          }
                          strokeDashoffset={-at}
                        />
                      );
                    })}
                  </svg>
                  <div>
                    <small>Total spent</small>
                    <b>{fmt(total)}</b>
                  </div>
                </div>
                {pieces.map(({ c, spent }) => (
                  <div className="legend" key={c.id}>
                    <i style={{ background: color(c) }} />
                    <span className="grow">{c.name}</span>
                    <b>{((spent / total) * 100).toFixed(1)}%</b>
                  </div>
                ))}
                {!total && (
                  <p className="empty">Add an expense to see your breakdown.</p>
                )}
              </section>
            </div>
          </>
        )}

        {p && (overview || reports || page === "Expenses") && (
          <section>
            <div className="between">
              <h2>
                {overview
                  ? "Recent expenses"
                  : "Expenses · " + fmt(sum(filtered))}
              </h2>
              {overview ? (
                <button className="link" onClick={() => navigate("Expenses")}>
                  View all <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  className="link"
                  onClick={() =>
                    download(
                      [
                        ["Date", "Category", "Purpose", "Amount (BDT)"],
                        ...filtered.map((e) => [
                          e.date,
                          cat(e.category).name,
                          e.purpose,
                          e.amount / 100,
                        ]),
                      ],
                      "expenses",
                    )
                  }
                >
                  <Download size={16} />
                  Export CSV
                </button>
              )}
            </div>
            {!overview && (
              <div className="filters">
                <input
                  placeholder="Search expenses"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  aria-label="Filter category"
                  value={filter}
                  onChange={(e) => filterBy(e.target.value)}
                >
                  <option value="">All categories</option>
                  {s.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <label>
                  From
                  <input
                    type="date"
                    value={from}
                    onChange={(e) => start(e.target.value)}
                  />
                </label>
                <label>
                  To
                  <input
                    type="date"
                    value={to}
                    onChange={(e) => end(e.target.value)}
                  />
                </label>
                <button className="link" onClick={() => navigate(page)}>
                  Reset
                </button>
              </div>
            )}
            {expenseList(overview ? all.slice(0, 5) : filtered)}
            {page === "Expenses" && voided.length > 0 && (
              <details>
                <summary>Voided expenses ({voided.length})</summary>
                {expenseList(voided)}
              </details>
            )}
          </section>
        )}
        {page === "Budgets" && p && (
          <section>
            {s.periods.map((v) => (
              <div className="row" key={v.id}>
                <button
                  className="grow"
                  onClick={() => {
                    select(v.id);
                    navigate("Overview");
                  }}
                >
                  <span>
                    {v.title}
                    <small>{range(v)}</small>
                    <small>{fmt(v.budget)} budget</small>
                  </span>
                </button>
                <button
                  aria-label="Copy budget"
                  onClick={() => show("copy", v.id)}
                >
                  <Copy size={17} />
                </button>
                <button
                  aria-label="Edit budget"
                  onClick={() => show("period", v.id)}
                >
                  <Pencil size={17} />
                </button>
              </div>
            ))}
          </section>
        )}
        {page === "Categories" && (
          <section>
            {s.categories.map((c) => (
              <div className="row" key={c.id}>
                <Badge c={c} />
                <span className="grow">
                  {c.name}
                  {c.archived && " (archived)"}
                </span>
                {admin && (
                  <button
                    aria-label={"Edit " + c.name}
                    onClick={() => show("category", c.id)}
                  >
                    <Pencil size={17} />
                  </button>
                )}
              </div>
            ))}
          </section>
        )}
        {page === "Users" && admin && (
          <section>
            {s.users.map((u) => (
              <button
                disabled={busy}
                className="row"
                key={u.id}
                onClick={() => switchTo(u.id)}
              >
                <UserRound size={20} />
                <span className="grow">
                  {u.name}
                  <small>
                    @{u.login} · {u.admin ? "Admin" : "User"}
                  </small>
                </span>
                Manage <ChevronRight size={16} />
              </button>
            ))}
          </section>
        )}
      </main>
      <dialog ref={dialog} onCancel={() => show("")} aria-label={title}>
        <div className="between">
          <h2>{title}</h2>
          <button aria-label="Close" type="button" onClick={() => show("")}>
            <X size={20} />
          </button>
        </div>
        <form key={modal + id} onSubmit={save}>
          {modal === "profile" && (
            <AccountFields
              modal={modal}
              owner={s.owner}
              other={other}
              admin={admin}
            />
          )}
          {modal === "category" && (
            <>
              <label>
                Category name
                <input
                  name="name"
                  required
                  maxLength={40}
                  defaultValue={category?.name}
                />
              </label>
              <label>
                Icon
                <select name="icon" defaultValue={category?.icon}>
                  {icons.map((i) => (
                    <option key={i}>{i}</option>
                  ))}
                </select>
              </label>
              <label className="inline">
                <input
                  type="checkbox"
                  name="archived"
                  defaultChecked={category?.archived}
                />
                Archive category
              </label>
            </>
          )}
          {(modal === "period" || modal === "copy") && (
            <>
              <label>
                Title
                <input
                  required
                  name="title"
                  maxLength={80}
                  defaultValue={modal === "copy" ? "" : period?.title}
                  placeholder="November budget"
                />
              </label>
              <div className="pair">
                <label>
                  Start date
                  <input
                    required
                    name="start"
                    type="date"
                    defaultValue={modal === "copy" ? "" : period?.start}
                  />
                </label>
                <label>
                  End date
                  <input
                    required
                    name="end"
                    type="date"
                    defaultValue={modal === "copy" ? "" : period?.end}
                  />
                </label>
              </div>
              <label>
                Total budget (৳)
                <Amount name="budget" required value={period?.budget} />
              </label>
              <details open>
                <summary>Category limits (optional)</summary>
                {s.categories
                  .filter((c) => !c.archived || period?.limits[c.id])
                  .map((c) => (
                    <label key={c.id} className="inline">
                      <span className="grow">{c.name}</span>
                      <Amount
                        name={"limit_" + c.id}
                        value={period?.limits[c.id]}
                      />
                    </label>
                  ))}
              </details>
            </>
          )}
          {modal === "expense" && (
            <>
              <label>
                Budget period
                <select name="period" defaultValue={expense?.period || p?.id}>
                  {s.periods.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title} · {range(v)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Category
                <select
                  name="category"
                  required
                  defaultValue={expense?.category || filter || ""}
                >
                  <option value="">Select category</option>
                  {s.categories
                    .filter((c) => !c.archived || expense?.category === c.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Amount (৳)
                <Amount name="amount" required value={expense?.amount} />
              </label>
              <label>
                Purpose (optional)
                <textarea
                  name="purpose"
                  maxLength={400}
                  defaultValue={expense?.purpose}
                />
              </label>
              <label>
                Date (optional)
                <input type="date" name="date" defaultValue={expense?.date} />
              </label>
              {expense && !expense.voided && (
                <button
                  className="danger"
                  type="button"
                  onClick={() => show("void", expense.id)}
                >
                  Void expense
                </button>
              )}
            </>
          )}
          {modal === "void" && (
            <p>
              This removes the expense from totals and reports. You can restore
              it under Expenses.
            </p>
          )}
          {modal === "logout" && <p>You’ll return to the sign-in screen.</p>}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy
              ? "Please wait…"
              : modal === "logout"
                ? "Sign out"
                : modal === "void"
                  ? "Confirm void"
                  : expense?.voided
                    ? "Restore expense"
                    : "Save changes"}
          </button>
        </form>
      </dialog>
      {notice && (
        <div className="toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
    </div>
  );
}
