import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { applyAppearance, applyWeather, paris, phase, sky } from "./iris-weather.mjs";

test("Paris uses actual solar times including both twilight windows", () => {
  const hour = (minutes) => phase(minutes * 60, 480 * 60, 1020 * 60);
  assert.deepEqual([434, 435, 525, 526, 974, 975, 1065, 1066].map(hour),
    ["night", "dawn", "dawn", "day", "day", "dusk", "dusk", "night"]);
  assert.throws(() => phase(0, null, null));
});

test("precipitation, fog and cloud codes use distinct effects", () => {
  assert.deepEqual([0, 1, 2, 3, 48, 61, 77, 82, 85, 99].map(sky),
    ["clear", "clear", "cloud", "cloud", "fog", "rain", "snow", "rain", "snow", "storm"]);
  assert.throws(() => sky(100));
});

test("requests only Paris and weather parameters and uses the returned solar times", async () => {
  const now = 1797346800;
  let url;
  const result = await paris(now, async (request) => {
    url = new URL(request);
    return Response.json({
      current: { time: now, weather_code: 73 },
      daily: { sunrise: [now - 28000], sunset: [now + 600] },
    });
  });
  assert.equal(url.origin, "https://api.open-meteo.com");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    latitude: "48.86", longitude: "2.35", timezone: "Europe/Paris", timeformat: "unixtime",
    current: "weather_code", daily: "sunrise,sunset", forecast_days: "1",
  });
  assert.equal(result.hour, "dusk");
  assert.equal(result.condition, "snow");
  assert.equal(result.appearance, "light");
});

test("offline and stale responses use the Paris clock without replacing the sky", async () => {
  const now = Date.parse("2026-07-14T04:10:00Z") / 1000;
  const offline = async () => { throw new Error("offline"); };
  const stale = async () => Response.json({ current: { time: now - 7200 } });
  for (const request of [offline, stale]) {
    const result = await paris(now, request);
    assert.equal(result.hour, "dawn");
    assert.equal(result.condition, undefined);
    assert.equal(result.appearance, "light");
  }
  const winter = await paris(Date.parse("2026-12-16T07:10:00Z") / 1000, offline);
  assert.equal(winter.hour, "dawn");
  assert.equal(winter.appearance, "dark");
});

test("changes just the two tokens in a copy of the published theme", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "iris-test-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const file = join(folder, "theme.json");
  const source = new URL("../themes/citadelle-la-speciale/theme.json", import.meta.url);
  const original = readFileSync(source, "utf8");
  writeFileSync(file, original);
  const mode = statSync(file).mode;
  const night = { hour: "night", condition: "rain" };
  assert.equal(applyWeather(file, night), true);
  assert.equal(applyWeather(file, night), false);
  assert.equal(applyWeather(file, { hour: "dawn" }), true);
  assert.equal(readFileSync(file, "utf8"), original.replace(
    "--iris-hour:day;--iris-sky:clear", "--iris-hour:dawn;--iris-sky:rain"));
  assert.equal(statSync(file).mode, mode);
  writeFileSync(file, original.replace("--iris-hour:day", "--iris-hour:day;--iris-sky:clear;--iris-hour:day"));
  assert.throws(() => applyWeather(file, night), /Publish/);
  writeFileSync(file, '{"css":"body{}"}');
  assert.throws(() => applyWeather(file, night), /Publish/);
  assert.equal(readFileSync(file, "utf8"), '{"css":"body{}"}');
});

test("twilight spans the exact transitions without extra network calls", async () => {
  let calls = 0;
  const request = async () => { calls++; throw new Error("offline"); };
  const times = { sunrise: 30000, sunset: 60000 };
  for (const [time, appearance] of [[29999, "dark"], [30000, "light"], [59999, "light"], [60000, "dark"]]) {
    const sun = await paris(time, request, { ...times, checked: time - 1799 });
    assert.equal(sun.appearance, appearance);
    assert.equal(sun.hour, time < 40000 ? "dawn" : "dusk");
    assert.equal(sun.checked, time - 1799);
  }
  assert.equal(calls, 0);
  const sunset = await paris(60000, request, { ...times, checked: 58200 });
  assert.equal(calls, 1);
  assert.equal(sunset.appearance, "dark");
  assert.equal(sunset.sunset, times.sunset);
});

test("solar mode only changes Citadelle's appearance and its generation", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "iris-settings-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const file = join(folder, "settings.json");
  assert.equal(applyAppearance(file, "light"), false);
  assert.throws(() => applyAppearance(file, "unknown"), /Invalid appearance/);
  const original = {
    defaultTheme: "citadelle-la-speciale", defaultAppearance: "light",
    defaultThemeSetAt: "2026-01-02T03:04:05.000Z", unrelated: { keep: true },
  };
  writeFileSync(file, JSON.stringify(original), { mode: 0o600 });
  assert.equal(applyAppearance(file, "dark"), true);
  const dark = JSON.parse(readFileSync(file, "utf8"));
  assert.ok(Number.isFinite(Date.parse(dark.defaultAppearanceSetAt)));
  assert.deepEqual(dark, { ...original, defaultAppearance: "dark",
    defaultAppearanceSetAt: dark.defaultAppearanceSetAt });
  assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.equal(applyAppearance(file, "dark"), false);
  assert.equal(applyAppearance(file, "light"), true);
  const other = JSON.stringify({ ...original, defaultTheme: "another" });
  writeFileSync(file, other);
  assert.equal(applyAppearance(file, "dark"), false);
  assert.equal(readFileSync(file, "utf8"), other);
});
