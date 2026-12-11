"use strict";
const $ = (id) => document.getElementById(id);
const MAX = 256 * 1024 * 1024;
const worker = new Worker("worker.js");
let currentName = "video.mp4";
let blobUrl = null;
let patchState = null;
let analyticsState = null;

function initialLanguage() {
  try {
    const saved = localStorage.getItem("unicornticlite-language");
    if (saved === "id" || saved === "en") return saved;
  } catch { /* Browser storage may be unavailable. */ }
  const preferred = String(navigator.language || "").toLowerCase();
  if (preferred.startsWith("en")) return "en";
  return "id";
}
let language = initialLanguage();
const locale = () => language === "en" ? "en-US" : "id-ID";
function t(key, values = {}) {
  let text = UTL_I18N[language][key] || UTL_I18N.id[key] || key;
  for (const [name, value] of Object.entries(values)) text = text.replaceAll("{" + name + "}", String(value));
  return text;
}
const formatNumber = (value, options) => new Intl.NumberFormat(locale(), options).format(value);
const mb = (n) => formatNumber(n / 1048576, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " MB";
const seconds = (n) => n == null ? null : t("seconds", { value: formatNumber(n, { maximumFractionDigits: 3 }) });

function applyLanguage(next, save = true) {
  language = next === "en" ? "en" : "id";
  if (save) {
    try { localStorage.setItem("unicornticlite-language", language); } catch { /* Preference remains active for this visit. */ }
  }
  document.documentElement.lang = language;
  document.title = t("documentTitle");
  $("metaDescription").setAttribute("content", t("metaDescription"));
  document.querySelectorAll("[data-i18n]").forEach((node) => { node.textContent = t(node.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach((node) => { node.innerHTML = t(node.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => { node.placeholder = t(node.dataset.i18nPlaceholder); });
  document.querySelectorAll("[data-i18n-aria]").forEach((node) => { node.setAttribute("aria-label", t(node.dataset.i18nAria)); });
  $("langId").setAttribute("aria-pressed", String(language === "id"));
  $("langEn").setAttribute("aria-pressed", String(language === "en"));
  renderPatchState();
  renderEnhanceState();
  if (typeof renderAiState === "function") renderAiState();
  renderAnalyticsState();
  if (typeof renderToolsLanguage === "function") renderToolsLanguage();
}
$("langId").onclick = () => applyLanguage("id");
$("langEn").onclick = () => applyLanguage("en");

function show(id) {
  for (const x of ["working", "result", "fail"]) $(x).classList.toggle("hidden", x !== id);
  $("drop").classList.toggle("hidden", !!id);
}
function reset() { patchState = null; show(null); $("file").value = ""; }
function fail(key, values) {
  patchState = { type: "error", key, values };
  renderPatchState();
}
function renderPatchState() {
  if (!patchState) return;
  if (patchState.type === "working") {
    $("workingText").textContent = t("processing", { name: patchState.name, size: mb(patchState.size) });
    show("working");
    return;
  }
  if (patchState.type === "error") {
    const values = { ...(patchState.values || {}) };
    if (values.sizeBytes != null) values.size = mb(values.sizeBytes);
    $("failText").textContent = t(patchState.key, values);
    show("fail");
    return;
  }
  const m = patchState.meta;
  const rows = [
    [t("resolution"), m.width ? m.width + " x " + m.height : "-"],
    [t("sourceFps"), m.fpsMilli ? formatNumber(m.fpsMilli / 1000, { maximumFractionDigits: 2 }) + " FPS" : "-"],
    [t("duration"), seconds(m.durationMs / 1000)],
    [t("outputSize"), mb(patchState.size)],
    [t("videoCodec"), m.videoCodec || "-"],
    [t("audio"), m.hasAudio ? m.audioCodec + (m.audioTailPatched ? ", " + t("silentTail") : "") : t("none")],
  ];
  const meta = $("meta");
  meta.textContent = "";
  for (const [label, value] of rows) {
    const item = document.createElement("div");
    const term = document.createElement("dt"); term.textContent = label;
    const detail = document.createElement("dd"); detail.textContent = value;
    item.append(term, detail); meta.append(item);
  }
  show("result");
}
function coreErrorKey(message) {
  const s = String(message || "");
  if (/fragmented/i.test(s)) return "errorFragmented";
  if (/256 MB/i.test(s)) return "errorTooLargeGeneric";
  if (/terlalu kecil/i.test(s)) return "errorTooSmall";
  if (/verifikasi hasil/i.test(s)) return "errorVerifyFailed";
  if (/wasm|mesin/i.test(s)) return "errorEngine";
  if (/cara penyiapan/i.test(s)) return "errorInvalidMode";
  if (/rusak|terpotong|luar mdat|tidak masuk akal|terlalu besar|terlalu pendek|di luar jangkauan|melebihi/i.test(s)) return "errorDamaged";
  if (/bukan mp4|valid|tepat satu|tidak punya|tidak dikenal|timescale/i.test(s)) return "errorUnsupported";
  return "errorInvalidFile";
}

async function handle(file) {
  if (!file) return;
  if (file.size > MAX) return fail("errorTooLarge", { sizeBytes: file.size });
  if (!file.size) return fail("errorEmptyFile");
  currentName = file.name || "video.mp4";
  patchState = { type: "working", name: currentName, size: file.size };
  renderPatchState();
  const buffer = await file.arrayBuffer();
  const mode = +document.querySelector("input[name=cara]:checked").value;
  worker.postMessage({ buffer, mode }, [buffer]);
}

worker.onmessage = (e) => {
  if (!e.data.ok) return fail(coreErrorKey(e.data.error));
  if (blobUrl) URL.revokeObjectURL(blobUrl);
  blobUrl = URL.createObjectURL(new Blob([e.data.buffer], { type: "video/mp4" }));
  const a = $("download");
  a.href = blobUrl;
  a.download = currentName.replace(/\.(mp4|mov)$/i, "") + "-unicornticlite.mp4";
  patchState = { type: "result", meta: e.data.meta, size: e.data.buffer.byteLength };
  renderPatchState();
};
worker.onerror = () => fail("errorEngine");

$("drop").onclick = () => $("file").click();
$("drop").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") $("file").click(); };
$("file").onchange = (e) => handle(e.target.files[0]);
$("again").onclick = reset;
$("retry").onclick = reset;
for (const ev of ["dragover", "dragleave", "drop"]) {
  document.addEventListener(ev, (e) => {
    e.preventDefault();
    $("drop").classList.toggle("over", ev === "dragover");
    $("dropJernih").classList.toggle("over", ev === "dragover");
    $("dropAi").classList.toggle("over", ev === "dragover");
    if (ev !== "drop") return;
    if (!$("panelAi").classList.contains("hidden")) handleAi(e.dataTransfer.files[0]);
    else if (!$("panelJernih").classList.contains("hidden")) handleEnhance(e.dataTransfer.files[0]);
    else if (!$("panelSiap").classList.contains("hidden")) handle(e.dataTransfer.files[0]);
  });
}

function pilihTab(nama) {
  for (const [kunci, panel, tab] of [
    ["siap", "panelSiap", "tabSiap"],
    ["jernih", "panelJernih", "tabJernih"],
    ["ai", "panelAi", "tabAi"],
    ["alat", "panelAlat", "tabAlat"],
    ["analitik", "panelAnalitik", "tabAnalitik"],
  ]) {
    $(panel).classList.toggle("hidden", kunci !== nama);
    $(tab).setAttribute("aria-selected", String(kunci === nama));
  }
}
$("tabSiap").onclick = () => pilihTab("siap");
$("tabJernih").onclick = () => pilihTab("jernih");
$("tabAi").onclick = () => pilihTab("ai");
$("tabAlat").onclick = () => pilihTab("alat");
$("tabAnalitik").onclick = () => pilihTab("analitik");

const el = (tag, teks, kelas) => {
  const x = document.createElement(tag);
  if (teks != null) x.textContent = teks;
  if (kelas) x.className = kelas;
  return x;
};
const angka = (n) => n == null ? null : formatNumber(Number(n));
function daftar(rows) {
  const dl = el("dl");
  for (const [k, v] of rows) {
    if (v == null || v === "") continue;
    const d = el("div"); d.append(el("dt", k), el("dd", String(v))); dl.append(d);
  }
  return dl;
}
function variantLabel(variant) {
  const kind = variant.jenis || ({ "Putar biasa": "standard", "Putar jernih": "hd", "Putar bertanda air": "watermark" })[variant.nama];
  return t({ standard: "variantStandard", hd: "variantHd", watermark: "variantWatermark" }[kind] || "variantStandard");
}
function codecName(codec) {
  const nama = ({ avc1: "H.264", hvc1: "H.265", hev1: "H.265", mp4a: "AAC" })[String(codec || "").toLowerCase()];
  return nama ? codec + " / " + nama : codec;
}
function renderAnalyticsState() {
  const status = $("analitikStatus"), hasil = $("analitikHasil");
  hasil.textContent = "";
  $("tombolAnalitik").disabled = !!analyticsState && analyticsState.type === "loading";
  if (!analyticsState) { status.classList.add("hidden"); return; }
  if (analyticsState.type === "loading" || analyticsState.type === "error") {
    status.classList.remove("hidden");
    status.classList.toggle("error", analyticsState.type === "error");
    $("analitikBar").classList.toggle("hidden", analyticsState.type === "error");
    $("analitikStatusText").textContent = t(analyticsState.type === "loading" ? "analyticsLoading" : analyticsState.key);
    return;
  }
  status.classList.add("hidden");
  const d = analyticsState.data, i = d.informasi, st = d.statistik, card = el("div", null, "card");
  const tanggal = (v) => v ? new Intl.DateTimeFormat(locale(), { dateStyle: "long", timeStyle: "medium" }).format(new Date(v * 1000)) : null;
  const tanggalSingkat = (v) => v ? new Intl.DateTimeFormat(locale(), { dateStyle: "medium" }).format(new Date(v * 1000)) : null;
  const yaTidak = (v) => v == null ? null : t(v ? "yes" : "no");
  const persen = (v) => v == null ? null : formatNumber(v, { maximumFractionDigits: 2 }) + "%";
  const ringkas = (v) => v == null ? "-" : formatNumber(Number(v), { notation: "compact", maximumFractionDigits: 1 });
  const obs = d.observasi || {};
  const sp = d.statusPenyedia || {};

  // --- Tampilan utama: urutan sederhana, detail lengkap di bawah ---
  const bersih = (v) => String(v || "").replace(/[\uFE0E\uFE0F\u200B-\u200D]/g, "").trim() || null;
  const jam = (v) => v == null ? null :
    Math.floor(v / 60) + ":" + String(Math.round(v % 60)).padStart(2, "0");
  const wilayah = (() => {
    if (!i.wilayah) return null;
    try {
      const nama = new Intl.DisplayNames([locale()], { type: "region" }).of(i.wilayah);
      return nama && nama !== i.wilayah ? nama + " (" + i.wilayah + ")" : i.wilayah;
    } catch { return i.wilayah; }
  })();
  const terbaca = d.varian.filter((v) => v.kepalaBerkas && v.kepalaBerkas.video && v.kepalaBerkas.video.lebar);
  const terbaik = [...terbaca].sort((a, b) =>
    b.kepalaBerkas.video.lebar * b.kepalaBerkas.video.tinggi - a.kepalaBerkas.video.lebar * a.kepalaBerkas.video.tinggi)[0];
  const labelKualitas = (v) => {
    const sisi = Math.min(v.lebar, v.tinggi);
    return (sisi >= 2160 ? "4K" : sisi + "p") + (v.fps ? Math.round(v.fps) : "");
  };
  const buktiCukup = !!i.id && !!obs.dapatDiaksesPublik && !!obs.statistikTersedia &&
    d.varian.length > 0 && (obs.headerTerbaca || 0) > 0;

  const IKON = {
    kreator: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    tanggal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    musik: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    statistik: '<path d="M4 20V11M9.3 20V5M14.7 20v-8M20 20V8"/>',
    mata: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    hati: '<path d="M12 20.5S4 15.5 4 9.8A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7Z"/>',
    komentar: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1Z"/>',
    simpan: '<path d="M6 3h12v18l-6-4-6 4Z"/>',
    bagikan: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4"/>',
    unduh: '<path d="M12 4v11M7 10l5 5 5-5M5 21h14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>',
    id: '<path d="M9.5 3 7.5 21M16.5 3l-2 18M4 9h17M3 15h17"/>',
    sumber: '<path d="M12 16V5M7 10l5-5 5 5M5 21h14"/>',
    wilayah: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    shadow: '<path d="M5 21v-10a7 7 0 0 1 14 0v10l-3-2-2 2-2-2-2 2-2-2Z"/><path d="M9.5 11v.1M14.5 11v.1"/>',
    kualitas: '<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3-5.6 3 1.2-6.2L3 9.5l6.3-.8Z"/>',
    layar: '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M9 21h6M12 18v3"/>',
    cepat: '<path d="M4 15a8 8 0 1 1 16 0"/><path d="M12 15l4-5M3 19h18"/>',
    berkas: '<path d="M7 3h7l4 4v14H7Z"/><path d="M14 3v5h5"/>',
    laju: '<path d="M4 17 9 12l3 3 7-8"/><path d="M15 7h4v4"/>',
    kode: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
  };
  const ikon = (nama) => {
    const x = el("span", null, "ikon");
    x.setAttribute("aria-hidden", "true");
    x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + IKON[nama] + "</svg>";
    return x;
  };
  const berIkon = (tag, nama, teks, kelas) => {
    const x = el(tag, null, kelas);
    x.append(ikon(nama), document.createTextNode(teks));
    return x;
  };

  const kreator = el("div", null, "kreator");
  if (i.pembuat.foto) {
    const img = el("img");
    img.src = i.pembuat.foto; img.alt = t("avatarAlt"); img.loading = "lazy"; img.onerror = () => img.remove(); kreator.append(img);
  }
  const siapa = el("div");
  siapa.append(berIkon("div", "kreator", i.pembuat.namaPengguna ? "@" + i.pembuat.namaPengguna : bersih(i.pembuat.namaTampil) || "-", "nama berikon"));
  if (bersih(i.pembuat.namaTampil) && i.pembuat.namaPengguna) siapa.append(el("div", bersih(i.pembuat.namaTampil), "pengguna"));
  if (i.dibuatPada) siapa.append(berIkon("div", "tanggal", tanggal(i.dibuatPada), "pengguna berikon"));
  kreator.append(siapa);
  card.append(kreator);
  if (i.keterangan) card.append(el("p", i.keterangan, "kutipan"));
  const musik = [bersih(i.musik.judul), bersih(i.musik.artis)].filter(Boolean).join(" - ");
  if (musik) {
    const baris = el("p", null, "musik-baris");
    baris.append(berIkon("span", "musik", t("music"), "berikon"), el("b", musik + (jam(i.musik.durasiDetik ?? i.durasiDetik) ? " · " + jam(i.musik.durasiDetik ?? i.durasiDetik) : "")));
    card.append(baris);
  }

  const seksi = (judul, ikonJudul, baris) => {
    const ada = baris.filter(([, , v]) => v != null && v !== "");
    if (!ada.length) return;
    const box = el("div", null, "analitik-seksi");
    box.append(berIkon("h3", ikonJudul, t(judul), "berikon"));
    const ul = el("ul", null, "analitik-daftar");
    for (const [ic, k, v] of ada) {
      const li = el("li");
      li.append(berIkon("span", ic, k, "berikon"), el("b", String(v)));
      ul.append(li);
    }
    box.append(ul);
    card.append(box);
    return box;
  };
  seksi("statistics", "statistik", [
    ["mata", t("views"), angka(st.ditonton)], ["hati", t("likes"), angka(st.disukai)],
    ["komentar", t("comments"), angka(st.komentar)], ["simpan", t("saves"), angka(st.disimpan)],
    ["bagikan", t("shares"), angka(st.dibagikan)], ["unduh", t("downloads"), angka(st.diunduh)],
  ]);
  const infoBox = seksi("information", "info", [
    ["id", t("videoId"), i.id],
    // Penyedia tidak mengirim perangkat atau jalur unggahan.
    ["sumber", t("uploadSource"), t("notAvailable")],
    ["wilayah", t("region"), wilayah],
    ["shadow", t("shadowBan"), t(buktiCukup ? "shadowNotDetected" : "shadowShortUnknown")],
  ]);
  if (infoBox) infoBox.append(el("p", t("shadowOfficialNote"), "kecil"));
  if (terbaik) {
    const v = terbaik.kepalaBerkas.video;
    seksi("quality", "kualitas", [
      ["kualitas", t("bestReadable"), labelKualitas(v)],
      ["layar", t("resolution"), v.lebar + " x " + v.tinggi],
      ["cepat", t("fps"), v.fps == null ? null : formatNumber(v.fps, { maximumFractionDigits: 2 })],
      ["berkas", t("fileSize"), terbaik.ukuranByte == null ? null : mb(terbaik.ukuranByte)],
      ["laju", t("estimatedBitrate"), terbaik.bitrateHitunganKbps == null ? null : angka(terbaik.bitrateHitunganKbps) + " kbps"],
      ["kode", t("videoCodec"), codecName(v.codec)],
    ]);
  } else {
    const box = el("div", null, "analitik-seksi");
    box.append(berIkon("h3", "kualitas", t("quality"), "berikon"), el("p", t("qualityUnavailable"), "kecil"));
    card.append(box);
  }

  // Pemeriksaan shadow ban lengkap tetap bisa dibuka, tanpa vonis dari tayangan.
  const cek = document.createElement("details");
  cek.append(el("summary", t("shadowDetails")));
  const cekIsi = el("div", null, "isi");
  cekIsi.append(el("p", t("shadowIntro"), "kecil"));
  const cekBaris = [
    [t("shadowCheckFound"), yaTidak(!!i.id)],
    [t("shadowCheckPublic"), yaTidak(obs.dapatDiaksesPublik)],
    [t("shadowCheckStats"), yaTidak(obs.statistikTersedia)],
    [t("shadowCheckQuality"), t("shadowCount", { value: angka(d.varian.length) })],
    [t("shadowCheckHeaders"), t("shadowHeaderCount", { value: angka(obs.headerTerbaca || 0), total: angka(d.varian.length) })],
    [t("shadowCheckComments"), sp.pengaturanKomentarKode == null ? null : t("shadowCommentsCode", { value: angka(sp.pengaturanKomentarKode) })],
    [t("shadowCheckPromotable"), yaTidak(sp.dapatDipromosikan)],
  ].filter(([, v]) => v != null);
  const cekDaftar = el("ul", null, "cek");
  for (const [k, v] of cekBaris) {
    const li = el("li");
    li.append(el("span", k), el("b", String(v)));
    cekDaftar.append(li);
  }
  cekIsi.append(cekDaftar,
    el("p", t("shadowConclusion") + ": " + t(buktiCukup ? "shadowNoEvidence" : "shadowUnknown")),
    el("p", t("shadowViewsNote"), "kecil"));
  cek.append(cekIsi);
  card.append(cek);

  // --- Data lengkap, dikelompokkan dan bisa dibuka seperlunya ---
  const bagian = (judul, isi) => {
    const det = document.createElement("details");
    det.append(el("summary", t(judul)));
    const wadah = el("div", null, "isi");
    isi(wadah);
    if (wadah.children.length) { det.append(wadah); card.append(det); }
  };
  const rows = (wadah, list) => { const dl = daftar(list); if (dl.children.length) wadah.append(dl); };

  bagian("fullStatistics", (w) => {
    rows(w, [
      [t("views"), angka(st.ditonton)], [t("likes"), angka(st.disukai)], [t("comments"), angka(st.komentar)],
      [t("shares"), angka(st.dibagikan)], [t("saves"), angka(st.disimpan)], [t("downloads"), angka(st.diunduh)],
    ]);
    const hit = d.hitungan || {};
    if (hit.totalInteraksi != null) {
      w.append(el("h3", t("calculatedMetrics")));
      rows(w, [
        [t("totalEngagement"), angka(hit.totalInteraksi)], [t("engagementRate"), persen(hit.rasioInteraksiPersen)],
        [t("likeRate"), persen(hit.rasioSukaPersen)], [t("commentRate"), persen(hit.rasioKomentarPersen)],
        [t("shareRate"), persen(hit.rasioBagikanPersen)], [t("saveRate"), persen(hit.rasioSimpanPersen)],
      ]);
      w.append(el("p", t("metricsNote"), "kecil"));
    }
  });
  bagian("videoInfo", (w) => rows(w, [
    [t("videoId"), i.id], [t("mediaId"), i.idMedia], [t("region"), i.wilayah],
    [t("caption"), i.keterangan],
    [t("contentDescription"), (i.deskripsiKonten || []).join("\n") || null],
    [t("published"), tanggal(i.dibuatPada)], [t("duration"), seconds(i.durasiDetik)],
    [t("canonicalUrl"), i.urlKanonis], [t("imageCount"), angka(i.jumlahGambar)],
  ]));
  bagian("creatorAndMusic", (w) => {
    rows(w, [
      [t("creatorId"), i.pembuat.id], [t("creator"), i.pembuat.namaTampil],
      [t("username"), i.pembuat.namaPengguna && "@" + i.pembuat.namaPengguna],
    ]);
    if (i.musik.sampul) {
      const img = el("img", null, "avatar");
      img.src = i.musik.sampul; img.alt = t("musicCoverAlt"); img.loading = "lazy"; w.append(img);
    }
    w.append(el("h3", t("musicInfo")));
    rows(w, [
      [t("musicId"), i.musik.id], [t("musicTitle"), i.musik.judul], [t("musicArtist"), i.musik.artis],
      [t("album"), i.musik.album], [t("musicDuration"), seconds(i.musik.durasiDetik)],
      [t("musicCreated"), tanggal(i.musik.dibuatPada)], [t("originalMusic"), yaTidak(i.musik.asli)],
    ]);
  });
  bagian("deliveredQuality", (w) => {
    if (!d.varian.length) w.append(el("p", t("noVariants")));
    for (const v of d.varian) {
      const k = v.kepalaBerkas || {}, vid = k.video || {}, aud = k.audio || {};
      w.append(el("h3", variantLabel(v)));
      rows(w, [
        [t("resolution"), vid.lebar && vid.lebar + " x " + vid.tinggi],
        [t("fps"), vid.fps == null ? null : formatNumber(vid.fps, { maximumFractionDigits: 2 })],
        [t("fileSize"), v.ukuranByte == null ? null : mb(v.ukuranByte)],
        [t("estimatedBitrate"), v.bitrateHitunganKbps == null ? null : angka(v.bitrateHitunganKbps) + " kbps"],
        [t("frameCount"), angka(vid.jumlahBingkai)],
        [t("videoCodec"), codecName(vid.codec)], [t("audioCodec"), codecName(aud.codec)],
        [t("audioChannels"), angka(aud.saluran)],
        [t("audioSampleRate"), aud.lajuContoh == null ? null : t("hz", { value: angka(aud.lajuContoh) })],
        [t("audioBitDepth"), aud.bit == null ? null : t("bits", { value: angka(aud.bit) })],
        [t("fileDuration"), seconds(k.durasiDetik)],
      ]);
      if (!v.kepalaBerkas) w.append(el("p", t("headerUnavailable"), "kecil"));
    }
  });
  bagian("advancedDetails", (w) => {
    // Kode penyedia yang artinya tidak didokumentasikan tinggal di sini.
    rows(w, [
      [t("isAd"), yaTidak(sp.iklan)], [t("promotable"), yaTidak(sp.dapatDipromosikan)],
      [t("auctionAdInvited"), yaTidak(sp.undanganIklanLelang)], [t("adSourceCode"), angka(sp.sumberIklanKode)],
      [t("diversionAdCode"), angka(sp.iklanPengalihanKode)],
      [t("brandedContentCode"), angka(sp.jenisKontenBermerekKode)],
      [t("commentWordFilter"), yaTidak(sp.filterKataKomentar)],
      [t("commentSettingsCode"), angka(sp.pengaturanKomentarKode)], [t("nffNrFlag"), yaTidak(sp.flagNffNr)],
      [t("commercialInfo"), yaTidak(sp.infoVideoKomersialTersedia)],
      [t("mentionedUserIds"), sp.idPenggunaDisebut], [t("anchorCount"), angka(sp.jumlahAnchor)],
    ]);
    for (const [n, x] of (sp.anchor || []).entries()) {
      w.append(el("p", t("anchor") + " " + (n + 1)));
      rows(w, [
        [t("anchorId"), x.id], [t("anchorKeyword"), x.kataKunci], [t("anchorDescription"), x.deskripsi],
        [t("anchorTypeCode"), angka(x.jenisKode)], [t("anchorGeneralTypeCode"), angka(x.jenisUmumKode)],
      ]);
    }
    for (const v of d.varian) {
      const k = v.kepalaBerkas || {};
      if (k.merekUtama) {
        w.append(el("p", variantLabel(v), "kecil"));
        rows(w, [
          [t("majorBrand"), k.merekUtama], [t("brandVersion"), angka(k.versiMerek)],
          [t("compatibleBrands"), (k.merekKompatibel || []).join(", ") || null],
          [t("fileSize"), v.ukuranByte == null ? null : angka(v.ukuranByte) + " B"],
        ]);
      }
    }
    w.append(el("p", t("codeNote"), "kecil"), el("h3", t("sourceTitle")));
    for (const key of ["sourceProvider", "sourceHeader", "sourceCalculated", "sourceObserved"]) w.append(el("p", t(key), "kecil"));
  });
  hasil.append(card);
}
const analyticsErrors = {
  method_not_allowed: "errorMethod",
  rate_limited: "errorRateLimited",
  invalid_input: "errorInvalidInput",
  provider_rate_limited: "errorProviderRateLimited",
  provider_error: "errorProvider",
  provider_unreachable: "errorProviderUnreachable",
  not_found: "errorNotFound",
};
$("formAnalitik").onsubmit = async (e) => {
  e.preventDefault();
  analyticsState = { type: "loading" };
  renderAnalyticsState();
  let response;
  try {
    response = await fetch("api/analitik", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tautan: $("tautan").value }),
    });
  } catch {
    analyticsState = { type: "error", key: "errorNetwork" };
    renderAnalyticsState();
    return;
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    analyticsState = { type: "error", key: analyticsErrors[data && data.code] || "errorUnexpected" };
  } else {
    analyticsState = { type: "data", data };
  }
  renderAnalyticsState();
};

// --- Jernihkan Video ---
// Penyaringan gambar biasa di perangkat pengguna: video dibaca, tiap gambar
// disaring di GPU browser, lalu ditulis ulang sebagai MP4. Tidak ada unggahan
// ke server dan tidak ada kecerdasan buatan. Pembacaan dan penulisan file
// memakai Mediabunny (MPL-2.0, lihat mediabunny-LICENSE.txt), dimuat hanya
// saat fitur ini dipakai. Suara asli disalin apa adanya bila bisa.
const ENH_MAX = 200 * 1024 * 1024;
const ENH_MAX_DETIK = 60;
let enhanceState = null;
let enhanceConversion = null;
let enhanceBlobUrl = null;

const ENH_PRESET = {
  jernih: { denoise: 0.35, sharpen: 0.7, lift: 0, contrast: 1.05, saturation: 1.07, nama: "modeClearName" },
  burik: { denoise: 0.9, sharpen: 0.25, lift: 0, contrast: 1.03, saturation: 1.04, nama: "modeCleanName" },
  gelap: { denoise: 0.65, sharpen: 0.35, lift: 0.75, contrast: 1.02, saturation: 1.06, nama: "modeDarkName" },
};

function showEnhance(id) {
  for (const x of ["jernihWorking", "jernihResult", "jernihFail"]) $(x).classList.toggle("hidden", x !== id);
  $("dropJernih").classList.toggle("hidden", !!id);
}
function resetEnhance() { enhanceState = null; showEnhance(null); $("fileJernih").value = ""; }
function failEnhance(key, values) {
  enhanceState = { type: "error", key, values };
  renderEnhanceState();
}
function renderEnhanceState() {
  if (!enhanceState) return;
  if (enhanceState.type === "working") {
    $("jernihWorkingText").textContent = enhanceState.percent == null
      ? t("enhanceReading")
      : t("enhanceProcessing", { name: enhanceState.name, percent: formatNumber(enhanceState.percent) });
    $("jernihBar").style.width = (enhanceState.percent || 0) + "%";
    showEnhance("jernihWorking");
    return;
  }
  if (enhanceState.type === "error") {
    const values = { ...(enhanceState.values || {}) };
    if (values.sizeBytes != null) values.size = mb(values.sizeBytes);
    if (values.detik != null) values.value = formatNumber(values.detik, { maximumFractionDigits: 0 });
    $("jernihFailText").textContent = t(enhanceState.key, values);
    showEnhance("jernihFail");
    return;
  }
  const rows = [
    [t("enhanceMode"), t(ENH_PRESET[enhanceState.mode].nama)],
    [t("resolution"), enhanceState.width + " x " + enhanceState.height],
    [t("fps"), enhanceState.fps ? formatNumber(enhanceState.fps, { maximumFractionDigits: 2 }) : "-"],
    [t("duration"), seconds(enhanceState.duration)],
    [t("outputSize"), mb(enhanceState.size)],
    [t("audio"), enhanceState.hasAudio ? t("yes") : t("none")],
  ];
  const meta = $("jernihMeta");
  meta.textContent = "";
  for (const [label, value] of rows) {
    const item = document.createElement("div");
    const term = document.createElement("dt"); term.textContent = label;
    const detail = document.createElement("dd"); detail.textContent = value;
    item.append(term, detail); meta.append(item);
  }
  showEnhance("jernihResult");
}

// Ukuran hasil: sisi pendek mengikuti pilihan, sisi panjang dibatasi supaya
// HP tidak kewalahan, dan kedua sisi dibuat genap untuk MP4.
function enhanceDims(w, h, pilihan) {
  const target = pilihan === "asli" ? Math.min(Math.min(w, h), 1080) : +pilihan;
  const longMax = target <= 720 ? 1280 : 1920;
  const skala = Math.min(target / Math.min(w, h), longMax / Math.max(w, h));
  const genap = (n) => Math.max(2, Math.round(n * skala / 2) * 2);
  return { width: genap(w), height: genap(h) };
}

function makeImageFilter(width, height, preset) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, alpha: false });
  if (!gl) return null;
  const sumber = document.createElement("canvas");
  sumber.width = width; sumber.height = height;
  const ctx2d = sumber.getContext("2d");
  const compile = (kind, code) => {
    const sh = gl.createShader(kind);
    gl.shaderSource(sh, code); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, `#version 300 es
    out vec2 uv;
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      uv = p;
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }`));
  // Haluskan bintik tanpa menghapus tepi, lalu tajamkan selisihnya.
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    uniform sampler2D tex;
    uniform vec2 px;
    uniform float denoise, sharpen, lift, contrast, saturation;
    in vec2 uv;
    out vec4 warna;
    void main() {
      vec3 tengah = texture(tex, uv).rgb;
      float sigma = mix(0.05, 0.2, denoise);
      vec3 jumlah = vec3(0.0);
      float bobot = 0.0;
      for (int y = -2; y <= 2; y++) {
        for (int x = -2; x <= 2; x++) {
          vec2 d = vec2(float(x), float(y));
          vec3 c = texture(tex, uv + d * px * 1.5).rgb;
          vec3 beda = c - tengah;
          float w = exp(-dot(d, d) / 4.5) * exp(-dot(beda, beda) / (2.0 * sigma * sigma));
          jumlah += c * w;
          bobot += w;
        }
      }
      vec3 halus = jumlah / bobot;
      vec3 c = mix(tengah, halus, denoise) + (tengah - halus) * sharpen;
      c = mix(c, pow(clamp(c, 0.0, 1.0), vec3(0.62)), lift);
      c = (c - 0.5) * contrast + 0.5;
      float terang = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(terang), c, saturation);
      warna = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.viewport(0, 0, width, height);
  const uni = (n) => gl.getUniformLocation(prog, n);
  gl.uniform2f(uni("px"), 1 / width, 1 / height);
  for (const n of ["denoise", "sharpen", "lift", "contrast", "saturation"]) gl.uniform1f(uni(n), preset[n]);
  return (sample) => {
    sample.draw(ctx2d, 0, 0, width, height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sumber);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
}

async function handleEnhance(file) {
  if (!file || enhanceConversion) return;
  if (!file.size) return failEnhance("errorEmptyFile");
  if (file.size > ENH_MAX) return failEnhance("enhanceErrorTooLarge", { sizeBytes: file.size });
  if (typeof VideoDecoder === "undefined" || typeof VideoEncoder === "undefined") {
    return failEnhance("enhanceErrorUnsupported");
  }
  const mode = document.querySelector("input[name=jernihMode]:checked").value;
  const pilihanUkuran = document.querySelector("input[name=jernihUkuran]:checked").value;
  enhanceState = { type: "working", name: file.name || "video.mp4", percent: null };
  renderEnhanceState();
  let input = null;
  try {
    const mb2 = await import("./mediabunny.min.mjs");
    input = new mb2.Input({ source: new mb2.BlobSource(file), formats: [mb2.MP4, mb2.QTFF] });
    const video = await input.getPrimaryVideoTrack();
    if (!video) return failEnhance("enhanceErrorNoVideo");
    const audio = await input.getPrimaryAudioTrack();
    const duration = (await input.getDurationFromMetadata()) ?? await input.computeDuration();
    if (duration > ENH_MAX_DETIK + 0.5) return failEnhance("enhanceErrorTooLong", { detik: duration });
    const dims = enhanceDims(await video.getDisplayWidth(), await video.getDisplayHeight(), pilihanUkuran);
    const stats = await video.computePacketStats(180).catch(() => null);
    const fpsAsli = stats && Number.isFinite(stats.averagePacketRate) ? stats.averagePacketRate : null;
    const saring = makeImageFilter(dims.width, dims.height, ENH_PRESET[mode]);
    if (!saring) return failEnhance("enhanceErrorUnsupported");
    const target = new mb2.BufferTarget();
    const output = new mb2.Output({ format: new mb2.Mp4OutputFormat(), target });
    const conversion = await mb2.Conversion.init({
      input, output, tracks: "primary", showWarnings: false,
      video: {
        width: dims.width, height: dims.height, fit: "fill",
        codec: "avc", quality: mb2.QUALITY_HIGH, forceTranscode: true,
        allowTransformationMetadata: false,
        // Gerakan tidak ditambah. Di atas 60 FPS diturunkan agar HP sanggup.
        ...(fpsAsli && fpsAsli > 60.5 ? { frameRate: 60 } : {}),
        process: (sample) => saring(sample),
      },
    });
    const dibuang = conversion.discardedTracks || [];
    if (dibuang.some((d) => d.track === video)) {
      const alasan = dibuang.find((d) => d.track === video).reason;
      return failEnhance(alasan === "no_encodable_target_codec" ? "enhanceErrorNoEncoder" : "enhanceErrorUnreadable");
    }
    if (audio && dibuang.some((d) => d.track === audio)) return failEnhance("enhanceErrorAudio");
    enhanceConversion = conversion;
    conversion.onProgress = (p) => {
      if (enhanceState && enhanceState.type === "working") {
        enhanceState.percent = Math.min(100, Math.round(p * 100));
        renderEnhanceState();
      }
    };
    enhanceState.percent = 0;
    renderEnhanceState();
    await conversion.execute();
    if (!target.buffer || !target.buffer.byteLength) return failEnhance("enhanceErrorFailed");
    if (enhanceBlobUrl) URL.revokeObjectURL(enhanceBlobUrl);
    enhanceBlobUrl = URL.createObjectURL(new Blob([target.buffer], { type: "video/mp4" }));
    const a = $("jernihDownload");
    a.href = enhanceBlobUrl;
    a.download = (file.name || "video").replace(/\.(mp4|mov)$/i, "") + "-unicornticlite-jernih.mp4";
    $("jernihPreview").src = enhanceBlobUrl;
    enhanceState = {
      type: "result", mode, width: dims.width, height: dims.height,
      fps: fpsAsli ? Math.min(fpsAsli, 60) : null, duration,
      size: target.buffer.byteLength, hasAudio: !!audio,
    };
    renderEnhanceState();
  } catch (e) {
    failEnhance(e && e.name === "ConversionCanceledError" ? "enhanceErrorCancelled" : "enhanceErrorFailed");
  } finally {
    enhanceConversion = null;
    if (input) input.dispose();
  }
}

$("dropJernih").onclick = () => $("fileJernih").click();
$("dropJernih").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") $("fileJernih").click(); };
$("fileJernih").onchange = (e) => handleEnhance(e.target.files[0]);
$("jernihAgain").onclick = resetEnhance;
$("jernihRetry").onclick = resetEnhance;
$("jernihCancel").onclick = () => { if (enhanceConversion) enhanceConversion.cancel(); };


// --- AI Video dan Foto ---
// Model AI sungguhan berjalan di perangkat pengguna lewat ONNX Runtime Web.
// PULSE 2x (MIT) adalah pilihan ringan. Real-ESRGAN general x4 v3
// (BSD-3-Clause) adalah pilihan kualitas. Sumber, hash, dan lisensi lengkap
// ada di ai/LICENSES.txt. Runtime dan model hanya dimuat saat fitur dipakai.
// Video diproses per gambar dan per bagian agar memori tetap terkendali.
// Tidak ada penambah gerakan: FPS tidak dinaikkan.
const AI_MODELS = {
  cepat: {
    nama: "PULSE 2x", file: "ai/pulse-2x.onnx", scale: 2, size: 1361094,
    sha256: "baeeb9f310aa4dfad5f3a5f7961254270ba09256d6fb49fbcb4b2b5e63c34251",
  },
  kualitas: {
    nama: "Real-ESRGAN x4 v3", file: "ai/realesrgan-x4v3.onnx", scale: 4, size: 4866428,
    sha256: "a946f7a9397021b9b6b7e71df3d2821b04cc09ff244423b7ca79cb191ce4a00e",
  },
};
let aiState = null;
let aiConversion = null;
let aiCancelled = false;
let aiBusy = false;
let aiBlobUrl = null;
let aiBeforeUrl = null;
const aiSessions = {};
let aiEngineFiles = null;
let aiDownloadAbort = null;
let lastAiFile = null;

function showAi(id) {
  for (const x of ["aiWorking", "aiResult", "aiFail"]) $(x).classList.toggle("hidden", x !== id);
  $("dropAi").classList.toggle("hidden", !!id);
}
function resetAi() { if (!aiBusy) { aiState = null; showAi(null); $("fileAi").value = ""; } }
function failAi(key, values) {
  aiState = { type: "error", key, values };
  renderAiState();
}
function renderAiState() {
  if (!aiState) return;
  if (aiState.type === "working") {
    const v = aiState.values || {};
    const angka = {};
    for (const [k, n] of Object.entries(v)) angka[k] = formatNumber(n);
    $("aiWorkingText").textContent = t(aiState.key, angka);
    $("aiBar").style.width = (v.percent || 0) + "%";
    showAi("aiWorking");
    return;
  }
  if (aiState.type === "error") {
    const values = { ...(aiState.values || {}) };
    if (values.sizeBytes != null) values.size = mb(values.sizeBytes);
    if (values.detik != null) values.value = formatNumber(values.detik, { maximumFractionDigits: 0 });
    $("aiFailText").textContent = t(aiState.key, values);
    showAi("aiFail");
    return;
  }
  const rows = [
    [t("aiModel"), aiState.model],
    [t("resolution"), aiState.width + " x " + aiState.height],
    ...(aiState.kind === "video" ? [
      [t("fps"), aiState.fps ? formatNumber(aiState.fps, { maximumFractionDigits: 2 }) : "-"],
      [t("duration"), seconds(aiState.duration)],
      [t("audio"), aiState.hasAudio ? t("yes") : t("none")],
    ] : []),
    [t("aiDevice"), t(aiState.provider === "webgpu" ? "aiGpu" : "aiCpu")],
    [t("aiTime"), t("aiSeconds", { value: formatNumber(aiState.elapsed, { maximumFractionDigits: 1 }) })],
    [t("outputSize"), mb(aiState.size)],
  ];
  const meta = $("aiMeta");
  meta.textContent = "";
  for (const [label, value] of rows) {
    const item = document.createElement("div");
    const term = document.createElement("dt"); term.textContent = label;
    const detail = document.createElement("dd"); detail.textContent = value;
    item.append(term, detail); meta.append(item);
  }
  $("aiPreview").classList.toggle("hidden", aiState.kind !== "video");
  $("aiCompare").classList.toggle("hidden", aiState.kind !== "photo");
  showAi("aiResult");
}
function aiWorking(key, values = {}) {
  aiState = { type: "working", key, values };
  renderAiState();
}

function aiDims(w, h, pilihan, foto) {
  const pendek = Math.min(w, h), panjang = Math.max(w, h);
  const targetPendek = pilihan === "2x" ? Math.min(pendek * 2, foto ? 2880 : 1440) : +pilihan;
  const panjangMaks = foto && pilihan === "2x" ? 6000 : Math.round(targetPendek * 16 / 9);
  const skala = Math.min(targetPendek / pendek, panjangMaks / panjang);
  const bulat = (n) => foto ? Math.max(2, Math.round(n)) : Math.max(2, Math.round(n / 2) * 2);
  const target = { width: bulat(w * skala), height: bulat(h * skala) };
  // Gambar yang sudah lebih besar dikecilkan dulu ke ukuran hasil, supaya AI
  // tidak membuang tenaga untuk detail yang akhirnya dibuang juga.
  const input = skala >= 1 ? { width: bulat(w), height: bulat(h) } : target;
  return { input, target };
}

function aiTimeoutError() {
  const e = new Error("ai timeout"); e.aiKey = "aiErrorTimeout"; return e;
}
function withAiTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) =>
    setTimeout(() => reject(aiTimeoutError()), ms))]);
}

// Unduhan AI tidak boleh menggantung tanpa akhir: ada persen nyata, batas
// bila tidak ada data masuk selama 25 detik, batas total 6 menit per file,
// dan satu kali coba ulang otomatis.
async function downloadAiBytes(url, expected, before, total) {
  for (let percobaan = 0; percobaan < 2; percobaan++) {
    const controller = new AbortController();
    aiDownloadAbort = controller;
    let stall = null, totalTimer = null;
    try {
      if (percobaan) aiWorking("aiRetrying", { percent: Math.round(before / total * 100) });
      const resetStall = () => {
        clearTimeout(stall);
        stall = setTimeout(() => controller.abort(aiTimeoutError()), 25000);
      };
      totalTimer = setTimeout(() => controller.abort(aiTimeoutError()), 6 * 60000);
      resetStall();
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok || !response.body) throw new Error("ai download");
      const reader = response.body.getReader(), chunks = [];
      let done = 0;
      while (true) {
        const { value, done: selesai } = await reader.read();
        if (selesai) break;
        if (aiCancelled) { const e = new Error("cancelled"); e.aiCancelled = true; throw e; }
        chunks.push(value); done += value.byteLength; resetStall();
        const semua = Math.min(total, before + done);
        aiWorking("aiDownloading", {
          percent: Math.min(99, Math.floor(semua / total * 100)),
          done: Math.round(semua / 1048576), total: Math.round(total / 1048576),
        });
      }
      if (expected && done !== expected) throw new Error("ai download incomplete");
      const bytes = new Uint8Array(done); let pos = 0;
      for (const c of chunks) { bytes.set(c, pos); pos += c.byteLength; }
      return bytes;
    } catch (e) {
      if (aiCancelled || e?.aiCancelled) throw e;
      if (percobaan === 1) {
        if (e?.name === "AbortError" || e?.aiKey === "aiErrorTimeout") throw aiTimeoutError();
        throw e;
      }
    } finally {
      clearTimeout(stall); clearTimeout(totalTimer);
      if (aiDownloadAbort === controller) aiDownloadAbort = null;
    }
  }
}

async function loadAiModel(kunci) {
  if (aiSessions[kunci]) return aiSessions[kunci];
  const model = AI_MODELS[kunci];
  try {
    const wasmSize = 23824254, mjsSize = 49998;
    const total = (aiEngineFiles ? 0 : wasmSize + mjsSize) + model.size;
    let before = 0;
    if (!aiEngineFiles) {
      const wasm = await downloadAiBytes("ai/ort-wasm-simd-threaded.jsep.wasm", wasmSize, before, total);
      before += wasmSize;
      const mjs = await downloadAiBytes("ai/ort-wasm-simd-threaded.jsep.mjs", mjsSize, before, total);
      before += mjsSize;
      aiEngineFiles = {
        wasm: URL.createObjectURL(new Blob([wasm], { type: "application/wasm" })),
        mjs: URL.createObjectURL(new Blob([mjs], { type: "text/javascript" })),
      };
    }
    const bytes = await downloadAiBytes(model.file, model.size, before, total);
    aiWorking("aiPreparing", { percent: 100 });
    const ort = await withAiTimeout(import("./ai/ort.bundle.min.mjs"), 60000);
    ort.env.wasm.wasmPaths = aiEngineFiles;
    ort.env.wasm.numThreads = 1;
    ort.env.logLevel = "error";
    if (crypto?.subtle) {
      const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
        .map((b) => b.toString(16).padStart(2, "0")).join("");
      if (hash !== model.sha256) throw new Error("model hash");
    }
    const providers = [];
    if (navigator.gpu && await withAiTimeout(navigator.gpu.requestAdapter().catch(() => null), 10000).catch(() => null)) providers.push("webgpu");
    providers.push("wasm");
    let terakhir = null;
    for (const provider of providers) {
      try {
        // Bagian gambar yang menggantung tidak boleh menahan halaman:
        // sesudah 45 detik jatuh ke tenaga utama, yang batasnya 90 detik.
        const batas = provider === "webgpu" ? 45000 : 90000;
        const session = await withAiTimeout(ort.InferenceSession.create(bytes.slice(), {
          executionProviders: [provider], graphOptimizationLevel: "all",
        }), batas);
        const nama = session.inputNames[0];
        const tes = await withAiTimeout(session.run({ [nama]: new ort.Tensor("float32", new Float32Array(3 * 32 * 32), [1, 3, 32, 32]) }), batas);
        const hasil = tes[session.outputNames[0]];
        if (!hasil || hasil.dims[2] !== 32 * model.scale) throw new Error("model test");
        aiSessions[kunci] = { ort, session, provider, model };
        return aiSessions[kunci];
      } catch (e) { terakhir = e; }
    }
    throw terakhir || new Error("model");
  } catch (e) {
    if (!e.aiKey && !e.aiCancelled) e.aiKey = "aiErrorModel";
    throw e;
  }
}

async function runAiCanvas(sumber, mesin, target, onTile) {
  const { ort, session, model } = mesin;
  const s = model.scale, inti = 192, tepi = 16;
  const keluar = document.createElement("canvas");
  keluar.width = sumber.width * s; keluar.height = sumber.height * s;
  const ctxKeluar = keluar.getContext("2d");
  const ctxSumber = sumber.getContext("2d", { willReadFrequently: true });
  const kolom = Math.ceil(sumber.width / inti), baris = Math.ceil(sumber.height / inti);
  const tiles = kolom * baris;
  let tile = 0;
  for (let y = 0; y < sumber.height; y += inti) {
    for (let x = 0; x < sumber.width; x += inti) {
      if (aiCancelled) { const e = new Error("cancelled"); e.aiCancelled = true; throw e; }
      tile++;
      onTile(tile, tiles);
      // Beri browser kesempatan menggambar progres sebelum bagian berat ini.
      await new Promise((r) => setTimeout(r, 0));
      const w = Math.min(inti, sumber.width - x), h = Math.min(inti, sumber.height - y);
      const sx = Math.max(0, x - tepi), sy = Math.max(0, y - tepi);
      const sw = Math.min(sumber.width, x + w + tepi) - sx;
      const sh = Math.min(sumber.height, y + h + tepi) - sy;
      const piksel = ctxSumber.getImageData(sx, sy, sw, sh).data;
      const data = new Float32Array(3 * sw * sh);
      for (let i = 0; i < sw * sh; i++) {
        data[i] = piksel[i * 4] / 255;
        data[sw * sh + i] = piksel[i * 4 + 1] / 255;
        data[2 * sw * sh + i] = piksel[i * 4 + 2] / 255;
      }
      const tensor = new ort.Tensor("float32", data, [1, 3, sh, sw]);
      const hasil = await session.run({ [session.inputNames[0]]: tensor });
      const out = hasil[session.outputNames[0]];
      const ow = sw * s, oh = sh * s;
      const gambar = ctxKeluar.createImageData(w * s, h * s);
      const ox = (x - sx) * s, oy = (y - sy) * s;
      for (let j = 0; j < h * s; j++) {
        for (let i = 0; i < w * s; i++) {
          const a = (j * w * s + i) * 4, b = (j + oy) * ow + i + ox;
          gambar.data[a] = Math.max(0, Math.min(255, Math.round(out.data[b] * 255)));
          gambar.data[a + 1] = Math.max(0, Math.min(255, Math.round(out.data[ow * oh + b] * 255)));
          gambar.data[a + 2] = Math.max(0, Math.min(255, Math.round(out.data[2 * ow * oh + b] * 255)));
          gambar.data[a + 3] = 255;
        }
      }
      ctxKeluar.putImageData(gambar, x * s, y * s);
      if (tensor.dispose) tensor.dispose();
      if (out.dispose) out.dispose();
    }
  }
  if (keluar.width === target.width && keluar.height === target.height) return keluar;
  const akhir = document.createElement("canvas");
  akhir.width = target.width; akhir.height = target.height;
  const ctx = akhir.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(keluar, 0, 0, target.width, target.height);
  return akhir;
}

async function handleAiPhoto(file, kunci, pilihan, mulai) {
  if (file.size > 25 * 1024 * 1024) return failAi("aiErrorPhotoLarge");
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { return failAi("aiErrorFile"); }
  if (bitmap.width * bitmap.height > 32e6) { bitmap.close(); return failAi("aiErrorPhotoLarge"); }
  const dims = aiDims(bitmap.width, bitmap.height, pilihan, true);
  aiWorking("aiLoadingModel");
  const mesin = await loadAiModel(kunci);
  const sumber = document.createElement("canvas");
  sumber.width = dims.input.width; sumber.height = dims.input.height;
  const ctx = sumber.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, sumber.width, sumber.height);
  const hasil = await runAiCanvas(sumber, mesin, dims.target, (tile, tiles) =>
    aiWorking("aiProcessingPhoto", { percent: Math.round((tile - 1) / tiles * 100), tile, tiles }));
  // Transparansi foto asli dikembalikan sesudah AI bekerja.
  const ctxHasil = hasil.getContext("2d");
  ctxHasil.globalCompositeOperation = "destination-in";
  ctxHasil.drawImage(bitmap, 0, 0, hasil.width, hasil.height);
  bitmap.close();
  const blob = await new Promise((r) => hasil.toBlob(r, "image/png"));
  if (!blob) throw new Error("png");
  if (aiBlobUrl) URL.revokeObjectURL(aiBlobUrl);
  if (aiBeforeUrl) URL.revokeObjectURL(aiBeforeUrl);
  aiBlobUrl = URL.createObjectURL(blob);
  aiBeforeUrl = URL.createObjectURL(file);
  $("aiBefore").src = aiBeforeUrl;
  $("aiAfter").src = aiBlobUrl;
  const a = $("aiDownload");
  a.href = aiBlobUrl;
  a.download = (file.name || "foto").replace(/\.[^.]+$/, "") + "-unicornticlite-ai.png";
  aiState = {
    type: "result", kind: "photo", model: mesin.model.nama, provider: mesin.provider,
    width: hasil.width, height: hasil.height, size: blob.size,
    elapsed: (performance.now() - mulai) / 1000,
  };
  renderAiState();
}

async function handleAiVideo(file, kunci, pilihan, mulai) {
  if (file.size > ENH_MAX) return failAi("enhanceErrorTooLarge", { sizeBytes: file.size });
  if (typeof VideoDecoder === "undefined" || typeof VideoEncoder === "undefined") {
    return failAi("enhanceErrorUnsupported");
  }
  let input = null;
  try {
    const mb2 = await import("./mediabunny.min.mjs");
    input = new mb2.Input({ source: new mb2.BlobSource(file), formats: [mb2.MP4, mb2.QTFF] });
    const video = await input.getPrimaryVideoTrack();
    if (!video) return failAi("enhanceErrorNoVideo");
    const audio = await input.getPrimaryAudioTrack();
    const duration = (await input.getDurationFromMetadata()) ?? await input.computeDuration();
    if (duration > ENH_MAX_DETIK + 0.5) return failAi("enhanceErrorTooLong", { detik: duration });
    const dims = aiDims(await video.getDisplayWidth(), await video.getDisplayHeight(), pilihan, false);
    const stats = await video.computePacketStats(180).catch(() => null);
    const fpsAsli = stats && Number.isFinite(stats.averagePacketRate) ? stats.averagePacketRate : null;
    const fps = fpsAsli ? Math.min(fpsAsli, 60) : null;
    const total = Math.max(1, Math.round(duration * (fps || 30)));
    aiWorking("aiLoadingModel");
    const mesin = await loadAiModel(kunci);
    let frame = 0;
    const target = new mb2.BufferTarget();
    const output = new mb2.Output({ format: new mb2.Mp4OutputFormat(), target });
    const conversion = await mb2.Conversion.init({
      input, output, tracks: "primary", showWarnings: false,
      video: {
        width: dims.input.width, height: dims.input.height, fit: "fill",
        codec: "avc", quality: mb2.QUALITY_HIGH, forceTranscode: true,
        allowTransformationMetadata: false,
        ...(fpsAsli && fpsAsli > 60.5 ? { frameRate: 60 } : {}),
        process: async (sample) => {
          frame++;
          const sumber = document.createElement("canvas");
          sumber.width = dims.input.width; sumber.height = dims.input.height;
          sample.draw(sumber.getContext("2d", { willReadFrequently: true }), 0, 0, sumber.width, sumber.height);
          return runAiCanvas(sumber, mesin, dims.target, (tile, tiles) => aiWorking("aiProcessingVideo", {
            percent: Math.min(99, Math.floor(((frame - 1) + (tile - 1) / tiles) / total * 100)),
            frame, total, tile, tiles,
          }));
        },
      },
    });
    const dibuang = conversion.discardedTracks || [];
    if (dibuang.some((d) => d.track === video)) {
      const alasan = dibuang.find((d) => d.track === video).reason;
      return failAi(alasan === "no_encodable_target_codec" ? "enhanceErrorNoEncoder" : "enhanceErrorUnreadable");
    }
    if (audio && dibuang.some((d) => d.track === audio)) return failAi("enhanceErrorAudio");
    aiConversion = conversion;
    aiWorking("aiProcessingVideo", { percent: 0, frame: 0, total, tile: 0, tiles: 1 });
    await conversion.execute();
    if (aiCancelled) { const e = new Error("cancelled"); e.aiCancelled = true; throw e; }
    if (!target.buffer || !target.buffer.byteLength) throw new Error("empty output");
    if (aiBlobUrl) URL.revokeObjectURL(aiBlobUrl);
    aiBlobUrl = URL.createObjectURL(new Blob([target.buffer], { type: "video/mp4" }));
    const a = $("aiDownload");
    a.href = aiBlobUrl;
    a.download = (file.name || "video").replace(/\.(mp4|mov)$/i, "") + "-unicornticlite-ai.mp4";
    $("aiPreview").src = aiBlobUrl;
    aiState = {
      type: "result", kind: "video", model: mesin.model.nama, provider: mesin.provider,
      width: dims.target.width, height: dims.target.height, fps, duration,
      size: target.buffer.byteLength, hasAudio: !!audio,
      elapsed: (performance.now() - mulai) / 1000,
    };
    renderAiState();
  } finally {
    aiConversion = null;
    if (input) input.dispose();
  }
}

async function handleAi(file) {
  if (!file || aiBusy) return;
  if (!file.size) return failAi("errorEmptyFile");
  const nama = (file.name || "").toLowerCase();
  const foto = /^image\/(jpeg|png|webp)$/.test(file.type) || /\.(jpe?g|png|webp)$/.test(nama);
  const video = /^video\//.test(file.type) || /\.(mp4|mov)$/.test(nama);
  if (!foto && !video) return failAi("aiErrorFile");
  const kunci = document.querySelector("input[name=aiModel]:checked").value;
  const pilihan = document.querySelector("input[name=aiUkuran]:checked").value;
  aiBusy = true;
  aiCancelled = false;
  lastAiFile = file;
  aiWorking("aiReading");
  try {
    if (foto) await handleAiPhoto(file, kunci, pilihan, performance.now());
    else await handleAiVideo(file, kunci, pilihan, performance.now());
  } catch (e) {
    if (aiCancelled || e?.aiCancelled || e?.name === "ConversionCanceledError") failAi("enhanceErrorCancelled");
    else failAi(e?.aiKey || "aiErrorFailed");
  } finally {
    aiBusy = false;
  }
}

$("dropAi").onclick = () => $("fileAi").click();
$("dropAi").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") $("fileAi").click(); };
$("fileAi").onchange = (e) => handleAi(e.target.files[0]);
$("aiAgain").onclick = resetAi;
$("aiRetry").onclick = resetAi;
$("aiTryAgain").onclick = () => { if (lastAiFile) handleAi(lastAiFile); };
$("aiCancel").onclick = () => {
  aiCancelled = true;
  if (aiDownloadAbort) aiDownloadAbort.abort();
  if (aiConversion) aiConversion.cancel();
};


applyLanguage(language, false);
