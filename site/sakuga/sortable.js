// Sakuga VFX sortable asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Mecha-Lock Sortable List (<sakuga-sortable>):
// Full 60fps direct pointer drag-and-drop sorting (+ keyboard ArrowUp/ArrowDown + Demo swap button!):
// Grab & drag any row to lift in crisp 3D tilt (フワッ + airy dust wisps), scrub smoothly across siblings as hot-pink target brackets track live and crossed rows hop-smear out of the way,
// then release to slam-lock into the slot with symmetrical twin horizontal exhaust steam jets, 4 corner pink starburst wedges, 3D cubes & ガチャン!!
(() => {
function component(fx) {
const { Spring, clamp, later, at, esc, mechaExhaust, yutaponCubes, puff, windRibbon, kira, sfx } = fx;

const DEFAULT_ROWS = ['01 · Keyframes', '02 · In-betweens', '03 · Compositing'];
const SLOT_H = 58; // 48px row + 10px gap

class SakugaSortable extends fx.Base {
  static delegates = true;
  static css = `
    :host { display: inline-block; width: 224px; }
    .wrap { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; user-select: none; -webkit-user-select: none; }
    .list { position: relative; width: 100%; display: flex; flex-direction: column; gap: 10px; }
    .item { position: relative; z-index: 2; width: 100%; height: 48px; padding: 0 14px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 12px; background: var(--sk-card); color: var(--sk-ink); box-shadow: 4px 5px 0 var(--sk-soft); display: flex; align-items: center; gap: 10px; font: 800 13.5px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: grab; touch-action: none; will-change: transform; transition: box-shadow .1s; }
    .item:focus-visible { outline: 3px solid var(--sk-acc); outline-offset: 2px; }
    .item.lifted { z-index: 10; box-shadow: 9px 14px 0 var(--sk-soft); cursor: grabbing; }
    .item.hop { z-index: 5; }
    .grip { display: grid; grid-template-columns: repeat(2, 4px); gap: 3px; flex: none; opacity: .88; }
    .grip i { width: 4px; height: 4px; border-radius: 50%; background: var(--sk-ink); display: block; }
    .target-br { position: absolute; z-index: 7; left: -6px; right: -6px; height: 56px; pointer-events: none; opacity: 0; transition: top .11s cubic-bezier(.22,1,.36,1), opacity .08s; }
    .target-br.show { opacity: 1; }
    .target-br svg { width: 100%; height: 100%; overflow: visible; }
    .target-br path { fill: none; stroke: var(--sk-acc); stroke-width: 3.6; stroke-linecap: square; }
    .foot { display:none !important; display: flex; align-items: center; gap: 8px; }
    .hint { font: 700 11px/1 -apple-system, "Segoe UI", system-ui, sans-serif; color: var(--sk-dim); }
    .demo-btn { display:none !important; padding: 6px 11px; border: 2px solid var(--sk-ink); border-radius: 9px; background: var(--sk-card); color: var(--sk-ink); font: 700 11.5px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; }
    .demo-btn:hover { background: #efeeff; }
  `;

  render() {
    return `<div class="wrap">
      <div class="list" part="list">
        <div class="target-br" aria-hidden="true">
          <svg viewBox="0 0 236 56" preserveAspectRatio="none">
            <path d="M14 2H2v12M222 2h12v12M2 42v12h12M234 42v12h-12"/>
          </svg>
        </div>
      </div>
      <div class="foot">
        <span class="hint">Drag rows</span>
        <button class="demo-btn" type="button">Demo swap ⇅</button>
      </div>
    </div>`;
  }

  setup() {
    this.list = this.$('.list');
    this.br = this.$('.target-br');
    this.back = this.backLayer();
    this.items = [...DEFAULT_ROWS];
    this.seq = 0;
    this.drag = null;
    this.rowEls = [];
    this.rx = [];
    this.ry = [];
    this.rrot = [];
    this.rsy = [];
    this.rebuildRows();

    this.$('.demo-btn').addEventListener('click', () => this.simulateSwap(0, 1));
  }

  rebuildRows() {
    this.list.querySelectorAll('.item').forEach((n) => n.remove());
    this.rowEls = this.items.map((label, i) => {
      const el = document.createElement('div');
      el.className = 'item';
      el.dataset.i = String(i);
      el.setAttribute('role', 'listitem');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', `${label}, drag or press Arrow Up/Down to reorder`);
      el.innerHTML = `<span class="grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span>${esc(label)}</span>`;
      this.bindRow(el);
      this.list.append(el);
      return el;
    });
    this.rx = this.rowEls.map(() => new Spring(0, 440, 22));
    this.ry = this.rowEls.map(() => new Spring(0, 420, 22));
    this.rrot = this.rowEls.map(() => new Spring(0, 360, 17));
    this.rsy = this.rowEls.map(() => new Spring(1, 500, 16));
  }

  bindRow(el) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      const fromIdx = +el.dataset.i;
      this.seq++; // cancel any demo swap in flight
      el.setPointerCapture && (() => { try { el.setPointerCapture(e.pointerId); } catch {} })();
      this.drag = {
        el,
        pointerId: e.pointerId,
        fromIdx,
        overIdx: fromIdx,
        startX: e.clientX,
        startY: e.clientY,
        lastY: e.clientY,
        dx: 0,
        dy: 0,
        active: false,
      };
    });

    el.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || d.el !== el || d.pointerId !== e.pointerId) return;
      const rawDx = e.clientX - d.startX;
      const rawDy = e.clientY - d.startY;

      if (!d.active && Math.hypot(rawDx, rawDy) >= 4) {
        d.active = true;
        el.classList.add('lifted');
        this.rrot[d.fromIdx].to = -4.5;
        this.br.style.top = `${d.fromIdx * SLOT_H - 4}px`;
        this.br.classList.add('show');
        const ra = at(el);
        puff(ra.x - ra.w * 0.44, ra.y - 16, { size: 8.5, n: 3, vx: -16, vy: -12, life: 0.18, layer: this.back });
        puff(ra.x + ra.w * 0.46, ra.y + 12, { size: 7.5, n: 3, vx:  14, vy:  -6, life: 0.18, layer: this.back });
        sfx('fuwa', ra.x + 8, ra.y - 48, { size: 78, rot: -0.08, life: 0.18, col: fx.P.shade });
      }
      if (!d.active) return;

      const minY = -d.fromIdx * SLOT_H - 18;
      const maxY = (this.items.length - 1 - d.fromIdx) * SLOT_H + 18;
      d.dx = clamp(rawDx * 0.16, -14, 14);
      d.dy = clamp(rawDy, minY, maxY);
      const vy = e.clientY - d.lastY;
      d.lastY = e.clientY;
      // Direct zero-latency tracking under cursor with subtle dynamic velocity tilt
      this.rx[d.fromIdx].x = this.rx[d.fromIdx].to = d.dx;
      this.ry[d.fromIdx].x = this.ry[d.fromIdx].to = d.dy;
      this.rrot[d.fromIdx].to = clamp(-4.2 + vy * 0.28, -9.5, 4.5);

      const nextOver = clamp(Math.round(d.fromIdx + d.dy / SLOT_H), 0, this.items.length - 1);
      if (nextOver !== d.overIdx) {
        const dir = nextOver > d.overIdx ? 1 : -1;
        d.overIdx = nextOver;
        this.br.style.top = `${nextOver * SLOT_H - 4}px`;

        // Smoothly spring-shift every sibling & fire hop-smear wind ribbons on crossed rows!
        for (let i = 0; i < this.rowEls.length; i++) {
          if (i === d.fromIdx) continue;
          let targetY = 0;
          if (nextOver > d.fromIdx && i > d.fromIdx && i <= nextOver) targetY = -SLOT_H;
          else if (nextOver < d.fromIdx && i >= nextOver && i < d.fromIdx) targetY = SLOT_H;

          if (this.ry[i].to !== targetY) {
            this.ry[i].to = targetY;
            this.rowEls[i].classList.add('hop');
            this.rrot[i].x = dir * -9;
            this.rrot[i].to = 0;
            const rb = at(this.rowEls[i]);
            windRibbon(rb.x - rb.w * 0.42, rb.y + 12, { len: 110, ang: dir > 0 ? 2.65 : -2.65, curl: -0.7 * dir, thick: 8, life: 0.16 });
            windRibbon(rb.x + rb.w * 0.36, rb.y - 10, { len: 102, ang: dir > 0 ? 0.45 : -0.45, curl:  0.8 * dir, thick: 8, life: 0.16 });
          }
        }
      }
    });

    const finishDrag = (e) => {
      const d = this.drag;
      if (!d || d.el !== el || d.pointerId !== e.pointerId) return;
      this.drag = null;
      try { el.releasePointerCapture(e.pointerId); } catch {}
      el.classList.remove('lifted');
      this.br.classList.remove('show');
      if (!d.active) return;

      const { fromIdx, overIdx, dx, dy } = d;
      const residualY = dy - (overIdx - fromIdx) * SLOT_H;
      if (overIdx !== fromIdx) {
        this.commitMechaLock(fromIdx, overIdx, dx, residualY);
      } else {
        // Dropped back in same slot — crisp spring settle home
        this.rx[fromIdx].to = 0;
        this.ry[fromIdx].to = 0;
        this.rrot[fromIdx].to = 0;
        this.rsy[fromIdx].x = 0.90; this.rsy[fromIdx].to = 1;
      }
    };

    el.addEventListener('pointerup', finishDrag);
    el.addEventListener('pointercancel', finishDrag);

    // Keyboard sorting support (ArrowUp / ArrowDown)
    el.addEventListener('keydown', (e) => {
      const cur = +el.dataset.i;
      if (e.key === 'ArrowUp' && cur > 0) {
        e.preventDefault();
        this.simulateSwap(cur, cur - 1, true);
      } else if (e.key === 'ArrowDown' && cur < this.items.length - 1) {
        e.preventDefault();
        this.simulateSwap(cur, cur + 1, true);
      }
    });
  }

  // Commits a reorder cleanly from the exact release offset with full Mecha-Lock impact slam FX!
  commitMechaLock(fromIdx, toIdx, startX = 0, startY = 0, refocus = false) {
    const n = ++this.seq;
    const [moved] = this.items.splice(fromIdx, 1);
    this.items.splice(toIdx, 0, moved);
    this.rebuildRows();

    const locked = this.rowEls[toIdx];
    this.rx[toIdx].x = startX; this.rx[toIdx].to = 0;
    this.ry[toIdx].x = startY; this.ry[toIdx].to = 0;
    this.rsy[toIdx].x = 0.78;  this.rsy[toIdx].to = 1;
    if (refocus) locked.focus({ preventScroll: true });

    const rl = at(locked);
    mechaExhaust(rl.x, rl.y, rl.w * 0.5, { life: 0.28, layer: this.back });
    yutaponCubes(rl.x, at(this.rowEls[0]).y - 34, { n: 2, speed: 125, size: 10.5, life: 0.29, grav: 150, spread: 56, dir: -1.55, arc: 1.4, focal: 175 });
    yutaponCubes(rl.x, at(this.rowEls[this.rowEls.length - 1]).y + 38, { n: 3, speed: 125, size: 10.5, life: 0.29, grav: 160, spread: 64, dir: 1.55, arc: 1.4, focal: 175 });
    sfx('gachan', rl.x + 2, at(this.rowEls[0]).y - 54, { size: 138, rot: -0.07, life: 0.28 });

    later(320, () => {
      if (n !== this.seq || !this.rowEls[toIdx]) return;
      const rDone = at(this.rowEls[toIdx]);
      kira(rDone.x + rDone.w * 0.5 + 10, rDone.y - 16, { r: 17, life: 0.85 });
      kira(rDone.x + rDone.w * 0.5 + 22, rDone.y + 8,  { r: 9.5, life: 0.72 });
      kira(rDone.x - rDone.w * 0.5 - 10, rDone.y + 18, { r: 13, life: 0.78 });
    });

    this.emit('reorder', { items: [...this.items], from: fromIdx, to: toIdx });
  }

  // Programmatic / Demo swap preview (also driven by keyboard ArrowUp/Down)
  simulateSwap(fromIdx = 0, toIdx = 1, refocus = false) {
    if (this.drag?.active) return;
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= this.items.length || toIdx >= this.items.length) return;
    const n = ++this.seq;
    const a = this.rowEls[fromIdx], b = this.rowEls[toIdx];
    const ra = at(a), rb = at(b);
    const dy = (toIdx - fromIdx) * SLOT_H;

    // Beat 2: LIFT!
    a.classList.add('lifted');
    this.ry[fromIdx].to = -6;
    this.rrot[fromIdx].to = -5.2;
    puff(ra.x - ra.w * 0.44, ra.y - 16, { size: 8.5, n: 3, vx: -16, vy: -12, life: 0.18, layer: this.back });
    puff(ra.x + ra.w * 0.46, ra.y + 12, { size: 7.5, n: 3, vx:  14, vy:  -6, life: 0.18, layer: this.back });
    sfx('fuwa', ra.x + 8, ra.y - 48, { size: 82, rot: -0.08, life: 0.17, col: fx.P.shade });

    // Beat 3: DRAG ACROSS + SWAP SMEAR + PINK BRACKETS!
    later(185, () => {
      if (n !== this.seq) return;
      b.classList.add('hop');
      this.ry[fromIdx].to = dy * 0.78;
      this.rrot[fromIdx].to = -2.2;
      this.ry[toIdx].to = -dy;
      this.rrot[toIdx].x = -10; this.rrot[toIdx].to = 0;
      this.br.style.top = `${toIdx * SLOT_H - 4}px`;
      this.br.classList.add('show');
      windRibbon(rb.x - rb.w * 0.42, rb.y + 16, { len: 122, ang: 2.65, curl: -0.75, thick: 8.5, life: 0.17 });
      windRibbon(rb.x + rb.w * 0.36, rb.y - 12, { len: 112, ang: 0.45, curl:  0.85, thick: 8.5, life: 0.17 });
    });

    // Beat 4 → 5: MECHA LOCK SLAM!
    later(375, () => {
      if (n !== this.seq) return;
      this.br.classList.remove('show');
      const residualY = this.ry[fromIdx].x - dy;
      this.commitMechaLock(fromIdx, toIdx, 0, residualY, refocus);
    });
  }

  frame(dt) {
    for (let i = 0; i < this.rowEls.length; i++) {
      const isDragged = this.drag?.active && this.drag.fromIdx === i;
      const x = isDragged ? this.drag.dx : this.rx[i].step(dt);
      const y = isDragged ? this.drag.dy : this.ry[i].step(dt);
      const r = this.rrot[i].step(dt);
      const sy = this.rsy[i].step(dt);
      const liftSc = isDragged ? 1.03 : 1;
      const sx = (1 + (1 - sy) * 0.16) * liftSc;
      const syf = sy * liftSc;
      const still = !isDragged && Math.abs(x) < 0.2 && Math.abs(y) < 0.2 && Math.abs(r) < 0.08 && Math.abs(sy - 1) < 0.002;
      this.rowEls[i].style.transform = still ? '' : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${syf.toFixed(3)})`;
    }
  }
}
fx.define('sakuga-sortable', SakugaSortable);
}
window.SakugaFX.registerWords({"fuwa":[520,263,"M415 243C434 223 474 158 474 148C474 145 472 142 469 141C468 140 469 139 471 137C477 132 483 132 492 138C507 149 511 160 501 167C499 168 496 172 494 175C483 193 457 225 454 223C454 222 454 221 455 221C456 220 456 220 455 220C454 220 452 221 451 223C449 225 447 226 447 226C447 225 445 226 443 228C440 232 439 231 442 227C443 226 443 225 442 225C441 225 429 235 429 236C429 237 428 237 428 237C427 237 426 238 424 239C420 243 412 249 411 249C410 249 412 246 415 243ZM261 247C261 247 265 243 269 239C294 218 320 180 335 144C345 118 354 82 350 82C338 82 295 95 273 105C267 108 262 110 261 110C260 111 259 112 259 113C259 115 264 142 266 147C268 153 267 157 265 160C263 161 262 162 261 161C260 160 260 160 260 162C261 165 259 167 256 165C255 165 253 164 253 165C252 165 251 165 251 164C250 163 249 163 249 163C249 164 245 162 242 160C235 155 230 149 230 141C225 109 220 89 214 88C212 87 211 85 213 85C214 85 215 84 215 83C216 81 221 79 226 79C230 79 239 83 245 86C252 91 250 91 263 85C286 75 333 63 347 63C348 63 351 62 354 60C359 57 359 57 365 58C379 61 398 79 398 90C398 93 397 94 394 98C389 101 389 103 385 116C376 141 365 166 355 181C348 191 338 205 336 206C334 207 331 210 328 213C325 216 320 219 318 220C316 222 314 223 314 223C313 224 313 224 312 224C312 223 313 221 315 219C317 217 319 215 319 215C319 214 312 219 307 223C306 224 305 225 305 224C304 224 302 225 300 228C294 233 288 237 287 237C287 236 288 235 290 234C291 232 292 231 292 230C291 230 291 230 291 231C291 231 289 233 287 234C284 235 282 237 281 238C280 238 278 239 277 240C276 240 272 242 268 244C261 248 261 248 261 247ZM58 238C58 238 59 236 61 235C68 229 96 200 96 198C96 197 104 185 110 178C113 174 116 170 116 169C117 167 118 166 118 166C119 166 120 164 121 162C122 160 125 155 128 150C137 134 151 105 157 86C161 75 168 49 168 48C167 47 143 56 126 64C102 74 87 82 73 91C58 101 55 102 42 98C30 94 13 81 15 76C15 75 15 74 15 73C16 70 22 69 26 70C33 72 42 69 64 59C68 57 72 55 74 54C76 54 82 51 88 49C106 41 154 25 163 23C166 23 168 22 169 20C173 15 184 12 188 15C193 18 214 35 216 38C219 43 219 49 216 52C214 54 212 55 212 55C210 55 206 63 200 78C197 87 193 97 191 100C189 104 186 110 184 115C182 120 180 124 179 124C178 124 178 125 178 126C178 127 176 130 174 132C172 133 171 135 172 135C172 135 173 134 173 134C174 133 174 133 174 134C174 134 173 136 172 137C170 137 169 139 170 139C170 140 169 140 169 140C168 140 167 141 166 142C165 143 164 145 164 145C162 147 160 151 161 152C161 152 162 153 162 153C162 154 161 154 161 154C159 153 156 157 155 161C154 163 154 163 155 162C156 161 156 161 156 162C156 162 155 163 154 164C152 165 149 168 147 172C146 174 144 177 142 179C140 181 139 183 140 183C140 184 139 185 139 186C137 187 137 187 137 186C137 185 133 189 129 193C121 201 115 206 122 199C123 197 126 193 128 190C130 188 132 185 134 184C137 181 141 172 140 172C139 172 137 174 136 176C135 178 132 182 129 185C127 187 125 189 125 190C125 190 123 192 121 194C119 197 117 199 117 199C117 200 113 202 112 202C112 202 114 199 116 197C118 195 120 193 120 192C119 192 113 198 105 205C89 221 90 220 92 218C92 216 94 214 96 212C100 208 100 207 96 211C82 224 77 228 76 226C75 225 74 226 72 228C65 235 58 240 58 238ZM410 193C403 192 396 180 394 168C393 162 392 158 390 156C388 152 388 152 390 151C394 148 406 151 412 157C415 161 415 161 418 155C420 151 423 148 421 152C420 156 420 171 421 177C425 190 421 195 410 193ZM438 178C432 175 427 168 426 159C425 154 425 150 424 150C422 146 421 142 422 140C426 136 440 141 444 149C447 152 448 153 451 150C453 147 461 142 463 142C463 142 462 144 459 147C451 154 450 158 452 168C454 177 447 181 438 178ZM144 169C146 167 147 165 146 165C146 165 144 166 143 168C141 171 142 172 144 169ZM153 154C153 153 149 158 149 160C149 160 150 159 151 158C153 156 154 154 153 154Z"],"gachan":[520,256,"M52 242C54 238 54 223 53 222C51 221 52 213 55 191C59 161 61 145 61 144C60 144 47 155 47 156C47 158 40 161 36 161C25 161 7 142 12 135C13 134 13 133 13 132C12 132 13 130 15 129C17 128 21 124 24 121C30 114 32 114 30 119C29 121 29 122 29 122C29 123 38 118 48 113L66 102L69 87C72 62 73 53 72 51C69 47 69 44 71 43C73 42 74 41 75 40C77 33 97 36 105 44C108 47 109 51 106 60C103 68 100 83 101 84C102 85 121 74 123 71C126 66 132 63 136 64C139 64 149 74 155 80C160 86 160 89 157 96C155 100 154 105 151 122C150 130 148 142 146 150C145 157 143 168 142 173C140 190 136 205 134 207C133 208 132 209 132 210C131 213 126 213 119 210C113 208 112 207 107 201C105 197 102 193 102 193C102 192 100 190 98 188C96 185 95 184 96 184C103 187 103 185 94 179C90 176 92 175 98 179C102 181 102 181 102 179L101 177L105 179C113 184 112 184 115 163C121 115 122 107 120 108C118 108 99 120 96 122C94 123 93 127 88 150C82 185 78 201 77 201C76 201 76 198 78 189C80 180 80 175 79 176C79 177 78 181 77 185C75 195 71 213 70 212C70 212 68 214 67 216C66 220 63 222 64 218C65 217 65 216 64 216C64 215 62 218 61 221C60 224 59 227 59 227C59 227 58 229 57 232C55 241 54 245 53 245C52 245 52 244 52 242ZM186 222C185 222 187 219 190 215C199 200 211 170 215 149C217 142 218 137 218 136C217 136 196 146 190 150C180 156 175 155 164 145C154 135 156 131 171 127C173 126 182 123 191 120C200 116 211 112 214 111L221 109L221 101C221 97 221 93 221 93C220 93 217 95 213 97C204 101 199 101 206 97C213 93 211 94 201 98C190 103 189 103 194 99C199 95 197 95 184 102C170 108 169 108 178 101C182 98 188 92 192 88C196 84 207 73 217 64C239 44 241 42 239 39C236 37 237 35 241 35C243 35 245 35 245 34C246 32 254 35 256 37C267 50 267 50 267 55C267 58 267 59 264 61C257 66 241 79 241 80C241 80 242 81 244 82C250 84 251 87 249 95C249 97 249 99 249 99C253 99 270 92 270 91C270 88 275 88 285 90C295 93 300 97 298 102C297 103 297 104 298 105C300 108 293 112 285 113C280 114 247 124 247 125C246 125 245 131 244 139C241 161 232 183 222 196C216 204 214 206 217 200C221 193 221 193 215 200C212 203 209 207 208 208C205 211 203 210 205 207C206 206 204 208 200 211C188 222 186 223 186 222ZM290 214C288 211 285 201 283 193C280 184 278 176 278 176C277 176 275 178 272 180C265 187 261 187 252 179C248 175 248 174 248 170C249 165 251 163 253 164C255 165 268 159 272 155C272 155 271 150 269 144C265 131 265 130 272 128C280 125 287 130 287 138C287 148 287 147 299 142C304 139 310 136 311 135C314 132 318 132 325 136C332 141 334 147 328 152C327 153 323 157 320 162C314 171 304 180 302 180C301 180 301 179 303 179C304 177 304 177 303 177C302 177 301 178 300 178C297 182 298 179 302 169C304 163 306 158 306 158C305 158 297 162 294 165L292 166L294 175C300 197 301 208 299 212C298 214 298 214 296 212C295 208 295 210 296 215C297 219 297 221 295 219C294 218 294 218 294 219C294 222 292 220 290 214ZM446 210C437 206 435 201 439 194C440 192 442 188 444 184L448 176L453 179C455 181 458 184 460 186L462 189L459 199C455 212 452 214 446 210ZM414 198C406 196 406 194 411 182C417 170 419 167 421 169C422 170 424 171 425 171C429 172 432 177 432 182C430 198 425 202 414 198ZM358 198C351 196 340 187 336 181C334 177 337 160 341 158C341 157 342 159 343 161C344 163 345 165 346 165C350 165 378 132 397 105C409 88 412 85 407 96C405 99 404 101 405 100C407 97 419 79 427 68C433 59 435 59 430 68C428 71 427 74 428 74C428 74 427 75 427 77C426 78 425 79 425 80C426 80 424 85 420 91C414 103 413 105 420 95C422 91 424 88 425 88C425 89 424 90 424 91C421 94 422 96 424 93C433 81 408 131 390 162C385 170 378 181 376 186C371 196 365 200 358 198ZM458 172C458 172 458 170 458 168C460 160 459 159 457 162C456 163 455 164 454 164C454 163 454 162 456 161C457 160 457 159 457 158C456 158 456 158 456 159C456 159 456 160 455 160C454 160 454 159 454 159C454 154 479 81 486 65C489 60 491 57 493 59C493 60 494 59 495 58C497 55 498 55 500 59C500 61 502 64 504 65C511 70 511 74 499 98C495 107 492 114 492 115C492 116 478 145 474 152C469 161 466 163 469 155C473 147 470 150 464 162C461 168 458 173 458 172ZM431 161C431 160 431 159 430 159C429 158 429 157 429 155C429 153 429 153 428 154C427 155 426 156 426 155C425 155 427 143 428 141C429 141 429 140 428 140C427 140 427 139 427 138C427 135 451 49 453 42C455 39 457 38 459 40C459 41 460 41 460 41C461 40 464 42 467 43C480 50 480 51 466 90C449 132 437 160 437 153C437 152 436 154 434 157C432 163 430 165 431 161ZM146 141C147 138 147 137 146 139C146 140 145 143 145 147C144 153 145 149 146 141ZM262 116C265 115 268 114 269 114C269 113 261 115 257 117C253 119 256 118 262 116ZM364 107C360 105 356 104 355 104C353 104 342 101 337 99C335 98 333 96 331 94C329 92 327 90 326 88C324 87 324 86 325 85C326 84 327 81 327 77C328 70 330 67 333 69C335 70 335 70 335 68C334 65 337 66 345 69C358 76 373 91 375 100C375 102 376 105 377 106C380 110 379 111 374 108L371 106L371 108C372 111 372 111 364 107ZM163 77C161 75 159 73 157 73C154 72 150 65 145 47C136 21 137 19 156 26C161 28 163 29 164 32C167 36 173 57 173 62C173 66 171 71 169 70C168 70 167 73 168 78C168 82 168 82 163 77ZM182 60C178 52 174 43 169 27C165 16 165 16 166 13C168 11 169 11 171 11C172 12 176 12 179 13C182 14 185 15 187 16C191 20 200 46 197 48C197 48 196 50 195 52C193 57 189 61 188 59C186 58 186 59 186 62L186 66L182 60Z"]});
component(window.SakugaFX);
})();
