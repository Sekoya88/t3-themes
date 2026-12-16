import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { applyWeather, paris, phase, sky } from "./iris-weather.mjs";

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
  assert.deepEqual(result, { hour: "dusk", condition: "snow" });
});

test("offline and stale responses use the Paris clock without replacing the sky", async () => {
  const now = Date.parse("2026-07-14T04:10:00Z") / 1000;
  const offline = async () => { throw new Error("offline"); };
  const stale = async () => Response.json({ current: { time: now - 7200 } });
  assert.deepEqual(await paris(now, offline), { hour: "dawn" });
  assert.deepEqual(await paris(now, stale), { hour: "dawn" });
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
