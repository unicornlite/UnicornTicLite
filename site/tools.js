"use strict";
// Alat Video: semua video dibaca dan dibuat di perangkat pengguna.
// Mediabunny hanya dimuat saat alat video dipakai.
let activeTool = "check";
let toolFile = null;
let toolInfo = null;
let toolConversion = null;
let toolBlobUrl = null;
let coverBlobUrl = null;
let coverCanvases = [];
let coverSelected = 0;
let toolResultInfo = null;
let compareMode = false;
let compareState = null;

const TOOL_TITLES = {
  check: ["toolCheckTitle", "toolCheckText"], cover: ["toolCoverTitle", "toolCoverText"],
  resize: ["toolResizeTitle", "toolResizeText"], trim: ["toolTrimTitle", "toolTrimText"],
  sound: ["toolSoundTitle", "toolSoundText"], whatsapp: ["toolWhatsappTitle", "toolWhatsappText"], caption: ["toolCaptionTitle", "toolCaptionText"],
};

function toolError(key, values = {}) {
  if (values.sizeBytes != null) values.size = mb(values.sizeBytes);
  if (values.detik != null) values.value = formatNumber(values.detik, { maximumFractionDigits: 0 });
  $("toolFailText").textContent = t(key, values);
  $("toolFail").classList.remove("hidden");
  $("toolWorking").classList.add("hidden");
}
function clearToolOutput() {
  $("toolFail").classList.add("hidden"); $("toolResult").classList.add("hidden");
  $("toolWorking").classList.add("hidden"); toolResultInfo = null;
}
function selectTool(name) {
  activeTool = name; clearToolOutput();
  document.querySelectorAll("#toolButtons sakuga-button").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.tool === name)));
  for (const key of Object.keys(TOOL_TITLES))
    $("tool" + key[0].toUpperCase() + key.slice(1)).classList.toggle("hidden", key !== name);
  $("toolVideoArea").classList.toggle("hidden", name === "caption");
  renderToolsLanguage();
  if (name === "check") renderCheck();
}
document.querySelectorAll("#toolButtons sakuga-button").forEach((b) => b.onclick = () => selectTool(b.dataset.tool));

function renderToolsLanguage() {
  $("toolTitle").textContent = t(TOOL_TITLES[activeTool][0]);
  $("toolText").textContent = t(TOOL_TITLES[activeTool][1]);
  if (toolFile) {
    $("toolSelected").textContent = t("toolSelected", { name: toolFile.name, size: mb(toolFile.size) });
    $("toolSelected").classList.remove("hidden");
  }
  $("tombolAnalitik").textContent = t(compareMode ? "compareButton" : "analyze");
  if (activeTool === "check") renderCheck();
  if (toolResultInfo) renderToolMeta();
  if (compareState && compareState.type === "data") renderCompare();
}

async function openToolVideo() {
  const mb2 = await import("./mediabunny.min.mjs");
  const input = new mb2.Input({ source: new mb2.BlobSource(toolFile), formats: [mb2.MP4, mb2.QTFF] });
  const video = await input.getPrimaryVideoTrack();
  if (!video) { input.dispose(); throw Object.assign(new Error("no video"), { key: "enhanceErrorNoVideo" }); }
  const audio = await input.getPrimaryAudioTrack();
  const duration = (await input.getDurationFromMetadata()) ?? await input.computeDuration();
  const stats = await video.computePacketStats(300).catch(() => null);
  const info = {
    width: await video.getDisplayWidth(), height: await video.getDisplayHeight(), duration,
    fps: stats && Number.isFinite(stats.averagePacketRate) ? stats.averagePacketRate : null,
    videoCodec: await video.getCodec().catch(() => null),
    audioCodec: audio ? await audio.getCodec().catch(() => null) : null, hasAudio: !!audio,
    size: toolFile.size,
  };
  return { mb2, input, video, audio, info };
}
const simpleCodec = (v) => ({ avc: "avc1 / H.264", hevc: "hvc1 / H.265", aac: "mp4a / AAC", vp9: "VP9", av1: "AV1" })[v] || v || "-";

async function chooseToolFile(file) {
  if (!file) return;
  clearToolOutput();
  if (!file.size) return toolError("errorEmptyFile");
  if (file.size > 200 * 1024 * 1024) return toolError("toolErrorLarge", { sizeBytes: file.size });
  if (typeof VideoDecoder === "undefined") return toolError("enhanceErrorUnsupported");
  toolFile = file; toolInfo = null; coverCanvases = []; $("coverGrid").textContent = "";
  $("coverPreview").classList.add("hidden"); $("coverDownload").classList.add("hidden");
  $("toolWorking").classList.remove("hidden"); $("toolWorkingText").textContent = t("toolReading");
  $("toolBar").set(0.15);
  let opened = null;
  try {
    opened = await openToolVideo(); toolInfo = opened.info;
    $("trimStart").value = "0"; $("trimEnd").value = Math.min(10, toolInfo.duration).toFixed(1);
    $("trimEnd").max = toolInfo.duration;
    $("toolWorking").classList.add("hidden"); renderToolsLanguage();
    if (activeTool === "check") renderCheck();
  } catch (e) { toolError(e.key || "enhanceErrorUnreadable"); }
  finally { if (opened) opened.input.dispose(); }
}
$("dropTool").onclick = () => $("fileTool").click();
$("dropTool").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") $("fileTool").click(); };
$("fileTool").onchange = (e) => chooseToolFile(e.target.files[0]);

function renderCheck() {
  const box = $("toolCheck"); box.textContent = "";
  if (!toolInfo) return;
  const i = toolInfo, pendek = Math.min(i.width, i.height);
  const bentuk = Math.abs(i.width / i.height - 9 / 16) < 0.035;
  const dataPerDetik = i.duration ? i.size * 8 / i.duration / 1000000 : 0;
  const saran = [];
  let masalah = 0;
  if (pendek >= 1080) saran.push(t("checkPictureGood"));
  else if (pendek >= 720) { saran.push(t("checkPictureOkay")); masalah++; }
  else { saran.push(t("checkPictureSmall")); masalah++; }
  saran.push(t(bentuk ? "checkShapeGood" : "checkShapeBad")); if (!bentuk) masalah++;
  if (!i.fps) saran.push(t("checkFpsUnknown"));
  else if (i.fps < 23) { saran.push(t("checkFpsLow")); masalah++; }
  else if (i.fps > 65) saran.push(t("checkFpsHigh"));
  else saran.push(t("checkFpsGood"));
  saran.push(t(i.hasAudio ? "checkSoundGood" : "checkSoundBad")); if (!i.hasAudio) masalah++;
  if (dataPerDetik < 2) { saran.push(t("checkDataLow")); masalah++; } else saran.push(t("checkDataGood"));
  const card = el("div", null, "card");
  card.append(el("div", t(masalah ? "checkImproveTitle" : "checkGoodTitle"), "status"));
  card.append(daftar([
    [t("resolution"), i.width + " x " + i.height],
    [t("fps"), i.fps ? formatNumber(i.fps, { maximumFractionDigits: 2 }) : "-"],
    [t("duration"), seconds(i.duration)], [t("fileSizeSimple"), mb(i.size)],
    [t("shape"), bentuk ? "9:16" : formatNumber(i.width / i.height, { maximumFractionDigits: 2 }) + ":1"],
    [t("videoCodec"), simpleCodec(i.videoCodec)],
    [t("audio"), i.hasAudio ? simpleCodec(i.audioCodec) : t("none")],
    [t("estimatedBitrate"), formatNumber(dataPerDetik, { maximumFractionDigits: 2 }) + " Mbps"],
  ]));
  const ul = el("ul"); saran.forEach((x) => ul.append(el("li", x))); card.append(ul); box.append(card);
}

function renderToolMeta() {
  const i = toolResultInfo; if (!i) return;
  const meta = $("toolMeta"); meta.textContent = "";
  for (const [label, value] of [
    [t("resolution"), i.width + " x " + i.height],
    [t("fps"), i.fps ? formatNumber(i.fps, { maximumFractionDigits: 2 }) : "-"],
    [t("duration"), seconds(i.duration)], [t("outputSize"), mb(i.size)],
    [t("audio"), i.hasAudio ? t("yes") : t("none")],
  ]) { const d = el("div"); d.append(el("dt", label), el("dd", value)); meta.append(d); }
}

async function convertTool({ suffix, width, height, duration, fps, video = {}, audio, trim, copy }) {
  if (!toolFile || !toolInfo) return toolError("toolNeedVideo");
  if (toolInfo.duration > 180.5) return toolError("toolErrorLong", { detik: toolInfo.duration });
  if (typeof VideoEncoder === "undefined") return toolError("enhanceErrorUnsupported");
  clearToolOutput(); $("toolWorking").classList.remove("hidden");
  $("toolWorkingText").textContent = t("toolWorking", { percent: 0 }); $("toolBar").reset();
  let opened = null;
  try {
    opened = await openToolVideo();
    const { mb2, input, video: videoTrack, audio: audioTrack, info } = opened;
    if (audioTrack && !(await mb2.canEncodeAudio("aac"))) {
      const penolong = await import("./mediabunny-aac-encoder.min.mjs");
      penolong.registerAacEncoder();
    }
    const target = new mb2.BufferTarget();
    const output = new mb2.Output({ format: new mb2.Mp4OutputFormat(), target });
    const conversion = await mb2.Conversion.init({
      input, output, tracks: "primary", showWarnings: false,
      ...(trim ? { trim } : {}), ...(copy === false ? { copy: false } : {}),
      video: { codec: "avc", quality: mb2.QUALITY_HIGH, allowTransformationMetadata: false,
        ...(info.fps && info.fps > 60.5 && video.forceTranscode ? { frameRate: 60 } : {}), ...video },
      ...(audio ? { audio } : {}),
    });
    const dibuang = conversion.discardedTracks || [];
    if (dibuang.some((d) => d.track === videoTrack)) throw Object.assign(new Error("video"), { key: "enhanceErrorUnreadable" });
    if (audioTrack && dibuang.some((d) => d.track === audioTrack)) throw Object.assign(new Error("audio"), { key: "enhanceErrorAudio" });
    toolConversion = conversion;
    conversion.onProgress = (p) => {
      const percent = Math.min(100, Math.round(p * 100));
      $("toolWorkingText").textContent = t("toolWorking", { percent });
      $("toolBar").set(percent / 100);
    };
    await conversion.execute();
    if (!target.buffer?.byteLength) throw new Error("empty");
    if (toolBlobUrl) URL.revokeObjectURL(toolBlobUrl);
    toolBlobUrl = URL.createObjectURL(new Blob([target.buffer], { type: "video/mp4" }));
    $("toolPreview").src = toolBlobUrl;
    const a = $("toolDownload"); a.href = toolBlobUrl;
    a.download = toolFile.name.replace(/\.(mp4|mov)$/i, "") + suffix + ".mp4";
    toolResultInfo = { width: width || info.width, height: height || info.height,
      duration: duration ?? info.duration, fps: fps || (info.fps ? Math.min(info.fps, video.forceTranscode ? 60 : info.fps) : null),
      size: target.buffer.byteLength, hasAudio: !!audioTrack };
    $("toolWorking").classList.add("hidden"); $("toolResult").classList.remove("hidden"); renderToolMeta();
  } catch (e) {
    toolError(e?.name === "ConversionCanceledError" ? "enhanceErrorCancelled" : e.key || "toolErrorFailed");
  } finally { toolConversion = null; if (opened) opened.input.dispose(); }
}
$("toolCancel").onclick = () => { if (toolConversion) toolConversion.cancel(); };

$("resizeMake").onclick = () => {
  if (!toolInfo) return toolError("toolNeedVideo");
  const besar = Math.max(toolInfo.width, toolInfo.height) >= 1280;
  const width = besar ? 1080 : 720, height = besar ? 1920 : 1280;
  const mode = document.querySelector("input[name=resizeMode]:checked").value;
  if (mode === "crop") return convertTool({ suffix: "-9x16", width, height,
    video: { width, height, fit: "cover", forceTranscode: true } });
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  return convertTool({ suffix: "-9x16", width, height, video: {
    forceTranscode: true, processedWidth: width, processedHeight: height,
    process: (sample) => {
      const sw = sample.displayWidth, sh = sample.displayHeight;
      const cover = Math.max(width / sw, height / sh) * 1.08;
      ctx.filter = "blur(28px) brightness(0.68)";
      sample.draw(ctx, (width - sw * cover) / 2, (height - sh * cover) / 2, sw * cover, sh * cover);
      ctx.filter = "none";
      const fit = Math.min(width / sw, height / sh);
      sample.draw(ctx, (width - sw * fit) / 2, (height - sh * fit) / 2, sw * fit, sh * fit);
      return canvas;
    },
  } });
};

$("trimMake").onclick = () => {
  if (!toolInfo) return toolError("toolNeedVideo");
  const start = +$("trimStart").value, end = +$("trimEnd").value;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > toolInfo.duration + 0.05)
    return toolError("trimError");
  convertTool({ suffix: "-potong", duration: end - start, trim: { start, end: Math.min(end, toolInfo.duration) },
    copy: false, video: { forceTranscode: true } });
};

$("soundMake").onclick = async () => {
  if (!toolInfo) return toolError("toolNeedVideo");
  if (!toolInfo.hasAudio) return toolError("toolErrorNoSound");
  const mb2 = await import("./mediabunny.min.mjs");
  if (!(await mb2.canEncodeAudio("aac"))) {
    const penolong = await import("./mediabunny-aac-encoder.min.mjs");
    penolong.registerAacEncoder();
  }
  let lama = [], gain = 1;
  const process = (sample) => {
    const channels = sample.numberOfChannels, frames = sample.numberOfFrames;
    const planes = [];
    let jumlah = 0;
    const alpha = 1 / (1 + 2 * Math.PI * 80 / sample.sampleRate);
    for (let c = 0; c < channels; c++) {
      const data = new Float32Array(frames);
      sample.copyTo(data, { planeIndex: c, format: "f32-planar" });
      let [xLama, yLama] = lama[c] || [0, 0];
      for (let i = 0; i < frames; i++) {
        const x = data[i], y = alpha * (yLama + x - xLama);
        data[i] = y; xLama = x; yLama = y; jumlah += y * y;
      }
      lama[c] = [xLama, yLama]; planes.push(data);
    }
    const rms = Math.sqrt(jumlah / Math.max(1, frames * channels));
    const mau = rms > 0.003 ? Math.max(0.5, Math.min(4, 0.16 / rms)) : 1;
    gain += (mau - gain) * 0.18;
    const gerbang = rms < 0.0015 ? 0.3 : rms < 0.003 ? 0.65 : 1;
    const semua = new Float32Array(frames * channels);
    planes.forEach((data, c) => {
      for (let i = 0; i < frames; i++) {
        let v = data[i] * gain * gerbang;
        if (Math.abs(v) > 0.9) v = Math.sign(v) * (0.9 + 0.08 * Math.tanh((Math.abs(v) - 0.9) / 0.08));
        semua[c * frames + i] = v;
      }
    });
    const hasil = new mb2.AudioSample({ data: semua, format: "f32-planar", numberOfChannels: channels,
      sampleRate: sample.sampleRate, timestamp: sample.timestamp });
    sample.close(); return hasil;
  };
  convertTool({ suffix: "-suara-jernih", audio: { codec: "aac", quality: mb2.QUALITY_HIGH,
    forceTranscode: true, process } });
};

$("whatsappMake").onclick = async () => {
  if (!toolInfo) return toolError("toolNeedVideo");
  if (toolInfo.duration > 60.5) return toolError("whatsappTooLong", { detik: toolInfo.duration });
  const mb2 = await import("./mediabunny.min.mjs");
  const besar = toolInfo.duration <= 29.5;
  const fps = Math.min(60, Math.round(toolInfo.fps || 30));
  const width = besar ? 1080 : 720, height = besar ? 1920 : 1280;
  const suara = toolInfo.hasAudio ? 128000 : 0;
  const laju = Math.max(700000, Math.min(8000000,
    Math.floor(14500000 * 8 / Math.max(1, toolInfo.duration)) - suara - 50000));
  convertTool({ suffix: "-status-whatsapp", width, height, fps, copy: false,
    video: { width, height, fit: "cover", forceTranscode: true,
      quality: new mb2.Quality({ bitrate: laju, bitrateMode: "constant" }),
      frameRate: fps },
    ...(toolInfo.hasAudio ? { audio: { codec: "aac", forceTranscode: true,
      quality: new mb2.Quality({ bitrate: 128000, bitrateMode: "constant" }) } } : {}) });
};

$("coverGet").onclick = async () => {
  if (!toolInfo) return toolError("toolNeedVideo");
  clearToolOutput(); $("toolWorking").classList.remove("hidden");
  $("toolWorkingText").textContent = t("toolReading"); $("toolBar").set(0.2);
  let opened = null;
  try {
    opened = await openToolVideo();
    const sink = new opened.mb2.CanvasSink(opened.video);
    const d = opened.info.duration;
    const waktu = [0.05, 0.2, 0.38, 0.55, 0.75, 0.92].map((x) => Math.max(0, Math.min(d - 0.05, d * x)));
    coverCanvases = [];
    for await (const hasil of sink.canvasesAtTimestamps(waktu)) {
      if (!hasil) continue;
      const c = document.createElement("canvas");
      c.width = hasil.canvas.width; c.height = hasil.canvas.height;
      c.getContext("2d").drawImage(hasil.canvas, 0, 0); coverCanvases.push(c);
    }
    if (!coverCanvases.length) throw new Error("no pictures");
    coverSelected = 0; const grid = $("coverGrid"); grid.textContent = "";
    coverCanvases.forEach((c, i) => {
      const b = el("button"); b.type = "button"; b.setAttribute("aria-pressed", String(i === 0));
      const img = el("img"); img.src = c.toDataURL("image/jpeg", 0.78); img.alt = ""; b.append(img);
      b.onclick = () => { coverSelected = i;
        grid.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", String(i === j))); };
      grid.append(b);
    });
    $("coverChooseText").classList.remove("hidden"); $("toolWorking").classList.add("hidden");
  } catch { toolError("toolErrorFailed"); }
  finally { if (opened) opened.input.dispose(); }
};

$("coverMake").onclick = () => {
  const sumber = coverCanvases[coverSelected];
  if (!sumber) return toolError("toolNeedVideo");
  $("toolFail").classList.add("hidden");
  const c = $("coverPreview"), ctx = c.getContext("2d");
  const skala = Math.max(c.width / sumber.width, c.height / sumber.height);
  ctx.drawImage(sumber, (c.width - sumber.width * skala) / 2, (c.height - sumber.height * skala) / 2,
    sumber.width * skala, sumber.height * skala);
  const kata = $("coverWords").value.trim();
  if (kata) {
    const grad = ctx.createLinearGradient(0, 1250, 0, 1920);
    grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(0,0,0,.88)");
    ctx.fillStyle = grad; ctx.fillRect(0, 1200, 1080, 720);
    ctx.font = "800 76px system-ui, sans-serif"; ctx.textAlign = "center";
    const baris = []; let kini = "";
    for (const w of kata.split(/\s+/)) {
      if (kini && ctx.measureText(kini + " " + w).width > 900) { baris.push(kini); kini = w; }
      else kini = kini ? kini + " " + w : w;
    }
    if (kini) baris.push(kini);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(0,0,0,.75)"; ctx.lineWidth = 8;
    baris.slice(0, 4).forEach((x, i) => {
      const y = 1690 - (Math.min(baris.length, 4) - 1 - i) * 92;
      ctx.strokeText(x, 540, y); ctx.fillText(x, 540, y);
    });
  }
  if (window.skCoverYear) { ctx.font = "900 120px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ff5fa8"; ctx.strokeStyle = "#1d1a4a"; ctx.lineWidth = 10; ctx.strokeText(window.skCoverYear, 540, 200); ctx.fillText(window.skCoverYear, 540, 200); }
  c.classList.remove("hidden");
  c.toBlob((blob) => {
    if (coverBlobUrl) URL.revokeObjectURL(coverBlobUrl);
    coverBlobUrl = URL.createObjectURL(blob);
    const a = $("coverDownload"); a.href = coverBlobUrl; a.download = "unicornticlite-cover.png";
    a.classList.remove("hidden");
  }, "image/png");
};

$("captionMake").onclick = () => {
  $("toolFail").classList.add("hidden");
  const topic = $("captionTopic").value.trim().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  if (!topic) return toolError("captionNeedTopic");
  const gaya = $("captionStyle").value;
  const berhenti = new Set("yang dan untuk dengan dari ini itu atau biar supaya cara the and for with from this that your you".split(" "));
  const kata = [...new Set(topic.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])]
    .filter((x) => x.length >= 3 && !berhenti.has(x)).slice(0, 5);
  const tags = [...kata.map((x) => "#" + x), "#fyp", language === "id" ? "#tiktokindonesia" : "#tiktok"].join(" ");
  const box = $("captionResults"); box.textContent = "";
  for (let i = 1; i <= (window.skCaptionCount || 4); i++) {
    const teks = t("caption" + gaya + i, { topic }) + (window.skHashtags === false ? "" : "\n" + tags);
    const item = el("div", null, "captionitem"); const p = el("p", teks); p.style.whiteSpace = "pre-line";
    const b = el("button", t("captionCopy"), "ghost"); b.type = "button";
    b.onclick = async () => { await navigator.clipboard.writeText(teks); b.textContent = t("captionCopied"); };
    item.append(p, b); box.append(item);
  }
};

// --- Bandingkan dua video publik ---
const originalAnalyticsSubmit = $("formAnalitik").onsubmit;
function setCompareMode(on) {
  compareMode = on; compareState = null; analyticsState = null;
  $("analyticsOne").setAttribute("aria-pressed", String(!on));
  $("analyticsCompare").setAttribute("aria-pressed", String(on));
  $("compareSecondWrap").classList.toggle("hidden", !on);
  renderAnalyticsState(); renderToolsLanguage();
}
$("analyticsOne").onclick = () => setCompareMode(false);
$("analyticsCompare").onclick = () => setCompareMode(true);

async function fetchAnalytics(link) {
  let response;
  try {
    response = await fetch("api/analitik", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tautan: link }) });
  } catch { throw Object.assign(new Error("network"), { key: "errorNetwork" }); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw Object.assign(new Error("data"), { key: analyticsErrors[data?.code] || "errorUnexpected" });
  return data;
}
function bestVariant(d) {
  return [...(d.varian || [])].filter((v) => v.kepalaBerkas?.video?.lebar)
    .sort((a, b) => b.kepalaBerkas.video.lebar * b.kepalaBerkas.video.tinggi -
      a.kepalaBerkas.video.lebar * a.kepalaBerkas.video.tinggi)[0] || null;
}
function renderCompare() {
  const [a, b] = compareState.data, box = $("analitikHasil"); box.textContent = "";
  $("analitikStatus").classList.add("hidden");
  const va = bestVariant(a), vb = bestVariant(b);
  const nama = (d, fallback) => d.informasi.pembuat.namaPengguna ? "@" + d.informasi.pembuat.namaPengguna : fallback;
  const na = nama(a, t("compareVideoA")), nb = nama(b, t("compareVideoB"));
  const nilai = (v, kind) => !v ? null : kind === "pixels" ? v.kepalaBerkas.video.lebar * v.kepalaBerkas.video.tinggi
    : kind === "fps" ? v.kepalaBerkas.video.fps : v.bitrateHitunganKbps;
  const menang = [0, 0]; let terbaca = 0;
  const pemenang = (kind) => {
    const x = nilai(va, kind), y = nilai(vb, kind);
    if (x == null || y == null) return t("compareUnavailable");
    terbaca++;
    if (Math.abs(x - y) <= Math.max(x, y) * 0.02) return t("compareSame");
    menang[x > y ? 0 : 1]++; return x > y ? na : nb;
  };
  const hasilBagian = [[t("compareBigger"), pemenang("pixels")], [t("compareSmoother"), pemenang("fps")],
    [t("compareMoreData"), pemenang("data")]];
  const card = el("div", null, "card"); card.append(el("div", t("compareTitle"), "status"));
  card.append(el("p", terbaca < 2 ? t("compareUnknown") : menang[0] === menang[1] ? t("compareMixed")
    : t("compareQualityWinner", { name: menang[0] > menang[1] ? na : nb })));
  const ukuran = (v) => v ? v.kepalaBerkas.video.lebar + " x " + v.kepalaBerkas.video.tinggi : "-";
  const fps = (v) => v?.kepalaBerkas.video.fps ? formatNumber(v.kepalaBerkas.video.fps, { maximumFractionDigits: 2 }) + " FPS" : "-";
  const jenis = (v) => v ? codecName(v.kepalaBerkas.video.codec) : "-";
  const data = (v) => v?.bitrateHitunganKbps ? angka(v.bitrateHitunganKbps) + " kbps" : "-";
  const ukuranFile = (v) => v?.ukuranByte ? mb(v.ukuranByte) : "-";
  const table = el("table", null, "comparetable");
  const head = el("tr"); ["", na, nb].forEach((x) => head.append(el("th", x))); table.append(head);
  for (const row of [
    [t("resolution"), ukuran(va), ukuran(vb)], [t("fps"), fps(va), fps(vb)],
    [t("videoCodec"), jenis(va), jenis(vb)], [t("estimatedBitrate"), data(va), data(vb)],
    [t("fileSizeSimple"), ukuranFile(va), ukuranFile(vb)],
    [t("duration"), seconds(a.informasi.durasiDetik) || "-", seconds(b.informasi.durasiDetik) || "-"],
    [t("views"), angka(a.statistik.ditonton) || "-", angka(b.statistik.ditonton) || "-"],
    [t("likes"), angka(a.statistik.disukai) || "-", angka(b.statistik.disukai) || "-"],
    [t("comments"), angka(a.statistik.komentar) || "-", angka(b.statistik.komentar) || "-"],
    [t("shares"), angka(a.statistik.dibagikan) || "-", angka(b.statistik.dibagikan) || "-"],
    [t("saves"), angka(a.statistik.disimpan) || "-", angka(b.statistik.disimpan) || "-"],
  ]) { const tr = el("tr"); row.forEach((x) => tr.append(el("td", x))); table.append(tr); }
  card.append(table);
  const ul = el("ul"); hasilBagian.forEach(([x, y]) => ul.append(el("li", x + ": " + y)));
  card.append(ul, el("p", t("compareNote"), "kecil")); box.append(card);
}
$("formAnalitik").onsubmit = async (e) => {
  if (!compareMode) return originalAnalyticsSubmit(e);
  e.preventDefault(); compareState = { type: "loading" }; analyticsState = { type: "loading" };
  renderAnalyticsState();
  try {
    const pertama = await fetchAnalytics($("tautan").value);
    const kedua = await fetchAnalytics($("tautanKedua").value);
    analyticsState = null; compareState = { type: "data", data: [pertama, kedua] };
    $("tombolAnalitik").disabled = false; renderCompare();
  } catch (err) {
    compareState = null; analyticsState = { type: "error", key: err.key || "errorUnexpected" };
    renderAnalyticsState();
  }
};
renderToolsLanguage();
