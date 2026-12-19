import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const read = (file) => readFileSync(file, "utf8");
// Keep validating older downloads without listing them in the gallery.
const legacyThemes = new Set(["ai-dungeon-citadelle-v5", "citadelle-astra", "leo-dungeon-claude"]);
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const titlePattern =
  /^(feat|fix|hotfix|docs|style|refactor|perf|test|build|ci|chore|revert|dx)\([a-z0-9.,/_-]+\)!?: \S.* [A-Z]+-\d+$/i;

function checkPullRequest(pr) {
  assert(
    titlePattern.test(pr.title) || /^RFD \d+: /i.test(pr.title),
    "Expected a scoped title ending in a ticket ID, e.g. feat(themes): add Aurora - TECH-000",
  );
  assert(!pr.labels.some(({ name }) => name === "do-not-merge"), "Merge blocked by label");
}

function checkPalette(colors) {
  assert(colors && typeof colors === "object" && !Array.isArray(colors), "Invalid palette");
  assert(Object.keys(colors).length > 0, "Empty palette");
  for (const value of Object.values(colors)) {
    assert(typeof value === "string" && value.trim(), "Expected a CSS color string");
  }
}

function checkTheme(id, gallery) {
  assert(idPattern.test(id), "Use a lowercase, hyphenated theme ID");
  const directory = `themes/${id}`;
  const file = `${directory}/theme.json`;
  assert(statSync(file).size <= 262144, "Theme exceeds 256 KiB");
  const source = read(file);
  const theme = JSON.parse(source);
  assert.equal(theme.id, id, "Folder and theme ID must match");
  assert.equal(theme.version, 1);
  assert(typeof theme.name === "string" && theme.name.trim() && theme.name.length <= 48);
  assert(typeof (theme.css ?? "") === "string" && (theme.css ?? "").length <= 100000);
  assert(!/data-sidebar-row\$=|\/Users\/|\/home\/|file:\/\/|localhost|worktreePath/i.test(source),
    "Remove machine-specific data before sharing");
  assert(!/@import|image-set\s*\(|url\(\s*["']?(?!data:|#)[a-z]+:/i.test(theme.css ?? ""),
    "Use embedded artwork");
  const listed = !legacyThemes.has(id);
  if (listed) assert(gallery.includes(`(${file})`), "Missing gallery entry");
  checkPalette(theme.colors);
  const modes = [theme.appearance, ...Object.keys(theme.variants ?? {})];
  assert.equal(new Set(modes).size, modes.length, "Duplicate appearance");
  for (const mode of modes) {
    assert(["light", "dark"].includes(mode), "Unknown appearance");
    if (mode !== theme.appearance) checkPalette(theme.variants[mode]);
    const preview = `${directory}/${mode}.png`;
    if (listed) assert(gallery.includes(`(${preview})`), "Missing preview in README");
    assert.equal(readFileSync(preview).subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  }
  console.log(`✓ ${id} (${modes.join(", ")})`);
}

if (process.env.GITHUB_EVENT_NAME === "pull_request") {
  checkPullRequest(JSON.parse(read(process.env.GITHUB_EVENT_PATH)).pull_request);
}
const gallery = read("README.md");
const folders = readdirSync("themes", { withFileTypes: true }).filter((entry) => entry.isDirectory());
assert(folders.length > 0, "Add at least one theme");
for (const { name } of folders) checkTheme(name, gallery);
