// Sakuga VFX notify-stack asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Itano Circus Notification Stack (<sakuga-notify-stack>):
// Continuous 60fps Itano Circus motion — incoming toast swoops on a corkscrew contrail & lands pixel-exact into slot 0 while siblings glide smoothly down;
// Clear All launches each real DOM toast from its exact (x, y, w, h, 0°) along 3 intersecting corkscrew contrails straight into synchronized mid-air Yoshinari bursts right at the missiles' tips!
(() => {
function component(fx) {
const { Spring, later, at, esc, itanoContrail, smokePlume, inkBurst, yutaponCubes, smokeRingWisp, kira, sfx } = fx;

const SEED = [];
const EXTRA = ['Tests green', 'PR #43 merged', 'Release v2.1', 'Build passed'];

class SakugaNotifyStack extends fx.Base {
  static delegates = true;
  static css = `
    :host { display: inline-block; width: 224px; }
    .stage { position: relative; min-height: 70px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; user-select: none; -webkit-user-select: none; }
    .body { position: relative; width: 100%; min-height: 40px; display: flex; flex-direction: column; justify-content: flex-start; padding-top: 2px; }
    .stack { width: 100%; display: flex; flex-direction: column; gap: 8px; }
    .toast { position: relative; width: 100%; padding: 10px 14px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 12px; background: var(--sk-card); color: var(--sk-ink); box-shadow: 4px 5px 0 var(--sk-soft); display: flex; align-items: center; justify-content: space-between; font: 800 13.5px/1.15 -apple-system, "Segoe UI", system-ui, sans-serif; will-change: transform; cursor: pointer; }
    .toast.ghost { visibility: hidden; pointer-events: none; }
    .toast .x { font-size: 13px; color: var(--sk-dim); font-weight: 800; }
    .toast:hover .x { color: var(--sk-acc); }
    .empty { position: absolute; left: 0; right: 0; top: 50%; margin-top: -22px; padding: 12px 16px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 13px; background: var(--sk-card); color: var(--sk-ink); box-shadow: 4px 5px 0 var(--sk-soft); text-align: center; font: 800 14px/1.15 -apple-system, "Segoe UI", system-ui, sans-serif; opacity: 0; pointer-events: none; transition: opacity .18s ease-out; will-change: transform, opacity; }
    .empty.show { opacity: 1; pointer-events: auto; }
    .acts { display: flex; gap: 8px; transition: opacity .16s; }
    .acts.dim { opacity: 0.25; pointer-events: none; }
    .clear { padding: 6px 14px; border: 0; border-radius: 999px; background: var(--sk-ink); color: var(--sk-card); font: 800 12px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; transition: opacity .15s; }
    .clear.hide { display: none; }
    .add-btn { display:none !important; padding: 6px 12px; border: 2px solid var(--sk-ink); border-radius: 999px; background: var(--sk-card); color: var(--sk-ink); font: 700 12px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; }
    .add-btn:hover { background: #efeeff; }
  `;

  render() {
    return `<div class="stage">
      <div class="body">
        <div class="stack" part="stack"></div>
        <div class="empty" part="empty">All caught up</div>
      </div>
      <div class="acts">
        <button class="clear" type="button">Clear all</button>
        <button class="add-btn" type="button">+ Incoming</button>
      </div>
    </div>`;
  }

  setup() {
    this.stage = this.$('.stage');
    this.body = this.$('.body');
    this.stack = this.$('.stack');
    this.emptyEl = this.$('.empty');
    this.clearBtn = this.$('.clear');
    this.acts = this.$('.acts');
    this.back = this.backLayer();
    this.items = [...SEED];
    this.nextExtra = 0;
    this.seq = 0;
    this.rowY = [];
    this.rowSy = [];
    this.emptySc = new Spring(0, 360, 20);
    this.renderStack();

    this.clearBtn.addEventListener('click', () => this.clearAll());
    this.$('.add-btn').addEventListener('click', () => this.incoming(EXTRA[this.nextExtra++ % EXTRA.length]));
  }

  renderStack(hideIdx = -1, slideFrom = 0, slideFromIdx = 0) {
    this.clearBtn.classList.toggle('hide', this.items.length === 0);
    this.emptyEl.classList.toggle('show', this.items.length === 0);
    if (this.items.length === 0) this.emptySc.to = 1;
    else { this.emptySc.x = 0; this.emptySc.to = 0; }

    this.stack.innerHTML = this.items.map((txt, i) => `<div class="toast${i === hideIdx ? ' ghost' : ''}" data-i="${i}" role="button" tabindex="0"><span>${esc(txt)}</span><span class="x" aria-hidden="true">×</span></div>`).join('');
    this.rowEls = this.$$('.toast');
    this.rowY = this.rowEls.map((_, i) => {
      const startY = i >= slideFromIdx && i !== hideIdx ? slideFrom : 0;
      const sp = new Spring(startY, 340, 22);
      sp.to = 0;
      return sp;
    });
    this.rowSy = this.rowEls.map(() => new Spring(1, 460, 16));
    this.rowEls.forEach((el) => {
      el.addEventListener('click', () => this.dismissOne(+el.dataset.i));
    });
  }

  // Smooth continuous incoming flight: existing rows glide smoothly down to make room while the new toast sweeps around the left flank on a billowing corkscrew contrail & lands pixel-exact into slot 0 at 0°!
  incoming(label = 'Tests green') {
    const n = ++this.seq;
    // Reserve slot 0 immediately (invisible placeholder) so siblings glide smoothly down from their exact old slots AND we have exact pixel landing coordinates!
    this.items = [label, ...this.items].slice(0, 3);
    this.emptyEl.classList.remove('show');
    this.acts.classList.remove('dim');
    this.renderStack(0, -48, 1);
    const slot0 = this.rowEls[0];
    const target = at(slot0);
    // Cubic Bézier swooping cleanly out around the left flank & gliding horizontally into exact slot 0 so smoke trails off the left edge (never obscuring label text!)
    const p0x = target.x - 168, p0y = target.y + 70;
    const p1x = target.x - 204, p1y = target.y - 44;
    const p2x = target.x - 118, p2y = target.y - 14;
    const p3x = target.x,       p3y = target.y;

    itanoContrail((u) => {
      const m = 1 - u;
      const bx = m * m * m * p0x + 3 * m * m * u * p1x + 3 * m * u * u * p2x + u * u * u * p3x;
      const by = m * m * m * p0y + 3 * m * m * u * p1y + 3 * m * u * u * p2y + u * u * u * p3y;
      const s = Math.sin(u * Math.PI);
      const rip = 10 * Math.sin(u * Math.PI * 3) * s;
      return [bx + rip * 0.4, by + rip];
    }, {
      width: 18, life: 0.50, flightFrac: 0.62, cardLabel: label, flames: false,
      cardW: target.w, cardH: target.h, startScale: 0.78, alignEnd: true, bankScale: 0.42, trailLayer: this.back,
      // Exact rAF-locked handoff at u = 1 (0ms drift!): real DOM toast appears with juicy landing squash while smoke disperses cleanly to the left!
      onArrive: () => {
        if (n !== this.seq) return;
        slot0.classList.remove('ghost');
        this.rowSy[0].x = 0.84; this.rowSy[0].to = 1;
      },
    });
    sfx('hyururu', target.x - 122, target.y - 102, { size: 96, rot: -0.14, life: 0.28 });
  }

  dismissOne(idx) {
    const el = this.rowEls[idx];
    const label = this.items[idx] || '';
    if (!el) return;
    const r = at(el);
    const endX = r.x + 124, endY = r.y - 92;

    itanoContrail((u) => {
      const loop = Math.sin(u * Math.PI);
      return [
        r.x + (endX - r.x) * u + Math.sin(u * Math.PI * 2) * 24 * loop,
        r.y + (endY - r.y) * u - Math.sin(u * Math.PI * 1.5) * 18 * loop,
      ];
    }, {
      width: 15, life: 0.46, flightFrac: 0.60, cardLabel: label, flames: true,
      cardW: r.w, cardH: r.h, endW: 132, endH: 32, alignStart: true,
      onArrive: () => {
        smokePlume(endX, endY, { ang: -0.78, startR: 4, len: 58, headR: 22, life: 0.30 });
        sfx('bon', endX, endY - 40, { size: 88, rot: -0.08, life: 0.30 });
      },
    });

    this.items.splice(idx, 1);
    this.renderStack(-1, 48, idx);
    if (this.items.length === 0) {
      this.emptySc.x = 0.76; this.emptySc.to = 1;
    }
  }

  // Smooth continuous CLEAR ALL: launches EACH real DOM toast from its exact (x, y, w, h, 0°) along 3 intersecting corkscrew contrails,
  // smoothly foreshortening into flaming missiles & detonating 3 synchronized Yoshinari bursts on the EXACT rAF arrival frame!
  clearAll() {
    if (!this.items.length) return;
    const n = ++this.seq;
    const rects = this.rowEls.map((el) => at(el));
    const labels = [...this.items];
    const c = at(this.body);

    // Clear list visually (keep empty card hidden until mid-air detonation clears!)
    this.items = [];
    this.stack.innerHTML = '';
    this.rowEls = [];
    this.clearBtn.classList.add('hide');
    this.acts.classList.add('dim');

    // 3 distinct wide-fanned continuous corkscrew paths from each card's exact (r.x, r.y) to 3 well-spaced mid-air detonation points!
    const targets = [
      { ex: c.x - 122, ey: c.y - 90,  kickX: -62, loopSign: -1, rad: 38 },
      { ex: c.x + 8,   ey: c.y - 124, kickX:  18, loopSign:  1, rad: 32 },
      { ex: c.x + 124, ey: c.y - 78,  kickX:  68, loopSign:  1, rad: 40 },
    ];
    rects.forEach((r, i) => {
      const tg = targets[i % targets.length];
      itanoContrail((u) => {
        const s = Math.sin(u * Math.PI);
        const a = tg.loopSign * u * Math.PI * 1.9;
        const bx = r.x + (tg.ex - r.x) * u + tg.kickX * s * (1 - u * 0.4);
        const by = r.y + (tg.ey - r.y) * u;
        return [bx + Math.sin(a) * tg.rad * s, by + (1 - Math.cos(a)) * (tg.rad * 0.36) * s];
      }, {
        width: 17, life: 0.50, flightFrac: 0.60, cardLabel: labels[i], flames: true,
        cardW: r.w, cardH: r.h, endW: 128, endH: 32, alignStart: true, bankScale: 0.54,
        // Exact frame-locked synchronized detonation on missile arrival (ZERO drift!)
        onArrive: i === 0 ? () => {
          if (n !== this.seq) return;
          inkBurst(c.x + 4, c.y - 76, { r: 74, spikes: 10, life: 0.28, doubleLayer: true, layer: this.back });
          rects.forEach((_, j) => {
            const tgj = targets[j % targets.length];
            const ang = Math.atan2(tgj.ey - c.y, tgj.ex - c.x);
            smokePlume(tgj.ex, tgj.ey, { ang, startR: 4, len: 54, headR: 28, life: 0.30 });
          });
          yutaponCubes(c.x, c.y - 72, { n: 5, speed: 185, size: 11.0, life: 0.30, grav: 170, spread: 56, focal: 175 });
          sfx('bon', c.x + 2, c.y + 62, { size: 132, rot: -0.06, life: 0.28 });

          // Smoothly glide "All caught up" into view as the smoke bursts finish clearing!
          later(230, () => {
            if (n !== this.seq) return;
            this.acts.classList.remove('dim');
            this.emptyEl.classList.add('show');
            this.emptySc.x = 0.76; this.emptySc.to = 1;
            const e = at(this.emptyEl);
            smokeRingWisp(e.x + 8, e.y - 24, { r: 28, life: 0.90 });
            kira(e.x + 54, e.y - 74, { r: 15, life: 0.82 });
            kira(e.x - 24, e.y - 44, { r: 9.5, life: 0.70 });
          });
        } : null,
      });
    });
    sfx('shubaba', c.x + 4, c.y + 88, { size: 108, rot: -0.07, life: 0.26 });

    this.emit('clear');
  }

  frame(dt) {
    for (let i = 0; i < (this.rowEls?.length || 0); i++) {
      const y = this.rowY[i].step(dt), sy = this.rowSy[i].step(dt);
      const still = Math.abs(y) < 0.2 && Math.abs(sy - 1) < 0.002;
      this.rowEls[i].style.transform = still ? '' : `translateY(${y.toFixed(1)}px) scale(${(1 + (1 - sy) * 0.16).toFixed(3)}, ${sy.toFixed(3)})`;
    }
    const es = Math.max(0, this.emptySc.step(dt));
    if (this.emptyEl.classList.contains('show')) {
      this.emptyEl.style.transform = Math.abs(es - 1) < 0.002 ? '' : `scale(${es.toFixed(3)})`;
    }
  }
}
fx.define('sakuga-notify-stack', SakugaNotifyStack);
}
window.SakugaFX.registerWords({"shubaba":[520,199,"M50 194C42 191 28 179 27 174C26 172 27 169 28 166C30 162 30 162 35 163C40 165 43 163 60 147C88 122 115 91 136 59C140 53 152 36 155 31C156 30 159 25 161 22C164 18 166 15 166 15C166 16 162 26 157 36C155 40 155 43 155 43C157 43 156 44 153 51C151 55 150 58 151 59C151 61 146 71 141 78C140 80 139 82 139 83C140 83 141 81 143 79C146 73 150 70 150 72C150 72 149 73 149 74C148 74 147 75 148 75C149 78 122 124 116 131C115 132 114 133 114 134C114 134 113 136 112 137C111 138 108 142 106 146C101 153 89 167 79 178C76 181 72 185 71 187C66 195 59 197 50 194ZM229 184C229 179 234 152 237 140C239 132 241 122 242 118C242 113 244 108 245 105C248 95 254 57 253 52C252 46 253 43 255 43C256 43 258 43 260 43C264 42 264 42 272 49C285 63 286 61 268 120C267 125 266 130 265 131C265 134 264 135 263 135C263 135 262 134 263 133C263 131 263 131 261 132C259 133 259 133 260 134C261 135 261 135 260 136C259 137 253 149 249 159C248 164 246 167 245 168C244 168 243 169 242 171C241 173 239 174 239 173C238 173 238 174 237 175C237 177 236 178 235 178C234 179 233 180 232 182C231 185 229 186 229 184ZM367 178C368 172 373 149 382 118C384 110 388 96 390 87L393 71L391 69C388 65 389 63 395 60C402 57 404 58 413 66C425 78 425 82 411 117C409 124 407 130 407 130C407 130 406 133 405 136C403 139 402 142 402 143C402 143 401 144 400 145C399 146 398 147 398 147C399 147 398 148 398 149C396 150 395 155 395 157C395 159 395 159 394 159C393 158 391 158 390 157C389 157 389 158 387 161C387 163 385 165 385 166C384 168 383 169 383 170C379 177 375 181 378 174C381 170 379 170 377 174C374 179 369 185 368 185C367 185 367 182 367 178ZM488 182C481 178 473 166 472 158C472 156 471 154 471 153C470 153 470 152 470 151C471 151 470 149 470 147C469 145 469 142 468 141C467 135 453 96 446 78C442 68 438 56 437 53L434 46L436 44C440 41 444 41 452 47C462 54 463 55 475 80C500 130 511 166 505 177C504 179 503 182 503 182C503 184 503 184 500 183C498 182 497 182 496 183C493 185 493 185 488 182ZM130 180C122 177 119 175 121 172C121 170 123 169 125 168C126 168 132 166 137 163C149 157 164 151 167 151C170 150 170 149 171 137C172 131 172 125 172 125C172 125 169 127 167 128C158 135 151 136 143 131C135 126 134 118 140 118C142 118 145 116 148 114C157 109 172 102 174 102C174 102 176 101 178 99C182 96 184 97 190 100C197 104 200 108 199 110C197 114 188 142 188 143C188 144 189 144 190 144C203 139 216 137 223 140C229 143 229 142 224 148C221 152 204 159 202 158C202 157 202 157 203 157C204 157 204 157 204 157C201 154 168 168 151 179C143 184 140 184 130 180ZM342 175C337 173 330 162 327 152C326 149 324 144 323 140C320 132 316 118 313 105C311 99 308 91 307 86C299 67 294 45 297 45C298 45 299 45 299 44C300 42 310 47 314 51C328 63 363 155 356 161C355 162 355 163 355 164C355 169 353 174 351 172C350 171 350 171 350 172C350 173 349 174 347 175C344 176 344 176 342 175ZM26 113C13 107 11 99 19 92C30 83 55 56 53 54C53 54 51 55 48 58C35 67 33 67 23 64C14 62 2 49 6 45C6 44 7 43 7 42C7 42 10 41 14 41C19 41 21 41 40 31C60 22 62 21 68 21C80 21 88 28 87 36L87 41L70 52C47 68 24 88 27 91C28 91 34 88 42 84C65 72 73 70 81 74C85 76 86 77 84 78C84 79 83 80 84 80C84 83 74 92 63 100C58 104 51 108 48 110C42 115 32 116 26 113ZM484 61C476 57 472 50 467 34C466 29 464 25 464 24C462 23 465 18 467 18C469 18 476 21 480 24C485 27 485 27 488 22C490 18 490 18 489 14C486 6 486 5 490 4C506 3 527 33 518 44L515 47L510 45C503 42 498 36 495 27C491 19 490 18 490 25C489 30 490 35 494 44C496 50 496 59 493 61C490 63 491 63 484 61ZM340 58C339 57 336 56 335 55C329 49 319 18 324 20C325 21 326 21 326 20C326 19 336 23 339 25C340 27 341 27 342 26C343 22 345 22 345 26C345 29 346 34 348 38C354 54 350 64 340 58ZM362 41C357 38 352 31 347 17C345 12 345 11 350 10C357 8 370 18 372 28C375 37 375 38 372 41C369 45 367 45 362 41Z"],"hyururu":[520,203,"M54 190C43 187 33 178 30 169C27 157 25 142 27 138C28 136 28 134 27 134C26 133 26 132 26 131C26 130 26 129 26 129C26 129 23 130 19 131C10 134 10 134 19 127C26 121 27 121 27 117C27 101 36 56 42 35C43 32 44 27 44 24C44 19 45 14 47 15C48 15 49 14 50 13C54 10 58 12 63 20C65 23 68 27 69 29C75 35 76 46 73 52C72 54 71 57 70 58C68 62 60 94 61 94C64 94 109 56 110 53C110 49 115 45 121 45C130 45 137 52 139 62C141 69 114 93 87 109C80 113 81 111 90 104C98 99 104 93 100 96C95 98 86 105 86 106C86 107 85 107 83 108C82 108 79 110 76 111C72 114 69 115 71 113C71 112 70 113 67 114C65 115 62 117 60 117C56 119 56 119 56 125C55 129 54 132 53 133C53 133 52 134 52 135C52 136 52 136 53 135C54 134 54 134 54 135C54 136 54 137 53 137C53 137 52 141 52 146C53 162 58 170 66 170C75 170 100 157 132 136C140 130 146 126 146 127C146 127 144 131 141 134C138 138 136 142 136 142C136 142 135 143 134 145C131 148 131 150 133 148C137 145 136 148 132 153C129 156 127 159 127 160C127 163 106 179 95 185C83 192 66 194 54 190ZM304 188C304 188 305 187 306 186C316 177 334 146 344 121C351 102 353 93 350 87C347 81 349 79 357 77C362 76 371 83 375 92C379 101 360 142 344 158C333 169 304 191 304 188ZM210 183C211 182 212 179 214 176C231 152 249 73 240 63C238 61 238 56 240 56C241 56 241 55 241 54C241 51 251 49 255 51C259 53 266 62 268 67C270 74 260 119 253 134C249 140 243 149 242 148C242 147 240 149 238 151C236 154 235 156 234 156C234 156 232 159 231 161C226 168 206 190 210 183ZM447 173C444 169 441 166 441 166C441 165 446 154 450 147C452 144 454 144 458 145C468 150 468 165 459 175C453 180 453 180 447 173ZM150 170C136 167 131 157 142 155C144 154 151 151 158 148C165 145 172 142 174 141C177 140 177 140 178 129C179 124 179 119 179 118C178 118 176 120 173 122C166 128 157 127 149 120C144 116 146 109 151 109C153 109 182 96 183 94C186 89 201 94 204 102C205 104 205 105 203 107C201 110 193 132 194 133C195 133 198 132 202 131C211 128 216 128 222 131C227 133 230 135 227 135C226 135 226 136 227 137C229 139 221 144 214 144C203 144 175 156 163 166C158 171 155 172 150 170ZM387 170C379 168 370 155 373 150C374 149 375 139 377 129C378 119 380 100 382 88C386 63 387 61 384 56C379 42 391 42 403 55C411 64 411 65 405 86C401 101 397 123 397 130L397 134L400 132C406 128 428 106 432 99C437 92 438 91 435 97C434 99 433 101 434 101C434 101 447 82 449 77L451 74L451 77C450 83 446 96 442 104C440 108 441 109 444 105C447 100 448 102 444 108C436 125 427 137 410 154C401 163 393 171 392 171C391 171 389 170 387 170ZM281 152C274 148 270 142 270 138C271 136 272 120 272 103C272 86 274 64 274 54C276 37 276 37 274 33C272 29 272 27 274 25C277 21 283 22 290 27C302 37 303 40 300 50C298 58 293 83 293 87C293 89 293 97 292 104L292 117L295 115C302 110 315 94 325 80C329 74 332 71 332 72C333 74 338 65 344 54C349 46 349 46 346 55C345 59 344 64 343 65C343 67 342 71 341 75C338 83 338 84 341 79L343 76L342 78C339 92 323 119 308 136C304 140 300 146 299 148C294 156 290 157 281 152ZM458 141C458 140 458 139 459 139C459 139 460 136 460 132C461 127 461 126 460 127C458 129 461 109 462 103C463 101 463 99 463 98L462 96L462 98C461 99 461 99 461 97C461 96 461 95 462 95C463 96 464 94 466 88C468 80 468 78 466 83C464 87 464 86 468 68C471 55 476 40 480 30C485 19 501 18 507 29L509 33L507 41C505 45 500 58 495 70C490 83 486 93 485 94C485 95 484 95 483 95C483 94 482 95 482 95C482 96 482 96 481 95C481 94 480 95 479 96C477 100 472 113 470 120C468 124 466 128 466 129C465 129 463 133 462 136C461 141 460 143 458 141Z"],"bon":[520,261,"M123 248C116 245 111 242 108 237C106 233 99 226 94 222L92 220L96 220L100 220L94 217C85 213 86 211 96 213C100 214 98 212 91 209C84 205 82 202 88 205C93 208 93 207 88 204C84 200 85 200 92 204C103 209 104 208 101 181C97 152 94 134 92 134C86 136 68 148 63 154C59 158 56 161 53 162C42 166 13 148 12 136C11 129 15 124 23 125C27 125 29 125 38 121C53 113 69 106 76 103C80 102 84 100 85 99L88 98L86 89C86 84 84 75 84 69C83 62 81 57 80 55C75 48 74 42 77 41C79 40 80 39 80 38C82 33 90 33 106 39C116 43 122 47 125 53C128 61 128 64 127 68C125 73 124 83 125 83C127 84 148 76 148 74C148 72 151 70 151 71C152 71 152 71 153 70C154 69 154 69 157 70C158 71 162 72 166 73C181 76 190 81 189 86C189 87 190 88 191 89C192 90 192 90 191 91C188 93 187 97 188 98C189 99 189 99 187 99C186 99 184 100 182 100C181 101 180 102 178 102C177 102 176 102 176 103C176 104 174 104 171 104C166 105 156 107 144 111C128 117 127 118 127 120C128 124 131 154 131 161C131 165 132 168 132 168C133 168 133 169 133 171C132 173 133 174 133 174C134 174 134 177 134 180C135 182 135 185 135 186C136 187 137 195 138 204C140 212 142 221 142 223C146 231 145 237 141 240C140 240 139 242 139 242C139 243 130 250 129 250C129 250 126 249 123 248ZM26 236C28 233 29 230 28 231C26 232 26 232 26 231C26 230 26 229 27 229C29 227 46 192 48 184C50 179 51 174 51 172C51 169 51 168 54 167C64 164 69 165 79 171C87 176 88 179 83 184C80 187 79 189 78 198C76 211 69 226 61 234C57 238 54 239 56 236C57 235 57 234 56 234C56 234 55 235 55 236C54 237 54 237 53 237C53 236 51 238 49 240C44 244 43 244 44 240C45 237 45 236 42 239C40 241 40 241 40 240C40 238 40 238 39 239C36 241 32 242 32 241C33 240 32 239 32 239C31 239 31 238 32 237C32 235 31 235 28 239C21 244 21 244 26 236ZM451 232C450 232 448 230 445 229C437 225 436 222 439 215C440 212 442 207 443 204C445 199 448 198 455 201C464 205 464 221 456 230C454 233 452 234 451 232ZM347 227C348 225 354 212 361 200C375 172 382 155 380 155C380 155 378 154 376 154L372 152L377 150C386 145 391 146 398 152C405 158 408 163 406 167C405 170 403 171 402 172C400 172 399 173 399 173C399 177 371 213 367 214C366 214 365 214 364 215C363 215 362 215 361 216C360 216 356 219 353 222C350 226 347 228 347 227ZM254 224C241 221 219 204 223 200C223 199 224 197 223 196C223 194 225 188 226 188C227 188 227 187 227 187C227 185 231 182 233 183C235 185 241 184 245 182C257 175 311 119 325 100C325 98 326 98 327 98C327 99 326 100 325 102C324 103 323 105 323 106C323 107 323 107 322 107C321 107 321 108 321 108C321 109 320 110 319 112C318 113 317 114 317 114C318 115 331 99 335 92C336 90 339 87 340 86C342 85 343 84 343 84C343 83 345 81 348 78C350 75 354 70 357 67C363 59 363 60 358 69C356 73 354 77 355 77C355 78 355 78 354 78C353 78 348 87 348 88C348 89 349 88 350 87C354 82 353 84 349 93C346 99 345 100 347 98C349 97 350 96 350 96C351 96 343 112 341 115C340 115 340 116 340 116C341 116 342 114 344 112C345 109 347 108 347 109C348 110 348 110 348 109C349 108 349 108 348 108C348 108 347 107 348 106C348 105 348 105 349 107C350 108 350 110 349 112C345 120 338 131 331 141C317 161 315 164 303 179C290 196 278 211 276 216C273 223 263 226 254 224ZM419 220C416 219 414 217 413 217C412 216 411 215 410 215C407 215 406 211 407 207C408 204 408 202 408 202C409 202 410 199 411 197C412 194 413 191 413 191C413 190 417 187 418 187C419 187 419 187 419 188C419 188 420 189 422 189C427 189 432 195 432 201C432 216 426 224 419 220ZM186 206C185 206 181 204 178 203C175 201 173 200 171 197C170 196 167 192 164 189C159 185 158 183 162 185C165 187 165 186 163 181C161 179 160 177 160 177C160 175 148 156 144 150C139 143 138 141 140 142C141 143 142 142 143 142C143 141 144 141 145 142C146 142 147 142 147 141C143 132 162 137 178 148C185 153 186 153 183 147C183 147 183 146 184 146C185 146 185 146 185 147C185 147 187 151 189 154C198 168 205 185 205 192C205 198 203 203 202 203C201 203 200 204 199 206C196 208 191 209 186 206ZM339 189C334 187 331 182 328 172C327 168 326 164 326 163C324 160 335 159 340 162C343 164 343 164 345 163C347 160 348 161 348 165C348 167 349 172 349 176C352 190 350 194 339 189ZM458 187C455 185 455 177 457 168C459 163 461 155 462 150C464 144 465 139 466 138C466 137 465 138 465 139C464 140 461 148 459 157C454 175 452 174 457 156C458 149 460 141 461 138C462 132 483 71 483 70C484 70 486 70 489 69L495 69L501 75C509 82 510 85 507 92C502 102 492 128 487 142C485 146 481 155 478 162C474 169 471 176 470 178C468 183 467 183 468 179C470 173 469 173 464 181C460 187 459 188 458 187ZM104 178C103 171 102 169 102 176C103 178 103 181 103 182C103 183 103 184 104 184C104 184 104 181 104 178ZM356 176C353 173 352 171 351 165C350 162 349 157 348 156C345 151 355 149 364 154C370 157 373 172 369 177C366 182 361 181 356 176ZM426 173C427 167 427 166 425 167C424 169 424 169 424 165C424 161 424 160 422 161C421 161 421 161 422 160C424 158 425 155 423 155C421 155 424 136 429 118C430 113 432 104 433 98C435 85 444 54 445 50C446 49 447 47 448 47C449 47 450 47 450 47C450 47 452 47 453 47C454 46 456 46 457 46C458 45 459 46 460 48C461 50 463 51 465 51C474 54 474 56 464 90C460 104 456 121 454 127C450 139 448 146 448 144C448 142 445 147 445 149C445 153 438 165 436 165C435 164 434 166 431 172C427 182 426 182 426 173ZM130 168C130 164 129 160 129 158C128 157 128 163 130 171C131 178 131 175 130 168ZM231 138C231 137 233 134 235 130C240 121 240 121 234 120C225 117 210 101 214 99C215 99 215 98 214 97C213 95 213 94 215 94C215 94 216 93 216 92C216 91 216 91 220 91C222 91 228 90 235 88C257 82 269 83 280 94C285 100 287 107 283 109C282 110 281 111 281 112C281 114 275 118 272 118C255 121 248 124 240 131C237 133 236 135 235 135C235 135 234 136 233 137C232 138 231 138 231 138ZM134 84C133 84 127 86 126 87C125 88 127 87 129 86C132 86 134 85 134 84ZM166 69C164 68 162 67 161 66C160 66 159 65 158 65C154 65 147 49 144 34C143 31 142 27 142 26C140 24 142 20 144 21C145 21 145 21 145 20C145 18 153 20 159 22C162 23 165 24 166 24C168 24 169 25 170 26C171 27 173 28 174 29C175 29 176 31 177 33C177 36 179 42 181 48C184 59 184 59 180 66C176 70 174 71 166 69ZM198 58C192 55 185 46 182 38C177 25 175 18 176 17C176 17 177 15 177 14C178 10 185 11 197 16C209 21 213 24 214 30C214 32 214 36 215 39C218 51 217 56 213 56C211 56 209 57 208 58C206 60 203 60 198 58Z"]});
component(window.SakugaFX);
})();
