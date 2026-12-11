"use strict";
// Lihat Analitik: server hanya menerima tautan/ID video publik.
// Metadata dari penyedia data publik TikWM (tanpa akun, tanpa cookie),
// Kualitas file dibaca dari header MP4 varian playback apabila tersedia.
// Tautan tidak disimpan; cache singkat memakai hash di memori proses saja.
const crypto = require("crypto");

const cache = new Map(); // hash -> {at, body}
const hits = new Map();  // ip -> [waktu]
let lastProviderCall = 0;

function cleanInput(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (/^\d{15,20}$/.test(s)) return s;
  let u;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const h = u.hostname.toLowerCase();
  if (!(h === "tiktok.com" || h.endsWith(".tiktok.com"))) return null;
  if (u.username || u.password || s.length > 500) return null;
  return "https://" + h + u.pathname;
}

async function timedFetch(url, opts = {}, ms = 10000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...opts, signal: c.signal, redirect: "follow" }); }
  finally { clearTimeout(t); }
}

const num = (v) => (Number.isFinite(+v) && v !== null && v !== "" ? +v : null);
const str = (v) => (typeof v === "string" && v ? v : null);
function absUrl(v) {
  if (!str(v)) return null;
  try { return new URL(v, "https://www.tikwm.com").href; } catch { return null; }
}

// --- Parser header MP4 ---
function boxes(d, start, end) {
  const out = []; let p = start;
  while (p + 8 <= end && p + 8 <= d.length) {
    let size = d.readUInt32BE(p); const kind = d.toString("latin1", p + 4, p + 8); let head = 8;
    if (size === 1) { if (p + 16 > d.length) break; size = Number(d.readBigUInt64BE(p + 8)); head = 16; }
    else if (size === 0) size = end - p;
    if (size < head) break;
    out.push({ start: p, size, head, kind });
    p += size;
  }
  return out;
}
const find = (bs, k) => bs.find((b) => b.kind === k);
function parseMoov(d, moov) {
  const info = {};
  const kids = boxes(d, moov.start + moov.head, Math.min(moov.start + moov.size, d.length));
  const mv = find(kids, "mvhd");
  if (mv) {
    const p = mv.start + mv.head, v = d[p];
    const ts = d.readUInt32BE(p + (v === 1 ? 20 : 12));
    const dur = v === 1 ? Number(d.readBigUInt64BE(p + 24)) : d.readUInt32BE(p + 16);
    if (ts) info.durasiDetik = +(dur / ts).toFixed(3);
  }
  for (const trak of kids.filter((b) => b.kind === "trak")) {
    try {
      const tk = boxes(d, trak.start + trak.head, trak.start + trak.size);
      const mdia = find(tk, "mdia"); if (!mdia) continue;
      const mk = boxes(d, mdia.start + mdia.head, mdia.start + mdia.size);
      const hdlr = find(mk, "hdlr"), mdhd = find(mk, "mdhd");
      const kind = hdlr ? d.toString("latin1", hdlr.start + hdlr.head + 8, hdlr.start + hdlr.head + 12) : "";
      const v = d[mdhd.start + mdhd.head];
      const ts = d.readUInt32BE(mdhd.start + mdhd.head + (v === 1 ? 20 : 12));
      const minf = find(mk, "minf");
      const stbl = find(boxes(d, minf.start + minf.head, minf.start + minf.size), "stbl");
      const sk = boxes(d, stbl.start + stbl.head, stbl.start + stbl.size);
      const stsd = find(sk, "stsd");
      let codec = null, w = 0, h = 0, saluran = null, bitAudio = null, laju = null;
      if (stsd && d.readUInt32BE(stsd.start + stsd.head + 4) > 0) {
        const e = stsd.start + stsd.head + 8;
        codec = d.toString("latin1", e + 4, e + 8).replace(/[^\x20-\x7e]/g, "?");
        if (kind === "vide") { w = d.readUInt16BE(e + 32); h = d.readUInt16BE(e + 34); }
        if (kind === "soun" && e + 36 <= d.length) {
          saluran = d.readUInt16BE(e + 24) || null;
          bitAudio = d.readUInt16BE(e + 26) || null;
          laju = (d.readUInt32BE(e + 32) >>> 16) || null;
        }
      }
      if (kind === "vide" && !info.video) {
        let fps = null, bingkai = null;
        const stts = find(sk, "stts");
        if (stts) {
          const p = stts.start + stts.head, n = d.readUInt32BE(p + 4);
          let samples = 0, units = 0;
          for (let i = 0; i < n && p + 16 + i * 8 <= d.length; i++) {
            const c = d.readUInt32BE(p + 8 + i * 8);
            samples += c; units += c * d.readUInt32BE(p + 12 + i * 8);
          }
          if (units && ts) { fps = +(samples * ts / units).toFixed(2); bingkai = samples; }
        }
        info.video = { codec, lebar: w || null, tinggi: h || null, fps, jumlahBingkai: bingkai };
      }
      if (kind === "soun" && !info.audio) info.audio = { codec, lajuContoh: laju || ts || null, saluran, bit: bitAudio };
    } catch { /* track aneh dilewati, bukan ditebak */ }
  }
  return info;
}
function brands(d) {
  const f = find(boxes(d, 0, d.length), "ftyp");
  if (!f || f.start + f.size > d.length) return {};
  const clean = (p) => d.toString("latin1", p, p + 4).replace(/[^\x20-\x7e]/g, "").trim();
  const kompatibel = [];
  for (let p = f.start + f.head + 8; p + 4 <= f.start + f.size; p += 4) if (clean(p)) kompatibel.push(clean(p));
  return { merekUtama: clean(f.start + f.head) || null, versiMerek: d.readUInt32BE(f.start + f.head + 4), merekKompatibel: kompatibel };
}
function parseMp4Buffer(d) {
  const top = boxes(d, 0, d.length);
  const moov = find(top, "moov");
  return moov && moov.start + moov.size <= d.length ? { ...brands(d), ...parseMoov(d, moov) } : null;
}

const HOST_OK = /(^|\.)(tikwm\.com|tiktokcdn\.com|tiktokcdn-us\.com|tiktokcdn-eu\.com|tiktokv\.com|byteoversea\.com|akamaized\.net)$/;
async function readHeader(url) {
  let u; try { u = new URL(url); } catch { return null; }
  if (u.protocol !== "https:" || !HOST_OK.test(u.hostname)) return null;
  const range = async (a, b) => {
    const r = await timedFetch(url, { headers: { Range: `bytes=${a}-${b}` } }, 8000);
    if (!r.ok && r.status !== 206) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length > 3 * 1024 * 1024 ? buf.subarray(0, 3 * 1024 * 1024) : buf;
  };
  try {
    const head = await range(0, 1024 * 1024 - 1);
    if (!head) return null;
    const direct = parseMp4Buffer(head);
    if (direct) return direct;
    // Metadata di akhir file: ukuran box awal menunjukkan posisi box berikutnya.
    let pos = 0;
    for (let i = 0; i < 8; i++) {
      const bs = pos === 0 ? boxes(head, 0, head.length) : null;
      const list = bs || [];
      if (!list.length) break;
      const last = list[list.length - 1];
      if (last.kind === "moov") break;
      pos = last.start + last.size;
      const tail = await range(pos, pos + 2 * 1024 * 1024 - 1);
      if (!tail) return null;
      const moov = find(boxes(tail, 0, tail.length), "moov");
      if (moov && moov.start + moov.size <= tail.length) return { ...brands(head), ...parseMoov(tail, moov) };
      return null;
    }
  } catch { return null; }
  return null;
}

function normalize(d) {
  const a = d.author || {}, m = d.music_info || {}, c = d.commerce_info || {};
  const bool = (v) => typeof v === "boolean" ? v : null;
  const id = str(String(d.id || ""));
  const varian = [];
  for (const [jenis, u, s] of [
    ["standard", d.play, d.size],
    ["hd", d.hdplay, d.hd_size],
    ["watermark", d.wmplay, d.wm_size],
  ]) if (absUrl(u)) varian.push({ jenis, ukuranByte: num(s), _url: absUrl(u) });
  const statistik = {
    ditonton: num(d.play_count), disukai: num(d.digg_count), komentar: num(d.comment_count),
    dibagikan: num(d.share_count), disimpan: num(d.collect_count), diunduh: num(d.download_count),
  };
  const persen = (v) => v != null && statistik.ditonton ? +(v / statistik.ditonton * 100).toFixed(2) : null;
  const interaksi = [statistik.disukai, statistik.komentar, statistik.dibagikan, statistik.disimpan]
    .filter((v) => v != null);
  const anchors = Array.isArray(d.anchors) ? d.anchors : [];
  return {
    informasi: {
      id, idMedia: str(d.aweme_id), wilayah: str(d.region),
      keterangan: str(d.title),
      deskripsiKonten: Array.isArray(d.content_desc) ? d.content_desc.filter((x) => typeof x === "string" && x) : [],
      dibuatPada: num(d.create_time), durasiDetik: num(d.duration),
      sampul: absUrl(d.origin_cover || d.cover),
      urlKanonis: id && str(a.unique_id) ? "https://www.tiktok.com/@" + encodeURIComponent(a.unique_id) + "/video/" + id : null,
      jumlahGambar: Array.isArray(d.images) && d.images.length ? d.images.length : null,
      pembuat: { id: str(String(a.id || "")) || null, namaPengguna: str(a.unique_id),
        namaTampil: str(a.nickname), foto: absUrl(a.avatar) },
      musik: { id: str(String(m.id || "")) || null, judul: str(m.title), artis: str(m.author),
        album: str(m.album), durasiDetik: num(m.duration), dibuatPada: num(m.create_time),
        sampul: absUrl(m.cover), asli: bool(m.original) },
    },
    statistik,
    hitungan: {
      totalInteraksi: interaksi.length ? interaksi.reduce((x, y) => x + y, 0) : null,
      rasioInteraksiPersen: interaksi.length ? persen(interaksi.reduce((x, y) => x + y, 0)) : null,
      rasioSukaPersen: persen(statistik.disukai), rasioKomentarPersen: persen(statistik.komentar),
      rasioBagikanPersen: persen(statistik.dibagikan), rasioSimpanPersen: persen(statistik.disimpan),
    },
    // Hanya field eksplisit penyedia. Tidak ada field shadow ban dalam skema ini;
    // kode numerik dipertahankan apa adanya karena artinya tidak didokumentasikan.
    statusPenyedia: {
      iklan: bool(d.is_ad), dapatDipromosikan: bool(c.adv_promotable),
      undanganIklanLelang: bool(c.auction_ad_invited),
      sumberIklanKode: num(c.ad_source), iklanPengalihanKode: num(c.is_diversion_ad),
      jenisKontenBermerekKode: num(c.branded_content_type),
      filterKataKomentar: bool(c.with_comment_filter_words),
      pengaturanKomentarKode: num(d.item_comment_settings),
      flagNffNr: bool(d.is_nff_or_nr),
      infoVideoKomersialTersedia: typeof d.commercial_video_info === "string" && d.commercial_video_info ? true : null,
      idPenggunaDisebut: str(d.mentioned_users),
      jumlahAnchor: anchors.length || null,
      anchor: anchors.map((x) => ({ id: str(String(x.id || "")) || null, kataKunci: str(x.keyword),
        deskripsi: str(x.description), jenisKode: num(x.type), jenisUmumKode: num(x.general_type) }))
        .filter((x) => Object.values(x).some((v) => v != null)),
    },
    varian,
  };
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ code: "method_not_allowed", error: "Permintaan tidak didukung." });
  const ip = String(req.headers["x-forwarded-for"] || "x").split(",")[0];
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (list.length >= 10) return res.status(429).json({ code: "rate_limited", error: "Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi." });
  list.push(now); hits.set(ip, list);

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const input = cleanInput(body && body.tautan);
  if (!input) return res.status(400).json({ code: "invalid_input", error: "Masukkan tautan video TikTok publik atau ID video yang valid." });

  const key = crypto.createHash("sha256").update(input).digest("hex");
  const hit = cache.get(key);
  if (hit && now - hit.at < 5 * 60000) return res.status(200).json(hit.body);

  // Hormati batas penyedia: jeda minimal antar panggilan dari proses ini.
  const wait = Math.max(0, 1100 - (now - lastProviderCall));
  if (wait) await new Promise((r) => setTimeout(r, wait));
  lastProviderCall = Date.now();

  let data;
  try {
    const r = await timedFetch("https://www.tikwm.com/api/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ url: input, hd: "1" }).toString(),
    }, 25000);
    if (r.status === 429) return res.status(429).json({ code: "provider_rate_limited", error: "Penyedia data sedang membatasi permintaan. Coba lagi beberapa saat lagi." });
    if (!r.ok) return res.status(502).json({ code: "provider_error", error: "Penyedia data mengembalikan kesalahan. Coba lagi beberapa saat lagi." });
    data = await r.json();
  } catch {
    return res.status(502).json({ code: "provider_unreachable", error: "Penyedia data tidak dapat dihubungi. Coba lagi nanti." });
  }
  if (!data || data.code !== 0 || !data.data) {
    return res.status(404).json({ code: "not_found", error: "Video tidak ditemukan, bersifat privat, atau tautan sudah tidak berlaku." });
  }
  const out = normalize(data.data);
  await Promise.all(out.varian.map(async (v) => {
    v.kepalaBerkas = await readHeader(v._url);
    delete v._url;
    const dur = (v.kepalaBerkas && v.kepalaBerkas.durasiDetik) || out.informasi.durasiDetik;
    v.bitrateHitunganKbps = v.ukuranByte && dur ? Math.round(v.ukuranByte * 8 / dur / 1000) : null;
  }));
  out.observasi = {
    dapatDiaksesPublik: true,
    jumlahVarian: out.varian.length,
    statistikTersedia: Object.values(out.statistik).some((v) => v != null),
    headerTerbaca: out.varian.filter((v) => v.kepalaBerkas).length,
    // Penyedia tidak mengembalikan status shadow ban/visibilitas langsung.
    statusPembatasanDiketahui: false,
  };
  out.sumber = { penyedia: "TikWM", headerMp4: true, estimasiBitrate: true };
  cache.set(key, { at: Date.now(), body: out });
  if (cache.size > 100) cache.delete(cache.keys().next().value);
  return res.status(200).json(out);
}

module.exports = handler;
module.exports._test = { cleanInput, normalize, parseMp4Buffer };
