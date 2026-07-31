import {Database} from "bun:sqlite";
import {mkdirSync} from "node:fs";
import {dirname} from "node:path";
import type {Sheet} from "./models/SheetsAtom.tsx";

const dbPath = process.env.DB_PATH || "./data/sheets.db";
mkdirSync(dirname(dbPath), {recursive: true});
const db = new Database(dbPath, {create: true});
db.run("CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL)");

export function getSheets(): Sheet[] {
    const row = db.query("SELECT data FROM state WHERE id = 1").get() as { data: string } | null;
    return row ? JSON.parse(row.data) : [];
}

export function setSheets(sheets: Sheet[]): void {
    db.run("INSERT INTO state (id, data) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data", [JSON.stringify(sheets)]);
}
