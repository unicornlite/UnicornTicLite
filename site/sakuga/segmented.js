// Sakuga VFX segmented asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Flash-Step Segmented Bar: aerodynamic bullet launch + twin heel puffs (シュンッ!)
// → 3-step flat lavender cel Shunpo afterimages + bold pink shark-fin speed wedges & razor navy needles
// → dramatic anime heel-dig skid-brake tilt + curling spiral brake dust wave + 3D perspective mini-cubes (キュッ!) → pink sparkle lock
(() => {
function component(fx) {
const { Spring, clamp, later, at, esc, afterimageDash, brakeDust, yutaponCubes, puff, kira, sfx } = fx;

class SakugaSegmented extends fx.Base {
  static delegates = true;
  static observedAttributes = ['value'];
  static css = `
    :host { display: inline-block; }
    .bar { position: relative; display: inline-flex; align-items: center; gap: 4px; padding: 5px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 999px; background: var(--sk-card); box-shadow: 5px 6px 0 var(--sk-soft); user-select: none; -webkit-user-select: none; }
    .ghost { position: absolute; z-index: 1; top: 5px; left: 5px; height: calc(100% - 10px); border-radius: 999px; pointer-events: none; opacity: 0; will-change: transform; }
    .ghost.g0 { background: #e3e0ff; }
    .ghost.g1 { background: #c5c0ff; }
    .ghost.g2 { background: #9892f7; }
    .thumb { position: absolute; z-index: 2; top: 5px; left: 5px; height: calc(100% - 10px); pointer-events: none; will-change: transform; transform-origin: 50% 85%; transition: opacity .03s; }
    .thumb.vanish { opacity: 0; }
    .thumb svg { display: block; width: 100%; height: 100%; overflow: visible; }
    .thumb path { fill: var(--sk-ink); }
    button { position: relative; z-index: 3; border: 0; background: transparent; padding: 8px 15px; border-radius: 999px; font: 800 13.5px/1 -apple-system, "Segoe UI", system-ui, sans-serif; color: var(--sk-ink); cursor: pointer; touch-action: manipulation; transition: color .08s; white-space: nowrap; }
    button[aria-pressed="true"] { color: var(--sk-card); }
    .bar.dashing button[aria-pressed="true"] { color: var(--sk-ink); }
  `;

  get items() {
    const raw = this.getAttribute('options') || 'All,FX,Genga,UI';
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }

  render() {
    const opts = this.items;
    return `<div class="bar" part="bar" role="tablist">
      <div class="ghost g0" aria-hidden="true"></div>
      <div class="ghost g1" aria-hidden="true"></div>
      <div class="ghost g2" aria-hidden="true"></div>
      <div class="thumb" part="thumb" aria-hidden="true">
        <svg viewBox="0 0 100 32" preserveAspectRatio="none"><path class="thumb-p" d=""/></svg>
      </div>
      ${opts.map((label, i) => `<button type="button" role="tab" data-i="${i}" aria-pressed="${i === 0}">${esc(label)}</button>`).join('')}
    </div>`;
  }

  setup() {
    this.bar = this.$('.bar');
    this.thumb = this.$('.thumb');
    this.thumbSvg = this.$('.thumb svg');
    this.thumbP = this.$('.thumb-p');
    this.ghosts = this.$$('.ghost');
    this.btns = this.$$('button');
    this.back = this.backLayer();

    this.idx = 0;
    this.seq = 0;
    this.dash = null;
    this.bulletMode = 0; // 0 = pill, +1 = bullet right, -1 = bullet left
    this.tx = new Spring(0, 360, 18);
    this.tw = new Spring(52, 360, 18);
    this.ty = new Spring(0, 380, 14);
    this.sx = new Spring(1, 460, 14);
    this.sy = new Spring(1, 460, 14);
    this.rot = new Spring(0, 320, 12); // dramatic anime heel-dig skid-brake tilt!

    this.btns.forEach((b, i) => b.addEventListener('click', () => this.select(i)));

    requestAnimationFrame(() => this.snapThumb(0));
    this.snapThumb(0);
  }

  metrics(i) {
    const b = this.btns[i];
    if (!b) return { x: 0, w: 52 };
    return { x: b.offsetLeft - 5, w: b.offsetWidth || 52 };
  }

  // Draw crisp rounded pill OR aerodynamic pointed bullet torpedo facing dir (+1 right, -1 left)!
  drawThumbShape(w, mode) {
    const h = 32, r = 16;
    this.thumbSvg.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h}`);
    if (!mode) {
      const rr = Math.min(r, w * 0.5);
      this.thumbP.setAttribute('d',
        `M${rr} 0 L${(w - rr).toFixed(1)} 0 A${rr} ${rr} 0 0 1 ${(w - rr).toFixed(1)} ${h} ` +
        `L${rr} ${h} A${rr} ${rr} 0 0 1 ${rr} 0 Z`);
    } else if (mode > 0) {
      // Pointed aerodynamic bullet nose pointing RIGHT (matching concept-i Frame 2!)
      const nose = Math.min(w * 0.44, 38), bodyEnd = w - nose;
      this.thumbP.setAttribute('d',
        `M${r} 1 L${bodyEnd.toFixed(1)} 1 ` +
        `Q${(w - nose * 0.28).toFixed(1)} 2 ${w.toFixed(1)} ${(h * 0.5).toFixed(1)} ` +
        `Q${(w - nose * 0.28).toFixed(1)} ${(h - 2).toFixed(1)} ${bodyEnd.toFixed(1)} ${(h - 1).toFixed(1)} ` +
        `L${r} ${(h - 1).toFixed(1)} A${r - 1} ${r - 1} 0 0 1 ${r} 1 Z`);
    } else {
      // Pointed aerodynamic bullet nose pointing LEFT
      const nose = Math.min(w * 0.44, 38);
      this.thumbP.setAttribute('d',
        `M${(w - r).toFixed(1)} 1 L${nose.toFixed(1)} 1 ` +
        `Q${(nose * 0.28).toFixed(1)} 2 0 ${(h * 0.5).toFixed(1)} ` +
        `Q${(nose * 0.28).toFixed(1)} ${(h - 2).toFixed(1)} ${nose.toFixed(1)} ${(h - 1).toFixed(1)} ` +
        `L${(w - r).toFixed(1)} ${(h - 1).toFixed(1)} A${r - 1} ${r - 1} 0 0 0 ${(w - r).toFixed(1)} 1 Z`);
    }
  }

  snapThumb(i) {
    const m = this.metrics(i);
    this.tx.x = this.tx.to = m.x;
    this.tw.x = this.tw.to = m.w;
    this.thumb.style.width = `${m.w}px`;
    this.thumb.style.transform = `translateX(${m.x}px)`;
    this.drawThumbShape(m.w, 0);
  }

  select(i) {
    if (i < 0 || i >= this.btns.length || i === this.idx) return;
    const prev = this.idx;
    const n = ++this.seq;
    this.idx = i;
    const dir = i > prev ? 1 : -1;
    const fromRect = at(this.btns[prev]);
    const toRect = at(this.btns[i]);
    const mFrom = this.metrics(prev);
    const mTo = this.metrics(i);
    this.btns.forEach((b, q) => b.setAttribute('aria-pressed', String(q === i)));

    // Beat 2: AERODYNAMIC BULLET LAUNCH! Pointed torpedo silhouette + twin crisp heel dust puffs + シュンッ!
    this.bulletMode = dir;
    this.bar.classList.add('dashing');
    this.thumb.classList.remove('vanish');
    this.tx.x = mFrom.x; this.tx.to = mFrom.x + dir * 24;
    this.tw.x = mFrom.w * 1.58; this.tw.to = mFrom.w * 1.65;
    this.sx.x = 1.06; this.sx.to = 1;
    this.sy.x = 0.78; this.sy.to = 0.84;
    this.rot.x = 0; this.rot.to = 0;
    this.ty.x = 0; this.ty.to = 0;
    const heelX = fromRect.x - dir * (fromRect.w * 0.48);
    puff(heelX, fromRect.y - 14, { size: 9.0, n: 3, vx: -dir * 38, vy: -14, life: 0.11 });
    puff(heelX, fromRect.y + 14, { size: 9.0, n: 3, vx: -dir * 38, vy:  14, life: 0.11 });
    sfx('shun', fromRect.x + dir * 20, fromRect.y - 54, { size: 108, rot: -0.10 * dir, life: 0.095 });

    // Beat 3: SHUNPO FLASH-STEP! Hide dark thumb briefly so 3 bold overlapping flat-lavender capsules + wide pink shark-fin wedges & stacked navy speed needles shine cleanly!
    later(72, () => {
      if (n !== this.seq) return;
      this.thumb.classList.add('vanish');
      this.bulletMode = 0;
      this.tx.x = mTo.x; this.tx.to = mTo.x;
      this.tw.x = mTo.w; this.tw.to = mTo.w;
      this.dash = { t: 0, dur: 0.11, x0: mFrom.x, x1: mTo.x, w0: Math.max(mFrom.w, 56), w1: Math.max(mTo.w, 64) };
      afterimageDash(fromRect.x, toRect.x, fromRect.y, { w: Math.max(mFrom.w, mTo.w), h: 36, r: 18, steps: 0, life: 0.105 });
    });

    // Beat 4: SKID BRAKE! Dark pill snaps back leaning dramatically back into a heel-dig brake (46° tilt rising slightly over the track) + giant curling spiral brake dust wave + 3 crisp 3D cubes + キュッ!
    later(172, () => {
      if (n !== this.seq) return;
      this.thumb.classList.remove('vanish');
      this.bar.classList.remove('dashing');
      this.dash = null;
      this.ghosts.forEach((el) => { el.style.opacity = '0'; });
      this.thumb.style.transformOrigin = dir > 0 ? '85% 92%' : '15% 92%';
      this.rot.x = dir * 48; this.rot.to = 0;
      this.ty.x = -12; this.ty.to = 0;
      this.sx.x = 0.88; this.sx.to = 1;
      this.sy.x = 1.12; this.sy.to = 1;

      const heelBrakeX = toRect.x - dir * (toRect.w * 0.42);
      const toeX = toRect.x + dir * (toRect.w * 0.48);
      brakeDust(heelBrakeX, toRect.y + 7, { dir, scale: 1.24, life: 0.22 });
      yutaponCubes(toeX + dir * 12, toRect.y, { n: 3, speed: 155, size: 9.8, life: 0.22, grav: 210, spread: 24, dir: dir > 0 ? -0.25 : Math.PI + 0.25, arc: 1.25, focal: 155 });
      sfx('kyu', toRect.x + dir * 8, toRect.y - 60, { size: 106, rot: 0.08 * dir, life: 0.21 });
    });

    // Beat 5: LOCKED! Clean crisp pill + twin hot-pink sparkles on the shoulder!
    later(375, () => {
      if (n !== this.seq) return;
      kira(toRect.x + toRect.w * 0.38, toRect.y - 16, { r: 16, life: 0.76 });
      later(55, () => kira(toRect.x + toRect.w * 0.54, toRect.y - 28, { r: 9.5, life: 0.62 }));
    });

    this.emit('change', { index: i, value: this.items[i] });
  }

  frame(dt) {
    const x = this.tx.step(dt), w = Math.max(28, this.tw.step(dt)), y = this.ty.step(dt);
    const sx = this.sx.step(dt), sy = this.sy.step(dt), rot = this.rot.step(dt);
    this.thumb.style.width = `${w.toFixed(1)}px`;
    this.drawThumbShape(w, this.bulletMode);
    const still = Math.abs(y) < 0.2 && Math.abs(rot) < 0.15 && Math.abs(sx - 1) < 0.002 && Math.abs(sy - 1) < 0.002;
    this.thumb.style.transform = still
      ? `translateX(${x.toFixed(1)}px)`
      : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

    if (this.dash) {
      this.dash.t += dt;
      const k = clamp(this.dash.t / this.dash.dur);
      const shrink = 1 - Math.max(0, (k - 0.72) / 0.28) ** 2;
      this.ghosts.forEach((el, i) => {
        const u = i / 2; // 0.0, 0.5, 1.0 — 3 bold overlapping stepped lavender capsules spanning full travel!
        const alive = shrink > 0.08;
        el.style.opacity = alive ? '1' : '0';
        if (!alive) return;
        const gx = this.dash.x0 + (this.dash.x1 - this.dash.x0) * u;
        const gw = (this.dash.w0 + (this.dash.w1 - this.dash.w0) * u) * 1.18;
        el.style.width = `${gw.toFixed(1)}px`;
        el.style.transform = `translateX(${gx.toFixed(1)}px) scaleY(${shrink.toFixed(3)})`;
      });
      if (k >= 1) { this.dash = null; this.ghosts.forEach((el) => { el.style.opacity = '0'; }); }
    }
  }
}
fx.define('sakuga-segmented', SakugaSegmented);
}
window.SakugaFX.registerWords({"shun":[520,223,"M43 217C41 217 38 215 35 213C32 211 30 209 29 209C28 209 25 206 22 203L16 198L17 192C17 186 20 181 23 183C27 186 30 184 45 171C53 164 63 155 68 152C79 142 93 130 104 120C109 115 113 111 114 111C114 111 121 106 127 98C134 91 140 87 139 88C138 90 146 81 160 66C163 63 166 61 166 61C167 61 175 53 185 43C195 33 203 25 203 25C204 25 199 33 192 42C182 56 176 63 162 79C159 83 159 83 161 82C163 81 169 74 174 68C180 61 186 56 186 56C188 56 179 67 171 78C160 90 160 91 170 80C181 69 183 68 176 78C143 119 114 155 102 166C87 182 69 203 67 207C63 216 53 220 43 217ZM370 200C371 198 375 190 380 182C389 167 404 140 409 129C412 125 412 123 411 122C410 119 410 119 413 118C419 114 424 116 432 125C437 132 437 133 430 142C426 146 420 155 415 161C406 172 387 192 384 192C383 192 383 191 385 190C386 188 387 187 387 187C387 186 383 190 378 195C369 204 367 205 370 200ZM446 199C436 194 435 191 438 180C441 168 445 162 450 163C451 163 453 162 454 162C454 161 456 162 459 164C466 169 467 173 465 177C464 179 462 183 462 187C459 199 453 203 446 199ZM135 198C117 188 121 183 167 167C174 165 180 163 180 162C181 162 187 135 187 134C187 134 182 137 176 142C164 150 161 151 152 146C145 142 143 137 147 133C150 131 176 117 186 113C189 112 194 110 195 108C198 105 202 106 210 112C218 118 219 120 214 125C211 129 197 156 198 157C199 157 202 156 206 155C215 152 226 150 230 150C232 150 231 151 227 152C214 156 215 157 230 154C249 151 253 152 241 156C238 157 236 158 237 158C238 158 237 159 235 160C232 160 230 161 230 162C230 162 223 165 215 168C191 177 185 179 173 185C166 188 157 193 154 195C146 201 142 201 135 198ZM268 195C264 193 257 185 250 177C246 171 249 163 255 163C259 163 262 161 276 148C283 141 297 128 307 119C317 110 333 96 341 87C350 79 358 71 359 71C360 70 364 65 369 60C374 55 380 48 384 44C388 40 398 29 406 20C429-5 427 0 399 38C378 65 378 65 391 52C403 39 405 39 397 49C388 60 387 63 392 58C400 50 398 54 389 66C385 72 375 84 368 94C342 127 331 142 315 160C307 169 298 180 295 184C287 197 280 200 268 195ZM371 161C369 161 368 160 367 160C362 160 354 142 354 130C354 124 356 123 365 126C373 130 374 132 374 148C375 162 374 164 371 161ZM453 147C454 144 454 143 453 144C451 147 451 144 452 140C453 137 453 134 453 132C453 120 478 30 484 18C488 11 498 7 499 12C500 13 503 15 506 17C517 23 517 26 506 50C503 57 498 69 496 77C493 84 490 92 489 94C488 96 485 103 482 109C477 124 468 143 467 144C465 147 465 141 468 133C468 132 467 135 465 139C461 147 460 148 461 143C461 141 460 142 458 146C454 153 453 154 453 147ZM384 147C382 145 381 141 378 130C377 123 377 116 378 115C379 114 391 118 393 120C396 123 397 137 395 144C393 151 389 152 384 147ZM49 110C19 109 14 108 12 102C11 100 10 99 9 99C6 99 5 96 6 93C7 91 8 89 8 88C8 86 16 78 20 76C25 74 27 75 35 78C40 81 47 83 56 85C72 88 75 89 84 96L91 101L88 101C83 101 83 102 88 105C93 108 93 108 84 108C79 108 76 108 76 109C77 110 76 111 49 110ZM248 72C243 71 240 67 241 65C241 63 240 62 239 61C234 59 234 56 241 47C244 42 247 39 250 37C255 35 264 34 267 36C269 37 271 38 273 38C279 40 298 46 306 49C315 53 319 57 313 56C308 55 310 57 318 60C327 62 329 64 322 64L318 63L321 64C326 67 325 67 316 67C307 66 303 67 305 68C308 70 309 70 258 73C254 73 249 73 248 72ZM90 70C87 70 84 69 83 69C82 70 78 69 75 68C72 67 65 65 60 64C50 63 20 54 15 52C12 50 9 47 11 47C12 47 12 47 12 46C11 46 11 45 12 44C13 44 12 43 11 42C7 39 7 39 13 31C20 20 28 16 33 22C35 23 41 27 50 30C75 41 94 55 90 60C90 61 91 62 92 63C94 66 97 71 97 71C97 72 94 72 90 70Z"],"kyu":[520,292,"M157 283C155 281 153 277 152 275C148 268 146 266 147 269C147 270 147 271 146 271C144 271 126 227 116 197C113 187 111 179 111 179C110 178 82 199 75 204C71 208 66 212 64 213C58 216 55 216 35 212C27 210 20 206 20 203C21 203 20 202 19 201C17 201 18 196 20 195C22 194 22 194 21 192C20 190 20 188 23 188C24 188 25 188 25 187C26 187 27 186 29 186C30 185 35 183 39 180C45 176 74 160 94 149C101 145 101 147 96 131C91 117 93 117 80 124C74 128 67 132 64 135C58 140 53 142 48 143C36 146 5 130 5 121C5 115 8 112 13 112C17 111 27 107 46 97C52 95 62 90 68 87C75 84 81 82 81 82C81 81 62 27 60 23C59 20 59 19 60 18C61 17 61 15 60 15C60 14 61 14 61 13C62 13 63 12 63 10C63 4 66 4 81 8C101 12 102 13 107 18L112 23L112 32C112 40 116 63 118 65C118 66 123 64 128 62C145 55 161 50 162 50C163 51 167 50 170 50C182 48 202 48 195 50C191 52 193 53 197 52C200 51 202 52 203 53C204 54 193 60 173 68C164 73 166 74 176 70C187 66 187 68 176 73C172 75 166 78 162 80C158 82 149 87 142 90C123 99 124 97 129 113C131 120 133 127 133 127C134 128 139 126 154 119C167 112 186 104 187 104C189 104 186 106 176 112C162 119 157 122 157 123C158 123 162 121 168 118C180 112 198 104 200 104C201 104 207 102 213 99C220 96 226 94 227 94L229 94L227 97C226 98 221 102 217 104C213 107 207 112 204 115C201 118 196 122 194 123C191 125 189 127 189 127C189 128 177 136 162 145C144 156 141 158 141 159C141 160 142 164 143 168C148 185 158 225 158 227C158 228 156 225 154 219C151 209 149 205 149 208C149 208 151 216 154 225C157 237 164 267 164 270C164 273 162 270 160 264C157 255 156 256 158 265C160 274 161 287 160 287C159 287 158 285 157 283ZM433 258C428 255 421 248 421 246C421 236 430 214 434 213C436 212 437 212 438 211C440 211 440 211 440 213C439 214 439 214 441 213C443 211 445 211 447 212C458 220 460 224 457 230C456 232 454 237 453 242C451 257 443 264 433 258ZM198 251C189 246 186 243 186 236C187 231 187 230 193 230C195 230 201 228 206 226C214 222 233 215 242 213C246 212 246 212 246 208C247 205 248 198 249 190C250 183 251 177 250 177C250 177 233 187 226 192C221 195 212 193 203 186C195 180 195 167 204 167C207 167 212 165 221 160C228 157 239 152 245 149C251 147 256 144 258 142C262 138 267 139 279 147C289 155 292 161 286 167C285 169 283 172 282 173C279 177 270 204 270 205C271 205 274 205 279 204C292 201 317 200 312 203C309 205 311 206 315 206C326 206 327 209 317 211C309 213 307 214 307 215C307 216 306 216 306 216C305 216 299 218 292 220C286 222 275 225 269 227C257 231 228 245 222 249C214 256 208 256 198 251ZM341 246C363 210 393 155 393 152C393 151 392 150 391 149C389 147 391 145 395 142C401 139 407 142 417 152C426 162 426 164 417 174C414 178 409 183 406 187C394 205 379 221 364 234C357 240 356 240 361 233L364 228L360 232C358 234 353 239 349 243C341 251 337 253 341 246ZM442 199C441 198 441 195 441 192C442 187 442 185 440 189C439 191 439 190 440 185C440 181 440 176 441 173C441 170 442 161 444 154C446 147 448 137 449 132C449 128 452 116 455 105C458 94 461 81 463 76C466 59 475 31 478 27C480 25 490 18 492 18C492 18 494 20 496 22C498 24 502 27 505 28C512 32 515 36 515 42C515 45 510 60 508 62C506 65 498 87 492 104C489 114 485 124 484 127C482 130 480 136 478 141C468 166 466 172 462 180C459 188 456 191 456 188C456 187 459 177 459 175C460 174 460 173 459 173C459 173 457 177 455 182C452 190 449 193 451 187C452 182 450 184 446 192C443 199 443 201 442 199ZM342 198C341 197 340 196 339 197C333 199 323 180 320 162C318 149 322 147 334 154C344 158 346 163 346 184C347 199 346 200 342 198ZM359 181C355 176 352 168 350 153C348 138 348 137 355 139C364 141 370 145 372 149C374 153 373 173 371 180C369 185 364 185 359 181Z"]});
component(window.SakugaFX);
})();
