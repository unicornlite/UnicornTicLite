// Sakuga VFX tooltip asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Tooltip: a help button whose hint springs out of it like a speech bubble, with puffs either side, a ring off the button and a
// hollow カチッ.
//
// One file, no dependencies. Load it with a script tag and use <sakuga-tooltip text="Helpful hint!"></sakuga-tooltip>.
// It shows on hover, on focus and on tap, and Escape closes it. Whatever you put inside it replaces the "?" on the button.
(() => {
function component(fx) {
const { Spring, later, at, esc, puff, ticks, ring, sfx, squashy, hollow } = fx;
let count = 0;

class SakugaTooltip extends fx.Base {
  static delegates = true;
  static observedAttributes = ['text', 'label'];
  static css = `
    :host { margin-top: 60px; }
    .tip { position: absolute; left: 50%; bottom: calc(100% + 16px); width: max-content; max-width: 220px; min-width: 120px; padding: 11px 14px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 13px; background: var(--sk-card); box-shadow: var(--sk-sh); font-size: 16px; font-weight: 800; text-align: center; translate: -50% 0; transform-origin: 50% 120%; transform: scale(0); will-change: transform; pointer-events: none; }
    .tip::after { content: ""; position: absolute; left: 50%; top: 100%; margin-left: -9px; border: 9px solid transparent; border-top: 12px solid var(--sk-ink); }
    .tip::before { content: ""; position: absolute; left: 50%; top: calc(100% - 4.5px); margin-left: -6px; border: 6px solid transparent; border-top: 8.5px solid var(--sk-card); z-index: 1; }
    .help { display: grid; place-items: center; width: 42px; height: 42px; padding: 0; border: var(--sk-bw) solid var(--sk-ink); border-radius: 50%; background: var(--sk-card); box-shadow: 4px 5px 0 var(--sk-soft); font-weight: 900; cursor: pointer; }`;
  get open() { return !!this.isOpen; }
  attributeChangedCallback(name, _, v) { if (!this.b) return; if (name === 'text') this.tip.textContent = v || ''; else this.b.setAttribute('aria-label', v || 'Help'); }
  render() { const id = 'sk-tip-' + ++count; return `<div class="tip" role="tooltip" id="${id}" part="tip">${esc(this.getAttribute('text') || 'Helpful hint!')}</div><button class="help" type="button" part="button" aria-describedby="${id}" aria-label="${esc(this.getAttribute('label') || 'Help')}"><slot>?</slot></button>`; }
  setup() {
    const b = this.b = this.$('.help'); this.tip = this.$('.tip'); this.s = new Spring(0, 460, 15); this.bs = squashy(b, { low: 0.78, wide: 0.3 }); this.isOpen = false;
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.show(true); }); b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.show(false); });
    b.addEventListener('focus', () => this.show(true)); b.addEventListener('blur', () => this.show(false)); b.addEventListener('click', () => this.show(!this.isOpen || this.root.activeElement === b));
    b.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.show(false); });
  }
  show(on = true) {
    if (on === this.isOpen) return; this.isOpen = on; this.s.to = on ? 1 : 0; this.s.d = on ? 15 : 34; if (!on) return; this.bs.s.v += 2;
    later(120, () => { if (!this.isOpen) return; const c = at(this.tip), q = at(this.b);
      puff(c.x - c.w / 2 - 8, c.y - 12, { size: 8, n: 4, vx: -14, vy: -10, life: 0.8 }); puff(c.x + c.w / 2 + 10, c.y + 12, { size: 8, n: 4, vx: 14, vy: -6, life: 0.8 }); puff(c.x - c.w / 2 - 4, c.y + 22, { size: 5, n: 3, vx: -10, life: 0.6 });
      ticks(c.x + c.w / 2 - 2, c.y - c.h / 2 - 6, { dir: -1.0, n: 3, r: 5, len: 16, fan: 0.36, life: 0.5 }); ring(q.x, q.y - q.h / 2 - 3, { rx: 22, ry: 5, life: 0.5, w: 3 }); sfx('kachi', c.x + 6, c.y - 46, { size: 96, rot: -0.08, life: 0.8, ...hollow() }); });
  }
  hide() { this.show(false); }
  frame(dt) { this.bs.step(dt); const y = Math.max(0, this.s.step(dt)); this.tip.style.transform = `scale(${y}) rotate(${(1 - y) * -10}deg)`; }
}
fx.define('sakuga-tooltip', SakugaTooltip);
}
window.SakugaFX.registerWords({"kachi":[520,295,"M28 292C28 290 53 225 68 186C72 175 75 167 75 167C73 167 30 186 15 193C8 196 2 199 1 199C1 198 25 138 26 137C26 136 41 132 59 127C76 122 91 118 92 118C92 117 97 103 102 85C108 68 113 53 114 53C114 52 118 51 122 51C126 50 138 48 147 46C157 45 166 43 166 44C168 45 167 49 156 74C149 89 144 101 144 102C144 103 171 94 195 86C218 78 216 78 220 84C221 87 224 92 227 96L231 102L221 122C208 150 203 160 188 196C163 260 160 265 148 265C143 265 139 262 125 247C114 235 111 231 102 228C97 226 97 226 111 223C117 223 125 221 130 220L139 218L141 213C143 208 168 136 168 135C167 135 157 138 145 142L124 149L108 180C90 219 84 232 82 236C80 241 79 243 73 246C70 248 60 259 49 270C26 295 28 294 28 292ZM258 263C258 261 271 217 281 187C287 168 292 152 292 151C291 151 235 175 220 183C214 186 210 188 209 188C209 187 217 151 219 145C220 142 221 142 262 126C285 117 304 110 304 110C304 109 310 81 310 80C309 80 289 89 263 101C252 106 244 110 243 110C243 109 245 106 247 102C252 92 252 92 245 92C242 92 239 92 239 92C240 88 378 1 383 1C384 1 383 3 382 5C379 10 379 11 384 15C387 17 387 18 387 20C386 25 388 28 395 35L402 42L399 43C396 44 358 60 357 60C357 61 347 94 347 95C347 96 359 92 373 87C403 77 428 69 429 69C429 69 425 75 419 82C413 89 406 98 403 101C398 109 401 108 362 124C348 129 336 134 336 134C336 135 333 141 330 150C307 205 308 203 301 210C297 214 292 221 288 226C273 245 258 264 258 263ZM427 204C427 199 485 90 490 84C491 84 494 84 500 85C505 86 512 87 514 87C517 88 519 89 520 90C520 90 510 105 497 124L475 156L451 180C438 194 427 204 427 204ZM406 136C407 124 408 114 408 113C409 112 433 98 435 98C436 98 437 96 432 121L427 143L417 150C412 155 407 158 406 158C406 158 406 148 406 136ZM439 135C440 124 445 90 445 89C447 88 469 80 470 81C470 81 468 91 465 103L460 124L450 134C445 139 440 143 440 143C439 143 439 140 439 135Z"]});
component(window.SakugaFX);
})();
