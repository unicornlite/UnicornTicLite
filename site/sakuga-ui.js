"use strict";
// Semua 30 komponen Sakuga VFX (MIT) dipakai untuk fungsi nyata halaman ini.
// Kontrol yang teksnya beku dibuat ulang saat bahasa ganti.
(() => {
  window.skStrength = 1; window.skHashtags = true; window.skCaptionCount = 4; window.skCoverYear = "";
  const mk = (tag, attrs = {}, kids = []) => {
    const x = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, v);
    for (const [v, teks, sel] of kids) {
      const o = document.createElement("option"); o.value = v; o.textContent = teks;
      if (sel) o.selected = true; x.append(o);
    }
    return x;
  };
  const taruh = (id, ...els) => { const b = $(id); b.textContent = ""; b.append(...els); return b; };
  const judul = (key) => { const b = document.createElement("b"); b.textContent = t(key); return b; };
  const radioAsli = (nama, nilai) => {
    const r = document.querySelector(`input[name=${nama}][value="${nilai}"]`);
    if (r) r.checked = true;
  };
  const nilaiRadio = (nama) => document.querySelector(`input[name=${nama}]:checked`)?.value;
  const TAB = [["siap", "prepareTab"], ["jernih", "enhanceTab"], ["alat", "toolsTab"], ["analitik", "analyticsTab"]];
  const ALAT = ["check", "cover", "resize", "trim", "sound", "whatsapp", "caption"];
  const labelAlat = (k) => t("tool" + k[0].toUpperCase() + k.slice(1));
  let tabKini = "siap", statusEl = null, kabarEl = null, deckEl = null;

  function ke(nama, alat) {
    tabKini = nama; pilihTab(nama);
    const tabs = $("skTabs").querySelector("sakuga-tabs");
    if (tabs) tabs.selected = TAB.findIndex(([k]) => k === nama);
    if (alat) selectTool(alat);
  }

  function bangun() {
    // segmented: bahasa
    const seg = mk("sakuga-segmented", { options: "ID,EN" });
    taruh("skLang", seg);
    if (language === "en") seg.select(1);
    seg.addEventListener("change", (e) => { applyLanguage(e.detail.index ? "en" : "id"); bangun(); });
    // tooltip
    taruh("skTip", mk("sakuga-tooltip", { text: t("skTip"), label: t("skHelp") }));
    // tabs: navigasi utama
    const tabs = mk("sakuga-tabs", { label: "UnicornTicLite" }, TAB.map(([k, key]) => [k, t(key)]));
    taruh("skTabs", tabs); tabs.selected = TAB.findIndex(([k]) => k === tabKini);
    tabs.addEventListener("change", (e) => { tabKini = TAB[e.detail.index][0]; pilihTab(tabKini); });

    // command: cari fitur; popover: aksi cepat; dialog: bantuan
    const cmd = mk("sakuga-command");
    const pop = mk("sakuga-popover", { label: t("skQuick") });
    const dlg = mk("sakuga-dialog", { heading: t("skHelpTitle") });
    taruh("skQuick", cmd, pop, dlg);
    cmd.items = [...TAB.map(([k, key]) => ({ id: k, label: t(key), activeText: t(key) })),
      ...ALAT.map((k) => ({ id: "alat:" + k, label: labelAlat(k), activeText: labelAlat(k) }))];
    cmd.filtered = [...cmd.items]; cmd.idx = 0; cmd.renderRows(); cmd.close();
    cmd.inp.placeholder = t("skSearch");
    cmd.trig.lastElementChild.textContent = t("skSearch");
    cmd.addEventListener("execute", (e) => {
      const id = e.detail.item.id; cmd.close();
      if (id.startsWith("alat:")) ke("alat", id.slice(5)); else ke(id);
    });
    const aksi = [["siap", t("prepareTab")], ["jernih", t("enhanceTab")], ["analitik", t("analyticsTab")]];
    pop.items.forEach((it, i) => { it.textContent = aksi[i][1]; });
    pop.addEventListener("action", (e) => { const a = aksi.find(([, l]) => l === e.detail.action); if (a) ke(a[0]); });
    dlg.trig.textContent = t("skHelp");
    dlg.modal.querySelector("p").textContent = t("skHelpText");
    dlg.modal.querySelector(".cancel").textContent = t("skClose");
    dlg.modal.querySelector(".confirm").textContent = t("skStart");
    dlg.addEventListener("close", (e) => { if (e.detail?.reason === "confirm") ke("siap"); });

    // radio: metode siapkan (keterangan asli tetap di bawahnya)
    const metode = mk("sakuga-radio", { label: t("prepareTab"), value: nilaiRadio("cara") || "0" },
      [["0", t("quickName")], ["1", t("audioName")]]);
    taruh("skMethod", metode);
    metode.addEventListener("change", () => radioAsli("cara", metode.value));
    document.querySelectorAll("#cara input").forEach((r) => r.closest("label").querySelector("input").style.display = "none");
    // dropzone: pilih/seret video siapkan
    const dz = mk("sakuga-dropzone", { label: t("dropTitle"), sub: t("dropText"), accept: "video/mp4,.mp4,.mov" });
    taruh("skDrop", dz);
    dz.addEventListener("change", (e) => { if (e.detail.file) handle(e.detail.file); });
    // star-rating: nilai hasil siapkan
    const bintang = mk("sakuga-star-rating");
    taruh("skStar", judul("skRateResult"), bintang);
    bintang.value = +(localStorage.getItem("utl-nilai-siap") || 0);
    bintang.addEventListener("change", (e) => localStorage.setItem("utl-nilai-siap", e.detail.value));

    // dial: kekuatan jernihkan; select: ukuran hasil
    const dial = mk("sakuga-dial");
    taruh("skDial", judul("skStrength"), dial);
    dial.setValue(window.skStrength, false);
    dial.addEventListener("change", (e) => { window.skStrength = Math.max(0.2, e.detail.value); });
    const ukuran = mk("sakuga-select", { placeholder: t("enhanceSizeTitle") },
      [["asli", t("sizeOriginalName")], ["720", "720p"], ["1080", "1080p"]]);
    taruh("skSize", ukuran); ukuran.value = nilaiRadio("jernihUkuran") || "asli";
    ukuran.addEventListener("change", (e) => radioAsli("jernihUkuran", e.detail.value));
    // rating: nilai hasil jernihkan
    const nilai = mk("sakuga-rating", { label: t("skRateResult"), value: localStorage.getItem("utl-nilai-jernih") || 0 });
    taruh("skRating", judul("skRateResult"), nilai);
    nilai.addEventListener("change", () => localStorage.setItem("utl-nilai-jernih", nilai.value));

    // sortable: urutan tombol alat
    const urut = mk("sakuga-sortable");
    taruh("skOrder", judul("skToolOrder"), urut);
    const kini = [...document.querySelectorAll("#toolButtons sakuga-button")].map((b) => b.dataset.tool);
    urut.items = kini.map(labelAlat); urut.rebuildRows();
    urut.addEventListener("reorder", (e) => {
      const box = $("toolButtons");
      for (const label of e.detail.items) {
        const k = ALAT.find((x) => labelAlat(x) === label);
        if (k) box.append(box.querySelector(`[data-tool="${k}"]`));
      }
    });
    // swipe-deck: pilih gambar cover; otp: angka di cover
    deckEl = mk("sakuga-swipe-deck");
    taruh("skSwipe", judul("skCoverSwipe"), deckEl);
    perbaruiDeck();
    deckEl.addEventListener("swipe", (e) => {
      const b = $("coverGrid").children[e.detail.index % Math.max(1, $("coverGrid").children.length)];
      if (b) b.click();
    });
    const otp = mk("sakuga-otp");
    taruh("skOtp", judul("skCoverYear"), otp);
    otp.addEventListener("complete", (e) => { window.skCoverYear = e.detail.code; });
    // slider: awal potongan
    const geser = mk("sakuga-slider", { value: $("trimStart").value || 0, min: 0, max: 60, step: 0.5, unit: "s", label: t("trimStart") });
    taruh("skSlider", judul("skTrimStart"), geser);
    geser.addEventListener("input", () => { $("trimStart").value = geser.value; });
    // composer + checkbox + stepper: caption
    const tulis = mk("sakuga-composer", { placeholder: t("skCaptionTopicSend") });
    const tag = mk("sakuga-checkbox", window.skHashtags ? { checked: "" } : {});
    tag.textContent = t("skHashtags");
    const jumlah = mk("sakuga-stepper", { value: window.skCaptionCount, min: 1, max: 4 });
    taruh("skCaption", tulis, tag, judul("skCaptionCount"), jumlah);
    tulis.addEventListener("send", (e) => { $("captionTopic").value = e.detail.text; $("captionMake").click(); });
    tag.addEventListener("change", () => { window.skHashtags = tag.checked; });
    jumlah.addEventListener("change", (e) => { window.skCaptionCount = e.detail.value; });

    // agent-status + toggle bandingkan + input link
    statusEl = mk("sakuga-agent-status", { state: "idle" });
    const tog = mk("sakuga-toggle", { label: t("skCompareToggle"), ...(compareMode ? { checked: "" } : {}) });
    const togLabel = document.createElement("b"); togLabel.textContent = t("skCompareToggle");
    taruh("skStatus", statusEl, tog, togLabel);
    statusEl.txt.textContent = t("skReady");
    tog.addEventListener("change", () => setCompareMode(tog.checked));
    let masuk = document.querySelector("sakuga-input");
    if (!masuk) {
      masuk = mk("sakuga-input", { type: "url" });
      $("tautan").before(masuk); $("tautan").style.display = "none";
      masuk.addEventListener("input", () => { $("tautan").value = masuk.value; });
      masuk.addEventListener("keydown", (e) => { if (e.key === "Enter") $("formAnalitik").requestSubmit(); });
    }
    masuk.setAttribute("placeholder", t("analyticsPlaceholder"));
    masuk.setAttribute("label", t("analyticsInputLabel"));
    // pull-refresh: cek ulang analitik
    const tarik = mk("sakuga-pull-refresh");
    taruh("skPull", tarik);
    tarik.shadowRoot.querySelector(".lh span").textContent = t("skRefresh");
    tarik.hintEl.textContent = t("skPull");
    const item = tarik.shadowRoot.querySelectorAll(".it span");
    item[0].textContent = $("tautan").value || t("analyticsTab"); item[1].textContent = "";
    item[2].textContent = t("skPull"); item[3].textContent = "↓";
    tarik.addEventListener("refresh", () => { if ($("tautan").value) $("formAnalitik").requestSubmit(); });

    // notify-stack: kabar; hold-button: mulai ulang
    kabarEl = mk("sakuga-notify-stack");
    const tahan = mk("sakuga-hold-button", { label: t("skResetAll"), "done-label": t("skResetDone") });
    taruh("skBottom", judul("skNews"), kabarEl, tahan);
    kabarEl.emptyEl.textContent = t("skNoNews"); kabarEl.clearBtn.textContent = t("skClear");
    tahan.addEventListener("confirm", () => location.reload());
  }

  function perbaruiDeck() {
    const n = Math.max(1, $("coverGrid").children.length);
    const cards = window.__sakugaCards;
    cards.length = 0;
    for (let i = 0; i < n; i++) cards.push({ num: t("skPicture") + " " + (i + 1), tag: "Cover", note: t("skCoverSwipe") });
    if (deckEl?.paintCards) { deckEl.idx = 0; deckEl.paintCards(); }
  }
  new MutationObserver(perbaruiDeck).observe($("coverGrid"), { childList: true });

  // Status dan kabar mengikuti keadaan nyata halaman.
  const terlihat = (id) => !$(id).classList.contains("hidden");
  setInterval(() => {
    if (!statusEl) return;
    const jalan = ["working", "jernihWorking", "toolWorking", "analitikStatus"].some(terlihat);
    const mau = jalan ? "tool" : ($("analitikHasil").children.length ? "done" : "idle");
    if (statusEl.state !== mau) {
      statusEl.state = mau;
      statusEl.txt.textContent = t(mau === "tool" ? "skWorking" : mau === "done" ? "skDone" : "skReady");
      if (mau === "done" && kabarEl) kabarEl.incoming(t("analyticsTab") + ": " + t("skDone"));
    }
  }, 700);
  for (const id of ["result", "jernihResult", "toolResult"]) {
    let lama = false;
    new MutationObserver(() => {
      const kini = terlihat(id);
      if (kini && !lama && kabarEl) kabarEl.incoming(t("skDone"));
      lama = kini;
    }).observe($(id), { attributes: true, attributeFilter: ["class"] });
  }
  bangun();
})();
