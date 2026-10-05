import {MongoClient} from "mongodb";
import type {Sheet} from "./models/SheetsAtom.tsx";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set");

const client = new MongoClient(uri, {
    maxIdleTimeMS: 60_000,
    socketTimeoutMS: 10_000,
    serverSelectionTimeoutMS: 5_000,
});
const collection = client.db("examsheets").collection<{ _id: string; data: Sheet[] }>("sheets");

export async function getSheets(): Promise<Sheet[]> {
    const doc = await collection.findOne({_id: "main"});
    return doc?.data ?? [];
}

export async function setSheets(sheets: Sheet[]): Promise<void> {
    await collection.replaceOne({_id: "main"}, {data: sheets}, {upsert: true});
}
