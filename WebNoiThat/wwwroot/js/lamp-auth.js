const CENTER_X = 150;
const TOP_RING = { y: 94, rx: 66, ry: 15 };
const BOTTOM_RING = { y: 200, rx: 88, ry: 20 };
const STEP_DEG = 5.625;
const PLEAT_RATIO = 0.972;

function buildArcPoints(ring, startDeg, endDeg) {
    const count = Math.round(Math.abs(endDeg - startDeg) / STEP_DEG);
    const dir = Math.sign(endDeg - startDeg);
    return Array.from({ length: count + 1 }, (_, idx) => {
        const rad = ((startDeg + dir * idx * STEP_DEG) * Math.PI) / 180;
        const scale = idx % 2 ? PLEAT_RATIO : 1;
        return [CENTER_X + ring.rx * scale * Math.sin(rad), ring.y - ring.ry * scale * Math.cos(rad)];
    });
}

const fmtPt = ([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const toPath = (pts) => `M${pts.map(fmtPt).join(' L')}`;

const topFront = buildArcPoints(TOP_RING, -90, 90);
const botFront = buildArcPoints(BOTTOM_RING, -90, 90);
const topBack = buildArcPoints(TOP_RING, 90, 270);
const botBack = buildArcPoints(BOTTOM_RING, 90, 270);

const shadeOuterPath = `${toPath(topFront)} L${[...botFront].reverse().map(fmtPt).join(' L')} Z`;
const innerMouthPath = `${toPath(botFront)} L${botBack.slice(1, -1).map(fmtPt).join(' L')} Z`;
const topRimPath = toPath(topFront);
const botRimPath = toPath(botFront);
const backMouthRimPath = toPath(botBack);

let pleatShadowD = '';
let pleatRidgeD = '';
let pleatValleyD = '';
for (let i = 0; i < topFront.length - 1; i++) {
    if (i % 2 === 0) {
        pleatShadowD += `M${fmtPt(topFront[i])} L${fmtPt(topFront[i + 1])} L${fmtPt(botFront[i + 1])} L${fmtPt(botFront[i])} Z`;
    }
    if (i === 0) continue;
    const line = `M${fmtPt(topFront[i])} L${fmtPt(botFront[i])}`;
    if (i % 2) pleatValleyD += line;
    else pleatRidgeD += line;
}

let innerFoldD = '';
for (let i = 2; i < botBack.length - 2; i += 2) {
    innerFoldD += `M${fmtPt(botBack[i])} L${fmtPt(topBack[i])}`;
}

function legSvg(x1, y1, x2, y2, back = false) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    const angle = (Math.atan2(-dx, dy) * 180) / Math.PI;
    const hw = (d) => 5 - (d / length) * 1.7;
    const bs = length - 20;
    return `
    <g transform="translate(${x1} ${y1}) rotate(${angle.toFixed(3)})">
      <path d="M-5 0 L5 0 L${hw(bs).toFixed(2)} ${bs.toFixed(2)} L${(-hw(bs)).toFixed(2)} ${bs.toFixed(2)} Z" fill="url(#woodGrad)"/>
      <path d="M${(-hw(bs) - 0.6).toFixed(2)} ${bs.toFixed(2)} L${(hw(bs) + 0.6).toFixed(2)} ${bs.toFixed(2)} L${(hw(length) + 0.5).toFixed(2)} ${length.toFixed(2)} L${(-hw(length) - 0.5).toFixed(2)} ${length.toFixed(2)} Z" fill="url(#brassGrad)"/>
      ${back ? `<path d="M-5 0 L5 0 L${(hw(length) + 0.5).toFixed(2)} ${length.toFixed(2)} L${(-hw(length) - 0.5).toFixed(2)} ${length.toFixed(2)} Z" fill="#000" opacity="0.4"/>` : ''}
    </g>`;
}

const BOKEH_ORBS = [
    { x: 10, y: 14, s: 120, t: 19, d: -3, k: 'soft' },
    { x: 78, y: 7, s: 190, t: 23, d: -8, k: 'ring' },
    { x: 90, y: 60, s: 92, t: 17, d: -5, k: 'soft' },
    { x: 16, y: 74, s: 230, t: 27, d: -12, k: 'haze' },
    { x: 54, y: 90, s: 74, t: 15, d: -2, k: 'ring' },
    { x: 64, y: 32, s: 160, t: 21, d: -10, k: 'haze' },
    { x: 36, y: 46, s: 118, t: 25, d: -6, k: 'soft' },
    { x: 96, y: 24, s: 62, t: 13, d: -4, k: 'ring' }
];

const bokehHtml = BOKEH_ORBS.map(o =>
    `<span class="orb orb-${o.k}" style="--x:${o.x}%;--y:${o.y}%;--s:${o.s}px;--t:${o.t}s;--d:${o.d}s;"></span>`
).join('');

const rootEl = document.getElementById('root');
const returnUrl = rootEl?.dataset.returnUrl || '';

rootEl.innerHTML = `
<main id="stage" class="stage dark" data-tone="tungsten">
  <div class="room">
    <div class="wall"></div>
    <div class="slats"></div>
    <div class="floor"></div>
    <div class="vignette"></div>
  </div>
  <canvas id="firefliesCanvas" class="fireflies"></canvas>

  <header class="topbar">
    <div class="brand-wrap">
      <a href="/" class="back-home">← Trang chủ</a>
      <p class="brand">DAKO<span>Nội Thất</span></p>
    </div>
    <div class="controls">
      <div class="tones">
        <button type="button" class="tone-btn active" data-tone="tungsten" title="Vàng ấm" style="background:#ffb760;color:#ffb760;"></button>
        <button type="button" class="tone-btn" data-tone="ember" title="Cam đất" style="background:#ff8a78;color:#ff8a78;"></button>
        <button type="button" class="tone-btn" data-tone="frost" title="Trắng mát" style="background:#9cc4ff;color:#9cc4ff;"></button>
      </div>
      <button type="button" id="btnSound" class="chip" title="Bật/Tắt âm thanh">🔊</button>
    </div>
  </header>

  <div class="lamp-col">
    <div class="lamp">
      <div class="light">
        <div class="wash"></div>
        <div class="halo"></div>
        <div class="cone"><canvas id="dustCanvas" class="dust"></canvas></div>
        <div class="pool"></div>
      </div>
      <svg id="lampSvg" class="lamp-svg" viewBox="0 0 300 620">
        <defs>
          <linearGradient id="fabricGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="var(--shade-edge)"/>
            <stop offset="0.24" stop-color="var(--shade-mid)"/>
            <stop offset="0.5" stop-color="var(--shade-top)"/>
            <stop offset="0.8" stop-color="var(--shade-mid)"/>
            <stop offset="1" stop-color="var(--shade-edge)"/>
          </linearGradient>
          <radialGradient id="fabricGlow" cx="0.5" cy="0.68" r="0.62">
            <stop offset="0" stop-color="var(--c1)" stop-opacity="0.6"/>
            <stop offset="0.46" stop-color="var(--c2)" stop-opacity="0.24"/>
            <stop offset="1" stop-color="var(--c2)" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="innerGrad" cx="0.5" cy="0.18" r="0.9">
            <stop offset="0" stop-color="var(--inner-hot)"/>
            <stop offset="0.5" stop-color="var(--inner-mid)"/>
            <stop offset="1" stop-color="var(--inner-edge)"/>
          </radialGradient>
          <linearGradient id="woodGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="var(--wood-lo)"/>
            <stop offset="0.3" stop-color="var(--wood-hi)"/>
            <stop offset="0.64" stop-color="var(--wood)"/>
            <stop offset="1" stop-color="var(--wood-lo)"/>
          </linearGradient>
          <linearGradient id="brassGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#3a2f1a"/>
            <stop offset="0.34" stop-color="var(--brass)"/>
            <stop offset="0.7" stop-color="#6b5530"/>
            <stop offset="1" stop-color="#2a2112"/>
          </linearGradient>
          <radialGradient id="glassGrad" cx="0.5" cy="0.78" r="0.7">
            <stop offset="0" stop-color="var(--glass-hot)"/>
            <stop offset="0.55" stop-color="var(--glass-mid)"/>
            <stop offset="1" stop-color="var(--glass-edge)"/>
          </radialGradient>
          <clipPath id="mouthClip"><path d="${innerMouthPath}"/></clipPath>
        </defs>
        <g>
          <ellipse cx="150" cy="596" rx="96" ry="9" fill="#000" opacity="0.3"/>
          ${legSvg(150, 382, 153, 576, true)}
          ${legSvg(145, 378, 82, 597)}
          ${legSvg(155, 378, 218, 597)}
          <rect x="140.5" y="356" width="19" height="28" rx="3.5" fill="url(#brassGrad)"/>
          <path class="harp" d="M134 106 C134 83 141 73.5 150 73.5 C159 73.5 166 83 166 106"/>
          <circle cx="150" cy="61" r="5.2" fill="url(#brassGrad)"/>
          <path d="${innerMouthPath}" fill="url(#innerGrad)"/>
          <g clip-path="url(#mouthClip)">
            <path class="inner-folds" d="${innerFoldD}"/>
            <circle cx="150" cy="171" r="17" fill="url(#glassGrad)"/>
            <ellipse class="filament" cx="150" cy="184" rx="9" ry="4" fill="var(--c1)"/>
          </g>
          <path class="mouth-rim" d="${backMouthRimPath}"/>
          <rect x="147.3" y="201" width="5.4" height="157" fill="url(#brassGrad)"/>
          <path d="M140.5 187.5 H159.5 L158 199.5 Q150 205 142 199.5 Z" fill="url(#brassGrad)"/>
          <rect x="157.5" y="193.4" width="12" height="5.2" rx="2" fill="url(#brassGrad)"/>
          <path d="${shadeOuterPath}" fill="url(#fabricGrad)"/>
          <path class="pleat-shadows" d="${pleatShadowD}"/>
          <path class="shade-bloom" d="${shadeOuterPath}" fill="url(#fabricGlow)"/>
          <path class="pleat-ridges" d="${pleatRidgeD}"/>
          <path class="pleat-valleys" d="${pleatValleyD}"/>
          <path class="shade-binding" d="${topRimPath}"/>
          <path class="shade-binding" d="${botRimPath}"/>
          <path class="shade-rim" d="${topRimPath}"/>
          <path class="shade-lip" d="${botRimPath}"/>
        </g>
        <g id="cordGroup">
          <path id="chainLink" class="chain-link"/>
          <path id="chainBead" class="chain-bead"/>
          <path id="chainGlint" class="chain-glint"/>
          <g id="cordKnob">
            <circle cx="0" cy="1.2" r="1.8" fill="url(#brassGrad)"/>
            <path d="M-2.4 2.4 L2.4 2.4 L4.4 8.4 L-4.4 8.4 Z" fill="url(#brassGrad)"/>
            <path d="M-4.4 8.2 C-6.7 13 -6.5 21.6 -3 26 C-1.5 28 1.5 28 3 26 C6.5 21.6 6.7 13 4.4 8.2 Z" fill="url(#woodGrad)"/>
            <circle id="cordGrip" class="cord-grip" cx="0" cy="14" r="22" fill="transparent"/>
          </g>
          <path id="cordHit" class="cord-hit" fill="none" stroke="transparent" stroke-width="32" stroke-linecap="round"/>
        </g>
      </svg>
      <p id="lampHint" class="hint"><span class="hint-arrow"></span><span id="hintText">Kéo dây để bật đèn</span></p>
    </div>
  </div>

  <div class="login-col">
    <div class="bokeh">${bokehHtml}</div>
    <div class="panel-slot">
      <section id="glassCard" class="glass">
        <span class="glass-sheen"></span>
        <div class="panel-head">
          <span class="eyebrow">Nội Thất DAKO</span>
          <span class="live"><i></i>Sáng</span>
        </div>
        <h1 id="authHeading">Chào mừng trở lại.<span>Nơi ánh sáng chạm tổ ấm.</span></h1>
        <div id="serverError" class="server-error hidden"></div>
        <div id="serverSuccess" class="hidden" style="padding:10px 14px;border-radius:12px;background:rgba(74,222,128,0.16);border:1px solid rgba(74,222,128,0.45);color:#b7f7cd;font-size:13px;margin-bottom:10px;"></div>
        <form id="authForm" class="auth-form" novalidate>
          <div id="groupName" class="field hidden">
            <label class="field-label" for="inpName">Họ và tên</label>
            <div class="field-box">
              <input id="inpName" type="text" placeholder="Nguyễn Văn A"/>
            </div>
          </div>
          <div class="field">
            <label class="field-label" for="inpEmail">Email</label>
            <div class="field-box">
              <input id="inpEmail" type="email" placeholder="ban@gmail.com" required/>
            </div>
          </div>
          <div id="groupPhone" class="field hidden">
            <label class="field-label" for="inpPhone">Số điện thoại</label>
            <div class="field-box">
              <input id="inpPhone" type="tel" placeholder="0912 345 678"/>
            </div>
          </div>
          <div class="field">
            <label class="field-label" for="inpPass">Mật khẩu</label>
            <div class="field-box">
              <input id="inpPass" type="password" placeholder="••••••••" required/>
              <button type="button" id="btnTogglePass" class="peek" title="Hiện/Ẩn mật khẩu">👁</button>
            </div>
          </div>
          <div id="groupRemember" class="row-between">
            <label class="remember-wrap">
              <input id="inpRemember" type="checkbox" checked/>
              <span>Ghi nhớ đăng nhập</span>
            </label>
          </div>
          <button type="submit" id="btnSubmit" class="submit-btn">Đăng nhập →</button>

          <p class="divider"><span>hoặc tiếp tục với</span></p>
          <div class="social-row">
            <button type="button" id="btnGoogle" class="social-btn">
              <svg viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.52 12.27c0-.82-.07-1.6-.21-2.36H12v4.46h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.73z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.96-1.08 7.94-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.06 1.16-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11A11.995 11.995 0 0 0 12 24z"/>
                <path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.61H1.26a12 12 0 0 0 0 10.78l4.01-3.11z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.18 15.24 0 12 0 7.31 0 3.26 2.69 1.26 6.61l4.01 3.11C6.22 6.86 8.87 4.75 12 4.75z"/>
              </svg>
              <span>Google</span>
            </button>
            <button type="button" id="btnFacebook" class="social-btn">
              <svg viewBox="0 0 24 24" fill="#1877F2">
                <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>
              </svg>
              <span>Facebook</span>
            </button>
          </div>

          <p class="foot">
            <span id="footText">Chưa có tài khoản?</span>
            <button type="button" id="btnSwitchMode" class="link-btn">Đăng ký ngay</button>
          </p>
        </form>
      </section>
    </div>
  </div>
</main>
`;

const stage = document.getElementById('stage');
const hintText = document.getElementById('hintText');
const lampSvg = document.getElementById('lampSvg');
const chainLink = document.getElementById('chainLink');
const chainBead = document.getElementById('chainBead');
const chainGlint = document.getElementById('chainGlint');
const cordHit = document.getElementById('cordHit');
const cordKnob = document.getElementById('cordKnob');
const cordGrip = document.getElementById('cordGrip');

const TONE_MAP = {
    tungsten: { fly: '255, 222, 128', dust: '#ffd9a0' },
    ember: { fly: '255, 168, 140', dust: '#ffc4b2' },
    frost: { fly: '182, 214, 255', dust: '#d8e8ff' }
};

let lit = false;
let currentTone = 'tungsten';
let soundOn = true;
let audioCtx = null;

function playClick(isOn) {
    if (!soundOn) return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!audioCtx) audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isOn ? 520 : 340, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.06);
        gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.07);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.08);
    } catch { }
}

function toggleLamp() {
    lit = !lit;
    stage.classList.toggle('lit', lit);
    stage.classList.toggle('dark', !lit);
    hintText.textContent = lit ? 'Kéo lại để tắt đèn' : 'Kéo dây để bật đèn';
    playClick(lit);
}

document.querySelectorAll('.tone-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tone-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTone = btn.dataset.tone;
        stage.setAttribute('data-tone', currentTone);
    });
});

const btnSound = document.getElementById('btnSound');
btnSound.addEventListener('click', () => {
    soundOn = !soundOn;
    btnSound.textContent = soundOn ? '🔊' : '🔇';
});

const ANCHOR = { x: 168, y: 199 };
const SEG_LEN = 9.2;
const points = Array.from({ length: 14 }, (_, i) => ({
    x: ANCHOR.x, y: ANCHOR.y + i * SEG_LEN,
    px: ANCHOR.x, py: ANCHOR.y + i * SEG_LEN
}));

let grab = -1;
let target = { x: ANCHOR.x, y: ANCHOR.y };
let triggered = false;
let tapInfo = null;

function toSvgCoords(ev) {
    const pt = lampSvg.createSVGPoint();
    pt.x = ev.clientX;
    pt.y = ev.clientY;
    const ctm = lampSvg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : { x: ANCHOR.x, y: ANCHOR.y };
}

function startGrab(ev) {
    ev.preventDefault();
    const pt = toSvgCoords(ev);
    let nearest = 1;
    let best = Infinity;
    for (let i = 1; i < points.length; i++) {
        const d = Math.hypot(points[i].x - pt.x, points[i].y - pt.y);
        if (d < best) { best = d; nearest = i; }
    }
    grab = nearest;
    triggered = false;
    target = { x: pt.x, y: pt.y };
    tapInfo = { t: performance.now(), x: pt.x, y: pt.y, far: 0 };
    cordHit.classList.add('held');
}

function moveGrab(ev) {
    if (grab < 0) return;
    const pt = toSvgCoords(ev);
    if (tapInfo) tapInfo.far = Math.max(tapInfo.far, Math.hypot(pt.x - tapInfo.x, pt.y - tapInfo.y));
    const dx = pt.x - ANCHOR.x;
    const dy = pt.y - ANCHOR.y;
    const maxLen = grab * SEG_LEN * 1.55;
    const dist = Math.hypot(dx, dy) || 1;
    target = dist <= maxLen ? pt : { x: ANCHOR.x + (dx / dist) * maxLen, y: ANCHOR.y + (dy / dist) * maxLen };
}

function endGrab() {
    if (grab < 0) return;
    const isTap = tapInfo && !triggered && performance.now() - tapInfo.t < 280 && tapInfo.far < 10;
    if (isTap) {
        points[points.length - 1].py -= 20;
        toggleLamp();
    }
    grab = -1;
    tapInfo = null;
    cordHit.classList.remove('held');
}

cordHit.addEventListener('pointerdown', startGrab);
cordGrip.addEventListener('pointerdown', startGrab);
window.addEventListener('pointermove', moveGrab);
window.addEventListener('pointerup', endGrab);

function animateRope() {
    for (let i = 1; i < points.length; i++) {
        if (i === grab) continue;
        const p = points[i];
        const vx = (p.x - p.px) * 0.985;
        const vy = (p.y - p.py) * 0.985;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + 0.42;
    }
    for (let iter = 0; iter < 10; iter++) {
        points[0].x = ANCHOR.x;
        points[0].y = ANCHOR.y;
        if (grab > 0) {
            points[grab].x = target.x;
            points[grab].y = target.y;
        }
        for (let i = 0; i < points.length - 1; i++) {
            const a = points[i];
            const b = points[i + 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.0001;
            const diff = ((dist - SEG_LEN) / dist) * 0.4;
            if (i !== 0 && i !== grab) { a.x += dx * diff; a.y += dy * diff; }
            if (i + 1 !== grab) { b.x -= dx * diff; b.y -= dy * diff; }
        }
    }

    if (grab > 0 && !triggered) {
        const tip = points[points.length - 1];
        if (Math.hypot(tip.x - ANCHOR.x, tip.y - ANCHOR.y) > 148) {
            triggered = true;
            toggleLamp();
        }
    }

    let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 1; i < points.length - 1; i++) {
        const mx = (points[i].x + points[i + 1].x) / 2;
        const my = (points[i].y + points[i + 1].y) / 2;
        d += ` Q${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    const last = points[points.length - 1];
    const prev = points[points.length - 2];
    d += ` L${last.x.toFixed(1)} ${last.y.toFixed(1)}`;

    chainLink.setAttribute('d', d);
    chainBead.setAttribute('d', d);
    chainGlint.setAttribute('d', d);
    cordHit.setAttribute('d', d);
    const angle = (Math.atan2(last.y - prev.y, last.x - prev.x) * 180) / Math.PI - 90;
    cordKnob.setAttribute('transform', `translate(${last.x.toFixed(1)} ${last.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);

    requestAnimationFrame(animateRope);
}
animateRope();

const ffCanvas = document.getElementById('firefliesCanvas');
const ffCtx = ffCanvas.getContext('2d');
let ffW = 0, ffH = 0, ffRgb = '', ffSprite = null;
let bugs = [];

function makeSprite(rgb) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,245,1)');
    g.addColorStop(0.12, `rgba(${rgb},0.9)`);
    g.addColorStop(0.32, `rgba(${rgb},0.3)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return c;
}

function resizeFireflies() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ffW = window.innerWidth;
    ffH = window.innerHeight;
    ffCanvas.width = Math.round(ffW * dpr);
    ffCanvas.height = Math.round(ffH * dpr);
    ffCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (bugs.length === 0) {
        bugs = Array.from({ length: 24 }, () => ({
            x: Math.random() * ffW,
            y: Math.random() * ffH,
            h: Math.random() * Math.PI * 2,
            turn: 0,
            speed: 10 + Math.random() * 16,
            size: 0.7 + Math.random() * 0.55,
            phase: Math.random() * Math.PI * 2,
            rate: 0.5 + Math.random() * 0.8,
            scout: Math.random() < 0.3,
            vis: 0
        }));
    }
}
resizeFireflies();
window.addEventListener('resize', resizeFireflies);

let prevFf = performance.now();
function animateFireflies(now) {
    const dt = Math.min((now - prevFf) / 1000, 0.05);
    prevFf = now;
    const rgb = TONE_MAP[currentTone].fly;
    if (rgb !== ffRgb) {
        ffRgb = rgb;
        ffSprite = makeSprite(rgb);
    }
    ffCtx.clearRect(0, 0, ffW, ffH);
    ffCtx.globalCompositeOperation = 'lighter';
    for (const b of bugs) {
        b.turn += (Math.random() - 0.5) * 2.4 * dt;
        b.turn = Math.max(-1, Math.min(1, b.turn * (1 - dt)));
        b.h += b.turn * dt;
        b.x += Math.cos(b.h) * b.speed * dt;
        b.y += Math.sin(b.h) * b.speed * 0.7 * dt;
        if (b.x < -30) b.x = ffW + 30;
        else if (b.x > ffW + 30) b.x = -30;
        if (b.y < -30) b.y = ffH + 30;
        else if (b.y > ffH + 30) b.y = -30;
        b.phase += b.rate * dt;
        const targetVis = lit ? 1 : b.scout ? 0.5 : 0;
        b.vis += (targetVis - b.vis) * Math.min(1, dt * 1.5);
        if (b.vis < 0.01) continue;
        const pulse = 0.15 + 0.85 * Math.max(0, Math.sin(b.phase)) ** 2;
        const size = 26 * b.size * (0.8 + pulse * 0.35);
        ffCtx.globalAlpha = b.vis * pulse;
        ffCtx.drawImage(ffSprite, b.x - size / 2, b.y - size / 2, size, size);
    }
    ffCtx.globalAlpha = 1;
    ffCtx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(animateFireflies);
}
requestAnimationFrame(animateFireflies);

const dustCanvas = document.getElementById('dustCanvas');
const dustCtx = dustCanvas.getContext('2d');
let dustW = 0, dustH = 0, dustAlpha = 0;
const dustList = Array.from({ length: 65 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.5 + Math.random() * 1.4,
    vy: -(0.012 + Math.random() * 0.03),
    vx: (Math.random() - 0.5) * 0.02,
    phase: Math.random() * Math.PI * 2,
    bright: 0.25 + Math.random() * 0.6
}));

function resizeDust() {
    const rect = dustCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dustW = rect.width;
    dustH = rect.height;
    dustCanvas.width = Math.round(dustW * dpr);
    dustCanvas.height = Math.round(dustH * dpr);
    dustCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeDust();
window.addEventListener('resize', resizeDust);

function animateDust() {
    dustAlpha += ((lit ? 1 : 0) - dustAlpha) * 0.04;
    dustCtx.clearRect(0, 0, dustW, dustH);
    if (dustW > 0 && dustAlpha > 0.005) {
        dustCtx.fillStyle = TONE_MAP[currentTone].dust;
        for (const p of dustList) {
            p.y += p.vy * 0.01;
            p.x += p.vx * 0.01;
            p.phase += 0.012;
            if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
            const spread = 0.16 + p.y * 0.84;
            const px = (0.5 + (p.x - 0.5) * spread + Math.sin(p.phase) * 0.01 * spread) * dustW;
            const py = p.y * dustH;
            const edge = Math.abs(p.x - 0.5) * 2;
            const mask = Math.max(0, 1 - edge * edge) * Math.min(1, p.y * 3) * (1 - p.y * 0.45);
            dustCtx.globalAlpha = dustAlpha * mask * p.bright * 0.85;
            dustCtx.beginPath();
            dustCtx.arc(px, py, p.r, 0, Math.PI * 2);
            dustCtx.fill();
        }
        dustCtx.globalAlpha = 1;
    }
    requestAnimationFrame(animateDust);
}
requestAnimationFrame(animateDust);

const glassCard = document.getElementById('glassCard');
glassCard.addEventListener('pointermove', (ev) => {
    const r = glassCard.getBoundingClientRect();
    const px = (ev.clientX - r.left) / r.width;
    const py = (ev.clientY - r.top) / r.height;
    glassCard.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    glassCard.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    glassCard.style.setProperty('--ry', `${((px - 0.5) * 5).toFixed(2)}deg`);
    glassCard.style.setProperty('--rx', `${((0.5 - py) * 5).toFixed(2)}deg`);
    glassCard.dataset.hover = 'true';
});
glassCard.addEventListener('pointerleave', () => {
    glassCard.style.setProperty('--rx', '0deg');
    glassCard.style.setProperty('--ry', '0deg');
    glassCard.dataset.hover = 'false';
});

let mode = 'login';
const authHeading = document.getElementById('authHeading');
const groupName = document.getElementById('groupName');
const groupPhone = document.getElementById('groupPhone');
const groupRemember = document.getElementById('groupRemember');
const btnSubmit = document.getElementById('btnSubmit');
const footText = document.getElementById('footText');
const btnSwitchMode = document.getElementById('btnSwitchMode');
const serverError = document.getElementById('serverError');
const serverSuccess = document.getElementById('serverSuccess');
const inpPass = document.getElementById('inpPass');

function applyMode(nextMode) {
    mode = nextMode;
    serverError.classList.add('hidden');
    if (mode === 'register') {
        serverSuccess.classList.add('hidden');
        authHeading.innerHTML = 'Khởi tạo không gian.<span>Sống tinh tế cùng DAKO.</span>';
        groupName.classList.remove('hidden');
        groupPhone.classList.remove('hidden');
        groupRemember.classList.add('hidden');
        btnSubmit.textContent = 'Đăng ký tài khoản →';
        footText.textContent = 'Đã có tài khoản?';
        btnSwitchMode.textContent = 'Quay lại đăng nhập';
    } else {
        authHeading.innerHTML = 'Chào mừng trở lại.<span>Nơi ánh sáng chạm tổ ấm.</span>';
        groupName.classList.add('hidden');
        groupPhone.classList.add('hidden');
        groupRemember.classList.remove('hidden');
        btnSubmit.textContent = 'Đăng nhập →';
        footText.textContent = 'Chưa có tài khoản?';
        btnSwitchMode.textContent = 'Đăng ký ngay';
    }
}

document.getElementById('btnTogglePass').addEventListener('click', () => {
    inpPass.type = inpPass.type === 'password' ? 'text' : 'password';
});

btnSwitchMode.addEventListener('click', () => {
    applyMode(mode === 'login' ? 'register' : 'login');
});

document.getElementById('authForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    serverError.classList.add('hidden');
    serverSuccess.classList.add('hidden');

    const hoTen = document.getElementById('inpName').value.trim();
    const email = document.getElementById('inpEmail').value.trim();
    const phone = document.getElementById('inpPhone').value.trim();
    const pass = inpPass.value;
    const remember = document.getElementById('inpRemember').checked;

    if (mode === 'register' && hoTen.length < 2) {
        serverError.textContent = 'Vui lòng nhập họ và tên.';
        serverError.classList.remove('hidden');
        return;
    }
    if (!email.includes('@')) {
        serverError.textContent = 'Vui lòng nhập địa chỉ email hợp lệ.';
        serverError.classList.remove('hidden');
        return;
    }
    if (pass.length < 6) {
        serverError.textContent = 'Mật khẩu phải từ 6 ký tự trở lên.';
        serverError.classList.remove('hidden');
        return;
    }

    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Đang xử lý...';

    try {
        const fd = new FormData();
        fd.append('email', email);
        fd.append('matKhau', pass);
        let url = '/TaiKhoan/DangNhap';
        if (mode === 'login') {
            fd.append('ghiNho', remember ? 'true' : 'false');
            if (returnUrl) fd.append('returnUrl', returnUrl);
        } else {
            url = '/TaiKhoan/DangKy';
            fd.append('hoTen', hoTen);
            fd.append('soDienThoai', phone);
        }

        const res = await fetch(url, { method: 'POST', body: fd });
        const data = await res.json();

        if (data.success) {
            if (data.requireLogin) {
                inpPass.value = '';
                applyMode('login');
                serverSuccess.textContent = data.message || 'Đăng ký thành công! Vui lòng đăng nhập.';
                serverSuccess.classList.remove('hidden');
                btnSubmit.disabled = false;
            } else {
                btnSubmit.textContent = 'Thành công! Đang chuyển hướng...';
                window.location.href = data.redirectUrl || '/';
            }
        } else {
            serverError.textContent = data.message || 'Thao tác thất bại.';
            serverError.classList.remove('hidden');
            btnSubmit.disabled = false;
            btnSubmit.textContent = mode === 'login' ? 'Đăng nhập →' : 'Đăng ký tài khoản →';
        }
    } catch {
        serverError.textContent = 'Không thể kết nối máy chủ.';
        serverError.classList.remove('hidden');
        btnSubmit.disabled = false;
        btnSubmit.textContent = mode === 'login' ? 'Đăng nhập →' : 'Đăng ký tài khoản →';
    }
});

function startSocialLogin(provider) {
    let url = `/TaiKhoan/DangNhapNgoai?nhaCungCap=${encodeURIComponent(provider)}`;
    if (returnUrl) url += `&returnUrl=${encodeURIComponent(returnUrl)}`;
    window.location.href = url;
}

document.getElementById('btnGoogle').addEventListener('click', () => startSocialLogin('Google'));
document.getElementById('btnFacebook').addEventListener('click', () => startSocialLogin('Facebook'));

const oauthError = rootEl?.dataset.oauthError || '';
if (oauthError) {
    lit = true;
    stage.classList.add('lit');
    stage.classList.remove('dark');
    hintText.textContent = 'Kéo lại để tắt đèn';
    serverError.textContent = oauthError;
    serverError.classList.remove('hidden');
    try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('oauthError');
        window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search);
    } catch { }
}