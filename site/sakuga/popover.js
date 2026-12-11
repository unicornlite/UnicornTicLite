// Sakuga VFX popover asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Ninja-Scroll Unfurl Popover (<sakuga-popover>):
// Continuous 60fps scroll animation — fluffy ninja smoke poof parts directly into the REAL DOM popover continuously unrolling behind a lockstep 3D spinning scroll roller + twin curling wind ribbons;
// closing continuously rolls the real popover UP from bottom to top into a thickening 3D cylinder that pops into a hollow O-ring smoke cloud (trigger button never blinks away!)
(() => {
function component(fx) {
const { Spring, clamp, back, inn, later, at, esc, add, P, puff, scrollUnfurl, scrollRollShut, kira, sfx } = fx;

class SakugaPopover extends fx.Base {
  static delegates = true;
  static observedAttributes = ['label'];
  static css = `
    :host { display: inline-block; width: 176px; }
    .wrap { position: relative; display: flex; flex-direction: column; align-items: center; user-select: none; -webkit-user-select: none; }
    .trig { position: relative; z-index: 4; display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 999px; background: var(--sk-card); color: var(--sk-ink); font: 800 15px/1 -apple-system, "Segoe UI", system-ui, sans-serif; box-shadow: 4px 5px 0 var(--sk-soft); cursor: pointer; touch-action: manipulation; will-change: transform; }
    .pop { position: absolute; top: 100%; left: 50%; margin-left: -82px; z-index: 3; width: 164px; margin-top: 12px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 14px; background: var(--sk-card); box-shadow: 5px 6px 0 var(--sk-soft); padding: 6px 0; opacity: 0; pointer-events: none; will-change: clip-path, transform; }
    .pop.vis { opacity: 1; }
    .pop.ready { pointer-events: auto; }
    .pop::before { content: ''; position: absolute; left: 50%; top: -8px; width: 12px; height: 12px; margin-left: -6px; background: var(--sk-card); border-left: var(--sk-bw) solid var(--sk-ink); border-top: var(--sk-bw) solid var(--sk-ink); transform: rotate(45deg); }
    .item { position: relative; width: 100%; padding: 9px 14px; border: 0; background: transparent; color: var(--sk-ink); text-align: left; font: 700 14px/1.2 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; display: flex; align-items: center; justify-content: space-between; }
    .item:hover, .item.active { background: #e8e5ff; }
    .item:hover::before, .item.active::before { content: ''; position: absolute; left: 0; top: 3px; bottom: 3px; width: 4.5px; border-radius: 0 4px 4px 0; background: var(--sk-acc); }
  `;

  render() {
    const label = esc(this.getAttribute('label') || 'Actions');
    return `<div class="wrap">
      <button class="trig" part="trigger" type="button" aria-expanded="false"><span>${label}</span><span>▾</span></button>
      <div class="pop" part="popover" role="menu">
        <button class="item active" type="button" role="menuitem">Duplicate</button>
        <button class="item" type="button" role="menuitem">Share link</button>
        <button class="item" type="button" role="menuitem">Archive</button>
      </div>
    </div>`;
  }

  setup() {
    this.trig = this.$('.trig');
    this.pop = this.$('.pop');
    this.items = this.$$('.item');
    this.back = this.backLayer();
    this._open = false;
    this._p = 0;
    this.seq = 0;
    this.tsy = new Spring(1, 520, 16);

    this.trig.addEventListener('click', () => (this._open ? this.close() : this.open()));
    this.items.forEach((it) => {
      it.addEventListener('click', () => {
        this.items.forEach((x) => x.classList.remove('active'));
        it.classList.add('active');
        this.emit('action', { action: it.textContent.trim() });
        this.close();
      });
    });
  }

  setClip(p) {
    this._p = clamp(p);
    if (this._p >= 0.996) {
      this.pop.style.clipPath = '';
    } else if (this._p <= 0.008) {
      this.pop.style.clipPath = 'inset(0px -14px 100% -14px)';
    } else {
      const top = (-12 * clamp(this._p / 0.14)).toFixed(1);
      const botPct = ((1 - this._p) * 100).toFixed(2);
      const shReveal = (this._p > 0.84 ? ((this._p - 0.84) / 0.16) * 14 : 0).toFixed(1);
      this.pop.style.clipPath = `inset(${top}px -14px calc(${botPct}% - ${shReveal}px) -14px)`;
    }
  }

  open() {
    if (this._open) return;
    const n = ++this.seq;
    this._open = true;
    this.trig.setAttribute('aria-expanded', 'true');
    this.tsy.x = 0.86; this.tsy.to = 1;

    const t = at(this.trig);
    // Outward-parting ninja seam smoke puffs positioned cleanly below & outside the trigger flanks (never covering Actions or menu text!)
    puff(t.x - 56, t.y + 38, { size: 13, n: 4, vx: -62, vy: 8, life: 0.18 });
    puff(t.x + 56, t.y + 38, { size: 13, n: 4, vx:  62, vy: 8, life: 0.18 });
    add(0.16, (k, tm) => {
      const s = back(clamp(tm / 0.04)) * (1 - inn(clamp((k - 0.48) / 0.52)));
      if (s < 0.08) return;
      const g = fx.g;
      for (const [ox, oy, ang, len, w] of [
        [-64, -18, -2.35, 28, 9.5], [56, -20, -1.05, 30, 9.0],
        [68,  20,  0.18, 26, 8.5], [-64, 42,  2.55, 24, 7.5],
      ]) {
        const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
        const x0 = t.x + ox, y0 = t.y + oy, x1 = x0 + ca * len * s, y1 = y0 + sa * len * s;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 + nx * w * 0.5 * s, y1 + ny * w * 0.5 * s); g.lineTo(x1 - nx * w * 0.5 * s, y1 - ny * w * 0.5 * s);
        g.closePath(); g.fillStyle = P.accent; g.fill();
      }
    });
    sfx('pon', t.x + 98, t.y - 16, { size: 74, rot: -0.10, life: 0.11 });

    // INSTANT continuous 60fps scroll unfurl: real DOM .pop unrolls smoothly from 0 → 1 in exact lockstep behind the spinning 3D scroll roller!
    this.pop.classList.add('vis');
    this.setClip(this._p);
    const pr = at(this.pop);
    const topY = pr.y - pr.h * 0.5;
    scrollUnfurl(pr.x, topY, pr.w, pr.h, {
      life: 0.34,
      startP: this._p,
      isAlive: () => n === this.seq,
      onStep: (p) => { if (n === this.seq) this.setClip(p); },
      onDone: () => {
        if (n !== this.seq || !this._open) return;
        this.setClip(1);
        this.pop.classList.add('ready');
        const tr = at(this.trig, 1, 0), bl = at(this.pop, 0, 1);
        kira(tr.x + 8, tr.y - 10, { r: 14, life: 0.30 });
        kira(bl.x - 10, bl.y + 6, { r: 11, life: 0.28 });
      },
    });
    later(125, () => {
      if (n !== this.seq || !this._open) return;
      sfx('shururu', pr.x, topY + pr.h + 36, { size: 96, rot: -0.06, life: 0.24 });
    });

    this.emit('toggle', { open: true });
  }

  close() {
    if (!this._open) return;
    const n = ++this.seq;
    this._open = false;
    this.trig.setAttribute('aria-expanded', 'false');
    this.pop.classList.remove('ready');
    this.tsy.x = 0.90; this.tsy.to = 1;

    const pr = at(this.pop);
    const topY = pr.y - pr.h * 0.5;
    // INSTANT continuous S-curve scroll roll-up: rolls real DOM .pop smoothly upward into thickening 3D cylinder that pops briskly into an expanding hollow O-ring cloud (trigger NEVER blinks!)
    scrollRollShut(pr.x, topY, pr.w, pr.h, {
      life: 0.40,
      startP: this._p,
      isAlive: () => n === this.seq,
      onStep: (p) => {
        if (n !== this.seq) return;
        this.setClip(p);
        if (p <= 0.015) this.pop.classList.remove('vis');
      },
      onDone: () => {
        if (n !== this.seq || this._open) return;
        this.setClip(0);
        this.pop.classList.remove('vis');
      },
    });
    later(150, () => {
      if (n !== this.seq) return;
      sfx('shu', pr.x, topY + 102, { size: 96, rot: -0.07, life: 0.24 });
    });

    this.emit('toggle', { open: false });
  }

  frame(dt) {
    const ty = this.tsy.step(dt);
    const tStill = Math.abs(ty - 1) < 0.001 && Math.abs(this.tsy.v) < 0.01;
    this.trig.style.transform = tStill ? '' : `scale(${(1 + (1 - ty) * 0.2).toFixed(3)}, ${ty.toFixed(3)})`;
  }
}
fx.define('sakuga-popover', SakugaPopover);
}
window.SakugaFX.registerWords({"pon":[520,297,"M323 296C302 290 292 271 300 254C305 244 313 239 330 234C383 222 420 197 456 149C473 126 477 123 490 123C502 123 515 131 518 142C527 165 495 216 452 248C410 280 348 303 323 296ZM154 295C135 291 135 289 120 190C116 160 116 163 113 164C112 164 99 168 85 172C47 184 43 185 33 185C3 185-10 159 8 137C19 123 37 116 84 107C96 104 107 102 107 101C107 101 106 98 105 94C99 74 97 61 101 53C107 40 128 29 147 29C169 29 177 40 177 73C177 83 177 88 178 88C179 88 185 86 193 84L207 81L204 76C197 65 195 49 200 37C209 14 239-3 263 1C313 12 315 79 266 96L260 98L260 105C259 125 245 133 191 145C180 148 180 147 182 159C186 175 192 223 194 242C197 276 193 286 175 293C169 295 157 296 154 295ZM42 292C26 286 21 269 27 246C35 221 50 196 62 189C69 185 86 185 93 189C109 197 110 213 97 249C85 281 74 292 55 293C48 293 44 293 42 292ZM240 251C227 246 218 234 203 204C192 183 192 175 203 165C220 149 242 154 266 178C284 196 288 209 282 227C276 243 253 256 240 251ZM366 172C350 167 309 151 303 147C279 129 299 87 331 87C354 87 393 108 402 125C413 148 391 178 366 172ZM256 63C268 57 270 40 258 34C244 26 226 43 234 56C238 64 248 67 256 63Z"],"shu":[520,266,"M8 258C11 255 14 252 14 251C14 251 15 250 16 249C17 248 19 244 19 242C19 242 20 241 20 240C22 237 22 236 19 238C16 239 16 238 21 234C25 231 26 229 26 227C26 226 27 225 27 224C28 223 29 222 28 222C28 221 60 197 61 198C62 198 86 181 120 157C144 140 146 138 171 118C216 81 246 58 270 42C277 37 277 37 256 58C235 78 217 98 182 138C139 187 131 194 76 230C56 242 57 242 63 236C66 233 68 230 68 230C67 230 67 230 51 240C45 244 38 249 36 250L32 252L36 247L42 242L37 245C35 246 31 249 28 250C24 253 22 254 24 252C24 251 24 251 23 252C22 252 17 255 12 258L2 264L8 258ZM24 221C28 216 42 207 40 209C38 212 30 218 24 221L20 223L24 221ZM192 189C192 188 194 187 197 185C202 182 203 180 200 181C199 182 202 179 206 175C210 171 213 168 212 168C211 168 211 168 212 166C216 161 216 160 213 161C211 162 209 162 209 162C209 161 217 156 218 156C218 156 220 155 222 153C227 149 250 140 277 132C287 129 290 128 291 127C291 125 294 118 298 109C301 101 304 94 304 93C304 93 291 99 276 106C261 113 247 119 244 120L240 122L242 120C243 118 244 117 244 116C244 116 245 115 246 114C246 113 247 112 247 111C246 111 247 109 247 108C249 106 248 103 246 103C245 104 246 102 248 100C253 94 253 94 249 94C247 95 245 95 245 95C245 94 257 88 258 88C258 89 262 87 266 86C282 78 340 57 341 58C341 59 340 60 338 62C335 67 336 67 344 64C347 63 349 62 350 62C350 62 346 68 342 74C333 88 313 122 314 123C314 123 325 121 336 118C361 111 367 110 366 111C366 112 365 112 364 112C363 112 363 112 364 113C365 114 366 115 365 115C365 116 368 116 373 116L380 115L376 117C373 118 360 123 348 127C336 132 323 136 321 138C319 139 300 146 280 154C259 162 233 172 222 177C192 189 192 189 192 189ZM38 158C43 153 46 150 46 150C45 150 46 148 46 146C47 145 47 143 47 143C46 143 46 142 47 141C48 139 48 139 47 139C45 140 45 139 47 137L49 133L44 136L40 138L46 132C54 124 55 120 48 124C43 127 42 127 46 122C53 115 77 103 108 91C123 85 138 79 150 73C156 71 163 68 166 68C168 67 172 66 174 65C180 62 180 63 172 69C164 76 160 80 164 79C165 78 164 79 162 81C161 82 160 84 160 84C159 85 155 89 149 93C138 100 132 105 135 103C145 98 108 124 82 139C63 150 61 151 66 147C71 143 68 144 56 151C50 155 45 158 44 158C43 158 40 159 36 161L30 165L38 158ZM379 158C380 157 386 149 392 141C411 116 432 84 453 48C463 32 471 22 472 22C472 23 475 22 477 20C480 18 482 17 483 17C483 17 487 15 492 13C497 11 501 9 502 9C503 10 513 5 516 3C526-6 468 68 451 84C441 95 413 124 392 146C384 154 378 160 379 158ZM380 93C380 90 380 81 380 73C381 55 384 41 386 45C386 46 388 45 390 43C392 41 393 40 393 41C393 41 394 41 395 40C396 39 398 38 399 37C400 37 403 36 405 34C407 33 409 32 410 32C410 32 412 30 415 28C417 26 419 25 419 25C419 29 398 75 395 78C394 79 392 82 390 84C388 86 386 89 385 90C384 91 383 93 382 95C379 99 379 99 380 93ZM46 88C57 78 59 76 62 73C63 71 66 69 67 68C69 66 69 66 66 68C62 69 61 69 64 67C66 65 67 62 65 63C63 65 64 62 67 58L70 53L67 54C65 54 62 55 61 55C60 56 61 54 65 52C69 50 72 47 74 46C80 40 154 13 159 15C160 15 160 15 160 14C159 13 159 13 160 14C161 14 167 12 174 9C186 5 189 4 184 7C174 14 168 21 172 21C173 21 171 24 167 28C164 32 162 34 164 34C168 32 160 38 147 45C140 49 132 54 128 57C124 59 115 64 107 69C99 73 90 78 86 80C82 82 80 82 81 82C81 81 82 80 82 80C82 80 83 79 84 78C85 76 82 77 73 82C66 86 60 89 60 89C59 89 60 88 64 81C65 79 64 80 58 82C55 85 49 87 47 89L42 91L46 88ZM412 83C412 82 416 59 418 50C420 41 425 30 426 31C426 32 432 28 433 26C434 25 439 23 451 17C453 16 456 14 457 13C461 10 461 10 448 35C434 60 433 61 425 69C421 73 416 78 415 80C413 84 412 85 412 83Z"],"shururu":[520,214,"M300 201C300 200 301 199 303 198C320 185 355 111 349 101C345 94 346 90 353 88C360 86 369 93 373 102L375 106L371 119C365 138 353 160 343 170C328 185 300 205 300 201ZM71 199C70 199 68 198 65 197C63 196 61 195 60 195C60 195 46 184 43 181C39 177 41 169 47 162C48 161 49 158 50 157C51 153 53 154 53 158C53 165 60 163 73 151C108 118 137 83 153 56C156 51 159 46 159 46C160 47 151 62 144 73C142 77 140 80 140 81C140 86 169 35 174 20C175 17 177 15 177 16C178 16 177 17 177 19C176 20 176 25 176 29C175 33 175 37 174 38C171 42 162 62 162 63C163 63 165 58 168 52C171 45 174 40 174 40C175 40 171 50 167 59C165 63 163 67 163 68C162 70 158 79 155 84C155 86 153 89 151 92C150 94 147 98 146 100L144 104L147 100C149 98 152 93 155 88C165 73 170 69 162 83C160 86 158 90 157 92C150 104 138 123 130 134C122 145 117 151 103 167C91 181 88 186 88 190C88 196 78 202 71 199ZM210 187C226 166 235 140 242 98C247 74 247 72 244 68C242 65 241 63 241 62C241 59 244 53 246 53C246 53 248 52 250 51C255 49 262 53 268 61L272 68L271 78C267 105 259 135 252 143C251 144 248 147 247 150C245 152 243 154 243 154C242 154 241 154 240 156C239 157 239 157 239 156C240 153 239 154 238 156C237 158 237 158 238 158C239 157 239 158 238 161C237 162 236 162 236 161C236 159 234 161 232 166C230 169 226 174 220 179C211 187 207 190 210 187ZM459 182C453 178 449 174 449 170C449 168 450 167 450 167C450 167 452 163 453 159C456 148 458 146 465 149C470 151 472 153 472 158C473 159 473 161 473 162C474 166 471 178 467 182C464 186 464 186 459 182ZM385 183C376 179 370 169 372 162C372 160 374 153 375 145C375 138 378 119 381 104C385 77 386 69 384 68C382 66 381 60 383 58C387 51 404 61 409 74C410 78 410 78 409 83C406 89 398 124 397 129C397 132 397 137 396 140C396 144 396 147 396 147C399 147 425 121 433 110C437 103 440 101 437 106C436 107 436 108 436 109C437 109 444 98 448 90C452 83 453 84 451 92C449 95 448 99 449 100C449 100 448 102 447 104C447 106 446 108 445 109C445 111 443 116 441 119C440 122 443 119 445 116C448 111 449 112 446 118C441 131 427 150 408 168C392 185 391 185 385 183ZM144 179C141 178 138 176 137 175C132 171 134 164 140 164C142 164 147 162 151 160C156 157 163 154 168 152L176 148L177 139C179 124 179 124 172 130C162 139 157 139 147 130C141 125 142 123 149 120C155 118 176 106 181 102C184 100 186 99 193 102C203 105 205 110 201 117C199 120 193 141 193 142C194 142 198 141 203 139C205 138 206 137 206 136C206 135 207 135 207 135C208 136 211 136 214 137C224 138 228 140 228 144C228 149 224 151 215 152C198 154 175 162 161 173C152 180 150 181 144 179ZM281 155C272 149 269 142 272 132C272 130 273 118 274 106C275 94 276 78 277 70C280 43 280 41 277 35C274 30 274 29 275 28C281 22 295 27 303 38C307 43 307 46 304 56C301 64 298 80 298 83C298 84 297 85 297 86C296 86 296 88 296 89L296 92L295 90L294 86L294 89C293 93 294 101 295 100C296 100 296 102 295 108C295 113 295 117 295 117C298 117 321 91 331 77C338 66 339 66 333 77C331 81 329 84 330 84C332 81 343 63 347 56C352 46 352 49 347 61C345 67 343 73 343 74C343 74 342 76 341 78C340 81 340 81 341 80C343 80 342 81 341 84C338 89 339 91 341 87C342 85 344 84 344 85C344 86 335 104 328 114C322 123 297 157 295 158C292 160 287 159 281 155ZM466 133C467 128 466 127 465 127C464 127 464 115 466 100L467 96L466 99L464 102L464 99C464 97 465 92 465 88C466 84 468 75 469 68C475 33 480 20 487 17C496 13 504 17 508 25C509 28 509 30 505 43C496 77 482 115 484 100C486 93 484 97 479 108C477 115 475 121 474 122C473 123 471 128 470 132C467 141 466 141 466 133ZM63 122C63 122 65 119 66 116C71 107 71 107 65 112C55 121 42 120 33 110L30 107L32 102C34 99 38 92 42 87C50 77 51 76 48 78C38 84 11 67 13 56C13 54 13 52 13 51C13 51 15 51 19 52C27 53 26 54 52 38C74 25 78 23 86 23C98 23 106 27 109 35C111 40 108 44 94 50C90 52 85 56 82 58C78 61 76 61 80 57C88 50 78 55 68 64C58 72 42 93 44 95C45 95 48 93 53 90C61 84 62 84 77 75C85 70 86 70 92 70C100 70 107 72 106 75C105 75 106 76 107 76C108 76 108 78 107 79C105 79 105 80 106 81C107 83 106 84 100 88C91 94 85 99 74 112C63 123 63 124 63 122ZM436 110C436 109 435 110 434 111C431 114 431 116 434 113C435 112 436 110 436 110ZM481 112C481 109 483 105 483 107C483 107 483 109 482 110C481 113 481 113 481 112Z"]});
component(window.SakugaFX);
})();
