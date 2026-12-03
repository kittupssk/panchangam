// Town list: two groups, and towns in other states use their own latitude for sunrise/sunset.
const { chromium } = require("playwright");
const path = require("path");
let failures = 0;
const check = (ok, m) => { if (!ok) { failures++; console.log("  FAIL " + m); } };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ timezoneId: "Asia/Kolkata" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { try { localStorage.clear(); localStorage.setItem("hora-lang", "en"); } catch (e) {} });
  await page.goto("file://" + path.join(__dirname, "..", "index.html"));
  await page.fill("#date", "2026-12-21");
  await page.dispatchEvent("#date", "input");
  const groups = await page.evaluate(() => [...document.querySelectorAll("#city optgroup")].map((g) => g.children.length));
  check(groups.length === 2 && groups.every((n) => n > 0), "town list should have 2 non-empty groups: " + groups.join(","));
  check(await page.evaluate(() => document.querySelector("#city optgroup").children[0].textContent.startsWith("Rajahmundry")), "Rajahmundry should be first");
  const shown = (t) => page.evaluate((t) => {
    const i = TOWNS.findIndex((x) => x[0] === t), s = document.getElementById("city");
    s.value = String(i); s.dispatchEvent(new Event("change"));
    const tw = TOWNS[i], base = istMidnight(2026, 12, 21), ev = PJ.sunEvents(2026, 12, 21, tw[3], tw[4]);
    const r = compute();
    return { rise: r.sunrise + r.off - (ev.rise - base) / 60000, set: r.sunset + r.off - (ev.set - base) / 60000, grp: tw[5] };
  }, t);
  for (const t of ["New Delhi", "Srinagar", "Thiruvananthapuram", "Kolkata", "Mumbai", "Guwahati"]) {
    const d = await shown(t);
    check(d.grp === "in" && Math.abs(d.rise) <= 1 && Math.abs(d.set) <= 1, `${t}: sunrise/sunset should follow its own latitude (off by ${d.rise.toFixed(1)}/${d.set.toFixed(1)} min)`);
  }
  // Telugu-state towns keep the standard offset method: sunrise = Rajahmundry's minus the offset
  const hyd = await page.evaluate(() => {
    const i = TOWNS.findIndex((x) => x[0] === "Hyderabad"), s = document.getElementById("city");
    s.value = String(i); s.dispatchEvent(new Event("change"));
    const r = compute(), raw = daySun(2026, 12, 21, true);
    return r.sunrise - raw.sunrise;
  });
  check(hyd === 0, "Hyderabad should use the standard offset only");
  // "None" option: the reader's own offset moves sunrise/sunset and survives a reload
  const none = await page.evaluate(() => {
    const s = document.getElementById("city"), before = compute().sunrise + compute().off;
    s.value = "-1"; s.dispatchEvent(new Event("change"));
    const o = document.getElementById("offset"); o.value = "-20"; o.dispatchEvent(new Event("input"));
    document.getElementById("apply").click();
    const r = compute(), raw = daySun(2026, 12, 21, true);
    return { last: s.options[s.options.length - 1].value, diff: r.sunrise - raw.sunrise, off: r.off, note: document.getElementById("cityNote").textContent, val: s.value };
  });
  check(none.last === "-1" && none.val === "-1", "None should be the last option and selectable");
  check(none.off === 20 && none.diff === 0, "None: own offset should apply (off " + none.off + ")");
  await page.evaluate(() => { save(); document.getElementById("city").value = "0"; loadPrefs(); });
  check(await page.inputValue("#city") === "-1" && await page.inputValue("#offset") === "-20", "None and its offset should be kept on this device");
  check(errors.length === 0, "page errors: " + errors.join(" | "));
  await browser.close();
  console.log(failures ? `${failures} town check(s) failed` : "All town checks passed");
  process.exit(failures ? 1 : 0);
})();
