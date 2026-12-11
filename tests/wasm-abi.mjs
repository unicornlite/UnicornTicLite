// Tes ABI WASM dari Node: node tests/wasm-abi.mjs <input.mp4> <output.mp4>
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert";

const [input, output, modeArg] = process.argv.slice(2);
const mode = +(modeArg || 0);
const wasm = readFileSync(new URL("../site/core.wasm", import.meta.url));
const { instance } = await WebAssembly.instantiate(wasm, {});
const c = instance.exports;
const data = readFileSync(input);
const ptr = c.utl_alloc(data.length);
new Uint8Array(c.memory.buffer, ptr, data.length).set(data);
const status = c.utl_patch_mode(ptr, data.length, mode);
c.utl_dealloc(ptr, data.length);
const text = (p, l) => new TextDecoder().decode(new Uint8Array(c.memory.buffer, p, l));
assert.equal(status, 0, text(c.utl_error_ptr(), c.utl_error_len()));
const out = Buffer.from(new Uint8Array(c.memory.buffer, c.utl_result_ptr(), c.utl_result_len()));
const meta = JSON.parse(text(c.utl_meta_ptr(), c.utl_meta_len()));

// Urutan box harus ftyp, moov, free, mdat
const kinds = [];
for (let p = 0; p < out.length;) {
  const size = out.readUInt32BE(p) || out.length - p;
  kinds.push(out.toString("ascii", p + 4, p + 8));
  p += size === 1 ? Number(out.readBigUInt64BE(p + 8)) : size;
}
assert.deepEqual(kinds, mode ? ["ftyp","mdat","moov"] : ["ftyp", "moov", "free", "mdat"]);
assert.ok(out.includes("UnicornTicLite"));
writeFileSync(output, out);
console.log(JSON.stringify({ meta, kinds, in: data.length, out: out.length }));
