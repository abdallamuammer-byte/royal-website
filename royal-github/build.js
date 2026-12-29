// يولّد صفحات ثابتة لكل فحص من ملف بيانات الفحوصات.
// الاستعمال:  node build.js [ملف-الفحوصات.json] [--only=CBC]
// مثال:      node build.js tests-backup-2026-12-28.json
const fs = require("fs"), path = require("path");
const ROOT = __dirname, SITE = "https://royal-laboratories.web.app";
const args = process.argv.slice(2);
const SRC = args.find(a => !a.startsWith("--")) || "tests-import.json";
const ONLY = (args.find(a => a.startsWith("--only=")) || "").slice(7);

// إعدادات الموقع من firebase-config.js (الاسم، الهاتف، العنوان، الساعات)
const cfgText = fs.readFileSync(path.join(ROOT, "firebase-config.js"), "utf8");
const pick = k => (cfgText.match(new RegExp(k + '\\s*:\\s*"([^"]*)"')) || [])[1] || "";
const WEEK = (() => { const m = cfgText.match(/week\s*:\s*(\{[^}]*\})/); try { return m ? Function("return " + m[1])() : null } catch { return null } })();
const CFG = { name: pick("name"), phone: pick("phone"), wa: pick("wa"), addr: pick("addr"), hours: pick("hours"), map: pick("map"), cur: pick("cur") || "ج.س" };

const rawTests = JSON.parse(fs.readFileSync(path.join(ROOT, SRC), "utf8")).filter(t => t.active !== false);
// فحوصات بنفس الاسم: صفحة واحدة فقط. السعر من data-fixes.json إن وُجد، وإلا نتخطى الفحص ونُنبّه.
const FIX = fs.existsSync(path.join(ROOT, "data-fixes.json")) ? JSON.parse(fs.readFileSync(path.join(ROOT, "data-fixes.json"), "utf8")) : {};
const fixFor = n => Object.entries(FIX).find(([k]) => k.toLowerCase() === n.toLowerCase())?.[1];
const groups = new Map();
for (const t of rawTests) { const k = t.name.trim().toLowerCase(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
const tests = [];
for (const [k, g] of groups) {
  const fx = fixFor(g[0].name);
  if (g.length > 1 && !fx) { console.warn(`تنبيه: «${g[0].name}» مكرر ${g.length} مرات بأسعار ${g.map(t => t.price).join(" / ")}. لم تُنشأ صفحته. صحّحه في لوحة الإدارة أو أضف سعره في data-fixes.json`); continue; }
  const t = { ...g[0], ...(fx || {}) };
  if (g.length > 1) console.warn(`تنبيه: «${t.name}» مكرر ${g.length} مرات في البيانات، استعملت السعر ${t.price} من data-fixes.json. احذف المكررات من لوحة الإدارة.`);
  tests.push(t);
}
const packs = JSON.parse(fs.readFileSync(path.join(ROOT, "packages-import.json"), "utf8")).filter(p => p.active !== false);

// ---------- أدوات ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const AR = /[\u0600-\u06FF]/;
const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const price = p => p ? ar(Number(p).toLocaleString("en-US")).replace(/,/g, "٬") + " " + CFG.cur : "اسأل عن السعر";
const used = new Set();
const slugOf = name => {
  let s = String(name).toLowerCase().replace(/\+/g, "plus").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "test";
  let u = s, i = 2; while (used.has(u)) u = s + "-" + i++; if (u !== s) console.warn(`تنبيه: اسمان متشابهان «${name}» أخذ الرابط ${u}، ورابط «صفحة الفحص» في الصفحة الرئيسية لن يطابقه`); used.add(u); return u;
};
tests.sort((a, b) => a.name.localeCompare(b.name, "en"));
// الأسماء العربية: نحذف صيغ الإملاء البديلة (ه/ة، ى/ي، أ/ا) والتي تبدأ بـ«تحليل» لأنها للبحث فقط
const norm = s => s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
tests.forEach(t => {
  t.slug = slugOf(t.name);
  const seen = new Set();
  t.arNames = (t.aliases || []).filter(a => AR.test(a) && !/^(تحليل|فحص)\s/.test(a)).filter(a => { const k = norm(a); if (seen.has(k)) return false; seen.add(k); return true; });
});
const tube = s => /EDTA/i.test(s) && !/سترات/.test(s) ? ["#7B3FA0", "غطاء بنفسجي (EDTA)"] : /سترات/.test(s) && !/EDTA/i.test(s) ? ["#3A8FD6", "غطاء أزرق (سترات)"] : null;
const fastingNeeded = t => /صيام/.test(t.fasting) && !/لا يحتاج|لا يشترط/.test(t.fasting);

// ---------- القالب ----------
const CSS = `:root{--hd:#00549C;--bi:#fff;--bg:#F3F7FB;--sf:#fff;--ink:#0E1B2C;--mu:#556377;--ln:#DDE6EF;--br:#00549C;--ac:#1F95AA;--tint:#E6F0F8;--wb:#FFF3DC;--w:#8A5A00;--wa:#17A34A;--sh:0 1px 2px #003A7014,0 8px 24px #003A701a;color-scheme:light dark}
@media(prefers-color-scheme:dark){:root{--hd:#0A3A66;--bi:#08131F;--bg:#08131F;--sf:#0F1E2E;--ink:#EAF2FA;--mu:#9DB0C4;--ln:#1E3348;--br:#5FB0F0;--ac:#4CC8D8;--tint:#12304B;--wb:#3A2D10;--w:#F2C879;--wa:#2FB866;--sh:0 1px 2px #0006,0 8px 24px #0004}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16.5px/1.75 "IBM Plex Sans Arabic",Tahoma,Arial,sans-serif}
a{color:var(--br)}.w{max-width:760px;margin:auto;padding:0 16px}
header{background:var(--hd);color:#fff}header .w{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px}
header a.home{display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-weight:700}header img{height:36px;background:#fff;border-radius:10px;padding:3px 8px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 20px;border-radius:999px;font-weight:700;text-decoration:none;border:0;font:inherit;font-weight:700;cursor:pointer}
.btn.p{background:var(--br);color:var(--bi)}.btn.wa{background:var(--wa);color:#fff}.btn.o{background:transparent;color:var(--br);border:2px solid var(--br)}
header .btn{min-height:38px;padding:0 14px;background:#ffffff22;color:#fff}
nav.bc{font-size:14px;color:var(--mu);margin:18px 0 6px}nav.bc a{color:var(--mu)}
h1{font-size:clamp(26px,5vw,34px);line-height:1.25;margin:0 0 4px}h2{font-size:20px;margin:28px 0 8px}
.aka{color:var(--mu);margin:0 0 14px}.lead{font-size:17.5px;margin:0 0 18px}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 18px;padding:0;list-style:none}
.facts li{background:var(--sf);border:1px solid var(--ln);border-radius:14px;padding:12px 14px;box-shadow:var(--sh)}
.facts small{display:block;color:var(--mu);font-size:13px}.facts b{font-size:16.5px}
.facts li.hot{background:var(--wb);border-color:transparent}.facts li.hot b{color:var(--w)}
.cta{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 8px}
ul.av,ol.av{margin:0;padding-inline-start:22px}ol.av{list-style:arabic-indic}.av li{margin:6px 0}
.rel{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none;margin:0}.rel a{display:block;background:var(--tint);border-radius:999px;padding:6px 14px;text-decoration:none;font-size:15px}
.pk{background:var(--sf);border:1px solid var(--ln);border-radius:14px;padding:12px 16px;margin:0 0 8px}
.rev{font-size:14px;color:var(--mu);border-top:1px solid var(--ln);margin-top:28px;padding-top:12px}
.note{font-size:13.5px;color:var(--mu);background:var(--tint);border-radius:12px;padding:10px 14px;margin:18px 0}
body{padding-bottom:88px}
.sum{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px;padding:0;list-style:none}
.sum li{border-radius:999px;padding:6px 14px;font-weight:700;font-size:15.5px;background:var(--tint)}
.sum .ok{background:#E6F5EE;color:#16794C}.sum .warn{background:var(--wb);color:var(--w)}
@media(prefers-color-scheme:dark){.sum .ok{background:#123324;color:#7FD4A6}}
.dot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-inline-end:6px;vertical-align:middle;box-shadow:0 0 0 2px var(--sf),0 0 0 3px var(--ln)}
.tube{display:block;font-size:13.5px;color:var(--mu);margin-top:2px}
.chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0;padding:0;list-style:none}.chips span{color:var(--mu)}
.chips li b{display:block;background:var(--sf);border:1px solid var(--ln);border-radius:999px;padding:5px 14px;font-size:15px;font-weight:500}
.branch{background:var(--sf);border:1px solid var(--ln);border-radius:16px;padding:16px;margin-top:24px;box-shadow:var(--sh)}
.branch h2{margin:0 0 6px;font-size:18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.open{font-size:13.5px;border-radius:999px;padding:2px 10px;background:var(--tint)}.open.y{background:#E6F5EE;color:#16794C}.open.n{background:#FDECEA;color:#B03A2E}
.branch p{margin:2px 0;color:var(--mu)}.branch .btn{margin-top:10px;min-height:42px}
.bar{position:fixed;inset-inline:0;bottom:0;background:var(--sf);border-top:1px solid var(--ln);box-shadow:0 -6px 20px #003A701a;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));z-index:5}
.bar .w{display:flex;align-items:center;gap:10px;padding:0}.bar .pr{flex:1;min-width:0;font-weight:700;font-size:17px;line-height:1.2}.bar .pr small{display:block;font-weight:400;font-size:12.5px;color:var(--mu)}
.bar .btn{min-height:44px;padding:0 16px}
footer{color:var(--mu);font-size:14px;padding:26px 0 40px}footer .num{direction:ltr;unicode-bidi:isolate}
/* نظام التصميم v2 (مطابق للصفحة الرئيسية) */
:root{--navy:#0A1F3A;--r-sm:12px;--r-md:16px;--r-lg:24px;--sh:0 1px 2px #003A7010,0 2px 8px #003A700d}
@media(prefers-color-scheme:dark){:root{--navy:#050D17;--sh:0 1px 2px #0006}}
body{font-size:16px;line-height:1.8}
header{background:radial-gradient(70% 140% at 100% 0%,#0A6FB8aa,transparent 60%),linear-gradient(160deg,#003A70,var(--navy) 75%)}
header .w{min-height:64px}header img{border-radius:var(--r-sm)}
header .btn{border-radius:var(--r-sm);background:#ffffff1a;border:1px solid #ffffff33;font-weight:600}
.btn{border-radius:var(--r-sm);font-weight:600;min-height:48px;font-size:15px;transition:transform .2s,box-shadow .2s}
.btn:hover{transform:translateY(-1px);box-shadow:0 2px 4px #003A7012,0 12px 32px #003A701f}
.btn.o{border-width:1.5px}
h1{font-size:clamp(28px,3vw + 16px,40px);line-height:1.25;font-weight:700;margin:4px 0 6px;text-wrap:balance}
h2{font-size:clamp(19px,.6vw + 16px,22px);font-weight:700;margin:36px 0 10px}
nav.bc{font-size:13px}.lead{font-size:17px;line-height:1.85}
.facts li,.pk{border-radius:var(--r-md)}.facts li{padding:14px 16px}.facts small{font-size:12.5px;font-weight:500}
.sum li{font-weight:600;font-size:14.5px}
.rel a{font-weight:500;font-size:14.5px;transition:background .15s,color .15s}.rel a:hover{background:var(--br);color:var(--bi)}
.branch{border-radius:var(--r-md);padding:20px;border-top:3px solid var(--ac)}
.note{border-radius:var(--r-sm)}
.bar .btn{border-radius:var(--r-sm)}
footer{background:var(--navy);color:#B9C8D8;max-width:none;padding:32px 16px 110px;margin-top:40px;line-height:1.9;font-size:13.5px}
footer a{color:#fff}footer{text-align:center}`;

const waLink = msg => "https://wa.me/" + CFG.wa + "?text=" + encodeURIComponent(msg);
const shell = ({ title, desc, url, body, ld, bar }) => `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}/og.png"><meta property="og:locale" content="ar_AR">
<meta name="theme-color" content="#00549C"><link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script></head>
<body><header><div class="w"><a class="home" href="/"><img src="/logo.png" alt="${esc(CFG.name)}" width="120" height="36"></a><a class="btn" href="${waLink("السلام عليكم")}">واتساب</a></div></header>
<main class="w">${body}</main>${bar || ""}
<footer class="w">${esc(CFG.name)} · ${esc(CFG.addr)} · <span class="num">${esc(CFG.phone)}</span><br>${esc(CFG.hours)}<br>المعلومات للإرشاد العام، وتعليمات الطبيب المعالج تتقدم عليها. الأسعار قابلة للتغيير.</footer>
${WEEK ? `<script>{const W=${JSON.stringify(WEEK)},e=document.getElementById("open");try{const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Khartoum",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(new Date()),g=k=>p.find(x=>x.type===k).value,d=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(g("weekday")),m=g("hour")+":"+g("minute"),h=W[d];if(e&&h){const o=m>=h[0]&&m<h[1];e.textContent=o?"مفتوح الآن":"مغلق الآن";e.className="open "+(o?"y":"n");e.hidden=false}}catch(_){}}</script>` : ""}
</body></html>`;

const lab = { "@type": "MedicalBusiness", "name": CFG.name, "url": SITE + "/", "telephone": CFG.phone, "address": { "@type": "PostalAddress", "addressLocality": "Atbara", "addressCountry": "SD" } };

function testPage(t) {
  const url = `/tests/${t.slug}/`;
  const aka = t.arNames.slice(0, 4);
  const related = tests.filter(x => x !== t && x.category === t.category).slice(0, 8);
  const inPk = packs.filter(p => (p.tests || []).includes(t.name));
  const reviewed = t.reviewed_by && t.reviewed_at, tb = tube(t.sample);
  const title = `تحليل ${t.name}${aka[0] ? " (" + aka[0] + ")" : ""} في عطبرة: السعر والتحضير | ${CFG.name}`;
  const desc = `${t.description} السعر ${price(t.price)}، ${t.fasting}، النتيجة ${t.result_time}.`.slice(0, 300);
  const body = `
<nav class="bc" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › <a href="/tests/">الفحوصات</a> › ${esc(t.category)}</nav>
<h1 dir="auto">${esc(t.name)}</h1>
${aka.length ? `<p class="aka">يُعرف أيضاً باسم: ${aka.map(esc).join("، ")}</p>` : ""}
<p class="lead">${esc(t.description)}</p>
${t.available === false ? `<p class="note"><b>غير متوفر حالياً.</b> تواصل معنا على واتساب لمعرفة موعد توفره.</p>` : ""}
<ul class="sum">
 <li>${esc(price(t.price))}</li>
 <li>النتيجة: ${esc(t.result_time)}</li>
 <li class="${fastingNeeded(t) ? "warn" : "ok"}">${fastingNeeded(t) ? "" : "✓ "}${esc(t.fasting)}</li>
</ul>
<ul class="facts">
 <li><small>نوع العينة</small><b>${esc(t.sample)}</b>${tb ? `<span class="tube"><span class="dot" style="background:${tb[0]}"></span>${tb[1]}</span>` : ""}</li>
 <li><small>وقت السحب</small><b>${esc(t.collect_time)}</b></li>
</ul>
${(t.avoid || []).length ? `<h2>قبل الفحص</h2><ul class="av">${t.avoid.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
${inPk.length ? `<h2>موجود في الباقات</h2><ul class="chips">${inPk.map(p => `<li><b>${esc(p.name)}</b></li>`).join("")}</ul>` : ""}
${related.length ? `<h2>فحوصات أخرى في قسم ${esc(t.category)}</h2><ul class="rel">${related.map(r => `<li><a href="/tests/${r.slug}/" dir="auto">${esc(r.name)}</a></li>`).join("")}</ul>` : ""}
${guidesFor(t).length ? `<h2>كيف تستعد</h2><ul class="rel">${guidesFor(t).map(g => `<li><a href="/prepare/${g.slug}/">${esc(g.title)}</a></li>`).join("")}</ul>` : ""}
${artFor(t).length ? `<h2>اقرأ أيضاً</h2><ul class="rel">${artFor(t).map(a => `<li><a href="/articles/${a.slug}/">${esc(a.title)}</a></li>`).join("")}</ul>` : ""}
<p class="note">إذا طلب منك الطبيب تحضيراً مختلفاً فاتبع تعليماته. لأي استفسار عن هذا الفحص تواصل معنا قبل الحضور.</p>
<section class="branch"><h2>${esc(CFG.name)} <span class="open" id="open" hidden></span></h2><p>${esc(CFG.addr)}</p><p>${esc(CFG.hours)}</p>${CFG.map ? `<a class="btn o" href="${esc(CFG.map)}">افتح الخريطة</a>` : ""}</section>
${reviewed ? `<p class="rev">راجع المحتوى الطبي: ${esc(t.reviewed_by)} · آخر مراجعة ${esc(t.reviewed_at)}</p>` : ""}`;
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "MedicalTest", "name": t.name, "alternateName": aka, "description": t.description, "url": SITE + url,
      "usedToDiagnose": undefined, "offers": t.price ? { "@type": "Offer", "price": t.price, "priceCurrency": "SDG", "seller": lab } : undefined },
    { "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "الرئيسية", "item": SITE + "/" },
      { "@type": "ListItem", "position": 2, "name": "الفحوصات", "item": SITE + "/tests/" },
      { "@type": "ListItem", "position": 3, "name": t.name, "item": SITE + url }] }] };
  const bar = `<div class="bar"><div class="w"><div class="pr">${esc(price(t.price))}<small dir="auto">${esc(t.name)}</small></div><a class="btn p" href="/?add=${encodeURIComponent(t.name)}#plan">أضف لقائمتي</a><a class="btn wa" href="${waLink("السلام عليكم، عندي استفسار عن تحليل " + t.name)}" aria-label="استفسر بالواتساب">واتساب</a></div></div>`;
  return { url, html: shell({ title, desc, url, body, ld, bar }) };
}

// ---------- صفحة فهرس الفحوصات ----------
function indexPage() {
  const url = "/tests/", cats = [...new Set(tests.map(t => t.category))];
  const title = `أسعار الفحوصات والتحاليل في عطبرة: ${tests.length} فحصاً | ${CFG.name}`;
  const desc = `دليل ${tests.length} فحصاً في ${CFG.name} بعطبرة، مع السعر ونوع العينة وشروط الصيام وموعد النتيجة لكل فحص.`;
  const body = `
<nav class="bc" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › الفحوصات</nav>
<h1>دليل الفحوصات</h1>
<p class="lead">${ar(tests.length)} فحصاً في ${ar(cats.length)} قسماً، لكل فحص سعره وشروط تحضيره وموعد نتيجته.</p>
<p><label for="f" class="aka">ابحث في الصفحة</label><br><input id="f" type="search" placeholder="مثلاً: CBC أو سكر أو غدة" style="width:100%;min-height:48px;font:inherit;padding:0 14px;border:1px solid var(--ln);border-radius:12px;background:var(--sf);color:var(--ink)"></p>
<ul class="rel" style="margin:12px 0 6px">${cats.map((c, i) => `<li><a href="#c${i}">${esc(c)}</a></li>`).join("")}</ul>
${cats.map((c, i) => `<section id="c${i}" data-cat><h2>${esc(c)}</h2><ul class="tl">${tests.filter(t => t.category === c).map(t => `<li data-k="${esc((t.name + " " + t.arNames.join(" ") + " " + (t.aliases || []).join(" ")).toLowerCase())}"><a href="/tests/${t.slug}/"><b dir="auto">${esc(t.name)}</b>${t.arNames[0] ? `<span>${esc(t.arNames[0])}</span>` : ""}</a><em>${esc(price(t.price))}</em></li>`).join("")}</ul></section>`).join("")}
<style>.tl{list-style:none;margin:0;padding:0}.tl li{display:flex;justify-content:space-between;gap:12px;align-items:center;border-bottom:1px solid var(--ln);padding:10px 0}.tl a{text-decoration:none;color:var(--ink);min-width:0;overflow-wrap:anywhere}.tl span{display:block;color:var(--mu);font-size:14px}.tl em{font-style:normal;font-weight:700;white-space:nowrap;color:var(--br)}body{padding-bottom:0}</style>
<script>{const f=document.getElementById("f");f.addEventListener("input",()=>{const q=f.value.trim().toLowerCase();document.querySelectorAll(".tl li").forEach(li=>li.hidden=q&&!li.dataset.k.includes(q));document.querySelectorAll("[data-cat]").forEach(s=>s.hidden=q&&!s.querySelector("li:not([hidden])"))})}</script>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", "name": "دليل الفحوصات", "url": SITE + url, "isPartOf": lab };
  return { url, html: shell({ title, desc, url, body, ld }) };
}

// ---------- الباقات ----------
const PK_SLUG = { "باقة الفحص الشامل": "full-checkup", "باقة السكري": "diabetes", "باقة الغدة الدرقية": "thyroid", "باقة الأنيميا والحديد": "anemia-iron", "باقة ما قبل الزواج": "premarital", "باقة متابعة الحمل": "pregnancy", "باقة الكبد والكلى": "liver-kidney", "باقة القلب والدهون": "heart-lipids" };
const byName = n => tests.find(t => t.name.toLowerCase() === String(n).toLowerCase());
packs.forEach(p => { p.slug = PK_SLUG[p.name] || slugOf(p.name); p.items = (p.tests || []).map(byName).filter(Boolean); p.sum = p.items.reduce((a, t) => a + Number(t.price || 0), 0); });
function packagePage(p) {
  const url = `/packages/${p.slug}/`, own = Number(p.price) > 0 && Number(p.price) < p.sum ? Number(p.price) : 0;
  const fast = p.items.filter(fastingNeeded);
  const addHref = "/?" + p.items.map(t => "add=" + encodeURIComponent(t.name)).join("&") + "#plan";
  const title = `${p.name} في عطبرة: ${ar(p.items.length)} فحوصات وسعرها | ${CFG.name}`;
  const desc = `${p.desc || p.name}. تشمل ${p.items.map(t => t.name).join("، ")}. السعر ${price(own || p.sum)}.`.slice(0, 300);
  const body = `
<nav class="bc" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › <a href="/packages/">الباقات</a> › ${esc(p.name)}</nav>
<h1>${esc(p.name)}</h1>
<p class="lead">${esc(p.desc || "")}</p>
<ul class="sum"><li>${esc(price(own || p.sum))}</li>${own ? `<li class="ok">وفّر ${esc(price(p.sum - own))}</li>` : ""}<li>${ar(p.items.length)} فحوصات</li><li class="${fast.length ? "warn" : "ok"}">${fast.length ? "تحتاج صياماً" : "✓ لا تحتاج صياماً"}</li></ul>
<h2>الفحوصات في الباقة</h2>
<ul class="tl">${p.items.map(t => `<li><a href="/tests/${t.slug}/"><b dir="auto">${esc(t.name)}</b>${t.arNames[0] ? `<span>${esc(t.arNames[0])}</span>` : ""}</a><em>${esc(price(t.price))}</em></li>`).join("")}</ul>
${fast.length ? `<h2>التحضير</h2><p>${fast.map(t => `<b dir="auto">${esc(t.name)}</b>: ${esc(t.fasting)}`).join("<br>")}</p>` : ""}
<p class="note">${own ? "" : "سعر الباقة هو مجموع أسعار فحوصاتها. "}إذا طلب منك الطبيب فحوصات مختلفة فأرسل لنا صورة الطلب بالواتساب.</p>
<section class="branch"><h2>${esc(CFG.name)} <span class="open" id="open" hidden></span></h2><p>${esc(CFG.addr)}</p><p>${esc(CFG.hours)}</p>${CFG.map ? `<a class="btn o" href="${esc(CFG.map)}">افتح الخريطة</a>` : ""}</section>
<style>.tl{list-style:none;margin:0;padding:0}.tl li{display:flex;justify-content:space-between;gap:12px;align-items:center;border-bottom:1px solid var(--ln);padding:10px 0}.tl a{text-decoration:none;color:var(--ink);min-width:0;overflow-wrap:anywhere}.tl span{display:block;color:var(--mu);font-size:14px}.tl em{font-style:normal;font-weight:700;white-space:nowrap;color:var(--br)}</style>`;
  const bar = `<div class="bar"><div class="w"><div class="pr">${esc(price(own || p.sum))}<small>${esc(p.name)}</small></div><a class="btn p" href="${addHref}">أضف الباقة</a><a class="btn wa" href="${waLink("السلام عليكم، عندي استفسار عن " + p.name)}">واتساب</a></div></div>`;
  const ld = { "@context": "https://schema.org", "@type": "Offer", "name": p.name, "url": SITE + url, "price": own || p.sum, "priceCurrency": "SDG", "seller": lab, "itemOffered": p.items.map(t => ({ "@type": "MedicalTest", "name": t.name, "url": `${SITE}/tests/${t.slug}/` })) };
  return { url, html: shell({ title, desc, url, body, ld, bar }) };
}
function packagesIndex() {
  const url = "/packages/", l = packs.filter(p => p.items.length);
  const body = `<nav class="bc" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › الباقات</nav><h1>باقات الفحوصات</h1><p class="lead">${ar(l.length)} باقات جاهزة لأكثر الفحوصات طلباً.</p>
${l.map(p => `<a class="pk" style="display:block;text-decoration:none;color:var(--ink)" href="/packages/${p.slug}/"><b>${esc(p.name)}</b><br><span style="color:var(--mu)">${esc(p.desc || "")} · ${ar(p.items.length)} فحوصات · ${esc(price(Number(p.price) > 0 && Number(p.price) < p.sum ? p.price : p.sum))}</span></a>`).join("")}<style>body{padding-bottom:0}</style>`;
  return { url, html: shell({ title: `باقات الفحوصات في عطبرة | ${CFG.name}`, desc: `باقات فحوصات جاهزة في ${CFG.name} بعطبرة: ${l.map(p => p.name).join("، ")}.`, url, body, ld: { "@context": "https://schema.org", "@type": "CollectionPage", "name": "باقات الفحوصات", "url": SITE + url, "isPartOf": lab } }) };
}

// ---------- أدلة التحضير (مسودات: تُكتب في _drafts ولا تُنشر قبل مراجعة المدير الطبي) ----------
const PREP = JSON.parse(fs.readFileSync(path.join(ROOT, "prep-guides.json"), "utf8"));
function prepPage(g) {
  const url = `/prepare/${g.slug}/`, re = new RegExp(g.match, "i");
  const list = tests.filter(t => re.test(g.field === "fasting" ? (fastingNeeded(t) ? t.fasting : "") : t.sample));
  const body = `
<nav class="bc" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › دليل التحضير › ${esc(g.title)}</nav>
<h1>${esc(g.title)}</h1><p class="lead">${esc(g.lead)}</p>
${g.before ? `<p class="note">${esc(g.before)}</p>` : ""}
<h2>الخطوات</h2><ol class="av">${g.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
${g.avoid?.length ? `<h2>تجنّب</h2><ul class="av">${g.avoid.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
${list.length ? `<h2>فحوصات تحتاج هذا التحضير (${ar(list.length)})</h2><ul class="rel">${list.map(t => `<li><a href="/tests/${t.slug}/" dir="auto">${esc(t.name)}</a></li>`).join("")}</ul>` : ""}
<p class="note">تعليمات طبيبك أو المختبر لفحص معيّن تتقدم على هذا الدليل.</p>
${g.reviewed_by ? `<p class="rev">راجع هذا الدليل: ${esc(g.reviewed_by)} · آخر مراجعة ${esc(g.reviewed_at)}</p>` : `<p class="rev">مسودة بانتظار مراجعة المدير الطبي</p>`}<style>body{padding-bottom:0}</style>`;
  return { url, html: shell({ title: `${g.title}: خطوات التحضير | ${CFG.name}`, desc: g.lead, url, body, ld: { "@context": "https://schema.org", "@type": "MedicalWebPage", "name": g.title, "url": SITE + url, "publisher": lab } }), published: !!g.reviewed_by };
}

// ---------- مركز المعرفة (المقالات: لا تُنشر قبل مراجعة المدير الطبي) ----------
const ARTS = fs.existsSync(path.join(ROOT, "articles.json")) ? JSON.parse(fs.readFileSync(path.join(ROOT, "articles.json"), "utf8")) : [];
const artLive = a => !!(a.reviewed_by && a.reviewed_at);
const SAMPLE_REPORT = `<figure class="rep" aria-label="مثال توضيحي لتقرير تحليل"><div class="rw">مثال توضيحي — ليس تقريراً حقيقياً</div>
<div class="rh"><b>${esc(CFG.name)}</b><span>اسم المريض: ———— · العمر: —— · <span class="cn">٦</span> تاريخ العينة: ——/——/——</span></div>
<table><thead><tr><th><span class="cn">١</span> الفحص</th><th><span class="cn">٢</span> النتيجة</th><th><span class="cn">٥</span></th><th><span class="cn">٣</span> الوحدة</th><th><span class="cn">٤</span> المدى المرجعي</th></tr></thead>
<tbody><tr><td>Hb</td><td>10.8</td><td class="fl">L</td><td>g/dL</td><td>12.0 – 15.5</td></tr><tr><td>WBC</td><td>7.2</td><td></td><td>10³/µL</td><td>4.0 – 11.0</td></tr><tr><td>Platelets</td><td>250</td><td></td><td>10³/µL</td><td>150 – 450</td></tr><tr><td>MCV</td><td>74</td><td class="fl">L</td><td>fL</td><td>80 – 100</td></tr></tbody></table>
<div class="rf"><span class="cn">٦</span> اعتمد النتيجة: ———— · التوقيع</div><figcaption>الأرقام في هذا المثال وهمية لشرح شكل التقرير فقط، ولا تمثل حالة أي شخص.</figcaption></figure>`;
const block = b => b.report ? SAMPLE_REPORT : b.h ? `<h2>${esc(b.h)}</h2>` : b.p ? `<p>${esc(b.p)}</p>` : b.ul ? `<ul class="av">${b.ul.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : b.warn ? `<p class="alert">${esc(b.warn)}</p>` : "";
function articlePage(a) {
  const url = `/articles/${a.slug}/`, items = (a.tests || []).map(byName).filter(Boolean);
  const addHref = items.length ? "/?" + items.map(t => "add=" + encodeURIComponent(t.name)).join("&") + "#plan" : "/";
  const body = `
<nav class="bc" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › <a href="/articles/">مركز المعرفة</a></nav>
<h1>${esc(a.title)}</h1><p class="lead">${esc(a.lead)}</p>
<article class="art">${a.body.map(block).join("\n")}</article>
${items.length ? `<h2>الفحوصات المرتبطة</h2><ul class="tl">${items.map(t => `<li><a href="/tests/${t.slug}/"><b dir="auto">${esc(t.name)}</b>${t.arNames[0] ? `<span>${esc(t.arNames[0])}</span>` : ""}</a><em>${esc(price(t.price))}</em></li>`).join("")}</ul>
<p style="margin-top:14px"><a class="btn p" href="${addHref}">أضف هذه الفحوصات لقائمتي</a></p>` : ""}
<p class="note">هذا المقال للتوعية العامة ولا يغني عن استشارة الطبيب. الطبيب هو من يحدد الفحوصات المناسبة لحالتك ويفسر نتيجتها.</p>
${artLive(a) ? `<p class="rev">كتبه وراجعه: ${esc(a.reviewed_by)} · ${esc(a.reviewed_at)}</p>` : `<p class="rev">مسودة بانتظار مراجعة المدير الطبي</p>`}
<style>.rep{margin:18px 0;background:var(--sf);border:1px solid var(--ln);border-radius:16px;padding:14px;overflow-x:auto;position:relative}.rep table{width:100%;border-collapse:collapse;font-size:13px}.rep td:last-child{white-space:nowrap}.rep th,.rep td{padding:8px 4px;border-bottom:1px solid var(--ln);text-align:right}.rep td{direction:ltr;unicode-bidi:isolate}.rep td:first-child{font-weight:600}.rep th{font-size:12px;color:var(--mu);vertical-align:bottom}.rep th .cn{width:18px;height:18px;font-size:11px}.rep .fl{color:#B41824;font-weight:700}.rh{display:flex;flex-direction:column;gap:2px;margin-bottom:10px;font-size:13px;color:var(--mu)}.rh b{color:var(--ink);font-size:15px}.rf{margin-top:10px;font-size:13px;color:var(--mu)}.rw{display:inline-block;margin-bottom:8px;font-size:11px;font-weight:700;color:#B41824;border:1.5px solid #B41824;border-radius:6px;padding:1px 8px}.cn{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--br);color:var(--bi);font-size:12px;font-weight:700;margin-inline-end:4px}.rep figcaption{margin-top:10px;font-size:12.5px;color:var(--mu)}.art p{margin:0 0 14px}.alert{background:#FDECEA;color:#8E1520;border-radius:12px;padding:14px 16px;font-weight:600;line-height:1.8;margin:18px 0}@media(prefers-color-scheme:dark){.alert{background:#3A1418;color:#FFB4B4}}.tl{list-style:none;margin:0;padding:0}.tl li{display:flex;justify-content:space-between;gap:12px;align-items:center;border-bottom:1px solid var(--ln);padding:10px 0}.tl a{text-decoration:none;color:var(--ink);min-width:0;overflow-wrap:anywhere}.tl span{display:block;color:var(--mu);font-size:14px}.tl em{font-style:normal;font-weight:700;white-space:nowrap;color:var(--br)}body{padding-bottom:0}</style>`;
  const ld = { "@context": "https://schema.org", "@type": "MedicalWebPage", "headline": a.title, "description": a.lead, "url": SITE + url, "datePublished": a.date, "inLanguage": "ar", "publisher": lab, "lastReviewed": a.reviewed_at || undefined, "reviewedBy": a.reviewed_by ? { "@type": "Person", "name": a.reviewed_by } : undefined };
  return { url, html: shell({ title: `${a.title} | ${CFG.name}`, desc: a.lead, url, body, ld }) };
}
function articlesIndex(l) {
  const url = "/articles/";
  const body = `<nav class="bc" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › مركز المعرفة</nav><h1>مركز المعرفة</h1><p class="lead">مقالات قصيرة عن الأمراض والفحوصات الشائعة في السودان، يراجعها المدير الطبي.</p>
${l.map(a => `<a class="pk" style="display:block;text-decoration:none;color:var(--ink)" href="/articles/${a.slug}/"><b>${esc(a.title)}</b><br><span style="color:var(--mu)">${esc(a.lead)}</span></a>`).join("")}<style>body{padding-bottom:0}</style>`;
  return { url, html: shell({ title: `مركز المعرفة الطبية | ${CFG.name}`, desc: `مقالات توعوية عن الفحوصات والأمراض الشائعة من ${CFG.name} بعطبرة.`, url, body, ld: { "@context": "https://schema.org", "@type": "CollectionPage", "name": "مركز المعرفة", "url": SITE + url, "isPartOf": lab } }) };
}
// ---------- صفحة الأطباء ونموذج الإحالة ----------
const DOC_TESTS = [["الدم", ["CBC", "ESR", "Peripheral Blood Picture (PBP)", "Blood Group", "Prothrombin Time ( PT )", "PTT"]],
  ["السكر", ["Fasting Blood Glucose", "Random Blood Glucose", "2hrs after meal", "HbA1 C"]],
  ["الكلى والكبد", ["RFT E", "Creatinine", "Uric Acid", "LFT With Enzym"]],
  ["الدهون والالتهاب", ["Lipid Profile", "CRP Level"]],
  ["الغدة والهرمونات", ["TSH", "FT4", "FT3", "Beta-HCG"]],
  ["الفيتامينات والحديد", ["Ferritin", "Vitamin D-25-OH", "Vitamin B-12"]],
  ["الأمراض المعدية", ["Malaria B.F.F.M", "ICT For Malaria", "ICT FOR ENTERICA", "HBsAg ELISA", "HCV ELISA", "HIV 1&2 ELISA", "ICT for H.Pylori ( Ab)", "Widal test for brucellosis"]],
  ["البول والبراز", ["Urine General", "Stool General", "Stool for H.Pylori (Ag)"]]];
function doctorsPage() {
  const url = "/doctors/", groups = DOC_TESTS.map(([g, l]) => [g, l.map(byName).filter(Boolean)]).filter(([, l]) => l.length);
  const body = `
<nav class="bc noprint" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › للأطباء</nav>
<div class="noprint"><h1>للأطباء: إحالة المرضى إلى ${esc(CFG.name)}</h1>
<p class="lead">نستقبل طلبات الفحوصات من الأطباء في عطبرة وما حولها، ونجهّز المريض قبل التحليل حتى تصلك نتيجة يمكنك الاعتماد عليها.</p>
<h2>كيف تحيل مريضك؟</h2><ol class="av"><li>اكتب الفحوصات في طلبك المعتاد، أو اطبع النموذج في أسفل هذه الصفحة وأشّر عليه.</li><li>يحضر المريض بالطلب، أو يرسل صورته لنا على واتساب، فنخبره بالسعر وطريقة التحضير قبل أن يأتي.</li><li>تُسلَّم النتيجة للمريض ورقياً أو على واتساب، ليعرضها عليك.</li></ol>
<h2>ما يفيدك من الموقع</h2><ul class="av"><li><a href="/tests/">دليل الفحوصات</a>: نوع العينة والتحضير وموعد النتيجة وسعر كل فحص، لتوجيه مريضك قبل أن يأتي.</li><li><a href="/packages/">الباقات</a>: مجموعات جاهزة بسعر واحد.</li></ul>
<p class="cta"><a class="btn wa" href="${waLink("السلام عليكم، أنا طبيب وأرغب في التواصل مع المختبر بخصوص إحالة المرضى")}">تواصل معنا على واتساب</a><button class="btn o" onclick="print()">اطبع نموذج الطلب</button></p>
<h2>نموذج طلب الفحوصات</h2><p class="aka">يُطبع على ورقة A4. أشّر على الفحوصات المطلوبة، واكتب غيرها في «فحوصات أخرى».</p></div>
<section class="rq"><div class="rqh"><img src="/logo.png" alt="" width="120" height="36"><div><b>${esc(CFG.name)}</b><span>${esc(CFG.addr)} · <span class="num">${esc(CFG.phone)}</span></span></div><b class="rqt">طلب فحوصات مخبرية</b></div>
<div class="rqf"><span>اسم المريض: <i></i></span><span>العمر: <i class="s"></i></span><span>الجنس: ☐ ذكر ☐ أنثى</span><span>التاريخ: <i class="s"></i></span><span>الطبيب: <i></i></span><span>ملاحظات سريرية: <i></i></span></div>
<div class="rqg">${groups.map(([g, l]) => `<div><b>${esc(g)}</b>${l.map(t => `<label><span class="bx2"></span><span dir="ltr">${esc(t.name)}</span></label>`).join("")}</div>`).join("")}</div>
<div class="rqf"><span>فحوصات أخرى: <i></i></span><span><i></i></span><span>صيام مطلوب: ☐ نعم ☐ لا</span><span>توقيع الطبيب وختمه: <i></i></span></div></section>
<style>body{padding-bottom:0}.rq{background:#fff;color:#111;border:1px solid var(--ln);border-radius:12px;padding:18px;margin-top:10px;font-size:13px}.rqh{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:2px solid #00549C;padding-bottom:10px;margin-bottom:10px}.rqh img{height:36px;width:auto}.rqh div{display:flex;flex-direction:column;flex:1}.rqh span{color:#556377;font-size:12px}.rqt{font-size:16px;color:#003A70}.rqf{display:grid;grid-template-columns:1fr 1fr;gap:10px 18px;margin:8px 0 12px}.rqf span{display:flex;gap:6px;align-items:flex-end;white-space:nowrap}.rqf i{flex:1;border-bottom:1px dotted #999;min-width:60px;height:1em}.rqg{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px 18px;border-top:1px solid #ddd;border-bottom:1px solid #ddd;padding:10px 0}.rqg b{display:block;color:#003A70;margin-bottom:4px}.rqg label{display:flex;gap:6px;align-items:center;margin:3px 0}.bx2{width:12px;height:12px;border:1.5px solid #333;border-radius:2px;flex:none}
@media(max-width:520px){.rqf{grid-template-columns:1fr}}
@media print{@page{size:A4;margin:14mm}.rq{font-size:13.5px!important}.rqg label{margin:5px 0}.rqf{gap:16px 18px;margin:14px 0 16px}header,footer,.noprint,.bar{display:none!important}main.w{max-width:none;padding:0}.rq{border:0;padding:0;margin:0;font-size:12px}.rqg{grid-template-columns:repeat(3,1fr)}body{background:#fff}}</style>`;
  return { url, html: shell({ title: `للأطباء: إحالة المرضى ونموذج طلب الفحوصات | ${CFG.name}`, desc: `معلومات للأطباء عن إحالة المرضى إلى ${CFG.name} في عطبرة، مع نموذج طلب فحوصات قابل للطباعة.`, url, body, ld: { "@context": "https://schema.org", "@type": "MedicalWebPage", "name": "للأطباء", "url": SITE + url, "audience": { "@type": "MedicalAudience", "audienceType": "Clinician" }, "publisher": lab } }) };
}
// أدلة التحضير المنشورة التي تخص فحصاً معيناً
const guidesFor = t => PREP.filter(g => g.reviewed_by && g.reviewed_at && new RegExp(g.match, "i").test(g.field === "fasting" ? (fastingNeeded(t) ? t.fasting : "") : t.sample));
function prepIndex(l) {
  const url = "/prepare/";
  const body = `<nav class="bc" aria-label="مسار التنقل"><a href="/">الرئيسية</a> › دليل التحضير</nav><h1>دليل التحضير للفحوصات</h1><p class="lead">التحضير الصحيح يجعل نتيجتك دقيقة ويوفر عليك تكرار الفحص. اختر نوع التحضير المكتوب في صفحة فحصك.</p>
${l.map(g => `<a class="pk" style="display:block;text-decoration:none;color:var(--ink)" href="/prepare/${g.slug}/"><b>${esc(g.title)}</b><br><span style="color:var(--mu)">${esc(g.lead)}</span></a>`).join("")}<style>body{padding-bottom:0}</style>`;
  return { url, html: shell({ title: `دليل التحضير للفحوصات | ${CFG.name}`, desc: `كيف تستعد لفحوصاتك في ${CFG.name}: الصيام، وجمع عينات البول والبراز والبلغم.`, url, body, ld: { "@context": "https://schema.org", "@type": "CollectionPage", "name": "دليل التحضير", "url": SITE + url, "isPartOf": lab } }) };
}
// رابط «اقرأ أيضاً» في صفحة الفحص للمقالات المنشورة فقط
const artFor = t => ARTS.filter(a => artLive(a) && (a.tests || []).some(n => n.toLowerCase() === t.name.toLowerCase()));

// ---------- الكتابة ----------
const write = (url, html) => { const dir = path.join(ROOT, url); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "index.html"), html); };
let n = 0;
if (!ONLY) fs.rmSync(path.join(ROOT, "tests"), { recursive: true, force: true });
for (const t of tests) {
  if (ONLY && t.name !== ONLY) continue;
  const { url, html } = testPage(t); write(url, html); n++;
}
if (!ONLY) {
  const ix = indexPage(); write(ix.url, ix.html);
  fs.rmSync(path.join(ROOT, "packages"), { recursive: true, force: true });
  for (const p of packs.filter(p => p.items.length)) { const r = packagePage(p); write(r.url, r.html); }
  const pi = packagesIndex(); write(pi.url, pi.html);
  fs.rmSync(path.join(ROOT, "prepare"), { recursive: true, force: true }); fs.rmSync(path.join(ROOT, "_drafts"), { recursive: true, force: true });
  const prepLive = [];
  for (const g of PREP) { const r = prepPage(g); if (r.published) { write(r.url, r.html); prepLive.push(r.url) } else write("/_drafts" + r.url, r.html); }
  const prepIdx = PREP.filter(g => g.reviewed_by && g.reviewed_at); if (prepIdx.length) { const pi = prepIndex(prepIdx); write(pi.url, pi.html); }
  fs.rmSync(path.join(ROOT, "articles"), { recursive: true, force: true });
  const artUrls = [];
  for (const a of ARTS) { const r = articlePage(a); if (artLive(a)) { write(r.url, r.html); artUrls.push(r.url) } else write("/_drafts" + r.url, r.html); }
  if (artUrls.length) { const ai = articlesIndex(ARTS.filter(artLive)); write(ai.url, ai.html); artUrls.unshift(ai.url); }
  const dp = doctorsPage(); write(dp.url, dp.html);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Khartoum" });
  const urls = ["/", "/tests/", "/packages/", "/doctors/", ...packs.filter(p => p.items.length).map(p => `/packages/${p.slug}/`), ...(prepLive.length ? ["/prepare/"] : []), ...prepLive, ...artUrls, ...tests.map(t => `/tests/${t.slug}/`)];
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  console.log(`الباقات: ${packs.filter(p => p.items.length).length} صفحة. أدلة التحضير: ${prepLive.length} منشورة، ${PREP.length - prepLive.length} مسودة. المقالات: ${artUrls.length ? artUrls.length - 1 : 0} منشورة، ${ARTS.filter(a => !artLive(a)).length} مسودة في _drafts`);
}
console.log(`تم توليد ${n} صفحة فحص من ${SRC}${ONLY ? "" : "، وصفحة الفهرس، وخريطة الموقع"}`);
