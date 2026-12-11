// Sakuga VFX pull-refresh asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Pull-to-Refresh: pulling down stretches the white card itself as ONE unified pure-white liquid silhouette
// (single continuous navy outline & lavender offset shadow, zero interior intersection border — genuinely tearing into 2 pieces!);
// releasing snaps the neck cleanly into surrounding liquid splash jets, arcing two-tone cel teardrops & バシャッ!
(() => {
function component(fx) {
const { Spring, clamp, lerp, later, at, liquidBurst, kira, ticks, sfx } = fx;

class SakugaPullRefresh extends fx.Base {
  static css = `
    :host { display: inline-block; width: 256px; }
    .shell { position: relative; width: 100%; user-select: none; -webkit-user-select: none; }
    svg.chrome { position: absolute; left: 0; top: 0; width: 256px; height: 320px; pointer-events: none; z-index: 2; overflow: visible; }
    .topbar { position: relative; z-index: 3; height: 46px; display: flex; align-items: center; justify-content: space-between; padding: 0 15px; background: transparent; }
    .topbar svg { width: 18px; height: 18px; stroke: var(--sk-ink); fill: none; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
    .top-r { display: flex; align-items: center; gap: 10px; }
    .list { position: relative; z-index: 3; margin-top: 12px; padding: 14px 16px; background: transparent; cursor: grab; touch-action: none; will-change: transform; }
    .list:active { cursor: grabbing; }
    .lh { display: flex; align-items: center; justify-content: space-between; font: 800 15px/1.2 -apple-system, "Segoe UI", system-ui, sans-serif; color: var(--sk-ink); }
    .hint { font: 600 11.5px/1.2 -apple-system, "Segoe UI", system-ui, sans-serif; color: var(--sk-dim); }
    .items { margin-top: 10px; display: flex; flex-direction: column; gap: 7px; }
    .it { display: flex; align-items: center; justify-content: space-between; padding: 7px 10px; border: 2px solid rgba(29,26,74,.16); border-radius: 9px; background: #fff; font: 600 13px/1.2 -apple-system, "Segoe UI", system-ui, sans-serif; color: var(--sk-ink); }
    .it span:last-child { color: var(--sk-dim); font-size: 11px; font-weight: 700; }
    .demo-btn { display:none !important; position: relative; z-index: 0; margin-top: 20px; width: 100%; padding: 7px 12px; border: 2.2px solid var(--sk-ink); border-radius: 10px; background: var(--sk-card); color: var(--sk-ink); font: 700 12.5px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; }
    .demo-btn:hover { background: #efeeff; }
  `;

  render() {
    return `<div class="shell">
      <svg class="chrome" viewBox="0 0 256 320" aria-hidden="true">
        <defs><clipPath id="sk-pr-clip"><path class="clip-p" d=""/></clipPath></defs>
        <path class="sh-p" d="" fill="var(--sk-soft)"/>
        <path class="bg-p" d="" fill="var(--sk-card)"/>
        <path class="neck-sh" d="" fill="var(--sk-soft)" clip-path="url(#sk-pr-clip)"/>
        <path class="out-p" d="" fill="none" stroke="var(--sk-ink)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <div class="topbar" part="bar">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14"/></svg>
        <div class="top-r">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="M13.5 13.5L17 17"/></svg>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7" r="3.2"/><path d="M4.5 17c.8-3 2.8-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/></svg>
        </div>
      </div>
      <div class="list" part="list">
        <div class="lh"><span>Feed</span><span class="hint">Pull down ↓</span></div>
        <div class="items">
          <div class="it"><span>Keyframes v2</span><span>just now</span></div>
          <div class="it"><span>Yutapon cubes</span><span>2m ago</span></div>
        </div>
      </div>
      <button type="button" class="demo-btn">Simulate pull & snap ↓</button>
    </div>`;
  }

  setup() {
    this.bar = this.$('.topbar');
    this.list = this.$('.list');
    this.clipP = this.$('.clip-p');
    this.shP = this.$('.sh-p');
    this.bgP = this.$('.bg-p');
    this.neckSh = this.$('.neck-sh');
    this.outP = this.$('.out-p');
    this.hintEl = this.$('.hint');

    this.pull = new Spring(0, 380, 17);
    this.recoil = new Spring(0, 440, 11); // elastic snap-back ripple on facing card edges after separation!
    this.dragging = false;
    this.snapped = false;
    this.count = 0;
    this.t = 0;

    let startY = 0;
    this.list.addEventListener('pointerdown', (e) => {
      this.dragging = true; this.snapped = false;
      startY = e.clientY;
      this.list.setPointerCapture(e.pointerId);
    });
    this.list.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dy = clamp(e.clientY - startY, 0, 118);
      const eased = dy < 72 ? dy : 72 + (dy - 72) * 0.48;
      this.pull.to = eased;
      this.pull.x = eased;
      this.hintEl.textContent = eased >= 58 ? 'Release to snap!' : 'Keep pulling ↓';
    });
    const end = () => {
      if (!this.dragging) return;
      this.dragging = false;
      const reached = this.pull.x >= 56;
      this.pull.to = 0;
      if (reached) this.snapRefresh();
      else this.hintEl.textContent = 'Pull down ↓';
    };
    this.list.addEventListener('pointerup', end);
    this.list.addEventListener('pointercancel', end);
    this.$('.demo-btn').addEventListener('click', () => this.simulatePull());
    this.drawShape(0, 0);
  }

  simulatePull() {
    this.snapped = false;
    this.pull.to = 78;
    this.hintEl.textContent = 'Release to snap!';
    later(340, () => {
      this.pull.to = 0;
      this.snapRefresh();
    });
  }

  snapRefresh() {
    this.snapped = true;
    this.count++;
    this.hintEl.textContent = `Updated #${this.count}`;
    // Trigger juicy elastic recoil ripple on the separated facing edges!
    this.recoil.x = 13; this.recoil.v = -160; this.recoil.to = 0;
    const c = at(this.bar, 0.5, 1);
    // Surrounding naturally-tapered anime liquid splash plumes + arcing cel teardrops around perimeter & flanks (zero card overlap!)
    liquidBurst(c.x, c.y + 8, { halfW: 130, topH: 48, life: 0.52 });
    sfx('basha', c.x + 4, c.y - 76, { size: 126, rot: -0.1, life: 0.46 });
    later(420, () => {
      const q = at(this.list, 1, 0);
      kira(q.x - 8, q.y + 4, { r: 14, life: 0.78 });
      ticks(q.x + 4, q.y - 6, { dir: -0.7, n: 2, r: 4, len: 10 });
    });
    this.emit('refresh', { count: this.count });
  }

  // Rounded rectangle helper (with optional center edge bulge `bulgeTop` / `bulgeBot` for post-snap liquid recoil!)
  rrect(x, y, w, h, r, bulgeTop = 0, bulgeBot = 0) {
    const mx = x + w / 2;
    return `M${(x + r).toFixed(1)} ${y.toFixed(1)} ` +
      (Math.abs(bulgeTop) > 0.2 ? `Q${mx.toFixed(1)} ${(y - bulgeTop).toFixed(1)} ${(x + w - r).toFixed(1)} ${y.toFixed(1)} ` : `L${(x + w - r).toFixed(1)} ${y.toFixed(1)} `) +
      `Q${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + r).toFixed(1)} ` +
      `L${(x + w).toFixed(1)} ${(y + h - r).toFixed(1)} ` +
      `Q${(x + w).toFixed(1)} ${(y + h).toFixed(1)} ${(x + w - r).toFixed(1)} ${(y + h).toFixed(1)} ` +
      (Math.abs(bulgeBot) > 0.2 ? `Q${mx.toFixed(1)} ${(y + h + bulgeBot).toFixed(1)} ${(x + r).toFixed(1)} ${(y + h).toFixed(1)} ` : `L${(x + r).toFixed(1)} ${(y + h).toFixed(1)} `) +
      `Q${x.toFixed(1)} ${(y + h).toFixed(1)} ${x.toFixed(1)} ${(y + h - r).toFixed(1)} ` +
      `L${x.toFixed(1)} ${(y + r).toFixed(1)} ` +
      `Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)}Z`;
  }

  // ONE UNIFIED SINGLE-CONTOUR PATH fusing topbar + liquid waist + list card (ZERO interior borders!)
  unifiedPath(ox, oy, w, barH, listY, listH, y) {
    const r1 = 14, r2 = 16;
    const cx = ox + w / 2;
    const yTop = oy + barH;
    const yBot = oy + listY;
    const span = yBot - yTop;
    const t = clamp(y / 84);
    const wobX = Math.sin(this.t * 11) * 1.1 * clamp(Math.abs(this.pull.v) / 140, 0, 1);

    // Wide horizontally-tangent fillets melting smoothly out of the topbar & Feed card!
    const topW = lerp(100, 88, t);
    const botW = lerp(96, 84, t);
    const neckW = lerp(46, 12.5, t ** 1.18);
    const yMid = yTop + span * 0.51;
    const fTop = topW * 0.44, fBot = botW * 0.44, waistH = span * 0.25;

    const x0 = ox, x1 = ox + w;
    // Trace ONE unbroken clockwise silhouette around topbar → right liquid curve → Feed card → left liquid curve → back to topbar!
    return [
      `M${(x0 + r1).toFixed(1)} ${oy.toFixed(1)}`,
      `L${(x1 - r1).toFixed(1)} ${oy.toFixed(1)}`,
      `Q${x1.toFixed(1)} ${oy.toFixed(1)} ${x1.toFixed(1)} ${(oy + r1).toFixed(1)}`,
      `L${x1.toFixed(1)} ${(yTop - r1).toFixed(1)}`,
      `Q${x1.toFixed(1)} ${yTop.toFixed(1)} ${(x1 - r1).toFixed(1)} ${yTop.toFixed(1)}`,
      `L${(cx + topW).toFixed(1)} ${yTop.toFixed(1)}`,
      // Right fluid fillet curving down into the pinched waist and fanning seamlessly into Feed card's top border
      `C${(cx + fTop).toFixed(1)} ${yTop.toFixed(1)} ${(cx + neckW + wobX).toFixed(1)} ${(yMid - waistH).toFixed(1)} ${(cx + neckW + wobX).toFixed(1)} ${yMid.toFixed(1)}`,
      `C${(cx + neckW + wobX).toFixed(1)} ${(yMid + waistH).toFixed(1)} ${(cx + fBot).toFixed(1)} ${yBot.toFixed(1)} ${(cx + botW).toFixed(1)} ${yBot.toFixed(1)}`,
      `L${(x1 - r2).toFixed(1)} ${yBot.toFixed(1)}`,
      `Q${x1.toFixed(1)} ${yBot.toFixed(1)} ${x1.toFixed(1)} ${(yBot + r2).toFixed(1)}`,
      `L${x1.toFixed(1)} ${(yBot + listH - r2).toFixed(1)}`,
      `Q${x1.toFixed(1)} ${(yBot + listH).toFixed(1)} ${(x1 - r2).toFixed(1)} ${(yBot + listH).toFixed(1)}`,
      `L${(x0 + r2).toFixed(1)} ${(yBot + listH).toFixed(1)}`,
      `Q${x0.toFixed(1)} ${(yBot + listH).toFixed(1)} ${x0.toFixed(1)} ${(yBot + listH - r2).toFixed(1)}`,
      `L${x0.toFixed(1)} ${(yBot + r2).toFixed(1)}`,
      `Q${x0.toFixed(1)} ${yBot.toFixed(1)} ${(x0 + r2).toFixed(1)} ${yBot.toFixed(1)}`,
      `L${(cx - botW).toFixed(1)} ${yBot.toFixed(1)}`,
      // Left fluid fillet curving up through waist and fanning seamlessly back into topbar's bottom border
      `C${(cx - fBot).toFixed(1)} ${yBot.toFixed(1)} ${(cx - neckW + wobX).toFixed(1)} ${(yMid + waistH).toFixed(1)} ${(cx - neckW + wobX).toFixed(1)} ${yMid.toFixed(1)}`,
      `C${(cx - neckW + wobX).toFixed(1)} ${(yMid - waistH).toFixed(1)} ${(cx - fTop).toFixed(1)} ${yTop.toFixed(1)} ${(cx - topW).toFixed(1)} ${yTop.toFixed(1)}`,
      `L${(x0 + r1).toFixed(1)} ${yTop.toFixed(1)}`,
      `Q${x0.toFixed(1)} ${yTop.toFixed(1)} ${x0.toFixed(1)} ${(yTop - r1).toFixed(1)}`,
      `L${x0.toFixed(1)} ${(oy + r1).toFixed(1)}`,
      `Q${x0.toFixed(1)} ${oy.toFixed(1)} ${(x0 + r1).toFixed(1)} ${oy.toFixed(1)}Z`,
    ].join(' ');
  }

  drawShape(y, rec) {
    const w = 256, barH = this.bar.offsetHeight || 46, listH = this.list.offsetHeight || 120;
    const listY = barH + 12 + y;
    const connected = y > 2 && !this.snapped;

    if (connected) {
      const mainD = this.unifiedPath(0, 0, w, barH, listY, listH, y);
      const shD = this.unifiedPath(5.5, 6.5, w, barH, listY, listH, y);
      this.bgP.setAttribute('d', mainD);
      this.clipP.setAttribute('d', mainD);
      this.outP.setAttribute('d', mainD);
      this.shP.setAttribute('d', shD);

      // Subtle tapered two-tone cel crescent hugging ONLY the right curve of the white liquid waist (fades to 0 at both joins!)
      const cx = w / 2, yTop = barH, yBot = listY, span = yBot - yTop, t = clamp(y / 84);
      const topW = lerp(100, 88, t), botW = lerp(96, 84, t), neckW = lerp(46, 12.5, t ** 1.18);
      const yMid = yTop + span * 0.51, waistH = span * 0.25, fTop = topW * 0.44, fBot = botW * 0.44;
      const band = Math.min(9.5, neckW * 0.42 + 3.0);
      const shadeD =
        `M${(cx + topW).toFixed(1)} ${yTop.toFixed(1)} ` +
        `C${(cx + fTop).toFixed(1)} ${yTop.toFixed(1)} ${(cx + neckW).toFixed(1)} ${(yMid - waistH).toFixed(1)} ${(cx + neckW).toFixed(1)} ${yMid.toFixed(1)} ` +
        `C${(cx + neckW).toFixed(1)} ${(yMid + waistH).toFixed(1)} ${(cx + fBot).toFixed(1)} ${yBot.toFixed(1)} ${(cx + botW).toFixed(1)} ${yBot.toFixed(1)} ` +
        `C${(cx + fBot - band * 0.5).toFixed(1)} ${yBot.toFixed(1)} ${(cx + neckW - band).toFixed(1)} ${(yMid + waistH * 0.92).toFixed(1)} ${(cx + neckW - band).toFixed(1)} ${yMid.toFixed(1)} ` +
        `C${(cx + neckW - band).toFixed(1)} ${(yMid - waistH * 0.92).toFixed(1)} ${(cx + fTop - band * 0.5).toFixed(1)} ${yTop.toFixed(1)} ${(cx + topW).toFixed(1)} ${yTop.toFixed(1)}Z`;
      this.neckSh.setAttribute('d', shadeD);
    } else {
      const b1 = this.rrect(0, 0, w, barH, 14, 0, rec * 0.7);
      const b2 = this.rrect(0, listY, w, listH, 16, rec, 0);
      const s1 = this.rrect(5.5, 6.5, w, barH, 14, 0, rec * 0.7);
      const s2 = this.rrect(5.5, listY + 6.5, w, listH, 16, rec, 0);
      this.bgP.setAttribute('d', `${b1} ${b2}`);
      this.clipP.setAttribute('d', `${b1} ${b2}`);
      this.outP.setAttribute('d', `${b1} ${b2}`);
      this.shP.setAttribute('d', `${s1} ${s2}`);
      this.neckSh.setAttribute('d', '');
    }
  }

  frame(dt) {
    this.t += dt;
    const y = Math.max(0, this.pull.step(dt));
    const rec = this.recoil.step(dt);
    this.list.style.transform = y < 0.2 ? '' : `translateY(${y.toFixed(1)}px)`;
    this.drawShape(y, rec);
  }
}
fx.define('sakuga-pull-refresh', SakugaPullRefresh);
}
window.SakugaFX.registerWords({"basha":[520,242,"M5 233C5 231 5 228 6 225C6 223 6 221 6 221C4 220 8 205 18 160C36 87 39 75 36 72C34 70 34 70 38 65C44 60 48 59 57 62C72 66 73 69 63 102C52 142 47 157 37 182C28 206 26 210 24 207C24 206 22 209 20 214C18 219 16 223 15 224C15 225 12 228 11 231C7 238 5 238 5 233ZM145 215C135 208 123 182 110 138C107 128 102 114 100 107C93 90 92 84 94 79C96 74 101 70 104 71C105 71 105 70 105 66C105 63 105 60 106 60C109 60 119 79 128 103C130 107 133 115 135 121C147 149 149 154 153 166C158 185 158 213 153 208C151 207 151 208 151 212C152 217 150 218 145 215ZM212 211C197 205 190 198 190 191C190 187 192 185 197 185C203 185 211 179 230 161C262 131 282 107 311 67C317 57 323 50 323 51C323 52 318 67 317 70C314 74 313 78 314 78C319 75 300 111 284 136C269 159 257 174 236 197C222 212 219 214 212 211ZM339 209C337 208 324 174 322 161L321 158L312 164C300 173 293 172 287 162C285 158 284 159 302 148C309 144 315 140 315 140C315 139 314 134 312 128C308 114 308 114 314 111C321 108 327 108 328 112C328 117 332 131 333 131C333 131 337 129 341 127C344 125 350 122 354 120C357 119 360 116 362 115C365 111 366 111 371 113C379 116 381 118 379 122C375 133 352 165 348 165C345 164 346 161 350 152C353 142 355 137 355 137C354 137 337 147 337 148C336 149 340 169 345 186C347 196 348 203 346 203C345 203 345 203 345 202C345 199 343 202 343 206C342 210 341 211 339 209ZM399 198C399 198 399 197 400 196C402 194 429 139 432 131C434 125 435 124 440 126C451 130 452 133 446 144C437 161 410 199 413 190C414 188 413 189 410 192C403 198 399 200 399 198ZM458 191C454 188 453 184 455 174C458 163 462 158 472 158C483 158 485 167 479 183C476 192 466 196 458 191ZM390 162C384 158 381 138 385 136C389 133 394 133 396 134C399 138 401 160 399 163C397 165 393 164 390 162ZM409 155C407 153 406 151 403 139C400 127 401 125 410 125C416 125 418 129 418 143C418 154 415 158 409 155ZM471 144C470 142 470 142 469 143C467 153 466 131 469 110C475 53 482 16 487 11C492 5 508 3 513 7C516 11 516 12 511 29C509 37 504 54 501 67C494 97 483 132 481 136C480 140 478 140 478 137C478 135 477 136 475 140C473 147 472 147 471 144ZM189 143C185 141 181 134 181 128L180 124L187 121C190 120 199 117 206 114C213 111 221 108 224 107C228 106 231 106 231 105C234 105 236 107 234 108C232 109 234 109 239 108C247 105 250 106 246 109C245 110 244 112 244 112C244 114 243 116 237 120C209 140 197 146 189 143ZM186 104C180 102 176 97 173 88C173 84 175 83 190 78C196 77 205 74 210 72C219 70 235 68 237 71C237 71 239 72 240 72C248 72 249 74 244 77C242 78 241 79 241 79C243 80 237 84 216 94C197 104 191 106 186 104ZM133 84C131 79 130 75 129 67C127 48 126 35 127 32C128 26 143 22 148 27C152 30 151 74 146 79C145 80 143 83 143 85C141 89 140 90 140 87C140 86 140 86 139 88C138 91 136 90 133 84ZM163 73C159 68 156 31 159 20C162 10 186 10 184 21C183 22 182 32 180 43C176 65 174 72 171 65C171 63 170 64 169 68C168 73 165 75 163 73Z"]});
component(window.SakugaFX);
})();
