export const MIN_PASSWORD_LENGTH = 8;

export type Category = {
  id: string;
  name: string;
  icon: string;
  archived: boolean;
};
export type Period = {
  id: string;
  title: string;
  start: string;
  end: string;
  budget: number;
  limits: Record<string, number>;
};
export type Expense = {
  id: string;
  period: string;
  category: string;
  amount: number;
  date: string;
  purpose: string;
  voided: boolean;
};
export type Book = { periods: Period[]; expenses: Expense[] };
export type Profile = {
  id: string;
  login: string;
  name: string;
  email: string;
  phone: string;
  admin: boolean;
};
export type State = Book & {
  categories: Category[];
  me: Profile;
  owner: Profile;
  users: Profile[];
  revision: string;
};
export type Input = Record<string, string>;
export class Invalid extends Error {}
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Invalid(message);
}
export function field(value: string, max = 80, optional = false) {
  const v = typeof value === "string" ? value.trim() : "";
  check(
    (optional || v.length) && v.length <= max && !v.includes("\0"),
    "Check the required fields and their lengths.",
  );
  return v;
}
export function money(s: string) {
  check(
    typeof s === "string" && /^\d{1,10}(\.\d{1,2})?$/.test(s),
    "Enter a valid amount with up to two decimal places.",
  );
  return Math.round(Number(s) * 100);
}
function date(s: string) {
  check(
    /^\d{4}-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().startsWith(s),
    "Enter a valid date.",
  );
  return s;
}
export const icons = [
  "Home",
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Health",
  "Family",
  "Savings",
  "Pets",
  "Fun",
  "Other",
];
export const defaults: Category[] = [
  "Housing",
  "Food & groceries",
  "Transport",
  "Shopping",
  "Utilities",
  "Healthcare",
  "Family",
  "Savings",
  "Pets",
  "Entertainment",
  "Other",
].map((name, i) => ({ id: "c" + i, name, icon: icons[i], archived: false }));
export function changeCategory(list: Category[], d: Input, id: string) {
  const old = list.find((c) => c.id === d.id);
  check(!d.id || old, "Category missing.");
  const name = field(d.name, 40);
  check(icons.includes(d.icon), "Choose an icon.");
  check(
    !list.some((c) => c !== old && c.name.toLowerCase() === name.toLowerCase()),
    "Category already exists.",
  );
  const row = {
    id: old?.id || id,
    name,
    icon: d.icon,
    archived: d.archived === "on",
  };
  if (old) Object.assign(old, row);
  else list.push(row);
}
export function change(book: Book, cats: Category[], d: Input, id: string) {
  if (d.action === "period") {
    const old = book.periods.find((p) => p.id === d.id);
    check(!d.id || old, "Budget missing.");
    const start = date(d.start),
      end = date(d.end);
    check(start <= end, "End date must be on or after the start date.");
    check(
      !book.periods.some((p) => p !== old && p.start <= end && p.end >= start),
      "This range overlaps an existing budget.",
    );
    check(
      !old ||
        !book.expenses.some(
          (e) =>
            e.period === old.id &&
            !e.voided &&
            e.date &&
            (e.date < start || e.date > end),
        ),
      "The new dates would exclude an expense.",
    );
    const limits: Record<string, number> = {};
    for (const c of cats) limits[c.id] = money(d["limit_" + c.id] || "0");
    const row = {
      id: old?.id || id,
      title: field(d.title),
      start,
      end,
      budget: money(d.budget),
      limits,
    };
    check(row.budget > 0, "Budget must be positive.");
    if (old) Object.assign(old, row);
    else book.periods.push(row);
    book.periods.sort((a, b) => b.start.localeCompare(a.start));
    return;
  }
  const old = book.expenses.find((e) => e.id === d.id);
  check(!d.id || old, "Expense missing.");
  if (d.action === "void" && old) {
    old.voided = true;
    return;
  }
  check(d.action === "expense", "Unknown operation.");
  const p = book.periods.find((p) => p.id === d.period);
  check(p, "Create a budget first.");
  check(
    cats.some(
      (c) => c.id === d.category && (!c.archived || old?.category === c.id),
    ),
    "Select an active category.",
  );
  const amount = money(d.amount);
  check(amount > 0, "Amount must be positive.");
  if (d.date)
    check(
      date(d.date) >= p.start && d.date <= p.end,
      "Expense date must fall within the budget period.",
    );
  const row = {
    id: old?.id || id,
    period: p.id,
    category: d.category,
    amount,
    date: d.date || "",
    purpose: field(d.purpose, 400, true),
    voided: false,
  };
  if (old) Object.assign(old, row);
  else book.expenses.unshift(row);
}
