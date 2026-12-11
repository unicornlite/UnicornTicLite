// Sakuga VFX stepper asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Kinetic Stepper: pressing − or + squashes the cap with pink wedges & bezel dust,
// and launches the digit vertically on crisp multi-image key-animation afterimage echoes + カチャッ!
(() => {
function component(fx) {
const { Spring, clamp, back, inn, at, esc, add, P, afterimageRoll, puff, sfx } = fx;

class SakugaStepper extends fx.Base {
  static delegates = true;
  static formAssociated = true;
  static observedAttributes = ['value', 'min', 'max'];
  static css = `
    :host { display: inline-block; }
    .pill { position: relative; display: inline-flex; align-items: center; gap: 6px; padding: 6px 8px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 999px; background: var(--sk-card); color: var(--sk-ink); box-shadow: 5px 6px 0 var(--sk-soft); user-select: none; -webkit-user-select: none; will-change: transform; }
    .cap { position: relative; width: 42px; height: 42px; border: 0; border-radius: 50%; background: transparent; color: var(--sk-ink); font: 900 24px/1 -apple-system, "Segoe UI", system-ui, sans-serif; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; will-change: transform; transition: background .12s; }
    .cap:hover { background: #efeeff; }
    .cap.hit { background: var(--sk-soft); }
    .cap:disabled { opacity: .35; cursor: not-allowed; }
    .readout { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 78px; font: 900 26px/1 -apple-system, "Segoe UI", system-ui, sans-serif; font-variant-numeric: tabular-nums; color: var(--sk-ink); }
    .br { color: var(--sk-ink); font-weight: 800; opacity: .82; font-size: 23px; }
    .num { display: inline-block; min-width: 34px; text-align: center; will-change: transform; }
  `;

  get min() { return +(this.getAttribute('min') ?? 0); }
  get max() { return +(this.getAttribute('max') ?? 99); }
  get value() { return this._v ?? +(this.getAttribute('value') ?? 4); }
  set value(v) { this._v = clamp(Math.round(+v || 0), this.min, this.max); this.sync(); }

  render() {
    const v = String(this.value).padStart(2, '0');
    return `<div class="pill" part="stepper" role="spinbutton" tabindex="0" aria-valuemin="${this.min}" aria-valuemax="${this.max}" aria-valuenow="${this.value}">
      <button type="button" class="cap dec" aria-label="Decrease">−</button>
      <div class="readout"><span class="br">[</span><span class="num">${esc(v)}</span><span class="br">]</span></div>
      <button type="button" class="cap inc" aria-label="Increase">+</button>
    </div>`;
  }

  setup() {
    this.pill = this.$('.pill');
    this.bDec = this.$('.dec');
    this.bInc = this.$('.inc');
    this.numEl = this.$('.num');
    this._v = +(this.getAttribute('value') ?? 4);
    this.ps = new Spring(1, 480, 16);
    this.ptilt = new Spring(0, 300, 12);
    this.ny = new Spring(0, 520, 18);
    this.sync();

    this.bDec.addEventListener('click', () => this.step(-1));
    this.bInc.addEventListener('click', () => this.step(1));
    this.pill.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); this.step(1); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); this.step(-1); }
    });
  }

  sync() {
    if (!this.numEl) return;
    const s = String(this._v).padStart(2, '0');
    this.numEl.textContent = s;
    this.pill.setAttribute('aria-valuenow', String(this._v));
    this.bDec.disabled = this._v <= this.min;
    this.bInc.disabled = this._v >= this.max;
    this.internals?.setFormValue(String(this._v));
  }

  step(delta) {
    const prev = this._v;
    const next = clamp(prev + delta, this.min, this.max);
    if (next === prev) {
      this.ptilt.x = delta * 5; this.ptilt.to = 0;
      return;
    }
    this._v = next;
    this.sync();

    const btn = delta > 0 ? this.bInc : this.bDec;
    btn.classList.add('hit');
    fx.later(160, () => btn.classList.remove('hit'));

    // Pill squash & tilt kick
    this.ps.x = 0.84; this.ps.to = 1;
    this.ptilt.x = delta * 3.8; this.ptilt.to = 0;
    this.ny.x = delta > 0 ? 14 : -14; this.ny.to = 0;

    const nc = at(this.numEl), bc = at(btn);
    const prevTxt = String(prev).padStart(2, '0'), nextTxt = String(next).padStart(2, '0');
    const dir = delta > 0 ? -1 : 1; // + launches upward, - launches downward!

    afterimageRoll(nc.x, nc.y - 12, prevTxt, nextTxt, { dir, dist: 96, life: 0.48 });
    // Bold sculpted hot-pink impact wedges radiating off the pressed +/- cap (matching concept-f right panel!)
    add(0.32, (k, t) => {
      const s = back(clamp(t / 0.06)) * (1 - inn(clamp((k - 0.48) / 0.52)));
      if (s < 0.08) return;
      const g = fx.g;
      const specs = delta > 0
        ? [[-1.02, 16, 42, 11], [-0.42, 16, 28, 8.5], [0.95, 16, 32, 9.5]]
        : [[-2.12, 16, 42, 11], [-2.72, 16, 28, 8.5], [2.19, 16, 32, 9.5]];
      for (const [ang, r0, len, w] of specs) {
        const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
        const x0 = bc.x + ca * r0, y0 = bc.y + sa * r0;
        const x1 = x0 + ca * len * s, y1 = y0 + sa * len * s;
        g.beginPath();
        g.moveTo(x0, y0); g.lineTo(x1 + nx * w * 0.5 * s, y1 + ny * w * 0.5 * s); g.lineTo(x1 - nx * w * 0.5 * s, y1 - ny * w * 0.5 * s);
        g.closePath(); g.fillStyle = P.accent; g.fill();
      }
    });
    puff(bc.x + delta * 26, bc.y + 16, { size: 7.0, n: 3, vx: delta * 18, vy: 8, life: 0.36 });
    sfx('kacha', nc.x + delta * 82, nc.y + dir * 48, { size: 96, rot: delta > 0 ? 0.14 : -0.14, life: 0.44 });
    this.emit('change', { value: next, prev });
  }

  frame(dt) {
    const s = this.ps.step(dt), r = this.ptilt.step(dt), ny = this.ny.step(dt);
    const still = Math.abs(s - 1) < 0.001 && Math.abs(this.ps.v) < 0.01 && Math.abs(r) < 0.02;
    this.pill.style.transform = still ? '' : `rotate(${r.toFixed(2)}deg) scale(${(1 + (1 - s) * 0.24).toFixed(3)}, ${s.toFixed(3)})`;
    this.numEl.style.transform = Math.abs(ny) < 0.2 && Math.abs(this.ny.v) < 1 ? '' : `translateY(${ny.toFixed(1)}px)`;
  }
}
fx.define('sakuga-stepper', SakugaStepper);
}
window.SakugaFX.registerWords({"kacha":[520,246,"M47 233C45 219 49 190 54 168C56 158 61 128 60 127C60 127 56 129 51 132C25 147 25 147 18 142C13 139 3 127 4 125C5 124 18 117 35 108C51 100 65 93 65 93C65 92 67 85 68 77C75 32 75 28 77 27C78 26 82 26 90 26C108 26 109 27 103 48C101 58 97 78 97 79C98 79 132 63 139 59L143 57L153 62C165 68 165 67 160 89C158 99 155 115 153 125C143 184 135 218 132 219C128 219 122 217 113 211C98 201 89 192 96 194C98 194 98 193 95 191C90 187 91 187 103 189C108 190 113 191 113 190C115 189 125 129 129 98C129 92 131 91 108 103C92 111 91 111 90 115C90 117 86 131 82 146C71 194 64 215 63 210C63 209 62 208 62 209C62 211 48 241 48 241C47 241 47 237 47 233ZM204 227C203 227 206 218 209 208C220 176 231 130 230 128C229 128 228 129 227 129C226 130 223 131 222 132C221 132 212 136 203 140C179 151 175 150 167 135C162 124 159 126 200 111C208 108 218 105 223 103C234 99 234 100 235 84L235 70L232 72C212 84 202 89 206 84C209 81 209 81 194 88C187 92 180 95 180 95C179 93 184 88 200 74C232 44 267 10 270 7C271 5 271 5 273 6C280 9 294 23 294 26C294 29 279 41 266 50C252 60 250 61 254 61C264 61 266 65 265 79C264 84 264 89 264 90C264 90 267 89 271 88C281 84 308 78 316 77C325 77 327 78 323 81C321 82 321 83 322 84C328 86 327 89 319 93C312 96 284 108 275 111C264 115 260 118 259 121C256 136 249 160 247 166C236 191 225 209 222 209C220 208 219 210 216 215C210 225 205 230 204 227ZM325 224C322 219 313 198 308 178C306 172 305 169 304 170C303 170 299 173 296 176C284 185 279 185 272 176C266 169 267 168 275 164C282 160 297 151 299 150C299 149 298 143 295 136C291 121 291 121 298 118C310 112 312 113 315 127C316 133 317 138 317 139C318 140 348 123 350 120C353 116 354 116 363 120C372 124 372 126 358 148C352 157 337 177 335 177C335 177 334 176 333 175C332 172 332 172 340 151C341 148 342 146 342 145C341 145 322 158 322 159C322 160 325 172 328 186C331 199 334 212 334 214C334 218 332 219 330 216C329 215 329 215 329 216C330 224 328 227 325 224ZM395 205C395 204 401 192 407 180C419 157 428 136 430 131C430 127 432 126 437 128C444 130 449 134 449 137C449 139 440 157 433 167C416 193 407 204 408 197C409 195 408 196 404 200C397 206 393 208 395 205ZM458 194C452 188 456 168 464 164C469 161 477 161 481 164C485 169 483 186 477 192C472 198 462 199 458 194ZM383 166C380 163 376 150 376 144C376 138 386 132 390 136C391 138 395 154 395 161C395 169 389 172 383 166ZM404 159C401 156 396 141 396 133C396 128 406 124 410 127C415 131 416 152 411 157C409 160 407 161 404 159ZM472 149C470 145 470 145 470 147C470 148 470 149 469 149C468 149 467 140 467 133C468 129 469 119 470 110C474 59 482 19 488 13C494 7 509 5 514 10C517 14 517 14 512 30C510 37 506 52 503 66C500 79 494 100 490 113C482 141 480 148 479 140C478 138 478 138 478 140C474 149 472 151 472 149Z"]});
component(window.SakugaFX);
})();
