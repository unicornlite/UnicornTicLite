// Sakuga VFX composer asli (MIT, lihat LICENSE); inti bersama dari button.js, tombol demo disembunyikan.
// Sakuga Beam-Launch AI Prompt Composer: typing micro-pulses (カタカタ)
// → 3D compressed lavender piston squash + blazing 8-point hot-pink cross-flare & converging navy tension needles (ignition)
// → ↑ orb rockets straight up on tapered cel exhaust beam + 3D pedestal collar + wide 3D front/back shockwave ring + huge Yoshinari base clouds + blazing pink nose flames + flanking 3D perspective cubes (ドーン!!)
// → cleared input + graceful S-curve smoke wisp flowing into a wavy cel smoke ring
(() => {
function component(fx) {
const { Spring, later, at, esc, ignitionFlare, beamJet, smokeRingWisp, yutaponCubes, ticks, sfx } = fx;

class SakugaComposer extends fx.Base {
  static delegates = true;
  static observedAttributes = ['placeholder'];
  static css = `
    :host { display: inline-block; width: 276px; }
    .wrap { position: relative; display: flex; flex-direction: column; align-items: center; gap: 14px; user-select: none; -webkit-user-select: none; }
    .bar { position: relative; width: 100%; height: 52px; display: flex; align-items: center; gap: 8px; padding: 0 7px 0 16px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 999px; background: var(--sk-card); box-shadow: 5px 6px 0 var(--sk-soft); will-change: transform; }
    input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: 700 14.5px/1.2 -apple-system, "Segoe UI", system-ui, sans-serif; color: var(--sk-ink); }
    input::placeholder { color: var(--sk-dim); font-weight: 600; }
    .socket { position: relative; width: 38px; height: 38px; flex: none; border-radius: 50%; background: #efeeff; display: flex; align-items: center; justify-content: center; }
    .send { position: relative; z-index: 4; width: 38px; height: 38px; border: 0; border-radius: 50%; background: var(--sk-ink); color: var(--sk-card); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; will-change: transform; transition: box-shadow .06s; }
    .send.ignite { box-shadow: 0 9px 0 #b8b3ff, 0 11.5px 0 var(--sk-ink); border: 2px solid var(--sk-ink); }
    .send.gone { opacity: 0; pointer-events: none; }
    .send svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 3.1; stroke-linecap: round; stroke-linejoin: round; }
    .demo-btn { display:none !important; padding: 6px 12px; border: 2px solid var(--sk-ink); border-radius: 9px; background: var(--sk-card); color: var(--sk-ink); font: 700 12px/1 -apple-system, "Segoe UI", system-ui, sans-serif; cursor: pointer; }
    .demo-btn:hover { background: #efeeff; }
  `;

  render() {
    const ph = esc(this.getAttribute('placeholder') || 'Ask anything...');
    return `<div class="wrap">
      <div class="bar" part="bar">
        <input part="input" type="text" placeholder="${ph}" aria-label="${ph}">
        <div class="socket">
          <button class="send" part="button" type="button" aria-label="Send prompt">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 15V5M5 9.5L10 4.5l5 5"/></svg>
          </button>
        </div>
      </div>
      <button class="demo-btn" type="button">Simulate beam send ↑</button>
    </div>`;
  }

  setup() {
    this.bar = this.$('.bar');
    this.inp = this.$('input');
    this.socket = this.$('.socket');
    this.sendBtn = this.$('.send');
    this.back = this.backLayer();

    this.barSy = new Spring(1, 520, 16);
    this.btnY = new Spring(0, 320, 14);
    this.btnSx = new Spring(1, 480, 14);
    this.btnSy = new Spring(1, 480, 14);
    this.btnSc = new Spring(1, 460, 15);
    this.launching = false;
    this.seq = 0;
    this.t = 0;
    this.typeSfxT = -9;

    this.inp.addEventListener('input', () => this.onType());
    this.inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this.send(); }
    });
    this.sendBtn.addEventListener('click', () => this.send());
    this.$('.demo-btn').addEventListener('click', () => this.simulateSend());
  }

  onType() {
    this.barSy.x = 0.94; this.barSy.to = 1;
    this.btnSc.x = 1.10; this.btnSc.to = 1;
    const s = at(this.sendBtn);
    ticks(s.x + 20, s.y - 14, { dir: -0.65, n: 2, r: 5, len: 11, fan: 0.5, life: 0.24, col: fx.P.shade });
    ticks(s.x + 18, s.y + 18, { dir:  0.75, n: 2, r: 5, len: 11, fan: 0.5, life: 0.24, col: fx.P.shade });
    if (this.t - this.typeSfxT > 0.75) {
      this.typeSfxT = this.t;
      const b = at(this.bar);
      sfx('katakata', b.x - 14, b.y - 50, { size: 80, rot: -0.07, life: 0.17 });
    }
  }

  simulateSend() {
    const n = ++this.seq;
    this.inp.value = 'Build v2 FX';
    this.onType();
    later(180, () => {
      if (n !== this.seq) return;
      this.send(true);
    });
  }

  send(fromDemo = false) {
    const n = fromDemo ? this.seq : ++this.seq;
    const text = this.inp.value.trim(); if (!text) return;
    if (!this.inp.value.trim()) this.inp.value = text;
    this.launching = true;

    const s = at(this.socket);
    // Beat 3: IGNITION CHARGE — compress send button into 3D squashed lavender-piston disc + massive canvas 8-point hot-pink cross-flare & 14 converging navy tension needles!
    this.sendBtn.classList.add('ignite');
    this.btnY.x = 4; this.btnY.to = 4;
    this.btnSx.x = 1.24; this.btnSx.to = 1.22;
    this.btnSy.x = 0.64; this.btnSy.to = 0.68;
    this.barSy.x = 0.90; this.barSy.to = 1;
    ignitionFlare(s.x, s.y + 2, { r: 80, life: 0.20 });

    // Beat 4: BEAM LAUNCH! Massive symmetrical Yoshinari base clouds + 3D launch pedestal + tapered cel exhaust beam + front/back 3D shockwave ring + blazing pink nose flames + crisp ↑ orb + flanking 3D cubes + ドーン!!
    later(135, () => {
      if (n !== this.seq) return;
      this.sendBtn.classList.remove('ignite');
      this.sendBtn.classList.add('gone');
      this.barSy.x = 0.84; this.barSy.to = 1;

      beamJet(s.x, s.y, { height: 146, width: 34, life: 0.45, drawOrb: true });
      // Crisp 3D perspective cel cubes strictly flanking LEFT & RIGHT of the beam, spread nicely across upper & lower flanks!
      yutaponCubes(s.x - 58, s.y - 72, { n: 3, speed: 165, size: 12.5, life: 0.54, grav: 140, spread: 34, dir: -2.55, arc: 1.45, focal: 165 });
      yutaponCubes(s.x + 58, s.y - 72, { n: 3, speed: 165, size: 12.5, life: 0.54, grav: 140, spread: 34, dir: -0.59, arc: 1.45, focal: 165 });
      sfx('doon', s.x - 2, s.y - 218, { size: 144, rot: -0.05, life: 0.46 });
    });

    // Beat 5: CLEARED! Reset input, pop ↑ button cleanly back into socket, release single graceful S-tail cel smoke ring wisp!
    later(610, () => {
      if (n !== this.seq) return;
      this.inp.value = '';
      this.launching = false;
      this.sendBtn.classList.remove('gone', 'ignite');
      this.btnY.x = 0; this.btnY.v = 0; this.btnY.to = 0;
      this.btnSx.x = 1; this.btnSx.to = 1;
      this.btnSy.x = 1; this.btnSy.to = 1;
      this.btnSc.x = 0.46; this.btnSc.to = 1;
      smokeRingWisp(s.x, s.y - 12, { r: 30, life: 0.96 });
    });

    this.emit('send', { text });
  }

  frame(dt) {
    this.t += dt;
    const by = this.barSy.step(dt);
    const ty = this.btnY.step(dt), bsx = this.btnSx.step(dt), bsy = this.btnSy.step(dt), bsc = this.btnSc.step(dt);
    const barStill = Math.abs(by - 1) < 0.001 && Math.abs(this.barSy.v) < 0.01;
    this.bar.style.transform = barStill ? '' : `scale(${(1 + (1 - by) * 0.14).toFixed(3)}, ${by.toFixed(3)})`;
    const btnStill = Math.abs(ty) < 0.2 && Math.abs(bsx - 1) < 0.002 && Math.abs(bsy - 1) < 0.002 && Math.abs(bsc - 1) < 0.002;
    this.sendBtn.style.transform = btnStill ? '' : `translateY(${ty.toFixed(1)}px) scale(${(bsx * bsc).toFixed(3)}, ${(bsy * bsc).toFixed(3)})`;
  }
}
fx.define('sakuga-composer', SakugaComposer);
}
window.SakugaFX.registerWords({"katakata":[520,466,"M367 455C382 442 402 421 413 407C422 394 436 373 435 373C435 373 430 369 426 365C421 361 413 355 409 351C401 345 398 340 399 338C403 332 429 334 443 342L449 346L454 334C465 312 475 287 473 287C471 287 446 295 442 298C435 301 429 302 425 300C422 298 422 298 422 299C422 304 400 332 388 343C379 351 377 352 378 350C379 347 378 348 373 352C371 354 369 355 369 354C369 354 370 353 371 352C371 351 372 351 372 350C371 350 367 353 361 357C350 366 348 366 355 357C370 337 389 300 400 271C402 264 402 263 401 258C398 251 398 250 403 248C409 246 413 247 421 251C437 260 442 267 436 276C434 278 433 280 433 280C434 280 435 280 437 279C438 279 446 276 453 274C467 271 478 266 481 263C488 257 497 261 507 275C516 288 517 295 510 303C507 306 503 313 496 328C467 387 430 434 402 446C398 447 398 446 402 444C410 438 405 440 395 446C389 450 384 452 384 451C384 451 382 451 379 453C376 455 373 456 372 456C371 456 369 457 367 458C361 463 361 461 367 455ZM188 435C200 415 216 384 221 370C227 357 233 340 233 339C232 337 217 345 211 350C208 352 204 355 202 355C189 359 164 337 168 325C169 321 169 321 176 323C179 324 198 319 233 306L243 302L245 296C251 277 253 257 251 250C248 243 249 241 254 240C267 237 283 245 288 256C291 262 291 263 286 270C283 275 278 291 278 292C279 293 304 286 311 282C322 278 326 278 334 285C350 299 353 308 346 319C341 326 340 329 329 368C321 399 313 419 301 439C297 447 295 448 289 448C279 448 273 443 271 436C269 428 265 419 262 415C258 410 257 409 260 410C261 410 260 409 258 407C256 405 254 403 254 402C254 401 256 402 258 404C260 407 262 408 262 407C262 407 262 406 261 406C259 405 260 403 262 403C264 404 263 403 259 398C256 394 255 391 258 395C259 396 261 397 261 396C262 396 263 397 264 397C265 398 266 399 266 399C267 399 269 400 269 401C271 403 279 408 280 408C283 408 294 376 300 350C305 333 309 315 309 314C308 314 297 317 280 323L269 326L266 335C258 362 243 392 231 407C225 415 214 426 213 425C212 425 209 427 206 430C203 434 200 436 198 436C197 436 195 437 194 438C183 449 177 456 176 456C175 456 181 447 188 435ZM201 241C201 241 202 240 204 239C218 230 253 190 269 163L275 153L269 148C237 122 235 120 243 117C252 113 269 116 281 122L289 126L294 115C305 93 315 67 313 67C311 67 299 72 286 77C272 82 271 82 266 80C264 80 262 79 262 80C260 86 241 111 230 122C222 129 216 133 217 131C218 128 217 129 213 133C209 136 209 136 210 134C213 130 212 130 207 134C202 138 191 145 191 145C190 145 192 142 194 139C213 112 225 89 236 61C242 44 243 43 240 38C238 31 238 30 244 28C250 26 251 27 260 31C276 39 281 48 276 56C273 61 272 61 284 57C303 52 314 48 320 44C324 42 327 40 328 40C330 40 342 48 344 51C345 52 347 56 350 59C357 69 356 76 349 83C347 86 344 90 343 93C340 101 322 136 316 146C296 180 257 223 241 227L238 227L242 225C248 220 243 221 234 227C225 233 224 234 225 232C225 231 220 233 213 236C200 243 201 242 201 241ZM22 223C23 221 25 218 25 217C27 216 32 206 42 186C45 181 48 174 49 171C57 154 58 150 62 141C68 124 72 110 72 109C71 108 57 116 50 121C46 124 43 126 41 127C29 130 2 108 6 98C8 95 9 95 14 96C19 97 26 95 54 83C57 82 65 79 70 77C82 73 82 73 83 67C90 33 91 26 88 17C86 9 86 9 91 6C95 4 101 5 110 10C126 18 131 26 124 36C122 40 118 50 117 57C116 61 116 61 128 57C143 51 146 50 150 47C158 41 163 42 174 51C191 65 193 72 186 82C183 86 179 96 175 114C163 165 158 181 149 200C141 215 138 217 128 214C121 212 117 209 115 203C113 194 109 188 106 183C104 180 102 178 103 178C104 178 102 176 100 174C95 169 96 168 101 172C107 177 107 173 101 166C98 163 96 160 96 160C96 158 98 159 100 161C100 162 102 163 103 163C103 163 108 166 114 170L123 176L125 173C128 168 136 144 139 132C141 121 149 84 149 81C149 80 146 81 129 86L109 94L107 99C100 122 97 131 92 142C84 161 82 163 89 145C91 139 93 133 93 132C93 131 91 134 89 139C81 160 68 182 60 192C55 198 53 198 57 192C63 184 63 181 58 189C53 196 42 208 41 208C40 208 35 212 30 218C20 229 17 231 22 223Z"],"doon":[520,337,"M104 331C94 327 91 326 90 323C89 321 87 319 85 317C82 315 81 313 81 311C81 310 80 308 80 307C79 307 79 303 79 300C79 293 77 285 73 272C69 260 69 258 72 264C74 268 75 270 75 269C73 264 65 241 64 236C62 233 59 223 56 214C53 205 47 188 43 176C39 164 35 151 33 148C32 144 29 133 27 124C23 109 18 91 14 80C13 77 11 74 8 71L4 67L6 63C7 61 8 59 8 58C8 56 12 51 20 44C23 42 26 39 27 37C32 30 39 28 45 32C47 33 51 34 54 34C64 35 76 42 79 48C82 55 83 60 81 68C79 78 80 88 82 98C84 103 86 110 86 114C90 130 93 143 95 153C97 164 97 164 103 160C107 156 115 151 128 143C133 139 140 134 145 128C158 115 162 114 168 120C171 122 176 126 181 128C186 130 190 133 191 133C193 135 195 142 194 143C194 144 193 148 193 151C193 162 192 163 172 171C154 177 145 181 130 192C106 208 107 207 111 222C112 226 113 230 113 231C112 231 113 233 113 235C118 251 116 251 111 235C109 228 106 222 106 222C106 223 112 248 116 259C118 265 119 265 117 258C116 252 116 248 117 250C118 251 120 260 120 265C119 268 120 272 120 273L121 276L122 274C123 272 123 272 124 276C125 278 126 281 127 283C127 284 128 286 128 287C128 288 128 289 129 290C129 290 130 292 131 294C132 297 134 302 136 306C140 314 140 314 137 316C135 317 134 318 133 319C133 320 132 321 132 320C131 320 130 322 130 325C128 330 125 333 120 331C118 330 116 330 114 332C111 333 111 333 104 331ZM425 313C419 307 416 296 421 295C422 295 424 292 426 289C430 280 431 279 436 281C446 284 451 294 448 301C447 302 446 305 446 305C446 315 433 320 425 313ZM392 305C391 304 389 303 386 302C379 298 377 297 379 293C383 285 386 278 386 276C388 272 393 268 393 270C393 272 394 272 396 271C403 270 413 278 413 285C413 286 411 292 408 297L403 306L398 307C395 307 393 307 392 305ZM297 301C292 299 268 274 268 270C267 256 275 244 280 251C281 252 283 253 284 253C288 253 366 176 398 141C402 136 405 132 406 132C407 133 402 143 398 150C395 155 394 156 396 154C398 153 398 153 398 154C397 155 398 156 399 155C400 155 400 155 398 159C397 162 397 162 398 161C400 159 400 160 398 164C397 165 397 166 397 167C398 167 400 164 405 156C407 153 408 155 405 159C404 161 404 163 404 164C404 165 401 171 389 190C377 208 377 208 383 201C392 191 394 188 393 190C392 192 386 201 376 212C356 238 340 260 344 256C348 253 345 258 336 271C328 281 325 286 323 291C322 296 320 299 318 300C315 302 302 302 297 301ZM447 271C447 269 446 269 445 269C444 270 444 269 445 267C445 266 445 264 444 262C440 257 458 206 479 166C480 163 482 158 482 154C485 143 490 140 501 144C509 147 511 148 514 154C517 162 517 164 508 178C498 195 494 202 490 210C487 217 479 231 476 234C475 236 472 242 468 248C465 254 461 259 461 259C459 259 456 262 450 270C448 272 447 272 447 271ZM410 260C409 260 409 258 409 256C409 252 409 252 407 252C406 253 405 253 405 252C405 251 405 251 404 252C402 256 400 254 401 249C401 239 404 228 410 216C412 212 414 206 415 203C416 199 418 196 418 196C419 196 419 197 416 205C415 209 414 213 414 213C414 214 419 202 422 193C425 182 426 179 423 187C422 190 420 192 420 192C419 192 418 193 425 176C429 163 438 136 445 116C446 113 447 111 448 111C449 111 451 109 453 108C456 107 456 107 457 108C458 109 461 111 464 112C474 116 474 116 477 121C480 127 480 128 470 148C461 168 448 194 445 202C444 205 440 215 436 224C432 232 428 241 427 243C425 249 424 250 422 249C420 248 417 249 417 251C417 252 411 261 411 261C410 261 410 261 410 260ZM168 239C165 237 163 235 162 232C160 229 159 225 157 222C154 214 154 208 158 204C161 202 162 202 174 201C182 201 193 200 203 199C238 193 268 192 271 195C273 197 269 200 264 201C262 201 259 202 258 203L256 204L258 204C260 204 259 205 255 206L250 208L254 209C259 209 260 210 257 212C256 212 255 213 255 214C255 216 239 223 226 226C198 231 193 233 189 236C182 243 177 244 168 239ZM438 213C441 208 443 202 443 201C442 200 433 221 433 223C433 225 434 224 438 213ZM282 174C281 174 278 172 276 169C268 160 267 149 273 124C274 121 274 121 279 124C283 127 284 127 296 128C316 128 326 131 335 136C344 142 349 155 343 155C340 155 338 157 338 160C339 164 335 166 321 165C309 165 299 166 299 168C299 168 301 168 303 168C305 167 309 167 311 167L316 167L311 168C309 169 302 170 297 172C289 175 285 175 282 174ZM128 115C127 115 125 114 124 115C113 116 107 96 102 42C102 35 101 33 100 31C97 28 99 21 103 20C120 15 128 15 135 19C143 23 146 28 144 33C143 36 143 39 144 56C145 96 144 103 137 104C135 104 134 105 134 106C133 115 131 117 128 115ZM160 92C155 84 153 48 155 25C156 20 156 18 154 15C151 11 153 7 159 7C161 6 164 6 165 5C174 3 189 7 195 13C199 17 199 20 196 26C195 29 193 37 192 48C190 70 186 83 184 83C183 83 182 84 181 84C181 85 179 86 178 86C177 86 176 86 176 87C175 89 171 88 168 86C166 85 165 85 164 91C163 95 162 96 160 92Z"]});
component(window.SakugaFX);
})();
