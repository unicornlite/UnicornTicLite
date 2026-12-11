"use strict";
// Sambungan Sakuga VFX (MIT, lihat sakuga/LICENSE) ke keadaan halaman yang sudah ada.
// Logika fitur tidak diubah: file ini hanya melihat kartu berhasil/gagal yang muncul.
(() => {
  const toast = document.getElementById("sakugaToast");
  const bars = [document.getElementById("jernihBar"), document.getElementById("toolBar")];
  const labelBars = () => bars.forEach((b) => b && b.setAttribute("done-label", t("toolDone")));
  labelBars();
  for (const id of ["langId", "langEn"])
    document.getElementById(id).addEventListener("click", labelBars);

  const terlihat = (el) => !!el && !el.classList.contains("hidden");
  const awasi = (id, saatMuncul) => {
    const el = document.getElementById(id);
    if (!el) return;
    let sebelumnya = terlihat(el);
    new MutationObserver(() => {
      const sekarang = terlihat(el);
      if (sekarang && !sebelumnya) saatMuncul(el);
      sebelumnya = sekarang;
    }).observe(el, { attributes: true, attributeFilter: ["class"] });
  };

  const berhasil = (el) => {
    const teks = (el.querySelector(".status")?.textContent || "").trim();
    if (teks && toast) toast.show(teks);
  };
  const gagal = (el) => {
    const fx = window.SakugaFX;
    if (!fx || fx.calm) return;
    const c = fx.at(el, 0.5, 0);
    fx.ticks(c.x, c.y - 8, { dir: -Math.PI / 2, n: 5, r: 6, len: 20, fan: 0.9, life: 0.6 });
    fx.puff(c.x - c.w / 2 + 24, c.y + 10, { size: 10, n: 4, vx: -24, vy: -8, life: 0.8 });
    fx.puff(c.x + c.w / 2 - 24, c.y + 10, { size: 10, n: 4, vx: 24, vy: -8, life: 0.8 });
  };

  for (const id of ["result", "jernihResult", "toolResult"]) awasi(id, berhasil);
  for (const id of ["fail", "jernihFail", "toolFail"]) awasi(id, gagal);
  awasi("analitikStatus", (el) => { if (el.classList.contains("error")) gagal(el); });
})();
