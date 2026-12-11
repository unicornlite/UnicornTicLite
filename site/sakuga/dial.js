// Sakuga VFX dial asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Overdrive Tachometer Dial (<sakuga-dial>):
// Escalating energy as you approach Overdrive — calm & rock-steady at low RPM, progressive needle vibration + crackling sparks/lightning/steam & filling redline arc as you climb through Turbo,
// erupting into a MASSIVE Overdrive Burst (double-layer starburst + 4 Yoshinari exhaust plumes + twin roaring flames + shockwave ring + 4 anime lightning bolts + 8 Yutapon 3D cubes + ドドド!!)
// with sustained fierce redline needle shake & live sparks at 2.0 · MAX! Works on BOTH direct gauge scrubbing AND preset buttons!
(() => {
function component(fx) {
const { Spring, clamp, later, at, animeBolt, dialBackfire, inkBurst, yutaponCubes, puff, lines, ticks, kira, sfx } = fx;

const MIN_ANG = -124, MAX_ANG = 124; // degrees from 12 o'clock (-124° lower-left → +124° lower-right)
const degToRad = (d) => ((d - 90) * Math.PI) / 180;
const arcD = (cx, cy, r, a0, a1) => {
  if (Math.abs(a1 - a0) < 1) return '';
  const r0 = degToRad(a0), r1 = degToRad(a1);
  const x0 = cx + Math.cos(r0) * r, y0 = cy + Math.sin(r0) * r;
  const x1 = cx + Math.cos(r1) * r, y1 = cy + Math.sin(r1) * r;
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} ${a1 >= a0 ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};
const wedgeD = (cx, cy, r, a0, a1) => {
  if (Math.abs(a1 - a0) < 2) return '';
  const r0 = degToRad(a0), r1 = degToRad(a1);
  const x0 = cx + Math.cos(r0) * r, y0 = cy + Math.sin(r0) * r;
  const x1 = cx + Math.cos(r1) * r, y1 = cy + Math.sin(r1) * r;
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} ${a1 >= a0 ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
};

class SakugaDial extends fx.Base {
  static delegates = true;
  static observedAttributes = ['value'];
  static css = `
    :host { display: inline-block; width: 210px; }
    .wrap { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; user-select: none; -webkit-user-select: none; }
    .gauge { position: relative; width: 176px; height: 148px; cursor: grab; touch-action: none; will-change: transform; }
    .gauge:active { cursor: grabbing; }
    svg.dial { width: 100%; height: 100%; overflow: visible; }
    .arc-sh { fill: none; stroke: var(--sk-soft); stroke-width: 11; stroke-linecap: round; }
    .arc-red { fill: none; stroke: var(--sk-acc); stroke-width: 14; stroke-linecap: butt; opacity: 0; transition: opacity .08s; }
    .arc-red.show { opacity: 1; }
    .arc-out { fill: none; stroke: var(--sk-ink); stroke-width: 3.4; stroke-linecap: round; }
    .ticks line { stroke: var(--sk-ink); stroke-linecap: round; }
    .smear-a { fill: #e3e0ff; opacity: 0; }
    .smear-b { fill: #c6c1ff; opacity: 0; }
    .smear-c { fill: #a49ef8; opacity: 0; }
    .smear-lines { fill: none; stroke: var(--sk-ink); stroke-width: 2.2; stroke-linecap: round; opacity: 0; }
    .shake-ghost { fill: #ff5fa8; opacity: 0; }
    .shake-lines { fill: none; stroke: var(--sk-ink); stroke-width: 2.0; stroke-linecap: round; opacity: 0; }
    .needle { fill: var(--sk-ink); }
    .hub { fill: var(--sk-ink); }
    .read { position: absolute; left: 0; right: 0; bottom: 16px; text-align: center; font: 900 15px/1 -apple-system, "Segoe UI", system-ui, sans-serif; color: var(--sk-ink); pointer-events: none; transition: color .1s; }
    .read.hot { color: var(--sk-acc); }
    .presets { display: flex; gap: 6px; }
    .presets button { padding: 5px 10px; border: 2px solid var(--sk-ink); border-radius: 9px; background: var(--sk-card); color: var(--sk-ink); font: 700 11.5px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; }
    .presets button:hover { background: #efeeff; }
    .presets button.hot { border-color: var(--sk-acc); color: var(--sk-acc); }
  `;

  get value() { return this._val ?? 0.4; }
  set value(v) { this.setValue(v, true); }

  render() {
    const cx = 88, cy = 88, R = 74;
    const tks = [];
    for (let i = 0; i <= 24; i++) {
      const a = MIN_ANG + (i / 24) * (MAX_ANG - MIN_ANG);
      const rad = degToRad(a);
      const major = i % 4 === 0;
      const r0 = R - (major ? 14 : 8), r1 = R - 2;
      tks.push(`<line x1="${(cx + Math.cos(rad) * r0).toFixed(1)}" y1="${(cy + Math.sin(rad) * r0).toFixed(1)}" x2="${(cx + Math.cos(rad) * r1).toFixed(1)}" y2="${(cy + Math.sin(rad) * r1).toFixed(1)}" stroke-width="${major ? 2.8 : 1.7}"/>`);
    }
    return `<div class="wrap">
      <div class="gauge" part="gauge" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="2" aria-valuenow="0.4" aria-label="Overdrive dial">
        <svg class="dial" viewBox="0 0 176 148" aria-hidden="true">
          <path class="arc-sh" d="${arcD(cx - 2, cy + 3, R + 2, MIN_ANG, -55)}"/>
          <circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--sk-card)"/>
          <path class="arc-red" d=""/>
          <path class="smear-a" d=""/>
          <path class="smear-b" d=""/>
          <path class="smear-c" d=""/>
          <path class="smear-lines" d=""/>
          <path class="shake-lines" d=""/>
          <g class="ticks">${tks.join('')}</g>
          <path class="arc-out" d="${arcD(cx, cy, R, MIN_ANG, MAX_ANG)}"/>
          <g class="ptr-ghost" transform="translate(88 88) rotate(-74)">
            <polygon class="shake-ghost" points="-4,6 0,-60 4,6"/>
          </g>
          <g class="ptr" transform="translate(88 88) rotate(-74)">
            <polygon class="needle" points="-5,10 0,-60 5,10"/>
            <circle class="hub" cx="0" cy="0" r="9.5"/>
          </g>
        </svg>
        <div class="read">0.4 · Calm</div>
      </div>
      <div class="presets">
        <button type="button" data-v="0.4">Calm</button>
        <button type="button" data-v="1.8">Turbo</button>
        <button type="button" class="hot" data-demo="1">Overdrive ▶</button>
      </div>
    </div>`;
  }

  setup() {
    this.gauge = this.$('.gauge');
    this.ptr = this.$('.ptr');
    this.ptrGhost = this.$('.ptr-ghost');
    this.shakeGhost = this.$('.shake-ghost');
    this.shakeLines = this.$('.shake-lines');
    this.arcRed = this.$('.arc-red');
    this.smA = this.$('.smear-a');
    this.smB = this.$('.smear-b');
    this.smC = this.$('.smear-c');
    this.smL = this.$('.smear-lines');
    this.read = this.$('.read');
    this.back = this.backLayer();

    this._val = 0.4;
    this.seq = 0;
    this._t = 0;
    this._fxAcc = 0;
    this._burstShake = 0;
    this._burstCd = 0;
    this.ang = new Spring(this.valToAng(0.4), 260, 14);
    this.trailAng = this.ang.x;
    this.sy = new Spring(1, 520, 14);
    this.pop = new Spring(1, 360, 13);

    this.$$('[data-v]').forEach((b) => b.addEventListener('click', () => {
      this.seq++;
      this.setValue(+b.dataset.v, true);
    }));
    this.$('[data-demo]').addEventListener('click', () => this.simulateOverdrive());

    // Direct drag/click scrubbing right on the gauge with FULL live escalating FX & Overdrive burst!
    const fromPtr = (e) => {
      const r = this.gauge.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width * 0.5), dy = e.clientY - (r.top + r.height * 0.59);
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      if (deg > 180) deg -= 360;
      const u = clamp((deg - MIN_ANG) / (MAX_ANG - MIN_ANG));
      return Math.round(u * 20) / 10;
    };
    let down = false;
    this.gauge.addEventListener('pointerdown', (e) => {
      down = true;
      this.seq++;
      try { this.gauge.setPointerCapture(e.pointerId); } catch {}
      this.setValue(fromPtr(e), true);
    });
    this.gauge.addEventListener('pointermove', (e) => {
      if (!down) return;
      const v = fromPtr(e);
      if (v !== this._val) this.setValue(v, true, true);
    });
    this.gauge.addEventListener('pointerup', () => { down = false; });
    this.gauge.addEventListener('pointercancel', () => { down = false; });
  }

  valToAng(v) { return MIN_ANG + (clamp(v, 0, 2) / 2) * (MAX_ANG - MIN_ANG); }

  tagFor(v) {
    if (v >= 1.95) return `${v.toFixed(1)} · MAX`;
    if (v >= 1.4)  return `${v.toFixed(1)} · Turbo`;
    if (v >= 1.0)  return `${v.toFixed(1)} · Rev`;
    return `${v.toFixed(1)} · Calm`;
  }

  updateRedArc(v) {
    if (v >= 1.95) {
      this.arcRed.setAttribute('d', arcD(88, 88, 67, MIN_ANG, MAX_ANG));
      this.arcRed.classList.add('show');
    } else if (v >= 1.05) {
      // Progressive hot-pink redline arc charging upward with the needle as you approach Overdrive!
      const tipA = Math.max(8, this.valToAng(v));
      this.arcRed.setAttribute('d', arcD(88, 88, 67, 0, tipA));
      this.arcRed.classList.add('show');
    } else {
      this.arcRed.classList.remove('show');
    }
    this.read.classList.toggle('hot', v >= 1.95);
  }

  // BIG OVERDRIVE BURST ANIMATION! Fires on both Overdrive ▶ AND manual drag all the way to 2.0 MAX!
  triggerOverdriveBurst() {
    const c = at(this.gauge);
    this.sy.x = 0.74; this.sy.to = 1;
    this.pop.x = 1.20; this.pop.to = 1;
    this._burstShake = 1.0;
    this._burstCd = 0.45;

    // 1. Massive double-layer lavender + hot-pink anime impact starburst behind the entire dial!
    inkBurst(c.x, c.y + 6, { r: 128, spikes: 16, life: 0.40, doubleLayer: true, layer: this.back });
    // 2. Upgraded big Overdrive backfire: 4 Yoshinari exhaust plumes + twin roaring hot-pink flames + shockwave ring + 4 radial lightning bolts!
    dialBackfire(c.x, c.y + 8, 74, { life: 0.44, big: true });
    // 3. Tumbling 3D Yutapon cubes erupting out across upper fan!
    yutaponCubes(c.x, c.y - 36, { n: 8, speed: 230, size: 12.2, life: 0.42, grav: 215, spread: 58, dir: -Math.PI / 2, arc: 2.1, focal: 175 });
    // 4. Radial speed bursts framing the dial rim!
    ticks(c.x, c.y + 6, { n: 10, r: 76, len: 24, fan: Math.PI * 1.4, dir: -Math.PI / 2, life: 0.30 });
    sfx('dododo', c.x + 2, c.y - 96, { size: 148, rot: -0.05, life: 0.36 });
  }

  setValue(v, withFx = true, scrubbing = false) {
    const next = clamp(Math.round(v * 10) / 10, 0, 2);
    const prev = this._val;
    this._val = next;
    this.ang.to = this.valToAng(next);
    this.read.textContent = this.tagFor(next);
    this.gauge.setAttribute('aria-valuenow', String(next));
    this.updateRedArc(next);

    if (withFx) {
      const c = at(this.gauge);
      const enteredMax = next >= 1.95 && (prev < 1.95 || !scrubbing);
      const enteredTurbo = next >= 1.4 && next < 1.95 && (prev < 1.4 || (!scrubbing && Math.abs(next - prev) >= 0.4));

      if (enteredMax && this._burstCd <= 0) {
        this.triggerOverdriveBurst();
      } else if (enteredTurbo) {
        this.sy.x = 0.90; this.sy.to = 1;
        animeBolt(c.x + 42, c.y - 42, c.x + 96, c.y - 102, { width: 14, color: 'pink', life: 0.24 });
        animeBolt(c.x + 56, c.y - 24, c.x + 106, c.y - 58, { width: 11, color: 'pink', life: 0.22 });
        lines(c.x + 64, c.y - 22, { n: 5, dir: -0.45, len: 38, spread: 34, life: 0.22 });
        sfx('buon', c.x - 16, c.y - 84, { size: 118, rot: -0.10, life: 0.22 });
      } else if (scrubbing && next > prev && next >= 1.0) {
        // Immediate tactile spark feedback as you scrub closer to Overdrive!
        const rad = degToRad(this.valToAng(next));
        const tx = c.x + Math.cos(rad) * 72, ty = c.y + 12 + Math.sin(rad) * 72;
        ticks(tx, ty, { n: 3, dir: rad, r: 4, len: 14 + (next - 1) * 10, fan: 0.85, life: 0.16 });
        if (next >= 1.6) {
          animeBolt(tx, ty, tx + Math.cos(rad) * 44, ty + Math.sin(rad) * 44, { width: 9.5, color: 'pink', life: 0.16 });
        }
      }
    }
    this.emit('change', { value: next });
  }

  // Full 5-beat Overdrive Sequence:
  // Calm → Whip Turn (smear fan + ビュン!) → Turbo Redline (climbing active needle shake + bolts + ブォン!!) → HUGE OVERDRIVE BURST (ドドド!!) → Sustained roaring Overdrive needle shake + sparks!
  simulateOverdrive() {
    const n = ++this.seq;
    this._burstCd = 0;
    this._burstShake = 0;
    this.setValue(0.4, false);
    this.ang.x = this.trailAng = this.valToAng(0.4);
    const c = at(this.gauge);

    // Beat 2: WHIP TURN! Sweeping needle + curved multi-frame flat-lavender smear fan + ビュン!
    later(20, () => {
      if (n !== this.seq) return;
      this._val = 1.3;
      this.ang.to = this.valToAng(1.3);
      this.ang.v = 1180;
      this.updateRedArc(1.3);
      this.read.textContent = '';
      sfx('byun', c.x + 4, c.y + 44, { size: 102, rot: -0.08, life: 0.17 });
    });

    // Beat 3: APPROACHING OVERDRIVE / REDLINE (1.8 · Turbo)! Active needle shake + hot-pink lightning bolts + ブォン!!
    later(205, () => {
      if (n !== this.seq) return;
      this.setValue(1.8, true);
    });

    // Beat 4: MASSIVE OVERDRIVE BURST (2.0 · MAX)! Double starburst + 4 plumes + roaring flames + shockwave + 4 bolts + 8 3D cubes + ドドド!!
    later(445, () => {
      if (n !== this.seq) return;
      this._burstCd = 0;
      this.setValue(2.0, true);
    });

    // Beat 5: OVERDRIVE ACTIVE! Needle keeps shaking fiercely at 2.0 · MAX with live crackling sparks + hot-pink glints!
    later(845, () => {
      if (n !== this.seq) return;
      kira(c.x + 74, c.y - 52, { r: 17, life: 0.85 });
      later(55, () => {
        if (n !== this.seq) return;
        kira(c.x + 92, c.y - 30, { r: 9.5, life: 0.72 });
      });
    });
  }

  // Emit progressive ambient sparks/bolts/steam scaled smoothly by proximity to Overdrive!
  emitHeatPulse(heat) {
    const r = this.gauge.getBoundingClientRect();
    if (r.width === 0 || r.bottom < 0 || r.top > window.innerHeight) return;
    const c = { x: r.left + r.width * 0.5, y: r.top + r.height * 0.59 };
    const rad = degToRad(this.ang.x);
    const tipX = c.x + Math.cos(rad) * 70, tipY = c.y + Math.sin(rad) * 70;

    if (heat >= 0.96) {
      // OVERDRIVE MAX: continuous crackling bolts, hot-pink spark bursts, & sizzling lower vent steam!
      const side = Math.random() < 0.5 ? -1 : 1;
      const bAng = -Math.PI * 0.5 + side * (0.45 + Math.random() * 0.95);
      const bx0 = c.x + Math.cos(bAng) * 68, by0 = c.y + Math.sin(bAng) * 68;
      animeBolt(bx0, by0, bx0 + Math.cos(bAng) * 44, by0 + Math.sin(bAng) * 44, { width: 10.5, color: Math.random() < 0.72 ? 'pink' : 'lav', life: 0.16 });
      ticks(tipX, tipY, { n: 3, dir: rad + (Math.random() - 0.5) * 0.6, r: 5, len: 18, fan: 0.9, life: 0.16 });
      puff(c.x + side * 68, c.y + 20, { size: 7.5, n: 2, vx: side * 42, vy: -18, life: 0.22, layer: this.back });
      if (Math.random() < 0.35) kira(c.x + side * (62 + Math.random() * 24), c.y - 36 - Math.random() * 28, { r: 10 + Math.random() * 5, life: 0.34 });
    } else if (heat >= 0.52) {
      // TURBO / APPROACHING OVERDRIVE (1.4 .. 1.9): crackling rim sparks, mini lightning, & speed lines!
      ticks(tipX, tipY, { n: 2 + (heat > 0.75 ? 1 : 0), dir: rad, r: 4, len: 14 + heat * 8, fan: 0.85, life: 0.16 });
      if (heat >= 0.68 || Math.random() < 0.55) {
        const bAng = rad + (Math.random() - 0.5) * 0.55;
        const bx0 = c.x + Math.cos(bAng) * 66, by0 = c.y + Math.sin(bAng) * 66;
        animeBolt(bx0, by0, bx0 + Math.cos(bAng) * (28 + heat * 20), by0 + Math.sin(bAng) * (28 + heat * 20), { width: 8.5 + heat * 2.5, color: 'pink', life: 0.15 });
      }
      if (Math.random() < 0.55) {
        const side = Math.random() < 0.5 ? -1 : 1;
        puff(c.x + side * 66, c.y + 22, { size: 6.5, n: 2, vx: side * 28, vy: -14, life: 0.20, layer: this.back });
      }
    } else {
      // WARMING UP / REVVING (0.95 .. 1.35): subtle energetic ticks & tiny steam puff
      ticks(tipX, tipY, { n: 2, dir: rad, r: 4, len: 11, fan: 0.7, life: 0.14 });
    }
  }

  frame(dt) {
    this._t += dt;
    if (this._burstCd > 0) this._burstCd = Math.max(0, this._burstCd - dt);
    if (this._burstShake > 0) this._burstShake = Math.max(0, this._burstShake - dt * 2.4);

    const a = this.ang.step(dt);
    const y = this.sy.step(dt), p = this.pop.step(dt);
    this.trailAng += (a - this.trailAng) * Math.min(1, dt * 11);
    const delta = a - this.trailAng;

    // Continuous escalating heat (0 at Calm <= 0.75 → 1.0 at Overdrive 2.0 MAX!)
    const heat = clamp((this._val - 0.75) / 1.25);
    let jitterDeg = 0;
    if (heat > 0.02 || this._burstShake > 0.01) {
      const freq = 34 + heat * 36;
      const amp = heat * heat * 6.8 + this._burstShake * 5.2;
      jitterDeg = (
        Math.sin(this._t * freq) * 0.55 +
        Math.sin(this._t * freq * 1.73 + 1.1) * 0.30 +
        Math.cos(this._t * freq * 2.41 + 2.3) * 0.15
      ) * amp;
    }

    const renderA = a + jitterDeg;
    this.ptr.setAttribute('transform', `translate(88 88) rotate(${renderA.toFixed(2)})`);

    // Crisp visual needle-shake echo & vibration arcs flanking the roaring needle as heat climbs!
    if (heat >= 0.36 || this._burstShake > 0.08) {
      const echoSpan = 4.5 + heat * 8.5 + this._burstShake * 5;
      const ghostA = a - jitterDeg * 1.15;
      this.ptrGhost.setAttribute('transform', `translate(88 88) rotate(${ghostA.toFixed(2)})`);
      this.shakeGhost.style.opacity = String(Math.min(0.42, 0.16 + heat * 0.24));
      this.shakeLines.setAttribute('d', `${arcD(88, 88, 56, renderA - echoSpan, renderA - 3.5)} ${arcD(88, 88, 56, renderA + 3.5, renderA + echoSpan)} ${arcD(88, 88, 84, renderA - echoSpan * 1.15, renderA + echoSpan * 1.15)}`);
      this.shakeLines.style.opacity = String(Math.min(1, 0.45 + heat * 0.55));
    } else {
      this.shakeGhost.style.opacity = '0';
      this.shakeLines.style.opacity = '0';
    }

    // Curved multi-frame lavender smear fan during fast needle sweeps
    if (Math.abs(delta) > 6) {
      const a0 = this.trailAng, a1 = a;
      this.smA.setAttribute('d', wedgeD(88, 88, 66, a0, a1));
      this.smB.setAttribute('d', wedgeD(88, 88, 66, a0 + delta * 0.35, a1));
      this.smC.setAttribute('d', wedgeD(88, 88, 66, a0 + delta * 0.68, a1));
      this.smL.setAttribute('d', `${arcD(88, 88, 84, a0 - 12, a1 + 8)} ${arcD(88, 88, 92, a0 + 18, a1 + 16)}`);
      this.smA.style.opacity = '1';
      this.smB.style.opacity = '1';
      this.smC.style.opacity = '1';
      this.smL.style.opacity = '1';
    } else {
      this.smA.style.opacity = '0';
      this.smB.style.opacity = '0';
      this.smC.style.opacity = '0';
      this.smL.style.opacity = '0';
    }

    // Escalating live ambient effects as dial gets closer to Overdrive (and roaring at 2.0 MAX!)
    if (heat >= 0.16 && document.visibilityState === 'visible') {
      const interval = heat >= 0.96 ? 0.13 : (0.42 - heat * 0.28);
      this._fxAcc += dt;
      if (this._fxAcc >= interval) {
        this._fxAcc = 0;
        this.emitHeatPulse(heat);
      }
    } else {
      this._fxAcc = 0;
    }

    // Engine micro-rumble + heavy Overdrive burst shake on the gauge body!
    const rumble = (heat > 0.48 ? (heat - 0.48) * 3.1 : 0) + this._burstShake * 7.0;
    const rx = rumble > 0.05 ? Math.sin(this._t * 62) * rumble : 0;
    const ry = rumble > 0.05 ? Math.cos(this._t * 79 + 0.7) * rumble * 0.85 : 0;
    const still = rumble < 0.05 && Math.abs(y - 1) < 0.001 && Math.abs(this.sy.v) < 0.01 && Math.abs(p - 1) < 0.001;
    this.gauge.style.transform = still
      ? ''
      : `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px) scale(${((1 + (1 - y) * 0.22) * p).toFixed(3)}, ${(y * p).toFixed(3)})`;
  }
}
fx.define('sakuga-dial', SakugaDial);
}
window.SakugaFX.registerWords({"byun":[520,254,"M44 242C43 241 39 240 36 239C32 238 28 236 25 233C22 231 17 227 15 225C10 221 10 219 13 215C14 213 15 208 16 205C17 201 19 189 21 177C24 165 26 156 25 156C25 156 23 157 20 158C11 162 11 159 21 153C24 151 27 150 27 150C27 146 38 106 42 92C48 73 49 68 46 76C43 81 41 84 42 79C45 66 58 44 63 46C64 46 65 45 66 44C69 39 71 41 77 53C83 65 84 70 82 74C78 80 65 122 67 121C72 119 110 91 120 82L126 77L122 77C116 77 117 75 125 73C128 72 133 70 136 69C152 64 156 67 159 80C161 87 161 88 160 90C157 94 138 108 118 120C100 132 97 134 99 131C101 128 101 128 84 138C74 143 68 146 68 145C67 144 58 148 58 150C58 150 56 158 54 167C49 193 47 204 47 205C48 206 86 187 105 176C116 169 129 162 130 162C132 162 120 170 108 177C105 179 103 181 102 181C102 182 106 180 145 159C171 145 173 144 173 146C173 147 166 154 159 159C155 162 154 165 157 163C161 161 160 163 155 167C152 169 150 172 150 173C150 179 90 220 61 235C57 237 53 239 52 241C49 243 48 243 44 242ZM427 214C426 214 425 213 425 213C424 215 419 211 419 209C419 207 419 207 418 207C417 208 416 207 416 206C416 205 415 205 414 205C413 206 413 205 415 199C419 188 427 174 428 177C428 178 429 178 430 177C431 176 431 176 433 177C435 178 436 178 436 177C440 173 448 178 447 183C445 193 442 204 440 208C437 215 430 218 427 214ZM174 210C168 208 162 204 159 198C157 195 165 188 171 187C174 186 180 184 184 182C188 180 199 176 207 173C216 170 223 167 224 166C224 166 225 162 226 158C227 153 228 147 229 144C229 140 230 137 230 137C229 137 219 143 214 147C204 155 199 154 188 145C185 141 184 141 185 137C185 130 186 127 189 128C191 128 198 125 207 121C215 117 225 112 229 111C232 109 237 107 239 106C245 102 248 102 255 109C265 118 265 116 251 145C247 153 244 159 244 160C245 160 249 159 255 157C260 155 267 154 270 153C273 153 277 152 280 152C284 151 287 151 283 153C274 156 274 156 284 154C298 152 302 152 300 153C299 154 295 156 293 157C290 157 285 159 283 161C275 166 274 166 267 168C264 169 261 170 261 171C261 172 262 172 262 172C285 164 287 165 267 172C260 175 253 178 250 179C247 181 239 184 232 188C210 197 199 203 193 207C187 213 185 213 174 210ZM319 209C312 206 304 198 301 194C298 188 300 176 306 167L309 163L309 167C310 174 312 173 322 164C337 151 377 112 392 95C400 86 407 79 408 78C411 76 411 76 405 84C395 97 399 92 429 60C439 50 446 42 447 42C447 43 441 53 435 60C433 63 431 65 432 64C433 63 434 63 434 63C434 65 421 83 416 90C412 95 412 95 420 87C430 76 432 75 426 83C424 86 422 89 422 90C422 90 423 88 425 86C430 79 430 82 424 91C412 111 392 138 368 167C356 182 349 192 346 198C343 203 342 204 337 209C332 213 327 213 319 209ZM439 165C440 159 441 153 442 150C442 149 442 149 441 150C439 154 439 149 443 137C445 130 448 120 449 116C450 112 452 105 453 101C455 97 456 93 456 93C456 92 452 103 447 117C439 141 438 145 437 144C435 143 470 35 473 28C476 23 484 18 486 20C487 22 487 22 489 19C492 14 497 14 499 18C499 21 500 22 502 22C512 22 511 30 493 68C485 84 482 90 478 102C470 123 459 143 457 141C456 140 451 147 445 158C439 169 437 172 439 165ZM167 106C167 96 167 90 166 92C164 97 164 82 167 67C171 40 178 20 183 23C184 24 185 23 187 23C190 21 191 21 192 23C192 23 194 26 195 28C199 34 199 34 192 56C185 77 181 85 177 89C176 90 174 96 172 100C168 112 167 113 167 106ZM341 98C337 97 331 96 328 95C303 93 300 91 293 83C289 79 289 76 291 74C293 74 293 73 292 69C291 66 291 65 292 64C293 64 293 63 292 62C290 60 292 59 297 59C301 60 302 60 301 59C297 55 303 56 315 61C323 65 348 80 347 81C346 81 345 80 343 79C336 75 338 78 345 82C349 85 352 87 352 88C351 88 353 91 356 93C362 98 362 100 356 97C351 95 350 94 352 97C353 98 353 98 351 98C349 97 346 97 345 96L342 96L345 97C348 99 351 101 349 101C349 101 345 100 341 98ZM194 90C196 86 198 71 198 70C197 69 197 70 197 71C196 75 194 75 194 72C195 71 196 64 198 57C203 32 213 9 217 14C218 15 218 15 219 14C221 11 226 12 227 14C227 16 228 17 229 17C231 17 232 18 233 20C234 25 234 27 226 44C222 52 218 61 217 64C214 70 212 72 213 68L213 66L212 68C211 69 210 70 210 70C209 70 207 72 206 75C202 84 198 90 197 89C196 88 196 88 196 89C196 90 196 91 195 92C194 92 194 92 194 90Z"],"buon":[520,275,"M60 264C60 263 62 260 64 256C71 244 77 231 86 211C91 201 96 188 99 183C108 163 129 105 128 105C126 105 83 126 76 131C70 134 65 138 62 142C55 150 50 152 37 148C32 146 29 145 27 142C26 140 22 136 18 132C12 125 10 120 12 119C12 119 13 118 12 118C11 116 13 112 16 111C18 110 22 107 25 104C34 96 41 93 37 99C36 101 35 103 35 103C35 104 55 96 66 91C72 88 87 82 119 70C129 66 135 63 138 61C148 52 155 53 161 63C163 66 167 71 168 73C180 91 181 96 172 103C169 106 164 116 155 137C149 152 135 179 130 188C128 192 125 197 123 199C122 202 121 204 120 204C120 203 125 191 131 179C139 162 137 164 127 184C118 201 104 227 102 228C101 228 101 227 102 225C103 223 103 223 101 225C99 225 98 227 98 227C98 228 98 228 97 228C97 227 96 228 95 229C94 230 93 231 93 231C92 231 91 232 90 234C88 237 84 241 84 239C84 239 84 238 85 238C86 237 87 233 86 233C86 233 84 236 82 240C79 244 77 247 76 247C75 247 73 249 72 251C67 259 60 266 60 264ZM142 241C142 240 144 237 150 231C154 226 176 199 178 195C179 194 183 189 187 184C194 174 202 162 202 162C201 162 190 169 185 173C176 179 172 178 164 165C159 157 161 144 167 142C174 141 179 140 188 136C194 134 203 130 209 128L220 124L220 119C220 114 220 110 217 94C216 88 230 84 240 88C248 91 249 94 246 106C244 117 244 117 252 115C255 115 262 114 268 113C282 111 284 113 275 116C271 118 270 119 271 120C272 121 271 121 269 123C266 124 266 124 267 125C269 125 269 125 267 127L264 129L267 128C273 127 269 130 257 135L244 141L244 160C243 190 244 201 246 209C248 217 247 221 242 230C240 235 240 235 237 234C236 234 233 234 231 233C226 233 223 231 222 229C222 227 218 224 213 220C206 215 204 212 208 213C210 213 210 213 208 211C206 209 205 208 205 207C206 207 205 206 204 205C200 203 203 203 206 205C209 206 210 206 211 205C212 204 212 204 214 205C215 206 217 206 219 206L222 206L221 193C221 185 221 179 220 179C220 179 217 182 214 186C192 211 174 229 172 228C172 227 174 225 176 222C180 219 179 219 171 225C160 234 159 234 162 228L164 224L160 228C154 234 142 242 142 241ZM432 235C428 233 421 226 421 224C421 221 424 212 425 213C425 213 427 211 427 209C428 206 431 202 432 200C434 197 435 194 436 194C436 194 441 199 446 203C451 207 451 209 447 222C442 236 440 238 432 235ZM303 222C295 218 285 207 283 202C282 198 285 187 288 180C292 173 293 173 294 178C295 187 298 186 324 162C344 143 359 128 375 109C387 95 387 94 388 95C388 95 386 99 383 102C381 106 378 109 378 110C375 114 383 106 389 98C393 93 399 87 402 84C405 80 410 74 414 70C417 66 421 63 421 63C422 63 415 75 410 81C406 86 405 89 407 86C412 80 408 89 397 106L391 114L396 109C407 96 409 95 403 104C402 106 400 108 399 109C398 112 402 108 404 104C408 99 407 101 404 108C397 123 372 159 345 192C341 198 336 205 334 208C324 227 317 231 303 222ZM397 220C396 219 394 219 392 219C390 218 386 215 386 212C386 211 396 189 399 186L401 184L402 186C403 187 405 188 406 188C411 188 417 196 415 201C411 219 405 226 397 220ZM114 213C116 210 117 207 118 206C120 206 119 206 116 213C112 221 110 221 114 213ZM447 190C446 190 447 189 447 187C448 184 449 175 448 177C447 179 446 178 446 175L447 172L446 176C445 177 444 179 444 180C444 180 444 181 443 181C440 181 447 155 462 118C482 66 486 56 490 59C491 61 492 61 493 58C496 55 496 55 498 60C499 62 502 65 504 67C512 73 512 77 499 102C491 119 483 136 476 150C471 160 460 178 459 176C459 176 460 174 460 172C461 170 462 168 463 166C464 164 464 164 462 166C459 170 455 176 451 183C449 188 447 191 447 190ZM414 176C414 174 414 173 413 173C412 173 412 173 413 172C413 171 413 170 412 169C412 167 412 167 411 168C409 171 409 168 410 162C411 159 411 154 411 152C411 146 419 118 430 84C433 74 437 62 438 58C444 38 447 33 451 36C452 36 453 36 454 37C455 37 458 38 461 40C463 42 466 44 467 44C470 45 472 51 472 55C471 61 445 126 435 147C426 166 423 170 422 168C422 167 420 170 419 173C415 180 414 181 414 176ZM340 117C339 117 337 116 336 116C335 115 333 115 333 114C332 114 332 114 333 115C335 118 333 118 325 114C320 112 316 110 315 111C314 111 293 104 288 101C286 100 283 96 280 92L276 86L278 84C280 83 280 82 280 76C280 73 280 70 281 70C282 70 282 69 282 67C282 65 282 65 285 65C287 65 289 65 290 65C292 66 292 66 291 64C289 55 312 70 327 87C335 95 335 97 329 92C326 90 326 90 331 96C338 104 340 107 338 107C337 107 338 110 340 113C342 115 344 118 344 118C344 120 341 119 340 117ZM107 111C118 106 129 100 129 99C129 99 124 101 118 104C112 107 105 111 101 113C90 118 95 116 107 111ZM191 87C188 85 186 83 185 84C183 85 177 75 170 58C157 24 158 19 178 27C189 30 190 32 196 50C202 70 203 73 198 77C197 78 196 80 196 81C196 81 196 82 195 82C194 82 194 85 195 88C197 91 195 90 191 87ZM210 64C206 58 202 50 197 34C194 26 192 19 191 18C191 17 191 15 192 14C193 11 197 10 204 12C206 13 210 13 212 14C216 15 219 18 221 25C222 27 224 33 226 38C229 48 230 52 229 52C229 52 228 55 227 58C226 61 224 64 224 63C223 63 223 63 223 64C223 68 221 68 218 67C215 65 215 65 215 67C215 70 213 69 210 64Z"],"dododo":[520,291,"M96 279C88 276 76 264 74 256C73 254 67 232 59 209C45 166 38 144 34 130C29 111 23 97 18 91C12 85 11 82 11 73C12 60 13 58 17 53C19 51 22 47 23 45C25 42 33 35 35 35C36 35 37 33 38 32C40 28 45 26 49 28C55 31 69 54 69 59C68 70 76 121 81 130C81 131 85 132 90 133C94 134 105 137 115 139C125 141 136 144 140 145C146 146 147 147 147 149C147 150 149 152 152 155C156 159 157 161 157 163C157 165 158 168 158 170C162 179 156 185 146 182C144 181 138 181 132 181C124 180 120 180 116 178C110 176 94 173 93 174C92 174 94 182 97 191C102 210 103 212 101 212C100 213 100 213 101 213C102 213 103 214 104 215C105 216 105 217 105 216C104 215 104 214 105 214C106 214 113 234 113 240C114 242 116 248 117 253C120 259 121 262 120 263C119 264 119 267 119 269C119 277 113 281 107 278C106 277 104 277 104 278C101 280 99 280 96 279ZM430 249C422 246 417 238 420 235C420 234 421 232 422 230C422 228 423 227 423 227C424 227 425 225 426 222C428 220 430 215 431 213L434 209L440 214C450 221 450 223 446 236C441 251 437 254 430 249ZM218 243C217 243 215 242 214 242C208 244 195 230 195 221C195 219 193 201 191 182C188 162 185 137 184 124C181 100 179 93 175 87C171 81 174 65 181 60C182 59 185 56 186 54C188 53 191 50 194 49C196 48 200 46 201 45C206 41 210 44 216 59L219 66L217 80C216 92 217 127 218 128C218 128 222 129 226 131C250 140 266 148 266 150C266 152 267 154 268 156C272 162 272 172 269 175C266 177 265 177 260 175C257 174 254 173 251 173C249 172 243 170 237 168C232 165 226 163 224 162L221 162L221 170C223 193 223 193 222 191C221 190 221 190 221 191C222 192 222 194 222 194C222 195 222 195 223 194C225 191 227 202 227 212C227 216 228 221 229 225C229 228 230 232 229 232C229 233 228 235 227 238C225 244 222 246 218 243ZM395 235C393 234 391 233 390 234C388 234 384 230 384 228C384 225 392 208 396 202L398 198L400 200C402 201 403 202 404 202C407 202 411 206 413 209C414 213 414 214 412 221C408 235 402 240 395 235ZM320 222C319 221 317 220 317 220C310 223 300 205 301 194C303 185 303 179 303 160C304 149 305 127 306 111C307 77 307 68 304 62C300 55 305 40 313 36C315 34 319 32 322 30C324 28 327 27 328 27C331 27 331 26 335 25C342 21 344 24 348 40L350 48L347 61C343 72 338 106 340 108C340 109 342 110 343 111C354 116 382 136 382 138C382 139 383 142 384 144C386 148 386 159 383 161C380 164 377 164 372 161C370 159 367 158 365 158C363 158 360 156 356 154C348 148 339 143 337 143C337 143 336 147 336 152C335 157 334 163 334 167C333 172 333 174 334 174C335 174 335 178 335 185C334 191 334 199 334 204C334 211 334 213 333 214C332 215 331 216 331 217C331 219 326 224 324 224C323 224 321 223 320 222ZM62 200C59 188 51 166 51 168C51 170 64 211 65 211C65 210 64 206 62 200ZM445 203C447 199 448 191 447 191C447 191 446 192 445 193C444 194 444 194 444 191C445 188 445 188 443 192C443 194 441 196 441 196C438 196 449 161 466 120C481 83 483 78 485 77C488 75 489 75 490 76C490 77 491 77 493 75L496 72L498 76C499 79 502 83 504 84C508 88 509 93 508 98C504 110 461 192 458 192C457 192 459 187 462 182C462 180 463 179 462 179C462 179 458 185 454 192C447 206 444 209 445 203ZM413 193C412 192 412 191 412 189C413 188 413 187 412 187C411 188 411 187 411 186C411 183 410 182 408 183C407 185 407 184 409 171C409 168 409 166 409 165C408 164 413 147 435 81C443 53 445 50 448 52C449 53 451 53 452 53C453 53 457 55 461 58C474 66 474 67 461 98C434 163 422 187 420 183C420 182 418 185 416 188C414 192 413 194 413 193ZM193 166C192 160 191 155 191 155C191 156 191 161 192 167C193 172 194 177 194 177C194 176 194 171 193 166ZM308 143C309 132 308 128 308 133C307 141 307 162 307 161C308 161 308 153 308 143ZM237 116C235 111 234 106 233 86C232 76 232 65 231 63C230 54 239 50 245 56C246 56 248 58 250 59C256 62 257 65 257 83C256 105 253 115 249 113C248 113 247 114 246 115C245 119 240 119 237 116ZM103 111C97 105 92 88 88 63C87 58 85 52 84 49C82 42 81 39 84 38C84 38 85 37 85 36C85 31 91 30 98 33C101 35 106 37 108 38C116 40 117 43 120 64C124 93 123 108 117 107C116 106 115 107 115 108C115 114 107 116 103 111ZM265 110C262 94 261 83 261 66L261 46L263 44C266 42 267 42 269 43C271 43 274 44 275 44C280 44 286 52 287 60C288 67 284 92 282 94C281 95 280 97 280 98C280 101 276 103 271 103C268 103 268 104 267 108C267 114 265 114 265 110ZM136 97C128 75 127 72 121 36C120 29 119 22 118 21C117 17 123 10 126 11C128 12 132 12 136 13C147 14 153 21 156 34C158 44 157 73 155 75C155 76 154 78 153 80C153 82 152 84 152 85C151 87 143 91 142 90C141 87 140 90 140 96C140 105 139 105 136 97ZM362 101C359 98 358 82 361 64C362 60 362 54 362 50L362 43L366 40C371 36 371 36 378 43C385 49 387 53 387 57C381 87 377 99 372 99C371 99 370 100 369 101C368 103 364 104 362 101ZM388 99C387 95 389 72 390 60C391 55 392 47 393 43C393 35 393 35 397 33C400 32 400 32 404 34C406 35 409 36 409 36C414 36 418 46 418 54C417 63 410 84 407 86C406 86 404 88 404 90C402 93 396 95 394 93C394 91 391 95 391 97C391 98 390 99 390 100C388 102 388 102 388 99Z"]});
component(window.SakugaFX);
})();
