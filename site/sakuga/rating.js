// Sakuga VFX rating asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Rating: five stars that pop in one after another. The last one lit gets a fan of wedges and a hollow ポン;
// five stars gets a burst behind it as well.
//
// One file, no dependencies. Load it with a script tag and use <sakuga-rating label="Rating"></sakuga-rating>.
// Read el.value (0 to 5). It fires change. Clicking the lit star again clears it. With a name, it is sent with its form.
(() => {
function component(fx) {
const { Spring, clamp, later, at, esc, puff, ticks, burst, shards, sfx, kira, hollow } = fx;
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/></svg>';

class SakugaRating extends fx.Base {
  static formAssociated = true;
  static observedAttributes = ['value', 'disabled'];
  static css = `
    .stars { display: flex; }
    button { width: 44px; height: 44px; padding: 2px; border: 0; background: none; cursor: pointer; will-change: transform; }
    button:disabled { cursor: not-allowed; opacity: .5; }
    svg { width: 100%; height: 100%; fill: var(--sk-card); stroke: var(--sk-ink); stroke-width: 2.3; stroke-linejoin: round; overflow: visible; }
    .lit svg { fill: var(--sk-pri); }`;
  get value() { return this.score ?? +(this.getAttribute('value') || 0); }
  set value(n) { if (this.btns) this.set(clamp(Math.round(+n || 0), 0, 5), true); else this.setAttribute('value', n); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  attributeChangedCallback(name, _, v) { if (!this.btns) return; if (name === 'value') this.value = v; else for (const b of this.btns) b.disabled = this.disabled; }
  render() { return `<div class="stars" role="radiogroup" part="stars" aria-label="${esc(this.getAttribute('label') || 'Rating')}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" part="star" aria-checked="false" tabindex="-1" aria-label="${n} star${n > 1 ? 's' : ''}"${this.disabled ? ' disabled' : ''}>${STAR}</button>`).join('')}</div>`; }
  set(n, quiet) {
    const was = this.score; this.score = n; this.internals.setFormValue(n ? String(n) : null);
    this.btns.forEach((b, i) => {
      b.setAttribute('aria-checked', String(i + 1 === n)); b.tabIndex = (n ? i + 1 === n : i === 0) ? 0 : -1;
      if (quiet) { b.classList.toggle('lit', i < n); return; }
      later(Math.max(0, i - was) * 60, () => {   // they light one after another
        b.classList.toggle('lit', i < n); if (!(i < n && i >= was)) return;
        this.sp[i].x = 0.35; const c = at(b); puff(c.x, c.y + 14, { size: 5, n: 2, life: 0.4 });
        if (i !== n - 1) return;
        ticks(c.x, c.y, { dir: -Math.PI / 2, n: 9, r: 20, len: n === 5 ? 26 : 17, fan: 0.698, life: 0.55 }); if (n === 5) { burst(c.x, c.y, { r: 46, life: 0.4, layer: this.back }); shards(c.x, c.y, { n: 6, size: 5, arc: 6.28 }); }
          sfx('pon', c.x + 20, c.y - 56, { size: n === 5 ? 120 : 92, rot: 0.08, life: 0.85, ...hollow() }); later(300, () => kira(c.x - 22, c.y - 30, { r: 8 }));
      });
    });
    if (!quiet) this.dispatchEvent(new Event('change', { bubbles: true }));
  }
  setup() {
    this.btns = this.$$('button'); this.sp = this.btns.map(() => new Spring(1, 560, 12)); this.back = this.backLayer(); this.score = 0;
    this.btns.forEach((b, i) => {
      b.addEventListener('click', () => this.set(this.score === i + 1 ? 0 : i + 1));
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = clamp((this.score || (d > 0 ? 0 : 2)) + d, 1, 5); this.set(n); this.btns[n - 1].focus(); });
    });
    this.set(clamp(Math.round(+this.getAttribute('value') || 0), 0, 5), true);
  }
  frame(dt) { this.btns.forEach((b, i) => { const y = this.sp[i].step(dt); b.style.transform = Math.abs(y - 1) < 0.001 ? '' : `scale(${y}) rotate(${(1 - y) * -34}deg)`; }); }
}
fx.define('sakuga-rating', SakugaRating);
}
window.SakugaFX.registerWords({"pon":[520,297,"M323 296C302 290 292 271 300 254C305 244 313 239 330 234C383 222 420 197 456 149C473 126 477 123 490 123C502 123 515 131 518 142C527 165 495 216 452 248C410 280 348 303 323 296ZM154 295C135 291 135 289 120 190C116 160 116 163 113 164C112 164 99 168 85 172C47 184 43 185 33 185C3 185-10 159 8 137C19 123 37 116 84 107C96 104 107 102 107 101C107 101 106 98 105 94C99 74 97 61 101 53C107 40 128 29 147 29C169 29 177 40 177 73C177 83 177 88 178 88C179 88 185 86 193 84L207 81L204 76C197 65 195 49 200 37C209 14 239-3 263 1C313 12 315 79 266 96L260 98L260 105C259 125 245 133 191 145C180 148 180 147 182 159C186 175 192 223 194 242C197 276 193 286 175 293C169 295 157 296 154 295ZM42 292C26 286 21 269 27 246C35 221 50 196 62 189C69 185 86 185 93 189C109 197 110 213 97 249C85 281 74 292 55 293C48 293 44 293 42 292ZM240 251C227 246 218 234 203 204C192 183 192 175 203 165C220 149 242 154 266 178C284 196 288 209 282 227C276 243 253 256 240 251ZM366 172C350 167 309 151 303 147C279 129 299 87 331 87C354 87 393 108 402 125C413 148 391 178 366 172ZM256 63C268 57 270 40 258 34C244 26 226 43 234 56C238 64 248 67 256 63Z"]});
component(window.SakugaFX);
})();
