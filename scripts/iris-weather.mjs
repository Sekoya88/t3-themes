import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, truncateSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(import.meta.url);
const directory = join(homedir(), ".local/share/t3-iris");
const errorLog = join(directory, "weather-errors.log");
const cache = join(directory, "sun.json");
const data = join(homedir(), ".t3/userdata");
const theme = join(data, "themes/citadelle-la-speciale.json");
const settings = join(data, "settings.json");
const markers = /--iris-hour:(dawn|day|dusk|night);--iris-sky:(clear|cloud|fog|rain|storm|snow)/;
const city = "Europe/Paris";
const forecast = "https://api.open-meteo.com/v1/forecast?" + new URLSearchParams({
  latitude: "48.86", longitude: "2.35", timezone: city, timeformat: "unixtime",
  current: "weather_code", daily: "sunrise,sunset", forecast_days: "1",
});

export function sky(code) {
  if ([0, 1].includes(code)) return "clear";
  if ([2, 3].includes(code)) return "cloud";
  if ([45, 48].includes(code)) return "fog";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ([95, 96, 99].includes(code)) return "storm";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rain";
  throw new Error("Unrecognized weather code");
}

export function phase(now, sunrise, sunset) {
  if (!Number.isFinite(sunrise) || !Number.isFinite(sunset) || sunrise >= sunset) {
    throw new Error("Missing solar times");
  }
  const twilight = 45 * 60;
  if (Math.abs(now - sunrise) <= twilight) return "dawn";
  if (Math.abs(now - sunset) <= twilight) return "dusk";
  return now > sunrise && now < sunset ? "day" : "night";
}

function sunlight(now, sunrise, sunset) {
  const hour = phase(now, sunrise, sunset);
  const appearance = now >= sunrise && now < sunset ? "light" : "dark";
  return { hour, appearance, sunrise, sunset };
}

function offline(now, previous) {
  if (previous && now >= previous.sunrise - 12 * 3600 && now < previous.sunset + 4 * 3600) {
    return sunlight(now, previous.sunrise, previous.sunset);
  }
  // Approximate mid-month Paris sunrise and sunset in UTC minutes, independent of DST.
  const month = new Date(now * 1000).getUTCMonth();
  const midnight = now - now % 86400;
  const rise = [460, 425, 365, 300, 250, 225, 245, 285, 330, 375, 420, 455][month];
  const set = [985, 1045, 1095, 1145, 1190, 1200, 1190, 1145, 1085, 1020, 975, 955][month];
  return sunlight(now, midnight + rise * 60, midnight + set * 60);
}

export async function paris(now = Date.now() / 1000, request = fetch, previous) {
  // The local clock ticks once a minute. Only the half-hour refresh contacts Open-Meteo.
  if (previous && now >= previous.checked && now - previous.checked < 1800) {
    return { ...sunlight(now, previous.sunrise, previous.sunset), checked: previous.checked };
  }
  try {
    const response = await request(forecast, { signal: AbortSignal.timeout(8000), redirect: "error" });
    if (!response.ok) throw new Error(`Open-Meteo HTTP ${response.status}`);
    const { current, daily } = await response.json();
    if (!(Math.abs(current.time - now) < 3600)) throw new Error("Stale forecast");
    const sun = sunlight(now, daily.sunrise[0], daily.sunset[0]);
    return { ...sun, condition: sky(current.weather_code), checked: now };
  } catch (error) {
    console.warn("Keeping the last sky and using the Paris clock.", error.message);
    return { ...offline(now, previous), checked: now };
  }
}

function readSun() {
  try {
    const sun = JSON.parse(readFileSync(cache, "utf8"));
    if (Number.isFinite(sun?.checked) && Number.isFinite(sun.sunrise)
      && Number.isFinite(sun.sunset) && sun.sunset > sun.sunrise) return sun;
  } catch (error) {
    if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
  }
}

function readTheme(path) {
  const raw = readFileSync(path, "utf8");
  const { css } = JSON.parse(raw);
  const pairs = new RegExp(markers, "g");
  if (typeof css !== "string" || css.match(pairs)?.length !== 1 || raw.match(pairs)?.length !== 1) {
    throw new Error("Publish Citadelle · La Spéciale with Iris before enabling weather.");
  }
  return raw;
}

export function applyWeather(path, { hour, condition }) {
  const original = readTheme(path);
  const updated = original.replace(markers, (_, previousHour, previousSky) =>
    `--iris-hour:${hour};--iris-sky:${condition ?? previousSky}`);
  return replaceFile(path, original, updated);
}

export function applyAppearance(path, appearance) {
  if (!["light", "dark"].includes(appearance)) throw new Error("Invalid appearance");
  if (!statSync(path, { throwIfNoEntry: false })) return false;
  const original = readFileSync(path, "utf8");
  const config = JSON.parse(original);
  if (config.defaultTheme !== "citadelle-la-speciale") return false;
  if (config.defaultAppearance === appearance) return false;

  // T3 Nightly 0.1.16 applies each appearance timestamp once. Its CLI sets only theme IDs.
  const updated = JSON.stringify({
    ...config, defaultAppearance: appearance, defaultAppearanceSetAt: new Date().toISOString(),
  }, null, 2) + (original.endsWith("\n") ? "\n" : "");
  return replaceFile(path, original, updated);
}

function replaceFile(path, original, updated) {
  if (original === updated) return false;

  // T3 watches this directory. Never expose a partial JSON file or overwrite an intervening edit.
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, updated, { mode: 0o600, flag: "wx" });
    chmodSync(temporary, statSync(path).mode & 0o777);
    if (readFileSync(path, "utf8") !== original) throw new Error("File changed during update");
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
  return true;
}

async function schedule(action, solar) {
  if (process.platform !== "darwin") throw new Error("Automatic updates require macOS");
  const label = "com.sekoya88.t3-iris-weather";
  const domain = `gui/${process.getuid()}`;
  const agents = join(homedir(), "Library/LaunchAgents");
  const plist = join(agents, label + ".plist");
  const script = join(directory, "iris-weather.mjs");
  const launch = (...args) => execFileSync("/bin/launchctl", args, { stdio: "pipe" });
  if (action === "install") readTheme(theme);
  let isLoaded = false;
  try {
    launch("print", domain + "/" + label);
    isLoaded = true;
  } catch (error) {
    if (error.status !== 113) throw error;
  }
  if (isLoaded) launch("bootout", domain + "/" + label);
  if (action === "uninstall") {
    rmSync(plist, { force: true });
    rmSync(script, { force: true });
    rmSync(cache, { force: true });
    return;
  }

  // Run a fixed copy so pulling a branch never changes the scheduled program.
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  mkdirSync(agents, { recursive: true });
  writeFileSync(script, readFileSync(source), { mode: 0o600 });
  const job = {
    Label: label,
    ProgramArguments: [process.execPath, script, solar ? "solar" : "update"],
    StandardErrorPath: errorLog,
    RunAtLoad: true,
    StartInterval: solar ? 60 : 1800,
  };
  const xml = execFileSync("/usr/bin/plutil", ["-convert", "xml1", "-o", "-", "--", "-"], {
    input: JSON.stringify(job),
  });
  writeFileSync(plist, xml, { mode: 0o600 });
  // bootout may still be releasing the label when an existing installation is updated.
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      return launch("bootstrap", domain, plist);
    } catch (error) {
      if (!isLoaded || error.status !== 5 || attempt === 4) throw error;
      await delay(400);
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === source) {
  const action = process.argv[2] ?? "update";
  if (action === "update" || action === "solar") {
    // A missing theme can otherwise produce a stack trace every minute for months.
    if (statSync(errorLog, { throwIfNoEntry: false })?.size > 1024 * 1024) truncateSync(errorLog);
    readTheme(theme);
    const solar = action === "solar";
    const previous = solar ? readSun() : undefined;
    const weather = await paris(Date.now() / 1000, fetch, previous);
    if (solar && previous?.checked !== weather.checked) {
      const { checked, sunrise, sunset } = weather;
      mkdirSync(directory, { recursive: true, mode: 0o700 });
      writeFileSync(cache, JSON.stringify({ checked, sunrise, sunset }), { mode: 0o600 });
    }
    const changed = applyWeather(theme, weather);
    if (solar) applyAppearance(settings, weather.appearance);
    console.log("Paris", weather, changed ? "updated" : "unchanged");
  } else if (action === "install" || action === "uninstall") {
    await schedule(action, process.argv[3] === "--solar");
  } else {
    throw new Error("Use update, solar, install [--solar] or uninstall");
  }
}
