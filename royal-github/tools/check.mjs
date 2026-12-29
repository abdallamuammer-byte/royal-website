// يقرأ settings/publish (مقروء للعامة) بدون أي مكتبة، ويقرر هل يوجد عمل.
import fs from "node:fs";
const out = (k, v) => fs.appendFileSync(process.env.GITHUB_OUTPUT || "/dev/stdout", `${k}=${v}\n`);
let publish = process.env.FORCE === "true", nightly = process.env.NIGHTLY === "true";
try {
  const r = await fetch("https://firestore.googleapis.com/v1/projects/royal-laboratories/databases/(default)/documents/settings/publish");
  if (r.ok) {
    const f = (await r.json()).fields || {}, num = k => Number(f[k]?.integerValue ?? f[k]?.doubleValue ?? 0);
    if (num("req") > num("done")) publish = true;
    console.log("req", num("req"), "done", num("done"));
  }
} catch (e) { console.log("check failed", e.message); }
out("publish", publish); out("work", publish || nightly);
console.log({ publish, nightly });
