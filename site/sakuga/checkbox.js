// Sakuga VFX checkbox asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Checkbox: tick it and two crescents swing round the box, crystals fly, the tick draws itself, and ズザッ lands in dotted letters.
// Untick it and it goes out in a small puff.
//
// One file, no dependencies. Load it with a script tag and use <sakuga-checkbox>Remember me</sakuga-checkbox>.
// Read el.checked. It fires change. With a name, it is sent with its form like a checkbox.
(() => {
function component(fx) {
const { Spring, later, at, puff, slash, lines, shards, kira, sfx, dotted } = fx;

class SakugaCheckbox extends fx.Base {
  static delegates = true;
  static formAssociated = true;
  static observedAttributes = ['checked', 'disabled'];
  static css = `
    label { display: flex; align-items: center; gap: 12px; cursor: pointer; user-select: none; -webkit-user-select: none; }
    input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; }
    .box { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 9px; background: var(--sk-card); box-shadow: var(--sk-sh); will-change: transform; }
    svg { width: 26px; height: 26px; fill: none; stroke: var(--sk-tick); stroke-width: 4.6; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 30; stroke-dashoffset: 30; transition: stroke-dashoffset .24s cubic-bezier(.2, .9, .3, 1) .08s; }
    input:checked + .box svg { stroke-dashoffset: 0; }
    input:focus-visible + .box { outline: 2.5px solid var(--sk-acc); outline-offset: 3px; }
    :host([disabled]) label { opacity: .5; cursor: not-allowed; }`;
  get checked() { return this.inp ? this.inp.checked : this.hasAttribute('checked'); }
  set checked(v) { if (this.inp) { this.inp.checked = !!v; this.form(); } else this.toggleAttribute('checked', !!v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get value() { return this.getAttribute('value') || 'on'; }
  attributeChangedCallback(name) { if (!this.inp) return; if (name === 'checked') this.checked = this.hasAttribute('checked'); else this.inp.disabled = this.disabled; }
  form() { this.internals.setFormValue(this.checked ? this.value : null); }
  render() { return `<label part="label"><input type="checkbox"${this.hasAttribute('checked') ? ' checked' : ''}${this.disabled ? ' disabled' : ''}><span class="box" part="box"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10.5l4.5 4.5 8.5-10"/></svg></span><slot></slot></label>`; }
  setup() {
    const inp = this.inp = this.$('input'), box = this.box = this.$('.box'); this.s = new Spring(1, 600, 13); this.form();
    inp.addEventListener('change', () => {
      this.form(); this.s.x = 0.68; const c = at(box);
      if (!inp.checked) puff(c.x, c.y, { size: 7, n: 3, life: 0.4 });
      else {
        slash(c.x + 8, c.y + 2, { len: 150, ang: -0.42, thick: 13, life: 0.5 }); slash(c.x - 6, c.y + 12, { len: 110, ang: 2.72, thick: 7, life: 0.55 }); lines(c.x - 34, c.y + 26, { n: 6, dir: 2.75, len: 60, spread: 14 });
        shards(c.x, c.y, { n: 6, speed: 190, size: 6, arc: 6.28, grav: 260 }); later(380, () => kira(c.x + 24, c.y - 22, { r: 9 }));
        sfx('zuza', c.x + 30, c.y - 62, { size: 112, rot: -0.12, ...dotted() });
      }
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  frame(dt) { const y = this.s.step(dt); this.box.style.transform = Math.abs(y - 1) < 0.001 ? '' : `scale(${y}) rotate(${(1 - y) * 20}deg)`; }
}
fx.define('sakuga-checkbox', SakugaCheckbox);
}
window.SakugaFX.registerWords({"zuza":[520,287,"M3 282C6 279 27 251 63 203C78 183 99 155 109 141C119 128 128 115 129 113C130 111 131 110 131 110C130 108 61 142 35 157C28 161 22 164 22 164C22 163 23 161 25 158C35 138 42 111 38 108C35 105 38 104 67 94C82 89 92 85 155 61C177 53 195 46 195 46C195 46 195 52 193 60C192 67 190 79 189 85L188 97L166 126C153 142 143 155 143 156C143 156 148 159 154 162C172 171 213 194 215 196C215 197 213 199 211 202C203 210 189 236 189 241C189 242 189 243 188 243C188 243 152 217 132 201L119 191L101 207C79 226 53 248 52 248C52 248 52 247 53 247C53 246 54 245 54 245C54 244 52 245 26 266C16 275 6 282 4 283L2 285L3 282ZM287 256C297 230 308 203 314 189C326 161 340 127 340 126C339 126 307 137 306 138C306 138 303 147 299 158L293 176L285 183C281 187 274 193 271 197C268 201 266 204 265 204C265 204 270 173 273 154C273 151 273 148 273 148C270 148 223 167 211 173C203 177 202 177 205 171C207 167 217 136 217 134C217 133 216 131 216 130C214 128 214 128 247 119C265 114 280 110 280 110C280 109 281 102 283 93C290 64 289 66 295 63C303 59 336 45 336 45C337 45 334 52 330 61C322 81 316 99 316 100C317 100 325 98 334 95L351 90L356 77C363 57 368 44 370 42C372 39 412 20 413 21C413 22 411 28 408 35C400 52 391 78 391 79C391 80 395 80 407 77C416 75 428 72 434 71L445 68L443 71C417 103 415 105 410 106C407 107 399 109 393 111L381 114L372 136C354 181 351 186 344 194C340 197 333 205 328 212C323 218 311 231 302 242C293 252 286 261 285 261C285 261 286 259 287 256ZM424 202C426 200 436 184 447 166C459 147 472 126 477 119L486 105L493 103C502 100 517 97 518 97C519 97 516 102 512 107C508 112 498 126 489 138C474 159 473 160 458 173C450 180 439 190 435 194C431 197 426 201 425 203L423 204L424 202ZM411 154C411 146 412 136 412 131L412 123L426 115C442 107 443 107 442 110C438 130 431 152 428 153C427 155 422 158 418 162L410 168L411 154ZM442 145C449 108 449 108 454 104C459 101 478 91 479 91C479 91 468 117 462 132C461 134 457 137 452 141C441 149 442 149 442 145ZM193 104C193 103 195 89 198 74C204 36 204 33 207 31C211 28 241 11 242 11C243 11 242 14 240 19C239 23 234 37 229 49C223 68 221 72 218 76C208 88 196 102 194 104L192 106L193 104ZM223 87C223 85 243 31 246 24C247 21 250 19 256 15C270 7 282 1 282 2C281 3 278 11 274 20C270 29 264 42 261 50L256 62L248 68C244 71 237 76 232 81C227 85 223 88 223 87ZM408 70C408 66 425 22 429 18C431 15 457 1 458 2C458 3 453 13 446 26C435 48 434 50 429 54C426 56 420 61 416 65C411 68 408 71 408 70ZM437 63C444 43 455 20 458 18C462 14 488 0 489 1C489 2 470 37 465 44C464 45 458 50 451 54C436 66 436 66 437 63Z"]});
component(window.SakugaFX);
})();
