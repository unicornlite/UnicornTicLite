// Sakuga VFX dialog asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Ground-Slam Modal Dialog: angled 3D slate drop + long dense vertical Nakamura smear (ヒュン!)
// → heavy inward-sagging pancake squash + towering symmetrical Yoshinari smoke plumes + jagged hot-pink crater bolts + flanking 3D perspective cubes (ズドン!)
// → calm flat readable modal → narrow 3D blade zipping straight up pulling a sleek tapered cel vortex tail out of a circular floor cloud ring (シュッ!)
(() => {
function component(fx) {
const { Spring, clamp, later, at, esc, smearTrail, groundSlamSmoke, dialogZipDismiss, yutaponCubes, sfx } = fx;

class SakugaDialog extends fx.Base {
  static delegates = true;
  static observedAttributes = ['heading', 'open'];
  static css = `
    :host { display: inline-block; width: 280px; }
    .stage { position: relative; width: 100%; min-height: 64px; display: flex; flex-direction: column; align-items: center; justify-content: center; user-select: none; -webkit-user-select: none; perspective: 520px; }
    .trig { padding: 11px 22px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 12px; background: var(--sk-card); color: var(--sk-ink); font: 800 15px/1 -apple-system, "Segoe UI", system-ui, sans-serif; box-shadow: 5px 6px 0 var(--sk-soft); cursor: pointer; touch-action: manipulation; transition: transform .1s, opacity .12s; }
    .trig:hover { transform: translateY(-1px); }
    .trig.hide { opacity: 0; pointer-events: none; }
    .modal { position: absolute; z-index: 4; width: 256px; padding: 18px 18px 16px; color: var(--sk-ink); pointer-events: none; opacity: 0; will-change: transform; transform-origin: 50% 100%; }
    .modal.vis { opacity: 1; pointer-events: auto; }
    .modal.fly { pointer-events: none; }
    svg.chrome { position: absolute; inset: -24px; width: calc(100% + 48px); height: calc(100% + 48px); overflow: visible; pointer-events: none; z-index: 0; }
    .sh { fill: var(--sk-soft); }
    .bg { fill: var(--sk-card); stroke: var(--sk-ink); stroke-width: 3.4; stroke-linejoin: round; }
    .crease { fill: var(--sk-soft); opacity: 0; }
    .crease.show { opacity: 1; }
    .inner { position: relative; z-index: 2; transition: opacity .08s; }
    .modal.smear .inner { opacity: 0; }
    h3 { margin: 0 0 6px; font: 800 17px/1.2 -apple-system, "Segoe UI", system-ui, sans-serif; text-align: center; }
    p { margin: 0 0 15px; font: 600 12.5px/1.35 -apple-system, "Segoe UI", system-ui, sans-serif; color: var(--sk-dim); text-align: center; }
    .acts { display: flex; gap: 8px; justify-content: center; }
    .acts button { flex: 1; padding: 8px 12px; border: 2.4px solid var(--sk-ink); border-radius: 9px; font: 800 13px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; touch-action: manipulation; }
    .acts .cancel { background: var(--sk-card); color: var(--sk-ink); }
    .acts .confirm { background: var(--sk-ink); color: var(--sk-card); }
  `;

  render() {
    const heading = esc(this.getAttribute('heading') || 'Deploy release?');
    return `<div class="stage">
      <button class="trig" part="trigger" type="button">Open Dialog</button>
      <div class="modal" part="dialog" role="dialog" aria-modal="false" aria-label="${heading}">
        <svg class="chrome" aria-hidden="true">
          <defs><clipPath id="sk-dlg-clip"><path class="clip-p" d=""/></clipPath></defs>
          <path class="sh" d=""/>
          <path class="bg" d=""/>
          <path class="crease" d="" clip-path="url(#sk-dlg-clip)"/>
          <path class="out" d="" fill="none" stroke="var(--sk-ink)" stroke-width="3.4" stroke-linejoin="round"/>
        </svg>
        <div class="inner">
          <h3>${heading}</h3>
          <p>Ship Sakuga VFX v2 to production.</p>
          <div class="acts">
            <button class="cancel" type="button">Cancel</button>
            <button class="confirm" type="button">Confirm</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  setup() {
    this.stage = this.$('.stage');
    this.trig = this.$('.trig');
    this.modal = this.$('.modal');
    this.chromeSvg = this.$('svg.chrome');
    this.shP = this.$('.sh');
    this.bgP = this.$('.bg');
    this.creaseP = this.$('.crease');
    this.clipP = this.$('.clip-p');
    this.outP = this.$('.out');
    this.back = this.backLayer();

    this._open = false;
    this.seq = 0;
    this.my = new Spring(-155, 380, 18);
    this.sx = new Spring(1, 440, 14);
    this.sy = new Spring(1, 440, 14);
    this.rx = new Spring(0, 320, 13);
    this.ry = new Spring(0, 340, 14);
    this.bow = new Spring(0, 300, 12); // heavy inward sagging top-lip pancake curve on slam!

    this.trig.addEventListener('click', () => this.open());
    this.$('.cancel').addEventListener('click', () => this.close('cancel'));
    this.$('.confirm').addEventListener('click', () => this.close('confirm'));
    this.drawChrome(0, 0);
  }

  // Elastic SVG modal frame: flat rounded dialog at rest, heavy inward-sagging pancake on slam, 3D thickness edge on angled drop/zip!
  boxPath(ox, oy, w, h, r, bow) {
    const x0 = ox, x1 = ox + w, y0 = oy, y1 = oy + h;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const sag = bow;           // +bow pushes top edge inward/downward like heavy impact pancake!
    const bulge = bow * 0.55;  // sides puff outward as top sags!
    return `M${(x0 + r).toFixed(1)} ${y0.toFixed(1)} ` +
      `Q${mx.toFixed(1)} ${(y0 + sag).toFixed(1)} ${(x1 - r).toFixed(1)} ${y0.toFixed(1)} ` +
      `Q${x1.toFixed(1)} ${y0.toFixed(1)} ${x1.toFixed(1)} ${(y0 + r).toFixed(1)} ` +
      `Q${(x1 + bulge).toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${(y1 - r).toFixed(1)} ` +
      `Q${x1.toFixed(1)} ${y1.toFixed(1)} ${(x1 - r).toFixed(1)} ${y1.toFixed(1)} ` +
      `Q${mx.toFixed(1)} ${(y1 + sag * 0.22).toFixed(1)} ${(x0 + r).toFixed(1)} ${y1.toFixed(1)} ` +
      `Q${x0.toFixed(1)} ${y1.toFixed(1)} ${x0.toFixed(1)} ${(y1 - r).toFixed(1)} ` +
      `Q${(x0 - bulge).toFixed(1)} ${my.toFixed(1)} ${x0.toFixed(1)} ${(y0 + r).toFixed(1)} ` +
      `Q${x0.toFixed(1)} ${y0.toFixed(1)} ${(x0 + r).toFixed(1)} ${y0.toFixed(1)}Z`;
  }

  drawChrome(bow, ry) {
    const w = this.modal.offsetWidth || 256;
    const h = this.modal.offsetHeight || 136;
    const r = 16;
    this.chromeSvg.setAttribute('viewBox', `-24 -24 ${w + 48} ${h + 48}`);
    const mainD = this.boxPath(0, 0, w, h, r, bow);
    // Offset lavender shadow doubles as crisp 3D card-edge thickness during angled 3D drop/zip!
    const shX = Math.abs(ry) > 5 ? (ry < 0 ? 11 : -11) : 6;
    const shY = Math.abs(ry) > 5 ? 4 : 7;
    const shD = this.boxPath(shX, shY, w, h, r, bow);
    this.shP.setAttribute('d', shD);
    this.bgP.setAttribute('d', mainD);
    this.clipP.setAttribute('d', mainD);
    this.outP.setAttribute('d', mainD);

    // Underside shadow crease band inside the squashed pancake slab (matching concept-l Frame 3!)
    if (bow > 4) {
      this.creaseP.classList.add('show');
      this.creaseP.setAttribute('d', `M-12 ${(h - 24).toFixed(1)} Q${(w * 0.5).toFixed(1)} ${(h - 14 + bow * 0.2).toFixed(1)} ${(w + 12).toFixed(1)} ${(h - 24).toFixed(1)} L${(w + 12).toFixed(1)} ${(h + 16).toFixed(1)} L-12 ${(h + 16).toFixed(1)} Z`);
    } else {
      this.creaseP.classList.remove('show');
      this.creaseP.setAttribute('d', '');
    }
  }

  open() {
    if (this._open) return;
    const n = ++this.seq;
    this._open = true;
    this.trig.classList.add('hide');
    this.modal.classList.add('vis', 'fly', 'smear');

    const c = at(this.stage);
    // Beat 2: DROP SMEAR — tall narrow angled 3D slate plummeting from top + dense towering vertical Nakamura cel streaks cleanly behind top edge + ヒュン!
    this.my.x = -148; this.my.v = 680; this.my.to = 0;
    this.sx.x = 0.56; this.sx.to = 0.64;
    this.sy.x = 1.48; this.sy.to = 1.38;
    this.rx.x = 8;    this.rx.to = 6;
    this.ry.x = -28;  this.ry.to = -24;
    this.bow.x = 0;   this.bow.to = 0;
    smearTrail(c.x, c.y - 122, 134, 96, { dir: 1, tail: 196, travel: 76, life: 0.145, vertical: true, layer: this.back });
    sfx('hyun', c.x - 102, c.y - 118, { size: 104, rot: -0.14, life: 0.14 });

    // Beat 3: GROUND SLAM! Heavy inward-sagging pancake squash + towering symmetrical Yoshinari smoke plumes curling up past top corners + jagged hot-pink bolts + soaring 3D cubes + ズドン!
    later(145, () => {
      if (n !== this.seq) return;
      this.modal.classList.remove('fly');
      this.sx.x = 1.24; this.sx.to = 1;
      this.sy.x = 0.50; this.sy.to = 1;
      this.rx.x = 14;   this.rx.to = 0;
      this.ry.x = 0;    this.ry.to = 0;
      this.bow.x = 28;  this.bow.to = 0;

      const baseY = c.y + 66;
      groundSlamSmoke(c.x, baseY, { halfW: 122, height: 142, life: 0.40, bolts: true });
      groundSlamSmoke(c.x, baseY - 6, { halfW: 108, height: 126, life: 0.36, bolts: false, layer: this.back });
      // Crisp wide-angle 3D perspective cel cubes erupting cleanly UP & OUT into open crater air (matching concept-l Frame 3!)
      yutaponCubes(c.x - 54, baseY - 76, { n: 3, speed: 245, size: 14.0, life: 0.40, grav: 250, spread: 30, dir: -1.85, arc: 1.05, focal: 175 });
      yutaponCubes(c.x + 54, baseY - 76, { n: 3, speed: 245, size: 14.0, life: 0.40, grav: 250, spread: 30, dir: -1.29, arc: 1.05, focal: 175 });
      sfx('zudon', c.x, c.y - 160, { size: 156, rot: -0.06, life: 0.38 });

      // Reveal crisp readable UI copy cleanly right as the pancake rebounds into Beat 4 (settled)!
      later(95, () => { if (n === this.seq) this.modal.classList.remove('smear'); });
    });

    this.emit('open');
  }

  close(reason = 'close') {
    if (!this._open) return;
    const n = ++this.seq;
    this._open = false;
    // Immediately replace DOM box with the seamless unified rising 3D blade + melting cel vortex tail + hollow O-ring floor cloud (answers s84 / crop-s84-2e.png!)
    this.modal.classList.remove('vis', 'fly', 'smear');

    const c = at(this.stage);
    dialogZipDismiss(c.x, c.y + 4, { bladeW: 54, bladeH: 124, tailH: 144, life: 0.36 });
    sfx('shu', c.x + 86, c.y - 10, { size: 96, rot: -0.06, life: 0.36 });

    later(250, () => {
      if (n !== this.seq) return;
      this.trig.classList.remove('hide');
    });

    this.emit('close', { reason });
  }

  frame(dt) {
    const y = this.my.step(dt), sx = this.sx.step(dt), sy = this.sy.step(dt);
    const rx = this.rx.step(dt), ry = this.ry.step(dt), bow = this.bow.step(dt);
    if (!this.modal.classList.contains('vis')) return;
    this.drawChrome(bow, ry);
    const still = Math.abs(y) < 0.2 && Math.abs(sx - 1) < 0.002 && Math.abs(sy - 1) < 0.002 && Math.abs(rx) < 0.06 && Math.abs(ry) < 0.06;
    this.modal.style.transform = still
      ? ''
      : `translateY(${y.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  }
}
fx.define('sakuga-dialog', SakugaDialog);
}
window.SakugaFX.registerWords({"shu":[520,266,"M8 258C11 255 14 252 14 251C14 251 15 250 16 249C17 248 19 244 19 242C19 242 20 241 20 240C22 237 22 236 19 238C16 239 16 238 21 234C25 231 26 229 26 227C26 226 27 225 27 224C28 223 29 222 28 222C28 221 60 197 61 198C62 198 86 181 120 157C144 140 146 138 171 118C216 81 246 58 270 42C277 37 277 37 256 58C235 78 217 98 182 138C139 187 131 194 76 230C56 242 57 242 63 236C66 233 68 230 68 230C67 230 67 230 51 240C45 244 38 249 36 250L32 252L36 247L42 242L37 245C35 246 31 249 28 250C24 253 22 254 24 252C24 251 24 251 23 252C22 252 17 255 12 258L2 264L8 258ZM24 221C28 216 42 207 40 209C38 212 30 218 24 221L20 223L24 221ZM192 189C192 188 194 187 197 185C202 182 203 180 200 181C199 182 202 179 206 175C210 171 213 168 212 168C211 168 211 168 212 166C216 161 216 160 213 161C211 162 209 162 209 162C209 161 217 156 218 156C218 156 220 155 222 153C227 149 250 140 277 132C287 129 290 128 291 127C291 125 294 118 298 109C301 101 304 94 304 93C304 93 291 99 276 106C261 113 247 119 244 120L240 122L242 120C243 118 244 117 244 116C244 116 245 115 246 114C246 113 247 112 247 111C246 111 247 109 247 108C249 106 248 103 246 103C245 104 246 102 248 100C253 94 253 94 249 94C247 95 245 95 245 95C245 94 257 88 258 88C258 89 262 87 266 86C282 78 340 57 341 58C341 59 340 60 338 62C335 67 336 67 344 64C347 63 349 62 350 62C350 62 346 68 342 74C333 88 313 122 314 123C314 123 325 121 336 118C361 111 367 110 366 111C366 112 365 112 364 112C363 112 363 112 364 113C365 114 366 115 365 115C365 116 368 116 373 116L380 115L376 117C373 118 360 123 348 127C336 132 323 136 321 138C319 139 300 146 280 154C259 162 233 172 222 177C192 189 192 189 192 189ZM38 158C43 153 46 150 46 150C45 150 46 148 46 146C47 145 47 143 47 143C46 143 46 142 47 141C48 139 48 139 47 139C45 140 45 139 47 137L49 133L44 136L40 138L46 132C54 124 55 120 48 124C43 127 42 127 46 122C53 115 77 103 108 91C123 85 138 79 150 73C156 71 163 68 166 68C168 67 172 66 174 65C180 62 180 63 172 69C164 76 160 80 164 79C165 78 164 79 162 81C161 82 160 84 160 84C159 85 155 89 149 93C138 100 132 105 135 103C145 98 108 124 82 139C63 150 61 151 66 147C71 143 68 144 56 151C50 155 45 158 44 158C43 158 40 159 36 161L30 165L38 158ZM379 158C380 157 386 149 392 141C411 116 432 84 453 48C463 32 471 22 472 22C472 23 475 22 477 20C480 18 482 17 483 17C483 17 487 15 492 13C497 11 501 9 502 9C503 10 513 5 516 3C526-6 468 68 451 84C441 95 413 124 392 146C384 154 378 160 379 158ZM380 93C380 90 380 81 380 73C381 55 384 41 386 45C386 46 388 45 390 43C392 41 393 40 393 41C393 41 394 41 395 40C396 39 398 38 399 37C400 37 403 36 405 34C407 33 409 32 410 32C410 32 412 30 415 28C417 26 419 25 419 25C419 29 398 75 395 78C394 79 392 82 390 84C388 86 386 89 385 90C384 91 383 93 382 95C379 99 379 99 380 93ZM46 88C57 78 59 76 62 73C63 71 66 69 67 68C69 66 69 66 66 68C62 69 61 69 64 67C66 65 67 62 65 63C63 65 64 62 67 58L70 53L67 54C65 54 62 55 61 55C60 56 61 54 65 52C69 50 72 47 74 46C80 40 154 13 159 15C160 15 160 15 160 14C159 13 159 13 160 14C161 14 167 12 174 9C186 5 189 4 184 7C174 14 168 21 172 21C173 21 171 24 167 28C164 32 162 34 164 34C168 32 160 38 147 45C140 49 132 54 128 57C124 59 115 64 107 69C99 73 90 78 86 80C82 82 80 82 81 82C81 81 82 80 82 80C82 80 83 79 84 78C85 76 82 77 73 82C66 86 60 89 60 89C59 89 60 88 64 81C65 79 64 80 58 82C55 85 49 87 47 89L42 91L46 88ZM412 83C412 82 416 59 418 50C420 41 425 30 426 31C426 32 432 28 433 26C434 25 439 23 451 17C453 16 456 14 457 13C461 10 461 10 448 35C434 60 433 61 425 69C421 73 416 78 415 80C413 84 412 85 412 83Z"],"hyun":[520,271,"M36 265C10 258 2 240 6 194C9 162 16 128 31 82C34 71 34 70 41 64C44 61 48 58 48 58C48 59 51 57 53 55C58 50 67 47 69 49C71 51 70 58 67 70C58 100 45 148 46 149C47 151 122 92 138 77L142 73L146 76C150 80 158 90 159 94C161 102 142 117 104 139C78 155 71 158 76 153C78 151 45 167 42 170C39 173 35 213 37 223C40 237 55 238 78 226C97 217 110 209 140 190C155 180 155 180 153 182C152 183 152 184 153 184C153 184 154 184 154 183C155 182 178 166 179 166C182 166 177 173 167 184C161 191 160 193 166 188C171 183 168 188 161 197C123 240 64 273 36 265ZM186 226C175 222 171 211 178 208C194 201 208 194 212 192C230 186 231 185 233 179C233 176 235 169 236 163C238 157 239 151 239 151C239 150 234 152 229 155C225 158 218 162 216 164C205 170 193 165 193 155L193 150L204 144C222 134 249 122 254 122C257 122 265 127 267 130C268 133 268 134 264 145C259 160 254 173 253 175C252 176 252 176 254 176C274 169 285 167 285 169C285 170 288 170 293 169C309 168 299 175 262 191C242 199 220 210 208 218C195 227 193 228 186 226ZM332 210C327 208 317 197 315 192C311 183 315 175 323 177C327 179 329 177 346 164C385 133 418 98 439 64C443 57 453 42 456 39C458 36 452 58 449 64C447 68 449 67 451 63C452 62 453 60 454 60C455 62 438 100 428 115C426 119 422 125 419 130C407 151 382 179 354 202C343 212 339 213 332 210ZM452 200C448 197 447 195 447 187C449 172 455 165 466 164C473 164 476 166 478 172C478 176 475 190 472 194C468 200 458 202 452 200ZM467 151C466 151 466 150 466 148L466 146L465 148C456 163 475 39 485 17C487 12 491 8 496 7C516 1 523 6 517 20C516 24 514 31 513 34C506 59 482 133 479 139C476 144 475 145 475 141C475 138 474 139 471 146C469 152 468 153 467 151ZM350 95C346 94 336 93 329 92C312 91 302 89 299 86C294 82 295 68 299 68C300 68 302 67 304 67L306 66L304 65C298 64 305 58 313 58C323 58 345 66 358 74C365 79 373 88 373 90C373 91 374 92 374 93C376 95 374 95 370 94C364 92 362 93 364 95C366 97 366 97 361 97C359 97 353 96 350 95Z"],"zudon":[520,287,"M30 281C29 280 28 279 27 279C21 279 15 258 20 252C20 250 21 247 21 245C21 240 22 239 23 244C24 246 26 242 26 237C27 232 29 232 29 236C29 241 30 241 33 236C34 234 37 230 38 228C39 226 42 222 43 218C45 215 47 212 47 212C48 212 48 211 48 210C47 210 47 209 48 209C48 210 50 209 51 207C55 202 54 206 50 214C46 223 42 231 42 231C43 231 45 227 48 222C50 217 57 205 63 195C74 175 77 170 77 170C76 170 73 176 68 183C61 195 57 200 58 194C59 193 59 191 59 190C59 189 60 188 61 188C61 188 62 187 63 185C63 183 78 157 93 131C97 124 100 118 99 118C98 118 90 123 86 126C84 128 80 130 76 133C72 135 66 140 60 146C49 157 47 158 38 156C29 154 27 153 23 148C21 146 18 143 16 141C12 137 4 122 4 118C4 115 12 103 14 103C15 102 17 103 18 104C22 106 27 105 48 96C55 93 69 87 78 83C88 80 98 76 101 75C104 74 108 72 109 70C119 62 125 60 131 64C139 67 160 93 160 99C160 106 155 114 150 117C148 117 145 119 143 121C140 125 108 172 108 174C108 174 110 176 113 178C116 180 121 184 126 188C130 191 137 196 141 198C145 200 150 203 152 205C158 209 165 212 171 214C175 215 176 216 174 218C172 219 172 226 174 227C174 228 175 230 174 232C174 235 174 238 175 239C176 240 176 242 175 243C175 244 173 247 172 249C167 260 159 262 145 257L137 254L126 240C115 226 92 202 90 202C90 202 88 204 86 206C83 212 82 212 83 208C83 205 85 201 85 204C85 205 85 205 87 204C89 201 88 199 86 202C85 203 85 203 85 202C87 198 83 202 77 212C74 217 70 224 68 227C66 231 65 233 65 234C65 234 67 231 70 228C72 223 74 222 74 223C74 225 74 225 76 223C77 222 76 225 74 230C65 248 57 266 56 271C54 278 46 283 42 280C41 279 40 279 39 281C36 284 33 284 30 281ZM439 283C439 282 437 282 434 281C432 281 430 280 428 280C427 279 425 278 422 277C418 276 414 271 415 267C416 264 424 247 426 245C426 244 427 243 426 243C425 241 438 243 442 245C453 250 455 253 449 263C448 266 447 269 447 269C447 270 446 273 444 277C441 282 440 284 439 283ZM230 276C221 274 210 265 207 258C206 256 206 254 207 254C208 254 208 253 207 253C207 252 207 252 208 252C210 252 209 232 206 216C205 209 204 202 203 200C203 198 203 195 203 195C202 195 201 189 201 182C198 164 198 162 197 163C196 164 196 163 192 136C190 125 189 112 189 108C189 102 189 101 187 98C181 92 181 90 184 89C185 88 186 87 187 87C188 87 188 85 187 83C186 82 186 82 188 81C190 80 193 79 195 77C200 73 206 73 217 77C237 83 244 91 240 102C237 108 238 144 241 146C242 147 250 149 262 150C272 152 272 151 270 147C267 144 268 144 275 148C279 150 285 153 290 154C299 156 304 160 304 166C304 168 305 171 306 173C310 178 310 180 306 182C304 183 303 184 303 185C303 186 301 188 299 190C295 195 292 195 281 192C278 191 272 189 270 188C265 187 250 185 246 185C243 185 245 207 250 228C252 234 253 242 253 245C254 251 257 261 259 263C261 265 256 269 252 268C251 268 250 269 250 271C249 272 248 273 247 273C245 273 243 274 242 275C239 278 237 279 230 276ZM350 266C343 265 340 262 324 244C317 237 316 234 320 225C323 220 328 213 328 214C329 214 329 216 330 218C331 220 333 221 334 221C340 221 411 150 444 111C447 107 448 108 445 114C443 117 442 119 442 120C442 120 441 123 440 125C437 131 438 132 441 128C444 124 447 125 445 129C444 130 444 131 445 131C446 132 446 137 444 140C443 142 443 142 444 141C446 139 446 141 444 143C444 145 443 146 443 146C443 147 444 146 445 145C446 143 448 142 448 144C448 150 435 170 422 183C417 187 414 191 414 191C414 192 417 190 419 187C426 180 425 183 417 192C414 197 408 204 404 209C400 214 395 221 391 226C381 237 373 250 372 256C369 266 363 269 350 266ZM443 232C443 231 443 230 442 230C442 229 442 228 442 228C442 227 441 227 440 228C440 229 439 229 439 228C439 228 440 227 440 226C441 225 442 224 441 224C441 223 440 223 440 224C439 226 437 226 437 224C437 224 436 223 435 222C433 221 434 218 442 201C445 192 450 182 451 177C453 172 456 163 459 156C473 119 478 106 479 102C479 100 480 98 480 98C480 98 484 98 488 97L496 97L503 104C507 108 512 113 513 115L515 120L512 127C510 130 505 139 502 146C499 153 495 160 494 162C489 172 469 213 465 221C461 231 461 231 457 231C456 231 454 231 453 230C453 229 448 230 446 232C444 234 443 234 443 232ZM211 213C210 207 210 200 209 198C208 195 208 196 209 201C209 205 209 209 210 210C210 211 210 215 210 219C212 229 212 225 211 213ZM244 208C242 195 240 188 240 193C240 196 243 215 244 219C245 224 245 219 244 208ZM329 153C328 152 328 151 329 150C329 149 328 148 327 148C323 146 322 142 323 130C324 124 326 118 327 117C327 116 328 113 328 112C328 108 329 105 331 105C331 106 332 105 332 104C333 102 333 102 335 102C336 103 337 103 338 102C339 99 340 100 343 103C346 106 348 107 354 109C368 111 375 115 382 124C391 136 392 142 384 144C382 144 381 145 381 145C383 151 379 153 365 151C356 150 354 150 347 151C336 154 330 154 329 153ZM361 147C360 146 357 146 354 146L350 146L354 147C363 148 363 148 361 147ZM265 126C265 124 262 122 260 122C258 123 254 115 253 107C250 86 249 63 252 60C256 55 266 54 273 58C282 62 284 64 284 70C283 73 283 81 282 88C280 110 279 116 272 120C270 122 268 124 267 125C267 127 265 128 265 126ZM295 110C295 107 294 105 292 105C292 105 291 106 291 107C291 110 289 110 288 108C287 106 287 49 288 48C293 45 311 49 317 54C324 60 324 65 316 86C314 90 312 96 312 98C310 104 310 105 304 105C300 106 300 107 299 109C297 112 295 113 295 110ZM160 78C157 76 153 75 153 74C150 72 145 60 143 52C141 44 137 32 135 29C134 27 134 24 138 24C139 23 140 23 140 22C140 20 152 21 158 23C167 25 169 27 171 35C172 38 174 47 176 54C181 68 181 73 177 74C176 74 175 75 175 76C173 80 169 81 160 78ZM200 58C199 58 197 57 196 57C195 57 191 56 188 55C182 52 182 50 177 30C175 24 173 17 172 14L170 9L175 7C183 4 194 5 201 11C207 16 213 56 208 55C207 54 206 55 205 56C204 59 203 59 200 58Z"]});
component(window.SakugaFX);
})();
