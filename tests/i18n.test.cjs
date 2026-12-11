const assert = require("assert");
const fs = require("fs");
const path = require("path");
const text = require("../site/i18n.js");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "site/index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "site/app.js"), "utf8");
assert.deepEqual(Object.keys(text.en).sort(), Object.keys(text.id).sort());

const required = new Set();
for (const match of html.matchAll(/data-i18n(?:-html|-placeholder|-aria)?="([^"]+)"/g)) required.add(match[1]);
for (const match of app.matchAll(/\bt\("([^"]+)"\)/g)) required.add(match[1]);
for (const match of app.matchAll(/:\s*"(error[^"]+)"/g)) required.add(match[1]);
for (const key of ["sourceProvider", "sourceHeader", "sourceBitrate", "variantStandard", "variantHd", "variantWatermark", "yes", "no"]) required.add(key);

for (const language of ["id", "en"]) {
  for (const key of required) assert.ok(text[language][key], `${language} missing ${key}`);
  for (const [key, value] of Object.entries(text[language])) {
    assert.equal(typeof value, "string", `${language}.${key}`);
    assert.ok(value.trim(), `${language}.${key} is empty`);
    assert.doesNotMatch(value, /—|wadah berkas|indeks berkas|jam film|kepala berkas|bingkai per detik|pemampatan|HIDZZ|CompressBase|Zilem/i);
  }
}
for (const key of Object.keys(text.id)) {
  const variables = (value) => [...value.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]).sort();
  assert.deepEqual(variables(text.en[key]), variables(text.id[key]), `${key} variables`);
}
assert.equal(text.id.prepareTab, "Siapkan Video");
assert.equal(text.en.prepareTab, "Prepare Video");
assert.match(text.en.errorInvalidInput, /public TikTok video link/);
assert.doesNotMatch(Object.values(text.en).join(" "), /Masukkan|Tunggu|Penyedia|berkas|tautan/i);
assert.doesNotMatch(Object.values(text.id).concat(Object.values(text.en)).join(" "), /metadata|timescale|header MP4|MP4 header|container|codec|bitrate|varian|variant|penyedia|provider|cache|inference|VRAM|fragmented|struktur file|file structure|browser|server|kompresi|compression/i);
console.log(`i18n ok: ${Object.keys(text.id).length} keys in ID and EN`);
