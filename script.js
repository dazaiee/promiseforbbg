/**
 * Promise Jar – script.js
 * Folded-slip unfold animation, hearts-in-jar, canvas fireflies + stars,
 * reduce-motion, orientation overlay, localStorage persistence.
 */

/* ================================================================
   1. PROMISE DATA (exact user-provided text)
   ================================================================ */

/** @typedef {{id:number, text:string, opened:boolean}} Promise */

/** @type {Promise[]} */
const promises = [
    { id: 0, text: "I will stay with you in your good times and your bad times.", opened: false },
    { id: 1, text: "I will support you and never let you feel like you\u2019ve hit your lowest alone.", opened: false },
    { id: 2, text: "I will never disrespect you\u2014in private or in front of anyone.", opened: false },
    { id: 3, text: "I will never let you fight alone.", opened: false },
    { id: 4, text: "I will always be there for you when you need me\u2026 and even when you don\u2019t know you do.", opened: false },
    { id: 5, text: "I will never abuse you\u2014not with words, not with actions, not ever.", opened: false },
    { id: 6, text: "I will never take my rage out on you. I will pause, breathe, and choose love.", opened: false },
    { id: 7, text: "I will always be with you, no matter what.", opened: false },
    { id: 8, text: "I will keep loving you, in every version of life.", opened: false },
    { id: 9, text: "I will listen first, understand you, and make you feel safe to be honest with me.", opened: false },
    { id: 10, text: "I will protect your heart with patience, kindness, and consistency.", opened: false },
    { id: 11, text: "I will choose you every day\u2014not perfectly, but genuinely, and always.", opened: false },
];

const TOTAL = promises.length;
const STORAGE_KEY = 'promiseJar_opened';

/* ================================================================
   2. REDUCE-MOTION STATE (must be declared early – used everywhere)
   ================================================================ */
let reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ================================================================
   3. DOM REFS
   ================================================================ */
const jarBtn = document.getElementById('jar-btn');
const jarHearts = document.getElementById('jar-hearts');
const jarProgress = document.getElementById('jar-progress');
const jarReset = document.getElementById('jar-reset');
const slipOverlay = document.getElementById('slip-overlay');
const slipStage = document.getElementById('slip-stage');
const btnMotion = document.getElementById('btn-motion');
const headerName = document.getElementById('header-name');
const canvas = document.getElementById('fx-canvas');
const ctx = canvas.getContext('2d');

/* ================================================================
   4. QUERY PARAM NAME
   ================================================================ */
(function setName() {
    const n = new URLSearchParams(window.location.search).get('name');
    if (n) headerName.textContent = `For ${decodeURIComponent(n)} \u2764\ufe0f`;
})();

// Single persistent overlay click handler (prevents listener stacking)
slipOverlay.addEventListener('click', () => dismissSlip());

/* ================================================================
   4. PERSISTENCE
   ================================================================ */

/** Load opened set from localStorage. */
function loadProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const ids = JSON.parse(raw);
        if (Array.isArray(ids)) {
            ids.forEach((id) => {
                if (promises[id]) promises[id].opened = true;
            });
        }
    } catch { /* ignore corrupt data */ }
}

/** Save opened set to localStorage. */
function saveProgress() {
    const ids = promises.filter(p => p.opened).map(p => p.id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

/** Reset all progress. */
function resetProgress() {
    promises.forEach(p => p.opened = false);
    localStorage.removeItem(STORAGE_KEY);
    renderHearts();
    updateProgress();
}

loadProgress();

/* ================================================================
   5. DATA HELPERS
   ================================================================ */

/** @returns {Promise|null} */
function getRandomUnopened() {
    const unopened = promises.filter(p => !p.opened);
    if (unopened.length === 0) return null;
    return unopened[Math.floor(Math.random() * unopened.length)];
}

/** @param {number} id */
function openPromise(id) {
    promises[id].opened = true;
    saveProgress();
    renderHearts();
    updateProgress();
}

function getOpenedCount() {
    return promises.filter(p => p.opened).length;
}

function allOpened() {
    return getOpenedCount() === TOTAL;
}

/* ================================================================
   6. HEARTS IN JAR
   ================================================================ */
function renderHearts() {
    jarHearts.innerHTML = '';
    const isReduced = reduceMotion;
    promises.forEach((p, i) => {
        if (!p.opened) return;
        const h = document.createElement('span');
        h.className = 'jar-heart';
        h.textContent = '\u2764\ufe0f';
        h.setAttribute('aria-hidden', 'true');
        if (isReduced) {
            h.style.animation = 'none';
            h.style.opacity = '1';
            h.style.transform = 'none';
        } else {
            h.style.animationDelay = `${i * 0.05}s`;
        }
        jarHearts.appendChild(h);
    });
}

function updateProgress() {
    jarProgress.textContent = `Promises kept: ${getOpenedCount()}/${TOTAL}`;
}

renderHearts();
updateProgress();

/* ================================================================
   7. SPARKLE BURST (micro particles on jar click)
   ================================================================ */
function createSparkleBurst() {
    const burst = document.createElement('div');
    burst.className = 'sparkle-burst';
    const count = 8;
    for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'sparkle-particle';
        const angle = (i / count) * Math.PI * 2;
        const dist = 18 + Math.random() * 16;
        p.style.setProperty('--sx', `${Math.cos(angle) * dist}px`);
        p.style.setProperty('--sy', `${Math.sin(angle) * dist}px`);
        burst.appendChild(p);
    }
    jarBtn.parentElement.appendChild(burst);
    setTimeout(() => burst.remove(), 700);
}

/* ================================================================
   8. SLIP ANIMATION FLOW
   ================================================================ */
let slipBusy = false;
let currentSlipEl = null;
let currentPromiseId = -1;

/**
 * Creates and animates a slip for the given promise.
 * @param {Promise} promise
 */
function showSlip(promise) {
    slipBusy = true;
    jarBtn.disabled = true;
    currentPromiseId = promise.id;

    // Create slip DOM
    const slip = document.createElement('div');
    slip.className = 'slip';
    slip.innerHTML = `
    <button class="slip-close" aria-label="Close" tabindex="0">&times;</button>
    <div class="slip-body">
      <div class="slipFold top"></div>
      <div class="slipFold bottom"></div>
      <div class="slipContent">
        <p class="slipContent__label">A promise for you</p>
        <p class="slipContent__text">${promise.text}</p>
        <div class="slipContent__nav">
          <button class="slip-nav-btn" id="slip-close-btn" type="button">Close</button>
        </div>
      </div>
    </div>
  `;
    currentSlipEl = slip;
    slipStage.appendChild(slip);
    slipOverlay.classList.add('active');

    const closeBtn = slip.querySelector('.slip-close');
    const closeBtnAlt = slip.querySelector('#slip-close-btn');

    closeBtn.addEventListener('click', dismissSlip);
    closeBtnAlt.addEventListener('click', dismissSlip);
    // Overlay listener is registered once globally

    // Mark opened
    openPromise(promise.id);

    // Check if reduce-motion
    if (reduceMotion) {
        // Instant reveal
        slip.style.transform = 'translateY(0) scale(1)';
        slip.style.opacity = '1';
        slip.classList.add('slip--unfold', 'slip--reveal');
        slipBusy = false;
        jarBtn.disabled = false;
        requestAnimationFrame(() => closeBtn.focus());
        return;
    }

    // Stage 1: Rise
    requestAnimationFrame(() => {
        slip.classList.add('slip--rise');
    });

    // Stage 2: Unfold (after rise completes + 150ms pause)
    setTimeout(() => {
        slip.classList.add('slip--unfold');
    }, 550 + 150);

    // Stage 3: Reveal text (after unfold)
    setTimeout(() => {
        slip.classList.add('slip--reveal');
        slipBusy = false;
        jarBtn.disabled = false;
        requestAnimationFrame(() => closeBtn.focus());
    }, 550 + 150 + 650);

    // Focus trap
    slip.addEventListener('keydown', trapFocus);
}

/** Show the completion state slip. */
function showCompletionSlip() {
    slipBusy = true;
    jarBtn.disabled = true;

    const slip = document.createElement('div');
    slip.className = 'slip';
    slip.innerHTML = `
    <button class="slip-close" aria-label="Close" tabindex="0">&times;</button>
    <div class="slip-body slip-body--complete">
      <div class="slipFold top"></div>
      <div class="slipFold bottom"></div>
      <div class="slipContent">
        <p class="slipContent__label">All my promises \ud83d\udc97</p>
        <p class="slipContent__text">I'm here. I'm staying. Always.</p>
        <div class="slipContent__nav">
          <button class="slip-nav-btn" id="slip-close-btn" type="button">Close</button>
        </div>
      </div>
    </div>
  `;
    currentSlipEl = slip;
    slipStage.appendChild(slip);
    slipOverlay.classList.add('active');

    const closeBtn = slip.querySelector('.slip-close');
    const closeBtnAlt = slip.querySelector('#slip-close-btn');
    closeBtn.addEventListener('click', dismissSlip);
    closeBtnAlt.addEventListener('click', dismissSlip);
    // Overlay listener is registered once globally

    if (reduceMotion) {
        slip.style.transform = 'translateY(0) scale(1)';
        slip.style.opacity = '1';
        slip.classList.add('slip--unfold', 'slip--reveal');
        slipBusy = false;
        jarBtn.disabled = false;
        requestAnimationFrame(() => closeBtn.focus());
        return;
    }

    requestAnimationFrame(() => slip.classList.add('slip--rise'));
    setTimeout(() => slip.classList.add('slip--unfold'), 700);
    setTimeout(() => {
        slip.classList.add('slip--reveal');
        slipBusy = false;
        jarBtn.disabled = false;
        requestAnimationFrame(() => closeBtn.focus());
    }, 1350);

    slip.addEventListener('keydown', trapFocus);
}

/** Navigate to next random unopened promise. */
function nextPromise() {
    if (!currentSlipEl) return;
    const next = getRandomUnopened();
    if (!next) {
        // Show completion
        cleanupSlip();
        showCompletionSlip();
        return;
    }
    cleanupSlip();
    showSlip(next);
}

/** Dismiss the current slip. */
function dismissSlip() {
    if (!currentSlipEl) return;
    const slip = currentSlipEl;

    if (reduceMotion) {
        cleanupSlip();
        return;
    }

    slip.classList.remove('slip--reveal');
    slip.classList.add('slip--close');
    slipOverlay.classList.remove('active');

    setTimeout(() => {
        cleanupSlip();
    }, 400);
}

/** Remove slip from DOM. */
function cleanupSlip() {
    if (currentSlipEl && currentSlipEl.parentNode) {
        currentSlipEl.remove();
    }
    currentSlipEl = null;
    currentPromiseId = -1;
    slipOverlay.classList.remove('active');
    slipBusy = false;
    jarBtn.disabled = false;
    jarBtn.focus();
}

/** Focus trap inside slip. */
function trapFocus(e) {
    if (e.key !== 'Tab' || !currentSlipEl) return;
    const focusable = currentSlipEl.querySelectorAll('button:not([disabled])');
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
}

/* ================================================================
   9. JAR CLICK HANDLER
   ================================================================ */
jarBtn.addEventListener('click', () => {
    if (slipBusy) return;

    // Bounce + sparkle
    jarBtn.classList.remove('jar--bounce');
    void jarBtn.offsetWidth;
    jarBtn.classList.add('jar--bounce');
    if (!reduceMotion) createSparkleBurst();
    setTimeout(() => jarBtn.classList.remove('jar--bounce'), 500);

    if (allOpened()) {
        showCompletionSlip();
        return;
    }

    const next = getRandomUnopened();
    if (next) showSlip(next);
});

// ESC to close slip
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && currentSlipEl) dismissSlip();
});

// Reset progress
jarReset.addEventListener('click', () => {
    if (confirm('Reset all promises? Hearts and progress will be cleared.')) {
        resetProgress();
    }
});

/* ================================================================
   10. CANVAS – FIREFLIES + AMBIENT STARS
   ================================================================ */
let animId = null;
let lastT = 0;
// reduceMotion is declared at the top of the file

/** @typedef {{x:number, y:number, vx:number, vy:number, r:number, phase:number, speed:number}} Firefly */
/** @type {Firefly[]} */
const fireflies = [];

/** @typedef {{x:number, y:number, r:number, phase:number, speed:number}} AmbientStar */
/** @type {AmbientStar[]} */
const ambientStars = [];

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function initParticles() {
    const W = canvas.width, H = canvas.height;

    // Fireflies (18–26)
    fireflies.length = 0;
    const ffCount = 18 + Math.floor(Math.random() * 9);
    for (let i = 0; i < ffCount; i++) {
        fireflies.push({
            x: Math.random() * W,
            y: H * 0.25 + Math.random() * H * 0.7,
            vx: (Math.random() - 0.5) * 0.22,
            vy: (Math.random() - 0.5) * 0.16,
            r: Math.random() * 1.8 + 1,
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 0.6 + 0.3,
        });
    }

    // Ambient stars (25–40, upper 45%)
    ambientStars.length = 0;
    const starCount = 25 + Math.floor(Math.random() * 16);
    for (let i = 0; i < starCount; i++) {
        ambientStars.push({
            x: Math.random() * W,
            y: Math.random() * H * 0.45,
            r: Math.random() * 1.4 + 0.5,
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 0.5 + 0.2,
        });
    }
}

resizeCanvas();
initParticles();

/** Main render loop. */
function render(time) {
    if (reduceMotion) return;
    const dt = Math.min((time - lastT) / 1000, 0.1);
    lastT = time;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // ---- Ambient stars ----
    for (const s of ambientStars) {
        s.phase += s.speed * dt;
        const a = 0.25 + 0.5 * ((Math.sin(s.phase) + 1) / 2);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,240,${a})`;
        ctx.fill();

        // Tiny glow
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3);
        g.addColorStop(0, `rgba(255,255,220,${a * 0.3})`);
        g.addColorStop(1, 'rgba(255,255,220,0)');
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 3, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
    }

    // ---- Fireflies ----
    for (const f of fireflies) {
        f.x += f.vx * 60 * dt;
        f.y += f.vy * 60 * dt;
        f.vx += (Math.random() - 0.5) * 0.012;
        f.vy += (Math.random() - 0.5) * 0.010;
        f.vx = Math.max(-0.35, Math.min(0.35, f.vx));
        f.vy = Math.max(-0.30, Math.min(0.30, f.vy));
        if (f.x < -10) f.x = W + 10;
        if (f.x > W + 10) f.x = -10;
        if (f.y < -10) f.y = H + 10;
        if (f.y > H + 10) f.y = -10;

        f.phase += f.speed * dt;
        const a = 0.15 + 0.55 * ((Math.sin(f.phase) + 1) / 2);

        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 4);
        g.addColorStop(0, `rgba(255,255,150,${a})`);
        g.addColorStop(1, 'rgba(255,255,150,0)');
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 4, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,200,${a})`;
        ctx.fill();
    }

    animId = requestAnimationFrame(render);
}

/** Draw static frame (reduce-motion). */
function drawStatic() {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    for (const s of ambientStars) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,240,0.45)';
        ctx.fill();
    }
    for (const f of fireflies) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,200,0.3)';
        ctx.fill();
    }
}

/** Start or stop animation. */
function toggleAnimation() {
    if (reduceMotion) {
        if (animId) { cancelAnimationFrame(animId); animId = null; }
        drawStatic();
    } else {
        if (!animId) {
            lastT = performance.now();
            animId = requestAnimationFrame(render);
        }
    }
}

toggleAnimation();

/* ================================================================
   11. REDUCE-MOTION TOGGLE
   ================================================================ */
// Load persisted
if (localStorage.getItem('reduceMotion') === 'true') {
    reduceMotion = true;
    document.body.classList.add('reduce-motion');
    btnMotion.setAttribute('aria-pressed', 'true');
    btnMotion.textContent = '\u2728 Enable motion';
    toggleAnimation();
    renderHearts(); // re-render without animation
}

// OS-level change
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    reduceMotion = e.matches;
    document.body.classList.toggle('reduce-motion', reduceMotion);
    btnMotion.setAttribute('aria-pressed', String(reduceMotion));
    btnMotion.textContent = reduceMotion ? '\u2728 Enable motion' : '\ud83c\udf19 Reduce motion';
    toggleAnimation();
    renderHearts();
});

// Manual toggle
btnMotion.addEventListener('click', () => {
    reduceMotion = !reduceMotion;
    document.body.classList.toggle('reduce-motion', reduceMotion);
    btnMotion.setAttribute('aria-pressed', String(reduceMotion));
    btnMotion.textContent = reduceMotion ? '\u2728 Enable motion' : '\ud83c\udf19 Reduce motion';
    localStorage.setItem('reduceMotion', String(reduceMotion));
    toggleAnimation();
    renderHearts();
});

/* ================================================================
   12. RESIZE
   ================================================================ */
window.addEventListener('resize', () => {
    resizeCanvas();
    initParticles();
    if (reduceMotion) drawStatic();
});

/* ================================================================
   13. ORIENTATION OVERLAY (MOBILE)
   ================================================================ */
(function initRotateOverlay() {
    const overlay = document.getElementById('rotate-overlay');
    const btnContinue = document.getElementById('rotate-continue');
    const chkRemember = document.getElementById('rotate-remember');
    const key = 'hideRotateOverlay';
    let sessionDismiss = false;

    function isMobile() {
        return window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900;
    }
    function evaluate() {
        if (localStorage.getItem(key) === 'true' || sessionDismiss || !isMobile()) {
            overlay.classList.remove('visible');
            return;
        }
        window.matchMedia('(orientation: portrait)').matches
            ? overlay.classList.add('visible')
            : overlay.classList.remove('visible');
    }
    btnContinue.addEventListener('click', () => { sessionDismiss = true; overlay.classList.remove('visible'); });
    chkRemember.addEventListener('change', () => {
        if (chkRemember.checked) localStorage.setItem(key, 'true');
        else localStorage.removeItem(key);
    });
    window.matchMedia('(orientation: portrait)').addEventListener('change', evaluate);
    window.addEventListener('resize', evaluate);
    evaluate();
})();
