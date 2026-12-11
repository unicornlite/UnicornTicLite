// Sakuga VFX copy asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Impact Frame Copy Pill: aim brackets pinch → 2-frame B&W inversion flash + hot-pink starburst (カシャッ!)
// → 3D faceted debris cubes + Copied! pop badge → twin hot-pink sparkles
(() => {
function component(fx) {
const { Spring, TAU, rnd, later, at, esc, impactFlash, yutaponCubes, shards, wob, ticks, kira, sfx } = fx;

class SakugaCopy extends fx.Base {
  static delegates = true;
  static observedAttributes = ['value', 'label'];
  static css = `
    :host { display: inline-block; }
    .wrap { position: relative; display: inline-block; user-select: none; -webkit-user-select: none; }
    .pill { position: relative; display: inline-flex; align-items: center; justify-content: space-between; gap: 14px; min-width: 248px; height: 52px; padding: 0 8px 0 18px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 999px; background: var(--sk-card); color: var(--sk-ink); box-shadow: 5px 6px 0 var(--sk-soft); cursor: pointer; touch-action: manipulation; will-change: transform; }
    .pill.inv { background: var(--sk-ink); color: var(--sk-card); }
    .pill.inv .btn { background: var(--sk-card); color: var(--sk-ink); }
    .code { font: 700 14px/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: -.01em; white-space: nowrap; }
    .btn-wrap { position: relative; display: inline-flex; align-items: center; justify-content: center; }
    .btn { position: relative; z-index: 2; display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 10px; background: var(--sk-ink); color: var(--sk-card); will-change: transform; }
    .btn svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; }
    .btn .chk { display: none; stroke: var(--sk-acc); stroke-width: 3.4; }
    .pill.copied .btn .ico { display: none; }
    .pill.copied .btn .chk { display: block; }
    .brackets { position: absolute; inset: -13px; width: calc(100% + 26px); height: calc(100% + 26px); pointer-events: none; z-index: 3; overflow: visible; opacity: 0; transform: scale(1.38); }
    .brackets.show { opacity: 1; }
    .brackets path { fill: none; stroke: var(--sk-acc); stroke-width: 3.6; stroke-linecap: square; }
    .pop-tag { position: absolute; right: -10px; top: -38px; z-index: 5; padding: 5px 10px; border: 2.4px solid var(--sk-ink); border-radius: 9px; background: var(--sk-card); color: var(--sk-ink); font: 800 12px/1 -apple-system, "Segoe UI", system-ui, sans-serif; box-shadow: 3px 3px 0 var(--sk-soft); pointer-events: none; opacity: 0; transform-origin: 60% 100%; }
    .pop-tag.show { opacity: 1; }
    .pop-tag::after { content: ''; position: absolute; right: 20px; bottom: -6px; width: 9px; height: 9px; background: var(--sk-card); border-right: 2.4px solid var(--sk-ink); border-bottom: 2.4px solid var(--sk-ink); transform: rotate(45deg); }
  `;

  get value() { return this.getAttribute('value') || 'npm i sakuga-vfx'; }

  render() {
    const val = esc(this.value);
    return `<div class="wrap">
      <div class="pill" part="pill" role="button" tabindex="0" aria-label="Copy ${val}">
        <span class="code">${val}</span>
        <span class="btn-wrap">
          <svg class="brackets" viewBox="0 0 52 52" aria-hidden="true">
            <path d="M12 4H4v8M40 4h8v8M4 40v8h8M48 40v8h-8"/>
          </svg>
          <span class="pop-tag" aria-hidden="true">Copied!</span>
          <span class="btn" part="button">
            <svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="9" height="10" rx="2"/><path d="M5 13H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1"/></svg>
            <svg class="chk" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10.5l4.2 4.2L16.5 5.5"/></svg>
          </span>
        </span>
      </div>
    </div>`;
  }

  setup() {
    this.pill = this.$('.pill');
    this.codeEl = this.$('.code');
    this.btn = this.$('.btn');
    this.brack = this.$('.brackets');
    this.tag = this.$('.pop-tag');
    this.back = this.backLayer();

    this.sy = new Spring(1, 520, 15);
    this.pop = new Spring(1, 360, 13);
    this.btnSc = new Spring(1, 540, 14);
    this.brSc = new Spring(1.38, 600, 18);
    this.tagSc = new Spring(0, 460, 13);
    this.seq = 0;

    this.pill.addEventListener('click', () => this.copy());
    this.pill.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.copy(); }
    });
  }

  copy() {
    const n = ++this.seq;
    try { navigator.clipboard?.writeText?.(this.value).catch?.(() => {}); } catch {}

    // Reset state for clean re-trigger
    this.pill.classList.remove('copied', 'inv');
    this.codeEl.textContent = this.value;
    this.tag.classList.remove('show');
    this.tagSc.x = 0; this.tagSc.to = 0;

    // Beat 2: Press anticipation + pink aim brackets pinch tightly around copy button!
    this.btnSc.x = 0.78; this.btnSc.to = 0.88;
    this.sy.x = 0.92; this.sy.to = 0.94;
    this.brack.classList.add('show');
    this.brSc.x = 1.38; this.brSc.to = 0.98;
    const b = at(this.btn);
    wob(b.x - 24, b.y, { dir: -1, r: 9, life: 0.22 });
    wob(b.x + 24, b.y, { dir: 1, r: 9, life: 0.22 });

    // Beat 3: 2-frame B&W IMPACT FRAME flash + bold hot-pink starburst + diagonal slash rays + カシャッ! (clears cleanly before Beat 4!)
    later(95, () => {
      if (n !== this.seq) return;
      this.brack.classList.remove('show');
      this.pill.classList.add('inv');
      this.sy.x = 0.78; this.sy.to = 1;
      this.pop.x = 1.12; this.pop.to = 1;
      this.btnSc.x = 1.18; this.btnSc.to = 1;
      const c = at(this.pill);
      impactFlash(c.x, c.y, { r: 108, life: 0.14, layer: this.back });
      sfx('kasha', c.x - 18, c.y - 82, { size: 138, rot: -0.1, life: 0.14 });
    });

    // Beat 4: Snap back crisp white + 3D cubes & triangular sparks cleanly OUTSIDE "Copied!" bubble + hot-pink checkmark!
    later(240, () => {
      if (n !== this.seq) return;
      this.pill.classList.remove('inv');
      this.pill.classList.add('copied');
      this.sy.x = 1.14; this.sy.to = 1;
      this.tag.classList.add('show');
      this.tagSc.x = 0.2; this.tagSc.to = 1;
      const q = at(this.btn);
      yutaponCubes(q.x - 28, q.y - 38, { n: 3, speed: 160, size: 11.0, life: 0.30, grav: 210, spread: 24, dir: -2.15, arc: 0.9, focal: 185 });
      yutaponCubes(q.x + 6,  q.y + 38, { n: 3, speed: 155, size: 11.0, life: 0.30, grav: 220, spread: 26, dir:  1.45, arc: 1.1, focal: 185 });
      shards(q.x - 22, q.y - 28, { n: 4, speed: 170, size: 4.8, dir: -2.0, arc: 1.2, grav: 190, life: 0.28 });
      shards(q.x + 14, q.y + 30, { n: 4, speed: 170, size: 4.8, dir:  1.2, arc: 1.2, grav: 190, life: 0.28 });
    });

    // Beat 5: Settle inline "Copied!" + twin hot-pink anime sparkles (zero leftover debris!)
    later(580, () => {
      if (n !== this.seq) return;
      this.tag.classList.remove('show');
      this.tagSc.to = 0;
      this.codeEl.textContent = 'Copied!';
      const p = at(this.pill, 1, 0);
      kira(p.x - 2,  p.y - 10, { r: 17, life: 0.85 });
      later(55, () => kira(p.x + 14, p.y + 6,  { r: 10, life: 0.68 }));
    });

    // Calm return to rest after ~2.4s
    later(2400, () => {
      if (n !== this.seq) return;
      this.pill.classList.remove('copied');
      this.codeEl.textContent = this.value;
    });

    this.emit('copy', { value: this.value });
  }

  frame(dt) {
    const y = this.sy.step(dt), p = this.pop.step(dt);
    const bs = this.btnSc.step(dt), br = this.brSc.step(dt), ts = Math.max(0, this.tagSc.step(dt));
    const still = Math.abs(y - 1) < 0.001 && Math.abs(this.sy.v) < 0.01 && Math.abs(p - 1) < 0.001;
    this.pill.style.transform = still ? '' : `scale(${((1 + (1 - y) * 0.22) * p).toFixed(3)}, ${(y * p).toFixed(3)})`;
    this.btn.style.transform = Math.abs(bs - 1) < 0.002 ? '' : `scale(${bs.toFixed(3)})`;
    if (this.brack.classList.contains('show')) this.brack.style.transform = `scale(${br.toFixed(3)})`;
    if (ts > 0.02) this.tag.style.transform = `translateY(${((1 - ts) * 10).toFixed(1)}px) scale(${ts.toFixed(3)})`;
  }
}
fx.define('sakuga-copy', SakugaCopy);
}
window.SakugaFX.registerWords({"kasha":[520,246,"M35 241C35 240 36 235 38 230C40 224 41 217 42 214C44 202 46 194 51 180C57 158 68 119 68 118C67 118 55 125 50 129C40 138 32 139 24 134C17 129 4 116 5 116C5 115 6 114 5 113C4 111 9 107 12 107C13 107 17 106 21 104C25 102 36 98 45 94C73 82 77 80 77 78C85 46 89 19 88 12C86 2 100 3 115 14C125 22 127 29 121 39C119 44 112 65 113 66C114 67 144 55 146 52C151 47 160 49 174 59C185 67 187 73 181 81C176 88 170 106 159 146C144 198 135 218 128 213C127 213 125 212 124 211C115 208 108 201 108 194C108 193 106 189 103 185C100 182 98 178 98 177C98 177 97 175 95 172C91 167 92 167 98 172L102 176L100 172C98 169 96 166 95 165C94 163 91 157 91 157C92 157 95 160 99 163C107 171 114 176 113 174C113 172 114 172 116 174C118 176 118 175 123 157C134 121 143 83 141 83C140 83 133 86 125 90C116 94 108 97 106 98C102 100 102 100 96 120C86 148 73 183 72 180C72 179 74 172 77 164C87 134 81 146 68 182C61 202 55 216 53 217C52 218 52 218 52 216C54 212 51 214 49 220C48 223 46 225 46 225C45 225 43 228 42 232C38 240 35 243 35 241ZM334 222C331 216 325 197 321 176C321 173 317 175 310 184C304 190 291 186 287 175C285 170 285 169 289 169C292 169 294 168 310 159C317 155 318 155 317 152C316 145 314 138 312 135C308 128 310 126 318 125C322 124 330 126 333 128C335 130 335 131 334 138C334 142 334 146 334 146C336 146 358 134 362 132L366 129L371 131C377 134 381 138 381 141C381 145 349 181 347 179C347 178 347 177 348 176C352 173 349 174 345 178C343 180 341 181 341 180C341 180 341 179 342 178C343 178 343 178 342 177C341 176 342 175 344 172C348 165 354 154 353 154C352 154 337 163 337 164C336 164 337 176 339 189C342 211 342 219 341 216C340 213 339 215 339 219C340 222 340 223 339 222C338 220 338 220 338 222C338 226 337 226 334 222ZM452 223C448 221 443 217 443 214C443 210 450 192 452 191C460 185 473 195 470 204C469 206 468 210 467 213C466 218 465 220 462 222C458 226 458 226 452 223ZM388 222C388 222 389 219 391 216C409 188 422 164 422 161C421 159 422 158 424 157C432 152 447 169 440 174C439 175 433 182 427 190C420 198 412 207 408 210C401 216 398 217 401 213C402 212 400 214 396 217C389 223 388 224 388 222ZM220 213C211 211 197 200 195 194C195 193 200 180 202 178C202 178 203 179 205 180C209 182 208 183 217 175C220 172 228 165 236 159C253 143 265 133 278 121C284 115 294 105 300 99C307 93 317 84 322 78C343 56 348 52 348 53C347 55 334 74 325 86L321 92L327 85C337 76 336 79 324 93C313 107 312 110 321 100C324 97 326 94 327 94C328 96 283 152 246 194C242 198 240 202 239 204C237 211 227 216 220 213ZM388 190C381 187 378 182 376 170L374 162L377 162C380 161 388 164 390 167C392 170 393 190 391 191C391 191 389 191 388 190ZM402 182C398 180 394 166 394 157C394 154 394 154 398 154C407 156 410 161 409 171C409 181 406 184 402 182ZM459 175C460 170 460 170 458 172C457 173 457 173 457 172C458 171 458 166 459 161C461 142 479 73 486 58C488 52 489 51 493 49L498 47L500 49C502 52 505 54 510 56C517 59 516 65 509 82C506 89 501 101 499 108C496 115 493 122 492 125C491 127 487 137 483 147C474 169 472 173 471 173C470 173 470 172 470 170C472 163 472 162 469 167C467 172 464 176 466 172C467 167 465 171 462 176C459 182 459 182 459 175ZM208 127C202 126 197 123 196 121C196 119 194 118 193 117C190 115 190 115 191 112C192 111 194 108 195 106C198 98 205 96 215 100C218 101 225 103 231 105C245 108 248 110 254 116C259 121 259 121 255 121L252 122L255 123C257 124 258 126 258 126C258 128 216 128 208 127ZM258 94C255 93 250 92 247 91C245 91 239 89 234 89C210 84 190 74 197 69C198 69 197 68 196 67C193 66 193 66 194 64C195 62 197 59 198 57C202 50 210 47 213 51C215 53 222 57 233 61C247 67 260 77 260 83C260 84 262 88 263 90C267 96 267 96 258 94Z"]});
component(window.SakugaFX);
})();
