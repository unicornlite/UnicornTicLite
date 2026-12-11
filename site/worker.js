"use strict";
let core = null;
async function load() {
  if (!core) {
    const res = await fetch("core.wasm");
    if (!res.ok) throw new Error("Mesin WASM gagal dimuat (" + res.status + ").");
    const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {});
    core = instance.exports;
  }
  return core;
}
const text = (c, ptr, len) =>
  new TextDecoder().decode(new Uint8Array(c.memory.buffer, ptr, len));

self.onmessage = async (e) => {
  try {
    const c = await load();
    const input = new Uint8Array(e.data.buffer || e.data);
    const ptr = c.utl_alloc(input.length);
    new Uint8Array(c.memory.buffer, ptr, input.length).set(input);
    const status = c.utl_patch_mode(ptr, input.length, e.data.mode || 0);
    c.utl_dealloc(ptr, input.length);
    if (status !== 0) throw new Error(text(c, c.utl_error_ptr(), c.utl_error_len()));
    const out = new Uint8Array(c.memory.buffer, c.utl_result_ptr(), c.utl_result_len()).slice();
    const meta = JSON.parse(text(c, c.utl_meta_ptr(), c.utl_meta_len()));
    self.postMessage({ ok: true, buffer: out.buffer, meta }, [out.buffer]);
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message || err) });
  }
};
