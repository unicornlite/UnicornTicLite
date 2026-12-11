// Sakuga VFX star-rating asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Combo-Slash Star Rating (<sakuga-star-rating>):
// empty (5 hollow outlined stars) → hover charge (lavender highlight + curved wind swoosh)
// → Z-slash chain (blazing hot-pink/white Z katana ribbon + 2-facet cel crystals + シャキン!)
// → 5-star nova (Gainax 4-point cross-nova star gleam off star 5 + billowing mini-clouds + pink micro-stars + キラァン!!)
// → rated (clean filled hot-pink stars + twin top-right sparkles)
(() => {
function component(fx) {
const { Spring, clamp, out, inn, later, at, add, P, zSlash, starNova, puff, shards, kira, sfx } = fx;

const STAR_D = 'M12 1.8l3.1 6.3 7 1-5 4.9 1.2 7L12 17.7 5.7 21l1.2-7-5-4.9 7-1z';

class SakugaStarRating extends fx.Base {
  static delegates = true;
  static observedAttributes = ['value'];
  static css = `
    :host { display: inline-block; }
    .pill { position: relative; display: inline-flex; align-items: center; gap: 4px; padding: 8px 14px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 999px; background: var(--sk-card); box-shadow: 5px 6px 0 var(--sk-soft); user-select: none; -webkit-user-select: none; will-change: transform; }
    .star { position: relative; width: 32px; height: 32px; padding: 2px; border: 0; background: transparent; cursor: pointer; touch-action: manipulation; display: inline-flex; align-items: center; justify-content: center; will-change: transform; }
    .star svg { width: 26px; height: 26px; overflow: visible; }
    .star path { fill: var(--sk-card); stroke: var(--sk-ink); stroke-width: 2.3; stroke-linejoin: round; transition: fill .08s; }
    .star.hov path { fill: var(--sk-soft); }
    .star.on path { fill: var(--sk-acc); }
  `;

  get value() { return this._val || 0; }
  set value(v) { this.rate(clamp(Math.round(+v || 0), 0, 5), false); }

  render() {
    return `<div class="pill" part="pill" role="radiogroup" aria-label="Star rating">
      ${[1, 2, 3, 4, 5].map((i) => `<button class="star" type="button" role="radio" data-i="${i}" aria-label="${i} star${i > 1 ? 's' : ''}" aria-checked="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_D}"/></svg></button>`).join('')}
    </div>`;
  }

  setup() {
    this.pill = this.$('.pill');
    this.stars = this.$$('.star');
    this.back = this.backLayer();
    this._val = 0;
    this._hov = 0;
    this.seq = 0;
    this.sy = new Spring(1, 500, 15);
    this.pop = new Spring(1, 360, 13);
    this.starSc = this.stars.map(() => new Spring(1, 520, 13));

    this.stars.forEach((btn, idx) => {
      const i = idx + 1;
      btn.addEventListener('pointerenter', () => this.hover(i));
      btn.addEventListener('click', () => this.rate(i, true));
    });
    this.pill.addEventListener('pointerleave', () => this.hover(0));
  }

  sync() {
    this.stars.forEach((btn, idx) => {
      const i = idx + 1;
      const isOn = i <= this._val;
      const isHov = !isOn && i <= this._hov;
      btn.classList.toggle('on', isOn);
      btn.classList.toggle('hov', isHov);
      btn.setAttribute('aria-checked', String(i === this._val));
    });
  }

  // Beat 2: Hover charge — flat-lavender highlight + sweeping curved lavender wind swoosh arc under the pill!
  hover(n) {
    if (n === this._hov) return;
    this._hov = n;
    this.sync();
    if (n > 0) {
      const c = at(this.pill);
      this.starSc[n - 1].x = 1.22; this.starSc[n - 1].to = 1;
      add(0.22, (k) => {
        const head = out(clamp(k / 0.34)), tail = inn(clamp((k - 0.30) / 0.70));
        if (head - tail < 0.04) return;
        const g = fx.g, hw = c.w * 0.56;
        const p = new Path2D();
        p.moveTo(c.x - hw * 1.05, c.y + 4);
        p.bezierCurveTo(c.x - hw * 0.92, c.y + 52, c.x + hw * 0.45, c.y + 54, c.x + hw * 1.06, c.y + 2);
        p.bezierCurveTo(c.x + hw * 0.35, c.y + 38, c.x - hw * 0.72, c.y + 36, c.x - hw * 1.05, c.y + 4);
        p.closePath();
        g.save();
        g.fillStyle = P.shade; g.fill(p);
        g.strokeStyle = P.ink; g.lineWidth = 2.0 * (1 - tail * 0.8);
        g.beginPath(); g.moveTo(c.x - hw * 0.25, c.y + 44); g.quadraticCurveTo(c.x + hw * 0.48, c.y + 42, c.x + hw * 0.94, c.y + 16); g.stroke();
        g.restore();
      }, this.back);
    }
  }

  // Programmatic full 5-beat demo sequence (hover → Z-slash chain → 5-star nova → clean rated)
  simulateFiveStar() {
    const n = ++this.seq;
    this._val = 0; this._hov = 0; this.sync();
    this.hover(4);
    later(180, () => {
      if (n !== this.seq) return;
      this.rate(5, true, true);
    });
  }

  rate(val, withFx = true, fromDemo = false) {
    const n = fromDemo ? this.seq : ++this.seq;
    this._hov = 0;
    if (!withFx) { this._val = val; this.sync(); return; }

    const c = at(this.pill);
    // Beat 3: Z-SLASH CHAIN! Blazing hot-pink/white Z-shaped katana slash across stars + cel crystal splinters + シャキン!
    this.sy.x = 0.82; this.sy.to = 1;
    this.pop.x = 1.12; this.pop.to = 1;
    this.stars.forEach((_, idx) => { if (idx < val) { this.starSc[idx].x = 1.32; this.starSc[idx].to = 1; } });
    zSlash(c.x, c.y, c.w, c.h, { life: 0.20 });
    sfx('shakin', c.x + 2, c.y - 68, { size: 122, rot: -0.09, life: 0.20 });

    // Beat 4: STAMP + 5-STAR GAINAX CROSS-NOVA GLEAM!
    later(210, () => {
      if (n !== this.seq) return;
      this._val = val;
      this.sync();
      this.sy.x = 0.86; this.sy.to = 1;
      this.pop.x = 1.14; this.pop.to = 1;
      const tip = at(this.stars[Math.max(0, val - 1)]);
      if (val >= 5) {
        starNova(tip.x + 6, tip.y, { r: 84, life: 0.28 });
        puff(c.x - c.w * 0.44, c.y + 32, { size: 15, n: 4, vx: -26, vy: 10, life: 0.28 });
        puff(c.x - c.w * 0.42, c.y - 32, { size: 9,  n: 3, vx: -14, vy: -8, life: 0.26, layer: this.back });
        puff(c.x + c.w * 0.48, c.y - 34, { size: 14, n: 4, vx:  24, vy: -12, life: 0.28, layer: this.back });
        puff(c.x + c.w * 0.46, c.y + 32, { size: 9,  n: 3, vx:  18, vy:  8, life: 0.26 });
        shards(c.x, c.y + 24, { n: 4, speed: 125, size: 5.5, dir: Math.PI / 2, arc: 1.6, grav: 120, life: 0.28 });
        sfx('kiraan', c.x - 4, c.y - 72, { size: 132, rot: -0.08, life: 0.27 });
      } else {
        kira(tip.x + 12, tip.y - 16, { r: 24, life: 0.42 });
      }

      // Beat 5: CLEAN RATED! Settled crisp pill + twin delicate hot-pink sparkles at top-right!
      later(320, () => {
        if (n !== this.seq) return;
        const tr = at(this.pill, 1, 0);
        kira(tr.x - 4, tr.y - 14, { r: 14, life: 0.80 });
        later(55, () => kira(tr.x + 12, tr.y - 2, { r: 8.5, life: 0.65 }));
      });
    });

    this.emit('change', { value: val });
  }

  frame(dt) {
    const y = this.sy.step(dt), p = this.pop.step(dt);
    const still = Math.abs(y - 1) < 0.001 && Math.abs(this.sy.v) < 0.01 && Math.abs(p - 1) < 0.001;
    this.pill.style.transform = still ? '' : `scale(${((1 + (1 - y) * 0.2) * p).toFixed(3)}, ${(y * p).toFixed(3)})`;
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.starSc[i].step(dt);
      this.stars[i].style.transform = Math.abs(s - 1) < 0.002 ? '' : `scale(${s.toFixed(3)})`;
    }
  }
}
fx.define('sakuga-star-rating', SakugaStarRating);
}
window.SakugaFX.registerWords({"shakin":[520,225,"M186 202C182 196 177 184 174 175C171 166 169 158 168 158C167 157 159 165 155 169C152 173 150 173 140 168C132 164 131 164 131 161C130 156 130 155 133 155C136 155 153 145 162 138C163 137 161 132 156 118C152 109 153 107 160 105C171 102 174 105 176 117C177 121 178 125 179 126C179 128 181 127 189 122C195 119 200 116 201 116C203 115 204 114 205 112C207 107 208 107 216 111C230 118 230 118 212 144C207 150 203 155 203 155C203 155 202 155 201 155C199 156 188 167 188 169C190 173 194 191 195 194C196 199 196 200 194 198C191 196 191 199 193 211C193 217 191 214 186 202ZM73 208C70 208 67 206 64 204C62 203 57 200 55 199C47 197 45 194 47 191C48 190 49 188 49 185C50 182 50 181 52 181C60 180 63 178 74 163C83 151 110 116 122 102C126 98 135 87 142 78C155 63 163 54 156 63C154 65 153 67 153 67C153 69 155 67 161 61C174 45 202 18 193 29C191 32 177 52 176 54C175 55 176 55 177 54C179 51 180 53 177 55C176 56 176 57 177 57C179 55 178 58 171 69C167 75 162 82 161 84C160 87 157 92 153 97C150 102 145 110 141 116C137 123 129 136 122 146C105 172 99 183 94 195C88 208 85 210 73 208ZM316 199C314 197 313 195 313 196C313 197 312 196 310 194C309 192 308 190 307 190C306 190 300 179 296 166C293 159 289 147 286 140L281 126L278 128C276 129 270 133 264 138C251 147 249 148 245 147C243 147 240 147 238 146C229 146 226 144 225 138C225 134 225 134 230 130C233 129 238 125 241 123C244 121 252 116 260 112C267 108 273 104 273 104C273 103 268 86 267 85C267 85 265 86 263 88C258 92 246 98 243 98C239 98 228 94 225 91C224 89 222 88 221 88C220 88 220 87 220 86C221 85 221 84 220 83C218 81 220 80 241 69C251 64 260 60 260 60C260 58 252 37 249 32C246 26 245 24 248 22C249 21 248 16 246 16C243 16 246 13 249 12C256 11 257 11 262 14C264 15 268 16 269 17C276 18 284 34 284 46C284 50 284 50 296 45C311 40 328 40 328 45C328 46 328 47 327 47C326 47 326 48 326 49C327 51 318 57 300 66C295 69 290 71 290 71C290 72 292 83 294 89L295 93L306 87C312 84 317 82 317 82C319 82 318 84 314 86C312 87 310 89 310 89C311 89 321 85 324 83C327 82 344 76 346 76C348 76 347 77 344 80C342 81 339 83 337 85C336 86 333 88 331 90C328 92 327 93 328 93C330 93 330 94 328 96C326 98 309 109 304 111C302 112 301 114 303 120C304 122 307 130 309 137C311 144 313 155 315 160C320 176 320 181 315 168C311 160 311 162 315 172C316 177 317 182 318 186C318 190 318 196 318 199C319 205 318 205 316 199ZM443 193C442 192 440 192 440 193C438 193 436 192 431 189C430 189 430 182 431 182C432 182 432 182 431 181C431 180 431 179 432 178C433 176 434 173 435 170C438 164 440 161 442 161C444 161 445 160 446 160C451 154 459 162 458 172C456 187 450 196 443 193ZM373 183C372 183 369 181 365 178C362 176 359 174 358 173C354 172 352 168 352 164C352 160 354 151 355 150C355 150 356 149 356 148C357 145 359 146 360 150C362 154 361 155 378 135C384 128 392 119 395 116C410 99 425 81 430 73C432 71 432 70 433 71C433 72 435 70 437 66C439 63 441 61 442 61C442 62 445 58 449 53C458 39 459 39 452 54C449 59 447 64 448 64C448 65 446 68 443 73C440 78 438 81 438 82C439 82 441 79 443 75C451 62 451 65 444 78C441 83 439 88 439 88C439 89 435 97 429 106C424 115 418 126 415 130C410 139 404 149 396 160C392 165 388 171 386 175C383 183 379 186 373 183ZM194 148C197 141 199 135 199 134C198 134 195 136 190 139L182 145L184 152C187 168 187 168 194 148ZM451 145C451 140 452 135 452 133C453 129 452 129 451 134C450 136 449 137 448 137C446 135 458 84 474 35C476 30 477 24 477 23C477 20 480 17 484 17C487 16 490 15 491 15C492 14 494 14 495 15C496 15 498 16 501 16C510 18 510 23 501 44C495 60 486 83 479 103C473 118 462 141 461 141C460 140 460 140 460 139C460 136 458 139 455 146C453 151 451 154 450 154C450 154 450 150 451 145ZM44 135C40 135 28 130 27 128C26 127 25 126 26 124C27 123 27 121 27 120C28 116 85 85 89 86C90 87 93 86 96 85C104 82 106 82 106 83C106 84 106 85 107 86C110 88 106 93 82 111C73 118 63 125 61 128C53 135 51 136 44 135ZM30 96C29 95 27 94 25 93C24 92 22 91 20 91C15 89 10 80 14 77C15 76 15 74 15 73C15 72 17 71 21 70C24 69 28 68 30 67C34 65 41 62 59 55C70 50 89 45 91 45C91 46 94 45 96 45C101 43 114 42 114 43C114 43 110 46 105 49C100 51 96 54 96 55C96 55 93 57 90 59C82 64 81 65 86 63C93 61 91 62 78 71C70 75 59 83 51 87C38 96 34 98 30 96ZM400 88C399 88 396 87 391 87C390 86 389 86 388 86C387 84 386 85 387 86C390 90 381 87 361 78C347 72 345 70 344 66C343 62 343 61 347 61L349 61L347 59C344 55 345 51 349 52C352 52 352 52 351 51C349 49 348 47 350 47C351 47 352 46 353 46C356 42 361 44 373 55C390 70 392 73 393 75C393 77 394 80 397 83C399 85 401 88 401 88C401 89 401 89 400 88Z"],"kiraan":[520,242,"M127 224C125 221 123 218 123 218C123 219 121 216 119 212C117 207 116 205 116 207C115 209 95 163 90 145C89 144 88 143 88 143C86 143 68 156 62 161C55 167 50 169 38 170C30 170 30 170 30 168C30 166 29 166 25 166C21 166 21 165 21 164C21 158 22 157 29 152C52 136 60 132 68 126C74 123 79 120 80 120C81 119 75 101 74 99C73 99 70 101 66 103C42 118 40 119 32 115C29 114 24 112 20 110C12 107 9 105 13 104C14 104 15 103 15 102C16 101 18 100 21 99C23 98 29 95 33 92C37 89 46 85 53 81C60 78 66 75 66 74C66 73 64 66 61 58C55 41 51 27 51 24C51 22 55 20 57 22C59 22 64 25 69 27C74 29 79 32 81 33C84 35 88 44 88 49C88 52 88 54 89 55C90 55 90 56 90 58C90 63 91 63 96 61C103 58 120 51 121 51C122 52 121 53 118 54C112 57 114 57 122 54C126 52 130 51 132 51C133 50 135 50 136 50C138 49 141 48 143 48C148 46 152 46 152 47C150 49 125 65 115 71C101 78 102 79 116 72C122 69 128 66 129 66L132 65L129 67C127 68 120 73 111 77C103 82 97 86 97 86C98 87 98 90 99 93C100 96 101 100 101 103L102 107L113 101C133 89 149 82 135 91C132 93 129 95 129 96C129 96 136 93 142 89C144 89 147 88 150 87L156 87L153 89L150 91L153 90C157 89 133 112 120 121L109 128L112 139C114 145 118 158 121 169C128 191 128 195 122 180C118 171 115 165 117 171C118 175 130 218 132 228C134 233 131 231 127 224ZM176 207C179 202 188 182 187 182C186 181 192 167 200 148C208 131 219 104 219 102C219 100 189 117 180 124C176 128 175 128 170 128C159 127 150 120 150 114C151 110 154 106 157 106C157 106 168 101 181 95C194 88 211 81 219 78C231 72 233 71 235 68C238 63 241 63 249 68C261 76 262 81 253 92C249 97 242 110 235 123C217 158 211 169 209 168C209 167 209 166 210 165C212 164 212 163 212 162C211 162 212 161 213 160C214 159 214 158 213 158C212 158 199 180 199 182C199 182 198 183 198 183C197 183 196 184 196 185C196 186 195 187 195 186C195 186 193 188 192 190C190 195 188 197 189 193C190 190 188 193 184 200C178 209 177 210 176 210C175 210 176 209 176 207ZM261 200C261 200 262 194 263 189C266 177 269 159 269 145C270 140 270 134 271 133L271 130L266 132C259 136 252 135 245 128C240 123 241 121 249 118C272 110 288 105 293 104C297 103 300 102 300 101C303 96 317 102 320 110C321 113 321 113 310 124C304 130 297 136 294 138C292 140 289 141 289 142C289 142 288 145 287 149C285 160 280 176 278 178C277 179 275 181 275 182C274 183 274 184 273 184C273 183 270 186 268 190C264 199 261 202 261 200ZM408 197C407 196 405 194 403 193C402 192 401 192 400 192C399 193 399 192 398 191C397 189 396 188 395 188C392 190 392 187 399 174C407 159 406 159 414 163C417 164 422 170 422 172C422 173 421 177 420 181C415 199 413 201 408 197ZM438 196C437 195 436 194 435 193C434 192 433 191 433 191C432 191 430 190 429 189L427 186L432 177C434 171 436 166 437 165C439 164 440 164 440 166C439 166 439 167 440 167C440 167 441 166 441 165C442 164 442 164 443 165C444 165 445 166 446 166C447 166 450 167 452 169C457 172 457 174 452 187C447 197 444 199 438 196ZM327 180C317 169 316 167 320 156C324 145 328 142 328 150C328 152 328 154 329 154C331 154 350 134 387 91C397 80 397 80 396 83C396 84 398 82 400 80C403 77 407 71 410 68C414 64 419 59 421 56C429 47 428 49 419 64C414 71 409 79 408 82C406 84 404 88 403 90C401 93 402 92 407 86C415 78 415 80 403 98C399 103 391 116 385 126C380 136 371 149 366 156C361 163 355 172 353 177C351 183 349 184 346 186C339 190 336 189 327 180ZM452 153C452 151 452 151 451 152C447 155 448 152 458 122C461 113 464 104 464 104C463 104 463 105 462 106C460 111 458 117 456 122C454 125 453 129 453 129C453 130 453 131 452 132C449 133 460 100 473 70C477 61 481 50 482 47C484 41 487 38 491 40C491 40 493 39 494 39C496 37 498 37 499 41C500 43 500 43 502 42C504 41 506 42 508 46C510 51 511 50 474 130C469 140 465 146 464 146C464 145 467 136 470 131C471 127 472 125 472 124C471 124 471 125 470 127C469 129 467 134 465 137C463 141 460 146 458 148C456 150 454 153 454 154C453 157 451 156 452 153ZM418 149C418 147 418 144 418 143C418 139 425 113 428 104C430 99 431 94 431 94C430 94 427 103 424 112C423 115 421 120 420 122C419 124 418 126 418 127C416 131 417 124 419 118C427 88 433 71 437 57C441 49 444 37 446 33C450 18 452 14 456 17C457 18 457 18 459 16C463 10 463 10 465 13C466 14 467 17 467 18C467 21 467 21 470 20C473 20 474 20 476 22C478 27 477 31 462 66C459 72 456 81 454 86C449 99 439 122 436 125C435 127 434 129 434 129C434 130 432 132 430 134C428 136 425 141 423 144C420 153 418 155 418 149ZM291 125C293 122 294 119 294 118C293 118 289 120 283 123L274 128L279 130C281 131 284 132 284 133C286 134 287 133 291 125ZM358 96C355 94 352 92 351 92C350 91 350 91 350 92C352 94 350 93 347 91L345 88L346 91C348 94 346 93 332 84C316 73 311 67 315 64C316 64 316 61 316 58C316 54 316 53 318 53C319 53 320 52 319 51C319 49 319 49 322 49C323 50 326 50 327 50C331 51 336 54 340 59C342 61 346 67 350 70C356 77 357 80 354 79C354 78 354 80 356 83C358 85 359 87 359 88C358 88 360 90 362 92C367 100 366 100 358 96ZM170 79C166 78 161 75 160 73C159 71 161 64 164 62C168 60 193 50 205 46C215 42 247 36 248 37C248 38 237 45 233 47C230 48 229 51 232 50C241 47 221 59 198 70C179 80 177 81 170 79Z"]});
component(window.SakugaFX);
})();
