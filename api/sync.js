// Saves a finished workout to the project's private Blob store.
// Needs the SYNC_CODE environment variable: the app has to send the same code.
import { put } from "@vercel/blob";
import { createHash, timingSafeEqual } from "node:crypto";

const hash = v => createHash("sha256").update(String(v)).digest();

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const secret = (process.env.SYNC_CODE || "").trim();
  if (!secret) return res.status(503).json({ error: "sync not set up" });
  const { code, workout } = req.body || {};
  if (!timingSafeEqual(hash(code || ""), hash(secret))) {
    await new Promise(r => setTimeout(r, 1000));
    return res.status(401).json({ error: "wrong code" });
  }
  if (!workout || !/^\d{4}-\d{2}-\d{2}$/.test(workout.date)) return res.status(400).json({ error: "bad data" });
  // Planned workouts are filed by date; other trainings have their own id
  const extra = /^extra-\d{4}-\d{2}-\d{2}-[a-z0-9]{1,12}$/.test(workout.id || "");
  const name = extra ? workout.id : workout.date;
  const data = JSON.stringify(workout);
  if (data.length > 20000) return res.status(413).json({ error: "too large" });
  try {
    await put(`workouts/${name}.json`, data, { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json" });
  } catch (e) {
    console.error(e);
    return res.status(503).json({ error: "storage unavailable" });
  }
  res.status(200).json({ ok: true });
}
