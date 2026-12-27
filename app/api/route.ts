import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { SignJWT, jwtVerify } from "jose";
import {
  accounts,
  ledger,
  categories,
  digest,
  type Account,
} from "../../lib/store";
import {
  change,
  changeCategory,
  check,
  field,
  Invalid,
  MIN_PASSWORD_LENGTH,
  type Input,
} from "../../lib/model";

const attempts = new Map<string, { until: number; count: number }>();
function throttle(key: string) {
  const now = Date.now();
  for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
  const r = attempts.get(key) || { until: now + 600000, count: 0 };
  attempts.set(key, r);
  check(++r.count <= 20, "Too many attempts. Try again in 10 minutes.");
}
function profile(d: Input) {
  const login = d.login?.trim().toLowerCase(),
    name = field(d.name),
    phone = field(d.phone, 32, true),
    email = field(d.email, 160, true);
  check(login, "Enter a user ID.");
  // Disabled the old format rule so short IDs, spaces and other characters work.
  // check(/^[a-z0-9_.-]{3,32}$/.test(login), "Invalid user ID.");
  check(
    !email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),
    "Enter a valid email.",
  );
  return { login, name, phone, email };
}
// Registration, password changes and admin resets all use the same server-side rule.
async function hashNewPassword(password: string) {
  check(
    password?.length >= MIN_PASSWORD_LENGTH && password.length <= 128,
    `Use ${MIN_PASSWORD_LENGTH}–128 characters for your password.`,
  );
  // Argon2 generates a fresh salt. Save only the encoded hash in accounts.csv.
  return hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
}
function visible(a: Account) {
  const { id, login, name, phone, email, admin } = a;
  return { id, login, name, phone, email, admin };
}
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req: NextRequest) {
  try {
    check(
      req.headers.get("x-budget") === "1" &&
        (!req.headers.get("sec-fetch-site") ||
          req.headers.get("sec-fetch-site") === "same-origin"),
      "Invalid request.",
    );
    const d: Input = await req.json();
    check(
      d &&
        Object.values(d).every(
          (v) => typeof v === "string" && v.length <= 1000,
        ),
      "Invalid input.",
    );
    const { action } = d;
    if (action === "logout") {
      const res = json(null);
      res.cookies.delete("budget-session");
      return res;
    }
    const cookie = req.cookies.get("budget-session")?.value;
    if (!cookie && action === "load") return json(null);
    const secret = process.env.SESSION_SECRET;
    check(
      secret && secret.length >= 32,
      "Configure SESSION_SECRET before signing in.",
    );
    const key = new TextEncoder().encode(secret);
    const auth = action === "login" || action === "register";
    if (auth) throttle(req.headers.get("x-vercel-forwarded-for") || "local");
    const users = await accounts();
    let me: Account | undefined;
    let issue = auth;
    if (action === "register") {
      const info = profile(d);
      check(
        !users.list.some((u) => u.login === info.login),
        "This user ID is already taken.",
      );
      const admin = !!d.code;
      if (admin)
        check(
          !users.list.some((u) => u.admin) &&
            d.code === process.env.ADMIN_SETUP_CODE,
          "Invalid or already used admin setup code.",
        );
      me = {
        ...info,
        id: randomUUID(),
        admin,
        hash: await hashNewPassword(d.password),
        version: 1,
      };
      users.list.push(me);
      await users.write();
    } else if (action === "login") {
      me = users.list.find((u) => u.login === d.login?.trim().toLowerCase());
      check(
        me && d.password && (await verify(me.hash, d.password)),
        "Incorrect user ID or password.",
      );
    } else {
      const token = cookie
        ? await jwtVerify(cookie, key, { algorithms: ["HS256"] }).catch(
            () => null,
          )
        : null;
      me = users.list.find(
        (u) =>
          u.id === token?.payload.sub && u.version === token?.payload.version,
      );
      if (!me)
        return action === "load"
          ? json(null)
          : json({ error: "Please sign in again." }, 401);
    }
    check(me, "Sign in first.");
    const owner =
      !auth && d.owner ? users.list.find((u) => u.id === d.owner) : me;
    check(owner && (me.admin || owner.id === me.id), "Access denied.");
    let [cats, records] = await Promise.all([categories(), ledger(owner.id)]);
    const revision = () =>
      digest(JSON.stringify([owner.id, cats.tag, records.tag, owner.version]));
    if (!auth && action !== "load") {
      check(
        d.revision === revision(),
        "Data changed. Reload the page before saving.",
      );
      if (action === "profile") {
        const info = profile(d);
        check(
          !users.list.some((u) => u !== owner && u.login === info.login),
          "This user ID is already taken.",
        );
        if (owner === me)
          check(
            d.current && (await verify(me.hash, d.current)),
            "Enter your current password.",
          );
        // Leaving the new password blank preserves the current hash.
        if (d.password) owner.hash = await hashNewPassword(d.password);
        if (me.admin && owner !== me) owner.admin = d.admin === "on";
        Object.assign(owner, info);
        // Invalidate earlier sessions after a profile change or password reset.
        owner.version++;
        issue = owner === me;
        await users.write();
      } else if (action === "category") {
        check(me.admin, "Administrator access required.");
        changeCategory(cats.list, d, randomUUID());
        await cats.write();
        cats = await categories();
      } else {
        change(records.book, cats.list, d, randomUUID());
        await records.write();
        records = await ledger(owner.id);
      }
    }
    const res = json({
      ...records.book,
      me: visible(me),
      owner: visible(owner),
      users: me.admin ? users.list.map(visible) : [],
      categories: cats.list,
      revision: revision(),
    });
    if (issue) {
      const jwt = await new SignJWT({ version: me.version })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(me.id)
        .setIssuedAt()
        .setExpirationTime("7d")
        .sign(key);
      res.cookies.set("budget-session", jwt, {
        httpOnly: true,
        secure: !!process.env.VERCEL || req.nextUrl.protocol === "https:",
        sameSite: "lax",
        path: "/",
        maxAge: 604800,
      });
    }
    return res;
  } catch (e) {
    if (e instanceof Invalid) return json({ error: e.message }, 400);
    console.error(
      "Budget operation failed",
      e instanceof Error ? e.name : "Error",
    );
    return json(
      { error: "Could not complete the request. Check storage and reload." },
      500,
    );
  }
}
