import { paintFoil } from './foil.js';
import { playFoilFriction, playOpeningCue } from './opening-audio.js';

const clamp = x => Math.min(1,Math.max(0,x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function bindPackTear(button, open, unlockSound, available) {
  const gold = button.dataset.draw === '10';
  let grip, progress = 0, lift = 0, frame, suppressClick = false;
  let chips = [], lastSound = 0, lastStep = 0, seed = 71;

  // Cosmetic randomness stays separate from the draw RNG.
  const sample = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  function paint(p, now, fly = 0) {
    const delta = p - progress;
    progress = p;
    button.style.setProperty('--tear',p);
    if (reduced.matches && p>0) return;
    if (delta > 0) {
      const count = Math.min(15,Math.floor(p*96)-Math.floor((p-delta)*96));
      for (let i=0; i<count; i++) chips.push({
        x: 200*(p-delta*sample()), born: now, vx: sample()*158-65, vy: -35-sample()*124,
        spin: sample()*40-20, size: .7+sample()*2,
      });
      if (now-lastSound>28 && p-lastStep>.028) {
        playFoilFriction(p,clamp((p-lastStep)*9));
        lastSound = now;
        lastStep = p;
      }
    }
    chips = chips.filter(bit=>now-bit.born<420);
    paintFoil(button.querySelector('canvas'),p,lift,gold,chips,now,fly);
  }

  function settleChips(now) {
    if (!grip || !chips.length) return;
    paint(progress,now);
    if (chips.length) frame=requestAnimationFrame(settleChips);
  }

  function reset() {
    cancelAnimationFrame(frame);
    grip = null;
    chips = [];
    lift = lastStep = 0;
    paint(0,performance.now());
    button.classList.remove('is-tearing','is-torn','is-returning');
    for (const key of ['--tear','--tx','--ty','--light-x','--burst']) button.style.removeProperty(key);
  }

  function recoil() {
    grip = null;
    button.classList.remove('is-tearing');
    if (!progress || reduced.matches) return reset();
    button.classList.add('is-returning');
    const start = performance.now(), initial = progress;
    cancelAnimationFrame(frame);
    function tick(now) {
      const t = clamp((now-start)/350);
      paint(initial*(1-t)**3*(1+3*t),now);
      if (t<1) frame=requestAnimationFrame(tick);
      else reset();
    }
    frame=requestAnimationFrame(tick);
  }

  function begin(event, pressed, box) {
    cancelAnimationFrame(frame);
    const travel = pressed ? Math.min(box.width*.74, Math.max(64, innerWidth-event.clientX-12)) : box.width*.78;
    grip = { id:event.pointerId, pressed, x:event.clientX, y:event.clientY, initial:progress, travel, moved:false };
    button.classList.remove('is-returning');
    if (pressed) button.setPointerCapture(event.pointerId);
  }

  function move(event) {
    if (grip?.id!==event.pointerId || grip.ready) return;
    const dx = event.clientX-grip.x, dy = event.clientY-grip.y;
    if (!grip.pressed && Math.abs(dy)>24) return recoil();
    if (Math.hypot(dx,dy)>7 && grip.pressed) suppressClick=true;
    if (!grip.moved && (dx<5 || dx<Math.abs(dy)*.72)) return;
    grip.moved = true;
    button.classList.add('is-tearing');
    lift = Math.max(-.06,Math.min(.12,-dy/240));
    const p = clamp(grip.initial+dx/grip.travel);
    cancelAnimationFrame(frame);
    paint(p,performance.now());
    if (chips.length) frame=requestAnimationFrame(settleChips);
    if (p<1) return;
    if (event.pointerType==='touch') grip.ready=true;
    else {
      grip=null;
      open(button);
    }
  }

  button.addEventListener('pointerdown', event => {
    if (!available() || !event.isPrimary || event.button!==0 || button.disabled) return;
    suppressClick=false;
    if (grip) reset();
    if (event.pointerType !== 'mouse') unlockSound();
    begin(event,true,button.getBoundingClientRect());
  });

  button.addEventListener('pointermove', event => {
    if (!available() || !event.isPrimary || button.disabled) return;
    const box = button.getBoundingClientRect();
    const x = (event.clientX-box.left)/box.width;
    const y = (event.clientY-box.top)/box.height;
    if (!reduced.matches) {
      button.style.setProperty('--tx',clamp(x)-.5);
      button.style.setProperty('--ty',clamp(y)-.5);
      button.style.setProperty('--light-x',clamp(x)*90+5+'%');
    }
    if (!grip && event.pointerType==='mouse' && !event.buttons && x<.31 && Math.abs(y-.138)*box.height<20) {
      begin(event,false,box);
      // Treat the left notch as the start even on fast pointer entry.
      grip.x=box.left+box.width*.08;
    }
    move(event);
  });

  button.addEventListener('pointerup', event => {
    if (grip?.id!==event.pointerId) return;
    if (!available()) return reset();
    move(event);
    if (grip?.ready) {
      grip=null;
      unlockSound();
      open(button);
    } else if (grip) recoil();
  });

  button.addEventListener('pointerleave', () => {
    if (grip?.pressed || button.disabled) return;
    if (grip) recoil();
    for (const key of ['--tx','--ty','--light-x']) button.style.removeProperty(key);
  });
  for (const type of ['pointercancel','lostpointercapture']) {
    button.addEventListener(type, () => { if (grip) recoil(); });
  }
  for (const type of ['blur','hashchange']) {
    window.addEventListener(type, () => { if (grip) recoil(); });
  }
  button.addEventListener('click', event => {
    if (suppressClick && event.detail>0) {
      event.stopPropagation();
      suppressClick=false;
    }
  });

  function finish(tier) {
    grip = null;
    cancelAnimationFrame(frame);
    const start = performance.now(), initial = progress;
    const sweep = (1-initial)*535;
    button.classList.add('is-tearing');
    const colors={common:'#d9eaff',uncommon:'#62ffff',rare:'#419dff',epic:'#cc66ff',legend:'#ffbb24'};
    button.style.setProperty('--burst',colors[tier]);
    return new Promise(resolve => {
      function tick(now) {
        const elapsed = now-start;
        const t = sweep ? clamp(elapsed/sweep) : 1;
        if (t===1 && !button.classList.contains('is-torn')) {
          button.classList.add('is-torn');
          playOpeningCue('pack',tier);
        }
        const fly=clamp((elapsed-sweep)/315);
        paint(initial+(1-initial)*t*t*(3-2*t),now,fly);
        if (fly<1) frame=requestAnimationFrame(tick);
        else resolve();
      }
      tick(start);
    });
  }
  return { finish, reset };
}
