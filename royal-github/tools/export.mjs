// تصدير الفحوصات والباقات والإعدادات من Firestore، وتسجيل حالة النشر في settings/publish.
// الاستعمال: node tools/export.mjs start   |   node tools/export.mjs done success|failure
import fs from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8"))) });
const db = getFirestore(), [, , cmd, status] = process.argv, pub = db.doc("settings/publish");
const clean = v => v instanceof Timestamp ? v.toMillis() : Array.isArray(v) ? v.map(clean) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;
const dump = async (col, sortKey) => (await db.collection(col).get()).docs.map(d => clean(d.data())).sort((a, b) => sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0);
if (cmd === "start") {
  const snap = await pub.get(), req = snap.exists ? snap.data().req || 0 : 0;
  if (process.env.PUBLISH === "true") await pub.set({ state: "building", startedAt: Date.now(), building: req }, { merge: true });
  const tests = await dump("tests", t => (t.category || "") + (t.name || "")), packs = await dump("packages", p => String(p.order ?? 0).padStart(4, "0"));
  if (tests.length < 20) throw new Error("عدد الفحوصات قليل بشكل غريب (" + tests.length + ")، أوقفت النشر للأمان");
  fs.writeFileSync("tests-import.json", JSON.stringify(tests, null, 1));
  fs.writeFileSync("packages-import.json", JSON.stringify(packs, null, 1));
  fs.mkdirSync("backup", { recursive: true });
  const site = await db.doc("settings/site").get();
  fs.writeFileSync("backup/settings-site.json", JSON.stringify(site.exists ? clean(site.data()) : {}, null, 1));
  fs.writeFileSync("backup/README.txt", "نسخة احتياطية تلقائية من Firestore. آخر تحديث: " + new Date().toISOString() + "\ntests-import.json و packages-import.json في جذر المستودع هما النسخة الكاملة.\n");
  console.log(`exported ${tests.length} tests, ${packs.length} packages`);
} else if (cmd === "done") {
  const snap = await pub.get(), d = snap.exists ? snap.data() : {};
  const ok = status === "success";
  await pub.set({ state: ok ? "done" : "failed", finishedAt: Date.now(), ...(ok ? { done: d.building || d.req || Date.now() } : { done: d.building || d.req || 0 }) }, { merge: true });
  console.log("status", status);
}
