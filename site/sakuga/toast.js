// Sakuga VFX toast asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Toast: a notification that streaks in from the left as a smear with speed lines behind it, lands in a cloud of dust with ズザッ
// in dotted letters, wobbles, and after a while leaves by shrinking.
//
// One file, no dependencies. Load it with a script tag, put <sakuga-toast></sakuga-toast> where the toast should appear, and call
// el.show('Saved successfully!'). It is a role="status" region, so the message is read out. The host keeps its place on the page while
// the toast is hidden; position it yourself (for example position: fixed; bottom: 24px; left: 24px).
(() => {
function component(fx) {
const { Spring, rnd, at, esc, lines, puff, shards, ticks, sfx, wob, dotted } = fx;

class SakugaToast extends fx.Base {
  static css = `
    :host { width: 236px; height: 56px; }
    .toast { position: absolute; left: 0; bottom: 0; display: flex; align-items: center; gap: 10px; width: 236px; padding: 12px 14px; border: var(--sk-bw) solid var(--sk-ink); border-radius: var(--sk-r); background: var(--sk-card); box-shadow: var(--sk-sh); font-weight: 700; font-size: 15px; white-space: nowrap; visibility: hidden; will-change: transform; }
    .toast.on { visibility: visible; }
    .ic { display: grid; place-items: center; flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--sk-pri); border: 2.4px solid var(--sk-ink); }
    .ic svg { width: 15px; height: 15px; fill: none; stroke: var(--sk-on-pri); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
    .msg { overflow: hidden; text-overflow: ellipsis; }
    .x { margin-left: auto; flex: none; width: 26px; height: 26px; padding: 0; border: 0; border-radius: 50%; background: none; font-weight: 900; font-size: 15px; cursor: pointer; }`;
  get open() { return this.state > 0 && this.state < 3; }
  render() { return `<div class="toast" part="toast"><span class="ic" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M3.5 10.5l4.5 4.5 8.5-10"/></svg></span><span class="msg" role="status"></span><button class="x" type="button" part="close" aria-label="Dismiss">✕</button></div>`; }
  setup() {
    this.toast = this.$('.toast'); this.msg = this.$('.msg'); this.sx = new Spring(-280, 280, 18); this.ss = new Spring(1, 420, 26); this.state = 0; this.at0 = 0; this.t = 0;
    this.$('.x').addEventListener('click', () => this.hide());
  }
  // show a message. It stays for the duration attribute (2.6 seconds by default), or until hide().
  show(text) {
    if (!this.toast) return; this.msg.textContent = text ?? this.getAttribute('message') ?? 'Saved successfully!';
    this.toast.classList.add('on'); this.sx.x = -280; this.sx.v = 1000; this.sx.to = 0; this.ss.x = 1; this.ss.to = 1; this.ss.k = 420; this.state = 1;
    if (fx.calm) { this.sx.x = 0; this.sx.v = 0; }
  }
  hide() { if (!this.open) return; this.state = 3; this.ss.to = 0; this.ss.k = 500; const c = at(this.toast); puff(c.x, c.y, { size: 9, n: 4, life: 0.5 }); }
  frame(dt) {
    this.t += dt; if (!this.state) return; const x = this.sx.step(dt), sc = this.ss.step(dt), st = 1 + Math.min(1.5, Math.abs(this.sx.v) * 0.0017);
    this.toast.style.transform = `translateX(${x}px) scale(${st * sc}, ${sc / Math.sqrt(st)})`;
    if (this.state === 1) { const c = at(this.toast); if (Math.random() < 0.8) lines(c.x - c.w / 2 - 6, c.y + rnd(-14, 14), { n: 1, dir: Math.PI, len: 80, spread: 2, life: 0.22 });
      if (x > -10) { this.state = 2; this.at0 = this.t;   // it lands
        lines(c.x - c.w / 2 - 4, c.y, { n: 9, dir: Math.PI, len: 70, spread: 18, life: 0.4 }); for (const u of [-0.5, -0.36, -0.2]) puff(c.x + c.w * u, c.y + c.h / 2 + 4, { size: rnd(8, 12), n: 4, vx: -rnd(10, 30), vy: -8, life: rnd(0.7, 1) });
          puff(c.x + c.w / 2 + 8, c.y + 10, { size: 7, n: 3, vx: 20, life: 0.6 }); shards(c.x - c.w / 2, c.y + 12, { n: 4, size: 4, dir: Math.PI + 0.5, arc: 1.6 }); ticks(c.x + 30, c.y + c.h / 2 + 12, { dir: 0.5, n: 2, r: 4, len: 16 });
          sfx('zuza', c.x - 34, c.y - 58, { size: 124, rot: -0.1, ...dotted() }); wob(c.x + c.w / 2 + 6, c.y, { dir: 1 }); } }
    else if (this.state === 2 && this.t - this.at0 > (+this.getAttribute('duration') || 2.6)) this.hide();
    else if (this.state === 3 && (sc < 0.03 || fx.calm)) { this.state = 0; this.toast.classList.remove('on'); this.toast.style.transform = ''; }
  }
}
fx.define('sakuga-toast', SakugaToast);
}
window.SakugaFX.registerWords({"zuza":[520,287,"M3 282C6 279 27 251 63 203C78 183 99 155 109 141C119 128 128 115 129 113C130 111 131 110 131 110C130 108 61 142 35 157C28 161 22 164 22 164C22 163 23 161 25 158C35 138 42 111 38 108C35 105 38 104 67 94C82 89 92 85 155 61C177 53 195 46 195 46C195 46 195 52 193 60C192 67 190 79 189 85L188 97L166 126C153 142 143 155 143 156C143 156 148 159 154 162C172 171 213 194 215 196C215 197 213 199 211 202C203 210 189 236 189 241C189 242 189 243 188 243C188 243 152 217 132 201L119 191L101 207C79 226 53 248 52 248C52 248 52 247 53 247C53 246 54 245 54 245C54 244 52 245 26 266C16 275 6 282 4 283L2 285L3 282ZM287 256C297 230 308 203 314 189C326 161 340 127 340 126C339 126 307 137 306 138C306 138 303 147 299 158L293 176L285 183C281 187 274 193 271 197C268 201 266 204 265 204C265 204 270 173 273 154C273 151 273 148 273 148C270 148 223 167 211 173C203 177 202 177 205 171C207 167 217 136 217 134C217 133 216 131 216 130C214 128 214 128 247 119C265 114 280 110 280 110C280 109 281 102 283 93C290 64 289 66 295 63C303 59 336 45 336 45C337 45 334 52 330 61C322 81 316 99 316 100C317 100 325 98 334 95L351 90L356 77C363 57 368 44 370 42C372 39 412 20 413 21C413 22 411 28 408 35C400 52 391 78 391 79C391 80 395 80 407 77C416 75 428 72 434 71L445 68L443 71C417 103 415 105 410 106C407 107 399 109 393 111L381 114L372 136C354 181 351 186 344 194C340 197 333 205 328 212C323 218 311 231 302 242C293 252 286 261 285 261C285 261 286 259 287 256ZM424 202C426 200 436 184 447 166C459 147 472 126 477 119L486 105L493 103C502 100 517 97 518 97C519 97 516 102 512 107C508 112 498 126 489 138C474 159 473 160 458 173C450 180 439 190 435 194C431 197 426 201 425 203L423 204L424 202ZM411 154C411 146 412 136 412 131L412 123L426 115C442 107 443 107 442 110C438 130 431 152 428 153C427 155 422 158 418 162L410 168L411 154ZM442 145C449 108 449 108 454 104C459 101 478 91 479 91C479 91 468 117 462 132C461 134 457 137 452 141C441 149 442 149 442 145ZM193 104C193 103 195 89 198 74C204 36 204 33 207 31C211 28 241 11 242 11C243 11 242 14 240 19C239 23 234 37 229 49C223 68 221 72 218 76C208 88 196 102 194 104L192 106L193 104ZM223 87C223 85 243 31 246 24C247 21 250 19 256 15C270 7 282 1 282 2C281 3 278 11 274 20C270 29 264 42 261 50L256 62L248 68C244 71 237 76 232 81C227 85 223 88 223 87ZM408 70C408 66 425 22 429 18C431 15 457 1 458 2C458 3 453 13 446 26C435 48 434 50 429 54C426 56 420 61 416 65C411 68 408 71 408 70ZM437 63C444 43 455 20 458 18C462 14 488 0 489 1C489 2 470 37 465 44C464 45 458 50 451 54C436 66 436 66 437 63Z"]});
component(window.SakugaFX);
})();
