// Sakuga VFX hold-button asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Power-Charge Hold-to-Confirm Button (<sakuga-hold-button>):
// idle ("Hold to deploy") → charging (lavender progress fill + inward suction lines + pulled 3D rocks + ギギギ...)
// → critical (95% tight squash + jagged hot-pink stress cracks + tension lines)
// → release shatter (inverted dark core + double-layer pink/lavender starburst + tilted 3D shockwave ring + 3D cubes & pink diamonds + twin Yoshinari plumes + ズバァン!!)
// → deployed (calm white "✓ Deployed" + twin pink sparkles)
(() => {
function component(fx) {
const { Spring, clamp, rnd, later, at, esc, suctionLines, inkBurst, ring, smokePlume, yutaponCubes, pebble, shards, ticks, kira, sfx } = fx;

class SakugaHoldButton extends fx.Base {
  static delegates = true;
  static observedAttributes = ['label', 'done-label'];
  static css = `
    :host { display: inline-block; }
    .wrap { position: relative; display: flex; flex-direction: column; align-items: center; gap: 12px; user-select: none; -webkit-user-select: none; }
    .btn { position: relative; min-width: 196px; height: 54px; padding: 0 24px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 16px; background: var(--sk-card); color: var(--sk-ink); box-shadow: 5px 6px 0 var(--sk-soft); overflow: hidden; cursor: pointer; touch-action: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; font: 800 16px/1 -apple-system, "Segoe UI", system-ui, sans-serif; will-change: transform; }
    .btn.inv { background: var(--sk-ink); color: var(--sk-card); }
    .fill { position: absolute; left: 0; top: 0; bottom: 0; width: 0%; background: var(--sk-soft); z-index: 0; pointer-events: none; }
    .btn.inv .fill { opacity: 0; }
    svg.cracks { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; opacity: 0; }
    .btn.crit svg.cracks { opacity: 1; }
    svg.cracks path { fill: none; stroke: var(--sk-acc); stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
    .lbl { position: relative; z-index: 3; display: inline-flex; align-items: center; gap: 8px; }
    .chk { display: none; width: 20px; height: 16px; fill: none; stroke: var(--sk-acc); stroke-width: 4.2; stroke-linecap: round; stroke-linejoin: round; }
    .btn.done .chk { display: block; }
    .tri { display: none; width: 16px; height: 16px; fill: var(--sk-soft); }
    .btn.inv .tri { display: block; }
    .btn.inv .txt, .btn.inv .chk { display: none; }
    .demo-btn { display:none !important; padding: 6px 12px; border: 2px solid var(--sk-ink); border-radius: 9px; background: var(--sk-card); color: var(--sk-ink); font: 700 12px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; }
    .demo-btn:hover { background: #efeeff; }
  `;

  render() {
    const label = esc(this.getAttribute('label') || 'Hold to deploy');
    return `<div class="wrap">
      <button class="btn" part="button" type="button">
        <span class="fill" aria-hidden="true"></span>
        <svg class="cracks" viewBox="0 0 200 54" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 24 L26 20 L38 29 L56 19 M26 20 L42 0 M38 29 L30 54 M200 30 L170 25 L154 33 L138 22 M170 25 L156 0 M154 33 L166 54"/>
        </svg>
        <span class="lbl">
          <svg class="chk" viewBox="0 0 20 16" aria-hidden="true"><path d="M2.5 8.5l4.8 4.8L17.5 2.5"/></svg>
          <svg class="tri" viewBox="0 0 16 16" aria-hidden="true"><polygon points="2,3 14,3 8,14"/></svg>
          <span class="txt">${label}</span>
        </span>
      </button>
      <button class="demo-btn" type="button">Simulate full charge ▶</button>
    </div>`;
  }

  setup() {
    this.btn = this.$('.btn');
    this.fill = this.$('.fill');
    this.txt = this.$('.txt');
    this.back = this.backLayer();

    this.baseLabel = this.getAttribute('label') || 'Hold to deploy';
    this.doneLabel = this.getAttribute('done-label') || 'Deployed';
    this.holding = false;
    this.demoing = false;
    this.done = false;
    this.charge = 0; // 0..1
    this.seq = 0;
    this.acc = 0;
    this.sfxDone = { gigigi: false, crit: false };

    this.sy = new Spring(1, 520, 14);
    this.pop = new Spring(1, 340, 12);
    this.jit = 0;

    const startHold = (e) => {
      if (e.button && e.button !== 0) return;
      if (this.done) { this.reset(); return; }
      this.seq++;
      this.holding = true;
      this.demoing = false;
      this.sfxDone = { gigigi: false, crit: false };
      this.btn.setPointerCapture?.(e.pointerId);
    };
    const endHold = () => {
      if (!this.holding) return;
      this.holding = false;
      if (!this.done) {
        this.btn.classList.remove('crit');
        this.charge = 0;
        this.fill.style.width = '0%';
        this.txt.textContent = this.baseLabel;
      }
    };
    this.btn.addEventListener('pointerdown', startHold);
    this.btn.addEventListener('pointerup', endHold);
    this.btn.addEventListener('pointercancel', endHold);
    this.btn.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); this.simulateCharge(); }
    });
    this.$('.demo-btn').addEventListener('click', () => this.simulateCharge());
  }

  reset() {
    this.seq++;
    this.holding = false;
    this.demoing = false;
    this.done = false;
    this.charge = 0;
    this.btn.classList.remove('done', 'inv', 'crit');
    this.fill.style.width = '0%';
    this.txt.textContent = this.baseLabel;
    this.sy.x = 0.9; this.sy.to = 1;
  }

  simulateCharge() {
    this.reset();
    const n = ++this.seq;
    this.demoing = true;
    this.sfxDone = { gigigi: false, crit: false };
    // Drive smoothly from 0% → 60% → 95% → 100% release over ~0.58s (matches 5-beat storyboard cleanly!)
    later(10, () => { if (n === this.seq) this.holding = true; });
  }

  triggerRelease() {
    const n = this.seq;
    this.holding = false;
    this.demoing = false;
    this.done = true;
    this.charge = 1;
    this.btn.classList.remove('crit');
    this.btn.classList.add('inv');
    this.sy.x = 0.68; this.sy.to = 1;
    this.pop.x = 1.24; this.pop.to = 1;

    const c = at(this.btn);
    // Beat 4: RELEASE SHATTER! Inverted dark core + huge double-layer pink/lavender starburst + tilted 3D shockwave ring + twin Yoshinari plumes + 3D cubes & pink crystal diamonds + ズバァン!!
    inkBurst(c.x, c.y, { r: 128, spikes: 14, life: 0.28, doubleLayer: true, layer: this.back });
    ring(c.x, c.y, { rx: 108, ry: 34, rot: -0.34, life: 0.28, w: 12 });
    smokePlume(c.x, c.y, { ang: -0.78, startR: 48, len: 108, headR: 26, life: 0.28 });
    smokePlume(c.x, c.y, { ang:  2.36, startR: 48, len: 108, headR: 26, life: 0.28 });
    yutaponCubes(c.x, c.y, { n: 6, speed: 245, size: 14.5, life: 0.30, grav: 220, spread: 34, focal: 175 });
    shards(c.x, c.y, { n: 6, speed: 240, size: 7.0, dir: 0, arc: fx.TAU, grav: 160, life: 0.28, col: fx.P.accent });
    sfx('zubaan', c.x + 2, c.y - 84, { size: 158, rot: -0.07, life: 0.28 });

    // Beat 5: DEPLOYED! Clean calm white button ("✓ Deployed") + twin hot-pink sparkles top-right & bottom-left!
    later(320, () => {
      if (n !== this.seq) return;
      this.btn.classList.remove('inv');
      this.btn.classList.add('done');
      this.fill.style.width = '0%';
      this.txt.textContent = this.doneLabel;
      this.sy.x = 1.12; this.sy.to = 1;
      const topR = at(this.btn, 1, 0), botL = at(this.btn, 0, 1);
      kira(topR.x + 12, topR.y - 6,  { r: 19, life: 0.85 });
      kira(topR.x - 10, topR.y - 24, { r: 10, life: 0.70 });
      kira(botL.x - 14, botL.y + 10, { r: 14, life: 0.80 });
      later(60, () => kira(botL.x + 10, botL.y + 22, { r: 8.5, life: 0.64 }));
    });

    this.emit('confirm');
  }

  frame(dt) {
    if (this.holding && !this.done) {
      const rate = this.demoing ? 1.85 : 1.05;
      this.charge = clamp(this.charge + dt * rate);
      const pct = Math.round(this.charge * 100);
      this.fill.style.width = `${pct}%`;
      this.txt.textContent = `${pct}%`;
      this.jit += dt * 48;

      const c = at(this.btn);
      if (this.charge >= 0.22 && !this.sfxDone.gigigi) {
        this.sfxDone.gigigi = true;
        suctionLines(c.x, c.y, c.w * 0.46, c.h * 0.46, { n: 18, len: 42, life: 0.20 });
        for (const [ox, oy] of [[-78, -42], [78, -46], [-72, 46], [80, 44]]) {
          pebble(c.x + ox, c.y + oy, { size: rnd(8.5, 11.5), vy: oy > 0 ? -38 : 34, drift: ox > 0 ? -36 : 36, life: 0.22 });
        }
        sfx('gigigi', c.x + 4, c.y - 62, { size: 112, rot: -0.06, life: 0.22 });
      }
      if (this.charge >= 0.74 && !this.sfxDone.crit) {
        this.sfxDone.crit = true;
        this.btn.classList.add('crit');
        this.sy.x = 0.84; this.sy.to = 0.88;
        ticks(c.x - c.w * 0.48, c.y - 28, { dir: -2.35, n: 2, r: 6, len: 18, life: 0.16 });
        ticks(c.x + c.w * 0.48, c.y - 28, { dir: -0.78, n: 2, r: 6, len: 18, life: 0.16 });
        ticks(c.x - c.w * 0.48, c.y + 28, { dir:  2.35, n: 2, r: 6, len: 18, life: 0.16 });
        ticks(c.x + c.w * 0.48, c.y + 28, { dir:  0.78, n: 2, r: 6, len: 18, life: 0.16 });
      }
      if (this.charge >= 1) this.triggerRelease();
    }

    const y = this.sy.step(dt), p = this.pop.step(dt);
    const vibX = this.holding ? Math.sin(this.jit) * (1.2 + this.charge * 2.8) : 0;
    const vibY = this.holding ? Math.cos(this.jit * 1.3) * (0.8 + this.charge * 1.8) : 0;
    const still = !this.holding && Math.abs(y - 1) < 0.001 && Math.abs(this.sy.v) < 0.01 && Math.abs(p - 1) < 0.001;
    this.btn.style.transform = still ? '' : `translate(${vibX.toFixed(1)}px, ${vibY.toFixed(1)}px) scale(${((1 + (1 - y) * 0.24) * p).toFixed(3)}, ${(y * p).toFixed(3)})`;
  }
}
fx.define('sakuga-hold-button', SakugaHoldButton);
}
window.SakugaFX.registerWords({"gigigi":[520,275,"M143 261C142 260 139 256 137 252C131 244 130 244 130 248C130 250 130 250 128 249C125 246 108 207 98 182C97 180 96 179 96 179C94 179 71 195 69 198C64 204 53 207 47 204C45 202 44 202 39 204C28 208 20 204 28 199C32 197 33 194 30 192C27 189 30 184 38 180C40 179 43 177 44 176C46 175 51 171 72 159C80 155 86 150 86 150C86 148 80 132 79 131C78 130 67 136 54 146C51 149 50 149 48 148C46 148 44 148 40 148C35 149 34 149 32 147C30 145 28 145 25 145C21 146 15 144 12 142C11 140 11 140 13 138C16 136 18 131 17 128C17 127 19 125 22 124C25 122 28 120 30 119C34 116 63 102 67 101C68 100 69 99 69 98C69 95 61 72 59 70C51 62 49 52 54 50C55 49 57 47 58 46C59 42 62 42 67 45C69 47 72 48 74 49C85 52 87 53 88 55C91 59 96 75 97 82C97 85 98 87 98 86C100 85 122 76 124 76C125 76 123 77 120 79C116 81 113 82 113 83C111 84 114 83 124 79C128 77 131 76 132 76C133 77 135 76 137 76L139 75L136 68C135 64 133 56 132 51C131 46 129 40 128 37C128 35 127 31 128 30C128 27 130 26 130 28C130 29 131 27 131 25C132 23 133 20 133 19C134 17 134 17 142 27C144 29 145 30 148 29C153 29 156 36 159 60C160 68 160 72 161 72C163 73 163 73 161 75C161 77 160 79 160 81C161 84 160 86 159 88C158 91 158 98 159 103C160 106 157 104 154 100C153 97 151 96 150 96C150 96 148 95 147 93C145 89 144 88 141 90C140 91 133 95 126 99C113 105 108 109 120 103C128 99 141 95 142 95C142 96 135 99 126 104C105 115 106 113 110 125C111 131 113 135 113 136C114 136 118 134 123 131C134 125 145 119 149 119C151 118 151 118 149 120C144 124 146 124 154 121C158 119 162 117 163 117C164 117 168 116 173 115C178 113 182 112 183 112C183 113 179 118 170 124C163 129 160 132 155 136C152 139 152 139 154 137C156 136 158 135 159 134C161 134 162 133 163 133C167 133 152 144 132 157C127 159 124 162 123 163C123 164 126 178 134 200C138 212 140 221 140 222C140 222 137 217 134 210C128 196 127 195 131 208C137 225 139 235 140 240C140 244 142 254 145 260C146 263 145 264 143 261ZM261 246C260 243 258 241 257 241C257 241 256 240 255 238C254 237 253 236 253 236C251 236 247 225 240 207C237 197 234 189 234 188C233 188 215 201 213 203C210 207 206 208 200 207C197 206 192 205 190 205C187 205 186 205 185 203C185 201 183 200 182 200C178 198 180 195 188 189C201 180 211 174 219 170C227 166 227 167 223 155L221 149L212 156C200 165 194 165 178 155C171 151 171 149 174 148C176 147 177 146 177 145C177 142 178 141 185 139C188 138 196 134 202 131C208 128 214 126 214 126C216 126 214 120 210 106C206 93 205 84 208 82C208 81 209 80 209 79C209 74 210 73 213 75C214 76 215 76 215 76C216 75 230 82 233 85C235 86 235 88 235 92C235 94 235 97 235 98C236 99 237 102 237 106C238 115 238 115 243 113C252 110 260 108 261 109C262 111 271 108 271 106C270 105 270 105 270 104C270 104 269 104 268 104C265 104 260 89 258 70C257 59 258 56 262 57C263 57 265 56 266 55C268 52 275 56 277 60C278 64 278 98 276 99C276 100 275 102 274 104L274 108L279 108C285 107 285 108 279 111C274 114 273 116 275 116C278 117 269 125 257 131L244 137L246 143C247 146 248 150 248 152C248 155 249 155 260 151C271 146 277 144 286 144C290 143 294 143 295 142C300 141 298 143 292 148C289 150 284 154 281 157C278 160 274 164 272 164C270 165 266 168 262 171C254 176 254 176 258 190C261 202 266 223 266 224C265 224 265 224 265 223C262 215 261 214 262 216C262 218 262 223 263 228C263 232 263 239 264 242C265 251 265 251 261 246ZM389 243C388 241 385 238 384 238C382 237 380 235 379 233C376 229 370 211 368 204C367 198 360 177 360 176C359 175 343 185 338 190C334 193 328 194 317 190C310 188 309 188 309 186C310 184 309 184 307 183C303 181 305 178 311 176C313 176 317 173 319 172C325 168 342 159 348 157C351 155 352 155 351 153C351 152 350 149 349 146C348 144 348 141 347 141C347 140 343 142 339 145C328 151 324 151 315 147C307 144 306 143 310 141L312 140L309 138C306 137 304 134 306 133C307 132 337 119 340 118L342 117L340 112C339 109 337 103 335 98C328 83 330 75 338 77C354 81 360 87 362 100C363 110 363 110 368 108C378 104 385 103 392 104C395 104 398 104 398 104C398 104 397 100 395 96C390 81 392 63 399 63C406 63 410 67 411 75C413 100 413 107 410 108C410 108 409 110 409 112C409 120 407 122 404 116C402 108 401 107 397 111C395 113 389 117 383 120C378 123 373 126 371 127L369 128L371 136C372 141 373 145 374 145C374 145 377 144 381 142C391 138 399 135 400 136C400 137 402 137 405 136C412 134 414 134 415 135C415 136 417 137 420 136C425 136 425 136 424 137C423 138 423 139 424 139C428 139 412 149 388 161C380 166 380 166 380 169C380 171 385 191 391 210C391 213 389 212 388 209C386 204 386 207 388 214C392 227 393 231 392 231C391 232 392 236 394 245C395 248 392 247 389 243ZM437 187C437 186 436 185 435 185C428 185 422 169 426 162C428 160 433 160 437 162C440 163 442 164 443 164C446 165 446 181 444 182C443 183 442 184 442 185C441 188 438 189 437 187ZM466 181C461 177 459 172 460 165L460 159L464 160C474 161 476 163 478 172C478 175 478 176 476 177C475 178 473 179 473 181C472 184 470 184 466 181ZM497 178C491 174 489 170 490 164L490 160L497 160C505 161 506 162 508 165C510 169 509 171 506 176C503 181 502 181 497 178ZM426 113C425 109 424 105 423 102L422 98L422 102C421 104 420 106 420 106C419 106 416 76 416 71C416 64 433 64 435 70C436 71 436 78 436 86C435 98 435 99 432 105C430 108 429 112 429 113C429 119 427 119 426 113ZM293 117C292 115 292 112 291 103C290 94 288 88 288 94C288 98 286 98 285 95C285 93 285 83 284 73C284 54 284 53 285 51C288 49 292 50 296 52C297 54 299 55 300 55C304 55 306 65 304 83C302 96 302 97 300 97C299 97 298 98 298 100C298 104 293 120 293 117ZM181 86C180 85 178 80 176 77C173 70 172 70 172 73C171 82 167 68 163 40C161 28 161 17 163 18C164 18 165 17 165 16C166 14 166 14 167 15C169 16 169 16 169 14C170 11 175 12 178 15C180 18 181 19 183 18C188 18 189 20 190 50C190 64 190 65 189 64C188 62 187 61 187 59C187 58 187 57 186 57C185 57 185 59 185 62C186 64 186 69 185 72C184 75 184 80 184 82C183 88 183 89 181 86Z"],"zubaan":[520,237,"M12 224C13 223 16 218 19 213C25 203 26 200 24 203C21 206 21 204 25 199C27 196 31 190 33 186C35 181 39 175 41 172C43 168 46 164 47 163C48 161 48 160 49 161C49 162 50 161 51 159C52 158 53 157 53 156C52 156 52 156 52 157C52 157 52 158 51 158C50 158 55 149 63 136C66 132 70 126 72 124C73 121 80 110 87 100C101 78 101 79 97 81C82 88 61 102 52 111C43 119 41 119 31 116C24 114 12 102 13 100C14 99 14 98 14 97C12 96 16 91 19 89C21 89 24 86 26 85C31 81 33 81 30 85C29 86 28 87 28 88C29 88 38 84 56 76C65 72 80 65 90 61C105 54 109 52 113 49C118 43 122 42 126 45C127 46 130 48 133 49C137 51 146 65 145 70C144 73 138 79 132 83C129 85 123 92 119 98C112 106 100 122 93 129C92 131 94 132 107 141C144 165 145 167 146 180C146 191 142 195 134 195C127 195 124 193 103 168C97 161 89 152 87 150L82 144L79 148C78 149 74 155 69 161C65 167 61 173 60 174C59 175 57 177 56 178C56 180 54 181 54 180C54 180 53 180 52 181C52 182 52 182 53 182C55 180 54 183 51 186C49 188 49 188 50 186C52 183 52 182 51 182C49 184 50 182 53 178C55 175 57 173 57 174C58 174 58 174 58 173C57 173 58 171 59 169C61 165 62 164 62 164C61 164 50 179 45 187C44 189 40 193 37 197C34 200 30 204 28 206C26 209 24 211 22 213C21 214 19 217 17 220C13 225 10 228 12 224ZM153 206C155 196 155 194 154 196C150 203 157 162 163 135C168 114 169 106 168 100C167 97 167 97 169 96C171 96 172 95 172 95C172 93 178 94 181 96C183 98 186 100 188 102C194 105 196 110 194 115C190 130 180 155 179 155C177 154 175 160 177 161C178 162 178 162 177 162C176 162 175 163 174 166C173 168 171 173 170 176C168 180 166 185 165 187C164 189 163 190 163 190C163 189 162 191 161 193C160 198 154 210 153 210C153 210 153 208 153 206ZM407 203C405 201 403 199 403 198C403 197 403 197 402 198C400 200 400 200 399 198C399 196 397 195 396 195C393 195 393 195 399 183C407 167 407 167 412 169C422 173 423 178 419 192C415 207 414 208 407 203ZM267 203C267 203 268 197 269 192C273 178 277 141 276 139C275 139 273 140 271 141C264 145 257 143 251 137C247 132 247 130 253 128C255 127 261 125 265 124C274 120 298 113 300 113C301 113 303 112 304 111C308 106 325 114 325 121C325 123 307 140 300 145C295 149 293 151 293 152C293 160 284 185 282 183C282 183 282 183 282 184C283 184 283 185 282 185C282 185 281 186 280 187C280 188 279 189 278 189C278 189 275 192 273 197C269 204 267 206 267 203ZM441 203C439 203 438 201 430 195L428 193L431 186C437 174 439 171 440 172C441 173 442 173 442 172C443 171 449 174 453 177C457 180 457 182 453 192C449 202 445 205 441 203ZM242 194C239 189 235 180 233 174C229 162 228 162 231 174C236 189 234 187 228 171C223 155 217 139 215 132C205 107 202 88 208 89C210 89 210 88 210 86C210 84 210 83 211 83C211 83 212 82 213 81C214 78 214 78 218 79C223 79 224 81 230 103C243 147 255 198 249 183C247 180 247 181 247 190C248 196 248 201 248 202C249 202 249 203 248 203C248 203 245 199 242 194ZM43 195C43 195 44 193 45 192C46 191 47 189 46 188C46 188 47 186 48 185C50 183 50 183 49 185C48 186 48 187 48 188C48 189 44 196 43 196C43 196 43 196 43 195ZM334 190C332 189 330 187 329 186C328 185 326 182 324 180C319 175 319 170 324 158C327 152 329 151 329 155C329 164 332 162 353 138C359 132 370 120 378 111C387 102 395 93 396 91C398 89 399 88 400 88C401 89 419 69 423 63C424 62 425 62 426 62C426 63 423 68 419 74C415 80 411 86 410 88C408 91 406 95 404 98C402 102 401 103 402 102C407 96 413 90 413 91C413 92 409 99 403 107C398 115 392 123 391 125C391 127 388 131 386 133C385 136 381 142 378 147C375 152 370 160 366 164C362 169 357 177 355 181C349 192 341 196 334 190ZM452 162C452 159 452 159 450 160C448 162 449 160 453 148C461 125 465 112 465 111C464 111 463 114 461 119C453 139 446 155 451 140C451 139 454 131 457 124C463 105 484 53 485 52C486 51 488 51 489 51C491 52 492 51 493 50C495 48 498 49 499 52C500 54 501 55 503 54C506 54 508 56 508 62C508 65 505 71 496 92C489 106 483 118 483 119C483 120 466 154 465 154C464 154 466 147 468 144C470 140 473 132 472 132C472 132 470 137 467 142C464 148 460 154 458 157C456 159 454 162 453 163C452 164 452 164 452 162ZM419 158C418 151 421 139 425 124C430 108 431 105 430 106C430 106 428 110 426 115C425 120 423 126 421 129C420 132 419 134 419 135C419 135 419 136 418 137C417 137 417 136 417 134C420 124 449 35 451 30C452 28 457 27 457 29C457 30 458 29 460 27C464 23 466 24 467 29C468 32 469 32 472 32C479 31 478 40 467 65C462 75 458 87 456 92C454 96 452 102 451 105C449 108 446 115 444 120C442 126 439 132 437 134C436 135 435 137 435 138C435 138 434 139 433 139C433 140 431 142 430 143C429 146 428 147 428 146C427 145 427 145 428 147C428 148 428 149 427 149C427 148 425 151 423 154C420 161 419 162 419 158ZM295 135C297 131 299 128 299 127C298 127 279 136 279 137C279 138 280 138 281 138C283 138 289 141 291 142C291 142 293 139 295 135ZM361 106C359 105 355 103 354 102C351 101 347 100 349 102C353 105 346 103 339 99C322 90 315 84 318 79C318 78 319 75 319 72C319 69 319 68 321 67C322 67 323 66 323 65C323 64 323 64 324 64C329 64 334 65 335 66C339 68 357 88 356 89C356 89 357 92 361 98C369 109 369 109 361 106ZM238 101C233 95 231 83 231 66C232 53 231 53 241 57C249 60 251 63 251 70C250 73 250 80 249 85C248 93 248 95 245 99C242 104 241 104 238 101ZM260 101C259 100 259 97 259 96C259 94 258 93 257 92C255 91 254 84 254 64L254 51L258 51C261 50 264 51 268 53C275 56 276 57 275 66C273 77 268 99 267 96C267 93 265 94 263 99C262 103 261 104 260 101ZM400 90C400 88 397 91 395 95L393 98L396 94C398 92 400 90 400 90ZM156 82C155 80 154 80 154 81C154 84 152 83 151 79C148 73 145 59 144 49C143 44 142 37 142 33C141 27 141 25 142 24C142 23 143 21 143 20C143 17 144 15 146 17C147 17 148 17 149 17C150 17 151 18 151 19C152 20 155 22 158 23C165 26 165 25 165 55C165 76 164 77 163 79C162 79 161 81 161 82C160 85 159 85 156 82ZM179 76C179 73 178 69 177 65C176 58 175 57 175 63C175 65 175 67 175 67C172 67 169 17 172 14C173 14 174 13 175 12C177 10 182 12 188 15C193 18 193 18 193 22C193 30 191 49 190 50C189 52 188 55 188 57C187 63 186 65 185 65C185 64 184 67 183 70C181 79 180 80 179 76Z"]});
component(window.SakugaFX);
})();
