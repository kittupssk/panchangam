// Good-time finder: rules, completeness, tara, town offset, both languages (fake clock: 5 Dec 2026, noon).
const { chromium } = require("playwright");
const path = require("path");
const URL = "file://" + path.join(__dirname, "..", "index.html");
let failures = 0;
const check = (ok, m) => { if (!ok) { failures++; console.log("  FAIL " + m); } };

async function open(browser, lang, extra) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: "Asia/Kolkata" }), page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.clock.install({ time: new Date("2026-12-05T12:00:00+05:30") });
  await page.addInitScript(([l, x]) => { try { localStorage.clear(); localStorage.setItem("hora-lang", l); localStorage.setItem("hora-place", JSON.stringify({ city: 0, offset: 0 })); if (x) localStorage.setItem("hora-janma", String(x)); } catch (e) {} }, [lang, extra || 0]);
  await page.goto(URL);
  await page.evaluate(() => { const d = document.getElementById("finderRef"); d.open = true; d.dispatchEvent(new Event("toggle")); });
  return { ctx, page, errors };
}
// Press Find for a need and length, show every day
const find = (page, need, len) => page.evaluate(([n, l]) => {
  document.getElementById("fNeed").value = n; document.getElementById("fLen").value = String(l);
  document.getElementById("fFind").click();
  const more = document.getElementById("fMore"); if (more) more.click();
  return { rows: document.querySelectorAll("#finderOut .frow").length, bars: [...document.querySelectorAll("#finderOut .frow")].map((r) => r.querySelectorAll(".gbar").length) };
}, [need, len]);

// Independent rules check, written against the page's own period functions, not the finder's cache
const verify = (page, need, janmaOn) => page.evaluate(([need, janmaOn]) => {
  const n = NEEDS[need], st = finderState, out = { windows: 0, days: [], bad: [] }, EPS = 0.01;
  const fail = (m) => out.bad.push(m);
  for (let i = 0; i < st.len; i++) {
    const t = new Date(Date.UTC(st.start.Y, st.start.M - 1, st.start.D + i)), Y = t.getUTCFullYear(), M = t.getUTCMonth() + 1, D = t.getUTCDate();
    const r = dayChart(Y, M, D), tag = `${D}/${M}`;
    const { rise, next, riseMin } = dayWindow(r.base, r.sunrise, r.off);
    const naks = dayNaks(r.base, rise, next);
    const bad = dayVarj(r.base, naks, riseMin).map((v) => [(v.start - r.base) / 60000, (v.end - r.base) / 60000]);
    [dayDur, dayYama, dayRahu].forEach((fn) => fn(r.base, r.wd, r.sunrise, r.sunset, r.off).forEach((x) => bad.push([(x.start - r.base) / 60000, (x.end - r.base) / 60000])));
    // Independent minute-by-minute scan of daytime
    const good = new Array(720).fill(false);
    for (let m = 0; m < 720; m++) {
      const mm = r.sunrise + r.off + m + 0.5, ms = r.base + mm * 60000;
      const hr = r.horas.find((h) => h.isDay && mm >= h.start && mm < h.end);
      if (!hr || !n.hora.includes(LORDS.indexOf(hr.lord))) continue;
      if (n.vara && !n.vara.includes(r.wd)) continue;
      if (bad.some(([a, b]) => mm >= a && mm < b)) continue;
      const nk = Math.floor(PJ.nakPos(ms)) % 27, tt = Math.floor(PJ.tithiPos(ms)) % 30;
      if (n.nak && !n.nak.includes(nk)) continue;
      if (n.tithi && !n.tithi.includes(tt)) continue;
      if (janmaOn && !TARA_GOOD[taraOf(nk).t]) continue;
      good[m] = hr.i + 1;
    }
    // Longest run inside one hora
    let longest = 0, run = 0, last = 0;
    good.forEach((g) => { if (g && g === last) run++; else run = g ? 1 : 0; last = g; longest = Math.max(longest, run); });
    const d = finderDay(Y, M, D), list = finderWindows(need, d, janmaOn);
    if (list.length) out.days.push(tag);
    if (longest >= 17 && !list.length) fail(`${tag}: a ${longest}-minute good window is missing`);
    if (list.length && longest < 14) fail(`${tag}: window listed but no 15-minute stretch is good (${longest})`);
    list.forEach((w) => {
      out.windows++;
      if (w.e - w.s < 15 - EPS) fail(`${tag}: window under 15 minutes`);
      if (!(w.s >= r.sunrise + r.off - EPS && w.e <= r.sunset + r.off + EPS)) fail(`${tag}: window outside daytime`);
      bad.forEach(([a, b]) => { if (w.s < b - EPS && w.e > a + EPS) fail(`${tag}: window overlaps Rahu/Yama/Durmuhurtham/Varjyam`); });
      if (n.vara && !n.vara.includes(r.wd)) fail(`${tag}: weekday not allowed`);
      if (!n.hora.includes(LORDS.indexOf(w.lord))) fail(`${tag}: hora not allowed`);
      w.naks.forEach((k) => { if (n.nak && !n.nak.includes(k)) fail(`${tag}: nakshatra ${k} not allowed`); if (janmaOn && !TARA_GOOD[taraOf(k).t]) fail(`${tag}: tara ${taraOf(k).t + 1} not allowed`); });
      w.tithis.forEach((k) => { if (n.tithi && !n.tithi.includes(k)) fail(`${tag}: tithi ${k} not allowed`); });
      const mid = r.base + ((w.s + w.e) / 2) * 60000, nk = Math.floor(PJ.nakPos(mid)) % 27, tt = Math.floor(PJ.tithiPos(mid)) % 30;
      if (!w.naks.includes(nk) || !w.tithis.includes(tt)) fail(`${tag}: window nakshatra/tithi differ from the engine`);
    });
  }
  return out;
}, [need, janmaOn]);

(async () => {
  const browser = await chromium.launch();
  const NEEDS_LIST = ["land", "gold", "vehicle", "travel", "job", "study"];

  // Rules, completeness and tara, without and with a birth star (Rohini)
  for (const [label, janma] of [["no birth star", 0], ["birth star set", 4]]) {
    const { ctx, page, errors } = await open(browser, "en", janma);
    console.log(`finder rules (${label})`);
    const janmaOn = await page.evaluate(() => janma >= 0);
    check(janmaOn === (janma > 0), `${label}: janma state ${janmaOn}`);
    for (const need of NEEDS_LIST) {
      const s = await find(page, need, 60);
      const v = await verify(page, need, janmaOn);
      check(v.bad.length === 0, `${need} (${label}): ${v.bad.slice(0, 4).join("; ")}`);
      check(s.rows === v.days.length, `${need} (${label}): ${s.rows} days shown, ${v.days.length} qualify`);
      check(s.bars.every((b) => b >= 1), `${need} (${label}): a shown day has no green bar`);
      const dates = await page.evaluate(() => [...document.querySelectorAll("#finderOut .frow .dlabel b")].map((b) => b.textContent));
      check(dates.join() === v.days.map((d) => d.split("/").map((x) => x.padStart(2, "0")).join("/")).join(), `${need} (${label}): days listed out of order or wrong`);
    }
    check(errors.length === 0, "page errors: " + errors.join(" | "));
    await ctx.close();
  }

  // "+N more days": the first 10 days, a button for the rest; no result gives a plain message
  {
    const { ctx, page } = await open(browser, "en");
    console.log("finder more button and empty result");
    await page.evaluate(() => { document.getElementById("fNeed").value = "job"; document.getElementById("fLen").value = "60"; document.getElementById("fFind").click(); });
    const first = await page.evaluate(() => ({ rows: document.querySelectorAll("#finderOut .frow").length, btn: (document.getElementById("fMore") || {}).textContent }));
    check(first.rows === 10 && /^\+\d+ more days$/.test(first.btn || ""), `job 60 days: ${first.rows} rows, button "${first.btn}"`);
    const n = +(first.btn || "").match(/\d+/);
    await page.click("#fMore");
    check((await page.locator("#finderOut .frow").count()) === 10 + n && (await page.locator("#fMore").count()) === 0, "more button should show the remaining days");
    await page.evaluate(() => { document.getElementById("fNeed").value = "land"; document.getElementById("fLen").value = "7"; document.getElementById("fFind").click(); });
    const none = await page.evaluate(() => ({ rows: document.querySelectorAll("#finderOut .frow").length, txt: document.getElementById("finderOut").innerText }));
    check(none.rows === 0 && /longer range/.test(none.txt), "empty result should say so and suggest a longer range: " + none.txt);
    // The date in a header sets the page date
    await page.evaluate(() => { document.getElementById("fNeed").value = "job"; document.getElementById("fLen").value = "15"; document.getElementById("fFind").click(); });
    const iso = await page.evaluate(() => { const b = document.querySelectorAll("#finderOut .fdate")[2]; b.click(); return b.dataset.iso; });
    check((await page.inputValue("#date")) === iso, "tapping a header date should set the page date");
    // Default start is the current panchangam day; only the real today carries the Today label
    const def = await page.evaluate(() => ({ fd: document.getElementById("fDate").value, cd: isoDate(currentDay()) }));
    check(def.fd === def.cd, `default start ${def.fd} should be the current panchangam day ${def.cd}`);
    await page.evaluate(() => { document.getElementById("fDate").value = "2026-12-05"; document.getElementById("fNeed").value = "job"; document.getElementById("fLen").value = "7"; document.getElementById("fFind").click(); });
    const today = await page.evaluate(() => ({ marked: [...document.querySelectorAll("#finderOut .drow.today .dlabel b")].map((b) => b.textContent), lines: document.querySelectorAll("#finderOut .nowline").length }));
    check(today.marked.every((m) => m === "05/12") && today.marked.length === today.lines, "only 05/12 may be marked Today: " + JSON.stringify(today));
    await ctx.close();
  }

  // Town offset: hora times move by the offset
  {
    const { ctx, page } = await open(browser, "en");
    console.log("finder town offset");
    const snap = () => page.evaluate(() => {
      const st = finderState, out = {};
      for (let i = 0; i < st.len; i++) {
        const t = new Date(Date.UTC(st.start.Y, st.start.M - 1, st.start.D + i)), d = finderDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
        const list = finderWindows(st.need, d, janma >= 0);
        out[i] = { off: d.r.off, h0: d.r.horas[0].start, wins: list.map((w) => ({ i: w.i, s: w.s, e: w.e, full: Math.abs(w.s - d.r.horas[w.i].start) < 1e-6 && Math.abs(w.e - d.r.horas[w.i].end) < 1e-6 })) };
      }
      return out;
    });
    await find(page, "job", 15);
    const A = await snap();
    await page.evaluate(() => { const s = document.getElementById("city"), i = TOWNS.findIndex((x) => x[0] === "Hyderabad"); s.value = String(i); s.dispatchEvent(new Event("change")); });
    const B = await snap();
    let compared = 0;
    for (const k of Object.keys(A)) {
      const dl = B[k].off - A[k].off;
      check(dl !== 0, "Hyderabad should have an offset");
      check(Math.abs(B[k].h0 - A[k].h0 - dl) < 0.01, `day ${k}: hora times should move by the offset`);
      A[k].wins.filter((w) => w.full).forEach((w) => {
        const m = B[k].wins.find((x) => x.i === w.i && x.full);
        if (m) { compared++; check(Math.abs(m.s - w.s - dl) < 0.01 && Math.abs(m.e - w.e - dl) < 0.01, `day ${k} hora ${w.i}: window did not move by ${dl} min`); }
      });
    }
    check(compared >= 3, `only ${compared} windows compared across towns`);
    check((await page.locator("#finderOut .frow").count()) > 0, "finder should refresh after the town changes");
    await ctx.close();
  }

  // Both languages: heading, time format, no AM/PM in Telugu, disclaimer, birth-star hint
  for (const lang of ["te", "en"]) {
    const { ctx, page, errors } = await open(browser, lang);
    console.log(`finder text (${lang})`);
    await find(page, "vehicle", 60);
    const o = await page.evaluate(() => {
      const bar = document.querySelector("#finderOut .gbar");
      return { head: document.getElementById("finderHead").textContent, out: document.getElementById("finderRef").innerText, tip: bar.dataset.tip,
        hint: !document.getElementById("fHint").hidden, first: document.querySelector("#finderOut .fhead").innerText, need: document.getElementById("fNeed").options[0].textContent };
    });
    if (lang === "te") {
      check(/^\d\d\/\d\d నుండి 60 రోజుల్లో శుభ దినాలు$/.test(o.head), "Telugu heading: " + o.head);
      check(o.out.includes("ఇవి సాధారణ సూచనలు మాత్రమే; ముఖ్యమైన కార్యాలకు సిద్ధాంతి / పండితుని సంప్రదించండి"), "Telugu disclaimer missing");
      check(/(ఉ|ప|సా|రా|తె)\.\s?\d+\.\d\d ల \d+\.\d\d/.test(o.tip.replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ")), "Telugu tip time format: " + o.tip.replace(/<[^>]+>/g, ""));
      check(!/\b(AM|PM)\b/.test(o.out + o.tip), "Telugu finder shows AM/PM");
      check(/హోర/.test(o.tip) && !/హోరా[^ధ]/.test(o.tip), "Telugu tip should name the hora (హోర)");
    } else {
      check(/^Good days in 60 days from \d\d\/\d\d$/.test(o.head), "English heading: " + o.head);
      check(o.out.includes("These are general suggestions only; consult a siddhanti / pandit for important events."), "English disclaimer missing");
      check(/\d\d:\d\d [AP]M – \d\d:\d\d [AP]M/.test(o.tip.replace(/<[^>]+>/g, "")), "English tip time format: " + o.tip.replace(/<[^>]+>/g, ""));
    }
    check(o.hint, `${lang}: birth-star hint should show when none is set`);
    check(!/undefined|NaN/.test(o.out + o.tip), `${lang}: undefined/NaN in finder text`);
    check(/ · /.test(o.first), `${lang}: header line "${o.first}"`);
    check(errors.length === 0, "page errors: " + errors.join(" | "));
    await ctx.close();
  }

  // Rules link: every need leads to its own Guidance entry, both languages
  for (const lang of ["te", "en"]) {
    const { ctx, page } = await open(browser, lang);
    for (const need of ["land", "gold", "vehicle", "travel", "job", "study"]) {
      const r = await page.evaluate((n) => {
        document.getElementById("guideRef").open = false;
        document.getElementById("fNeed").value = n; document.getElementById("fLen").value = "60"; document.getElementById("fFind").click();
        const btn = document.getElementById("fRules"), vis = !!btn.offsetParent;
        btn.click();
        const t = document.getElementById("g-" + n);
        return { vis, open: document.getElementById("guideRef").open, found: !!t, inGuide: !!t && document.getElementById("guideRefBody").contains(t), txt: btn.textContent };
      }, need);
      check(r.vis && r.open && r.found && r.inGuide, `rules link ${need} (${lang}): ${JSON.stringify(r)}`);
    }
    await ctx.close();
  }

  // Speed: a 60-day search, then every need on the cached days
  {
    const { ctx, page } = await open(browser, "en");
    const ms = await page.evaluate(() => { const t = performance.now(); document.getElementById("fLen").value = "60"; document.getElementById("fFind").click(); return performance.now() - t; });
    console.log(`finder 60 days: ${Math.round(ms)} ms`);
    check(ms < 1000, `60-day search took ${Math.round(ms)} ms`);
    await ctx.close();
  }

  await browser.close();
  console.log(failures ? `${failures} finder check(s) failed` : "All finder checks passed");
  process.exit(failures ? 1 : 0);
})();
