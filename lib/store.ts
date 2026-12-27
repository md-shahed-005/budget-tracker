import { get, put } from "@vercel/blob";
import { readFile, writeFile, mkdir, rename, unlink } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import {
  Invalid,
  check,
  type Book,
  type Category,
  type Profile,
  defaults,
} from "./model";

export type Account = Profile & { hash: string; version: number };
const root = path.resolve(process.env.DATA_DIR || ".data");
const conflict = "Data changed in another window. Reload before trying again.";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
async function read(key: string) {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const file = await get(key, { access: "private", useCache: false });
    if (!file) return { raw: "", tag: "" };
    if (file.statusCode !== 200) throw Error("Unable to read private CSV");
    return { raw: await new Response(file.stream).text(), tag: file.blob.etag };
  }
  if (process.env.VERCEL)
    throw new Invalid("Connect private Blob storage first.");
  try {
    const raw = await readFile(path.join(root, key), "utf8");
    return { raw, tag: digest(raw) };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      return { raw: "", tag: "" };
    throw e;
  }
}
async function save(key: string, raw: string, tag: string) {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await put(key, raw, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: !!tag,
        ifMatch: tag || undefined,
        contentType: "text/csv",
      });
    } catch (e) {
      if (/precondition|already exists/i.test(String(e)))
        throw new Invalid(conflict);
      throw e;
    }
    return;
  }
  await mkdir(root, { recursive: true });
  const file = path.join(root, key),
    lock = file + ".lock";
  try {
    await writeFile(lock, "", { flag: "wx" });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST")
      throw new Invalid(conflict);
    throw e;
  }
  try {
    check((await read(key)).tag === tag, conflict);
    const temp = file + "." + randomUUID();
    await writeFile(temp, raw, { mode: 0o600 });
    await rename(temp, file);
  } finally {
    await unlink(lock);
  }
}
type Row = Record<string, string>;
async function csv(key: string) {
  const { raw, tag } = await read(key);
  const rows: Row[] = parse(raw, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
  });
  return {
    rows,
    tag,
    write: (data: object[], columns?: string[]) =>
      save(
        key,
        stringify(data, {
          header: true,
          columns,
          cast: { boolean: (v) => String(v) },
        }),
        tag,
      ),
  };
}
export async function accounts() {
  const file = await csv("accounts.csv");
  const list: Account[] = file.rows.map(
    (r) =>
      ({
        ...r,
        admin: r.admin === "true",
        version: Number(r.version),
      }) as Account,
  );
  return { list, write: () => file.write(list), tag: file.tag };
}
export async function categories() {
  const file = await csv("categories.csv");
  const list: Category[] = file.tag
    ? file.rows.map(
        (r) => ({ ...r, archived: r.archived === "true" }) as Category,
      )
    : structuredClone(defaults);
  return { list, write: () => file.write(list), tag: file.tag };
}
// One ledger per person makes edits to dates and category limits atomic.
export async function ledger(owner: string) {
  check(/^[a-f0-9-]{36}$/.test(owner), "Invalid user.");
  const file = await csv("ledger-" + owner + ".csv");
  const book: Book = { periods: [], expenses: [] };
  for (const r of file.rows) {
    if (r.type === "period")
      book.periods.push({
        id: r.id,
        title: r.title,
        start: r.start,
        end: r.end,
        budget: Number(r.budget),
        limits: JSON.parse(r.limits),
      });
    else if (r.type === "expense")
      book.expenses.push({
        id: r.id,
        period: r.period,
        category: r.category,
        date: r.date,
        purpose: r.purpose,
        amount: Number(r.amount),
        voided: r.voided === "true",
      });
    else throw Error("Unknown ledger record");
  }
  const write = () =>
    file.write(
      [
        ...book.periods.map((p) => ({
          ...p,
          type: "period",
          limits: JSON.stringify(p.limits),
        })),
        ...book.expenses.map((e) => ({ ...e, type: "expense" })),
      ],
      "type id title start end budget limits period category date purpose amount voided".split(
        " ",
      ),
    );
  return { book, tag: file.tag, write };
}
