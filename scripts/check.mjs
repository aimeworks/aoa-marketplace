// Checks marketplace.json: every entry is well formed and its ZIP matches the listed digest, ID and version.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const MAX_ZIP_BYTES = 16 * 1024 * 1024;
const CATEGORIES = ["provider", "channel", "bot", "workflow", "theme"];
const { plugins } = JSON.parse(readFileSync(new URL("../marketplace.json", import.meta.url), "utf8"));
if (!Array.isArray(plugins)) throw new Error("marketplace.json needs a plugins array");

const problems = [];
const seen = new Set();
for (const entry of plugins) {
  const label = `${entry.publisher}/${entry.id}@${entry.version}`;
  const expect = (ok, message) => { if (!ok) problems.push(`${label}: ${message}`); return Boolean(ok); };
  const valid = [
    expect(/^[a-z0-9][a-z0-9-]{0,63}$/.test(entry.id ?? ""), "id must be lowercase letters, digits and dashes"),
    expect(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(entry.publisher ?? ""), "publisher is missing or invalid"),
    expect(/^\d+\.\d+\.\d+$/.test(entry.version ?? ""), "version must be x.y.z"),
    expect(entry.name && entry.description, "name and description are required"),
    expect(CATEGORIES.includes(entry.category), `category must be one of ${CATEGORIES.join(", ")}`),
    expect(/^[a-f0-9]{64}$/.test(entry.sha256 ?? ""), "sha256 must be 64 lowercase hex characters"),
    expect(/^https:\/\/[^?#]+\.zip$/.test(entry.sourceUrl ?? ""), "sourceUrl must be an https link to a .zip"),
    expect(!seen.has(label), "listed twice"),
  ].every(Boolean);
  seen.add(label);
  if (!valid) continue;

  const response = await fetch(entry.sourceUrl, { signal: AbortSignal.timeout(30_000) }).catch((error) => error);
  if (!expect(response instanceof Response && response.ok, `download failed (${response.status ?? response.message})`)) continue;
  const zip = Buffer.from(await response.arrayBuffer());
  expect(zip.length <= MAX_ZIP_BYTES, "ZIP is larger than 16 MiB");
  if (!expect(createHash("sha256").update(zip).digest("hex") === entry.sha256, "ZIP does not match sha256")) continue;

  const dir = mkdtempSync(path.join(tmpdir(), "marketplace-"));
  try {
    const file = path.join(dir, "plugin.zip");
    writeFileSync(file, zip);
    const manifest = JSON.parse(execFileSync("unzip", ["-p", file, "plugin.json"], { encoding: "utf8" }));
    expect(manifest.id === entry.id, `plugin.json has id ${manifest.id}`);
    expect(manifest.version === entry.version, `plugin.json has version ${manifest.version}`);
  } catch (error) {
    expect(false, `cannot read plugin.json from the ZIP (${error.message.split("\n")[0]})`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${plugins.length} entries OK`);
