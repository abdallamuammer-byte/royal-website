# Royal Laboratories website — project context for Claude Code

## Working rules (from the owner)
- **Always ask the owner before any decision or change** ("دائماً اسألني"). Propose, then wait for a yes.
- Reply in Arabic (Sudanese readers). Code comments may stay as they are.
- Do not change the site's existing look or features unless the owner approves.

## What this is
- Public site for مختبرات رويال الطبية (Royal Medical Laboratories), Atbara, Sudan: https://royal-laboratories.web.app
- Firebase project id: `royal-laboratories` (Hosting + Firestore + Auth). Owner account: abdallamuammer@gmail.com
- Static files, no build step yet: `index.html` (public site), `admin.html` (staff panel), `site.css`, `search.js`, `firebase-config.js` (name, phone `+249117747811`, hours, FAQ, `ga` id), `site-texts.js` (editable texts), `sw.js` (offline cache), `firestore.rules`.
- Data lives in Firestore: `tests` (311 tests: name, category, price SDG, sample, fasting, collect_time, result_time, description, avoid[], active, aliases[]), `packages` (8), `settings`, `feedback`, `events` (anonymous analytics).
- `tests-import.json` / `packages-import.json` are OLD snapshots. The live prices are in Firestore. The admin "نسخة احتياطية" button exports tests only as `tests-backup-YYYY-MM-DD.json`.

## Deploy
- Keep `googlebbdfb121edee6c15.html` in the site root (Google Search Console verification, done 2026-12-28). Never delete it; copy it into any new folder before deploying.
- Search Console: property https://royal-laboratories.web.app/ verified, sitemap.xml submitted. "Request indexing" hit the daily quota on 2026-12-28.

```
firebase login --reauth      # if credentials expired
firebase deploy --project royal-laboratories
```
`firebase.json` sets `"site": "royal-laboratories"` (needed, otherwise the CLI fails with "no site name").

## Version 8 (current, deployed)
- "جهّز زيارتك في ٣ خطوات" section, offline service worker, robots.txt, sitemap.xml, security headers.
- Analytics: `track()` in index.html writes anonymous events to `events`; admin tab "الإحصاءات" (`loadA()` in admin.html) reads them.

## OPEN ISSUE — check first
The "الإحصاءات" tab shows "تعذر التحميل. تأكد من نشر قواعد الأمان الجديدة". The `events` rules in `firestore.rules` look correct, so the rules were probably never published. Suggested fix (ask first): `firebase deploy --only firestore:rules --project royal-laboratories` and read its output, or paste the file into Firebase Console > Firestore > Rules > Publish. If it still fails, change the admin error message to show `e.code` to diagnose.

## Agreed plan: Phase 2 (owner chose to start here)
Full review and plan: https://claude.ai/artifact/BVAYghTaz2w4CA4ea6gR7d
Decisions already made by the owner:
1. Data source: the owner exports the admin backup (`tests-backup-*.json`) and gives it to you. Packages: use `packages-import.json` unless the owner says they changed.
2. Updating pages: BOTH ways —
   - a local build command (free): e.g. `node build.js` generates the pages, then `firebase deploy`;
   - an "نشر التحديثات" button in admin.html that triggers a Cloud Function rebuild. This needs the Firebase **Blaze** plan: ask the owner before enabling it.
3. URLs in English: `/tests/<slug>` (e.g. `/tests/cbc`), plus `/packages/<slug>` and `/prepare/<type>`.
4. Medical review: add `reviewed_by` and `reviewed_at` fields to tests in admin.html; the "راجعه د. … — آخر مراجعة …" line shows on a test page only when both are filled.

Phase 2 deliverables: a static page per test and package (title, meta description, canonical, JSON-LD `MedicalTest`), Arabic name + English name, why it's ordered, sample, preparation, result time, price, related tests, "أضف لقائمتي" linking back to the app; a preparation guide page per preparation type; an updated sitemap.xml with every page; then Google Search Console registration and linking the Google Maps listing to the site (owner does those, you write the steps).

**Status (v9, deployed 2026-12-28 from the live backup: 282 tests, 18 categories):** `build.js` generates 307 test pages (duplicates merged via `data-fixes.json`), `/tests/` index, 8 package pages + `/packages/`, sitemap. Six preparation guides in `prep-guides.json` are drafts written to `_drafts/` (ignored by Firebase) until the medical director fills `reviewed_by`/`reviewed_at`. index.html: nav + footer link to `/tests/`, "صفحة الفحص" link in the test dialog, `?add=` handler. Next: deploy (owner), Search Console steps, optional `name_ar` field (not done — ask); admin already has `reviewed_by`/`reviewed_at` fields, "نشر التحديثات" button (needs Blaze — ask).

Keep pages light for slow 3G: no Firestore SDK on generated pages, inline critical CSS, same `site.css`.

## Later phases (not started; ask before any of them)
1. Trust and identity (medical director, licence, devices, photos, use the blue and teal of logo.png instead of the site's purple #232A7C).
3. Booking and home collection (`bookings` collection, create-only rules).
4. Electronic results with the lab's LIS (need LIS name and export method).
5. Knowledge centre, doctors page, referral links.

## Other assets made in the claude.ai chat (not in this folder)
Tutorial video and 3 reels with the "دكتور رويال" mascot, character sheet, 30-day content plan doc, letterhead PDF/Word.

## v10 (built 2026-12-28, NOT deployed yet — owner approved the design)
Phase 1 done locally: logo palette everywhere (site.css light+dark, style.css admin, build.js, manifest); design system v2 appended to site.css (tokens --fs-*, --r-*, --sh-*, --sp-*; single font Plex Arabic, owner chose this); new hero (.hero-in/.hero-art desktop result card), #why, #services (only real services: results on WhatsApp, doctor requests; owner confirmed — no home collection), navy footer .ftr; packages swipe on mobile. Trust section #trust hidden until `trust` docs exist; admin tab "الثقة والفريق" (data-t="r", loadR/formR, photos compressed to JPEG data URLs ≤900KB). firestore.rules adds /trust. Backups of pre-redesign files were kept only in the chat workspace.
Next after deploy: owner fills trust items with real photos + consent.

## v11 (built 2026-12-28, not deployed when written)
Crowd indicator (admin tab z → settings/crowd {level,at}; homepage #crw, hidden if >4h old or closed); fasting .ics reminder wording; symptom search (symptoms.json, gated on reviewed_by/at; urgent words show red ER message); #journey section; knowledge centre (articles.json → /articles/, gated like prep guides; published articles linked from their tests). Medical review doc 2: https://claude.ai/artifact/5TSU63rgv9xdExR1WNWym9 (symptoms, malaria article, journey claims incl. "مراجعة قبل التسليم" in hero card). Beware CSS class clashes: .g, .lg, .cw ids/classes already exist.

## v12 = FINAL bundle (royal_website_final.zip, 2026-12-28)
Owner rule from now on: deliver ONE zip only after all phases are finished, not per step.
Includes v10+v11 and: rule-based enquiry assistant (#askf/#ask dialog, answer()/best() in index.html; no external AI); stats tables for ask/askno; rules whitelist ask,askno. Symptoms + malaria article approved by owner on 2026-12-28 (reviewer shown as "المدير الطبي، مختبرات رويال الطبية" — owner did not give a name; ICT "stays positive" sentence removed at owner's request).
Still open (need owner input): real reviewer name, duplicate tests cleanup + data-fixes.json, real report image for report-reading guide, real FAQ from askno data, prep-guide review (doc 1), doctor portal/LIS (later), Hikaya portfolio rename.

## v13 = FINAL bundle update (2026-12-29)
Booking re-introduced at owner's request but GATED: settings/booking {on}; public form #bkf (index), admin tab data-t="k" loadK/drawK with WhatsApp confirm/reminder (bkMsg computes fasting start from CFG/settings week). Rules: bookings create-only validated. /doctors/ page + printable A4 referral form (build.js doctorsPage, DOC_TESTS). Draft articles: anemia, premarital, h-pylori, read-your-report (SAMPLE_REPORT block, fake values labelled). Review doc 3: https://claude.ai/artifact/V99B3mnUzpDLFCSNeZwm91. No typhoid test exists except ICT FOR ENTERICA/stool Ag; no kala-azar test except Leishmania PCR — articles skipped.
Owner rule: ONE final zip at the end; then go back to unfinished items.

## v14 results delivery (2026-12-29)
Owner chose: auto-upload from the Gcode PC + WhatsApp link. Gcode = FastReport PDFs named "<SampleNo>-<patient name>.pdf", ~250/day, keep 30 days.
Free-tier design (Firestore 1 GiB): admin tab data-t="n" (loadN/drawN/drawList, rScan via File System Access showDirectoryPicker, handle kept in IndexedDB "royal"/"kv"), pdfToPages() → 6-level grey PNG 870px. results/{s<sample>_<lastModified>} staff-only {sample,name,pages,tok,status,created(ms)}; on send → rpub/{sha256(tok+":"+last4)} {pages,sample,exp(Timestamp),created}, pages removed from results. Patient page /r/#tok. Rules: rpub get if exp>now or staff, no list, openedAt-only update by public.
Owner sent a REAL patient report as sample: used only to measure size, deleted copy; don't keep or quote it.
Open question: lab PC logs in with owner's account — suggest a separate staff account added to staff() list.

Results delivery POSTPONED by owner (2026-12-29). Code kept (admin loadN etc., /r/, rules results/rpub, /lib/pdfjs) but the admin tab button is commented out. Next time: patient self-search page by sample no + FULL phone (not last 4 — sample nos are sequential), ideally after Gcode vendor adds phone to PDF filename.

Stats tab fixed 2026-12-29: limit 5000, default 7 days, error shows code (likely cause was free read quota with limit 20000).

v15 GitHub Actions publish pipeline added (.github/workflows/publish.yml, tools/check.mjs, tools/export.mjs, admin #pubb). Repo must be PUBLIC (10-min cron). Secret FIREBASE_SA = Firebase adminsdk JSON key. Untested end-to-end in sandbox (no network); if deploy 403 → grant SA role Firebase Hosting Admin in Google Cloud IAM.
