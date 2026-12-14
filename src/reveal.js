import { TIERS } from './players.js';
import { goalMoves } from './opening-data.js';

const rarity = new Map(TIERS.map(({ id }, index) => [id, index]));
const tone = (hue, alpha, lightness = 72) => `hsl(${hue} 92% ${lightness}% / ${alpha})`;
const clamp = (value) => Math.max(0, Math.min(1, value));
const phase = (time, start, end) => clamp((time - start) / (end - start));
const easeOut = time => 1 - (1 - time) ** 3;
const fullCircle = Math.PI * 2;
const goalTime = .64;
const openings = [
  { name: 'pack', cue: 'pack', cueAt: .59 },
  { name: 'flag', cue: 'flag', cueAt: .11 },
  { name: 'position', cue: 'position', cueAt: .12 },
  { name: 'player', cue: 'player', cueAt: .12 },
  { name: 'moment', cue: 'goal', cueAt: goalTime },
];

export function openingLineup(drawnCards) {
  // Each qualifying pull gets its own reveal, including duplicates.
  const ranked = [...drawnCards].sort(({ player: a }, { player: b }) =>
    rarity.get(a.tier) - rarity.get(b.tier)
    || Number(Boolean(b.moment)) - Number(Boolean(a.moment))
    || b.rating - a.rating);
  const highRarity = ranked.filter(({ player }) => rarity.get(player.tier) <= rarity.get('rare'));
  return highRarity.length ? highRarity : ranked.slice(0, 1);
}

function glow(ctx, x, y, radius, hue, opacity) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, tone(hue, opacity, 88));
  light.addColorStop(.25, tone(hue, opacity * .54, 60));
  light.addColorStop(1, tone(hue, 0));
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function beam(ctx, fromX, fromY, toX, toY, width, hue, opacity) {
  const light = ctx.createLinearGradient(fromX, fromY, toX, toY);
  light.addColorStop(0, tone(hue, opacity, 86));
  light.addColorStop(.55, tone(hue, opacity * .62, 70));
  light.addColorStop(1, tone(hue, 0));
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX - width, toY);
  ctx.lineTo(toX + width, toY);
  ctx.closePath();
  ctx.fill();
}

function ring(ctx, radius, y, tilt, hue, alpha, weight = 1.25) {
  ctx.strokeStyle = tone(hue, alpha, 78);
  ctx.lineWidth = weight;
  ctx.beginPath();
  ctx.ellipse(0, y, radius, radius * .29, tilt, 0, fullCircle);
  ctx.stroke();
}

function silver(ctx, scene) {
  const { time, width, unit, hue, impact } = scene;
  const sweep = phase(time, .26, .60);
  const x = (sweep - .5) * width * 1.1;
  glow(ctx, 0, unit * .33, unit * .31, hue, .22 * impact);
  if (sweep > 0 && sweep < 1) {
    beam(ctx, x - unit * .18, -unit * .58, x + unit * .14, unit * .51,
      unit * .08, hue, .25 * Math.sin(sweep * Math.PI));
  }
  ring(ctx, unit * (.12 + .30 * easeOut(phase(time, .43, .76))), unit * .28, 0, hue, .27 * impact);
}

function aqua(ctx, scene) {
  const { width, unit, time, hue, impact } = scene;
  const ribbon = phase(time, .23, .66);
  const alpha = Math.sin(ribbon * Math.PI) * .75 + impact * .25;
  for (const sign of [-1, 1]) {
    const start = -width * .59 * sign;
    const end = width * .59 * sign;
    const line = ctx.createLinearGradient(start, 0, end, 0);
    line.addColorStop(0, tone(hue, 0));
    line.addColorStop(.38, tone(hue + 13, alpha * .55));
    line.addColorStop(.58, tone(hue, alpha, 85));
    line.addColorStop(1, tone(hue, 0));
    ctx.strokeStyle = line;
    ctx.lineCap = 'round';
    for (let strand = 0; strand < 3; strand++) {
      const lift = (.28 - .14 * ribbon + strand * .027) * unit * sign;
      ctx.lineWidth = strand === 1 ? 2.5 : 1;
      ctx.beginPath();
      ctx.moveTo(start, lift * 1.6);
      ctx.bezierCurveTo(start * .34, -lift * 1.55, end * .29, lift * 1.55, end, -lift * 1.24);
      ctx.stroke();
    }
  }
}

function blue(ctx, scene) {
  const { time, unit, hue, impact } = scene;
  for (let gate = 0; gate < 5; gate++) {
    const depth = (phase(time, .05, .82) * 1.7 + gate / 5) % 1;
    const breadth = (.12 + depth ** 2 * .89) * unit;
    ctx.strokeStyle = tone(hue + gate * 4, Math.sin(depth * Math.PI) * (.29 + impact * .33), 76);
    ctx.lineWidth = 1 + depth * 2;
    ctx.beginPath();
    ctx.moveTo(-breadth, breadth * .50);
    ctx.lineTo(-breadth * .82, -breadth * .42);
    ctx.lineTo(-breadth * .37, -breadth * .66);
    ctx.lineTo(breadth * .37, -breadth * .66);
    ctx.lineTo(breadth * .82, -breadth * .42);
    ctx.lineTo(breadth, breadth * .50);
    ctx.stroke();
  }
  for (let index = 0; index < 3; index++) {
    const flight = phase(time, .42 + index * .055, .81 + index * .043);
    if (flight === 0 || flight === 1) continue;
    ring(ctx, unit * (.12 + .86 * easeOut(flight)), unit * .27, -.12, hue + index * 7,
      .67 * (1 - flight), 2.4 - index * .5);
  }
}

function prism(ctx, scene) {
  const { time, unit, hue, impact } = scene;
  for (let orbit = 0; orbit < 4; orbit++) {
    const size = unit * (.32 + orbit * .10 + .07 * impact);
    const angle = time * 3.7 + orbit * Math.PI / 4;
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle = tone(hue + orbit * 21, .26 + impact * .48, 78);
    ctx.lineWidth = orbit === 0 ? 3 : 1.25;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * .46, 0, orbit * .7, orbit * .7 + Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }
  for (const [index, shard] of scene.particles.slice(0, 22).entries()) {
    const scatter = phase(time, .41 + index % 4 * .019, .98);
    if (!scatter) continue;
    const distance = unit * (.21 + shard.depth * .86) * easeOut(scatter);
    ctx.save();
    ctx.translate(Math.cos(shard.angle) * distance, Math.sin(shard.angle) * distance * .72);
    ctx.rotate(shard.angle + 2.9 * scatter);
    const length = unit * (.024 + shard.depth * .073);
    ctx.fillStyle = tone(hue + index * 7, (1 - scatter) * .57);
    ctx.strokeStyle = tone(hue + index * 7, (1 - scatter) * .82, 89);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -length);
    ctx.lineTo(length * .39, length * .62);
    ctx.lineTo(-length * .29, length * .26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function gold(ctx, scene) {
  const { time, unit, hue, impact } = scene;
  const lights = easeOut(phase(time, .12, .47));
  for (const sign of [-1, 1]) {
    for (let index = 0; index < 4; index++) {
      const x = sign * unit * (.35 + index * .16);
      const target = sign * unit * (.39 - index * .10 + Math.sin(time * 4.2) * .23);
      beam(ctx, x, -unit * .47, target, unit * .51, unit * .16, hue + index * 4, lights * (.14 + .12 * impact));
      glow(ctx, x, -unit * .47, unit * .075, 44, lights * .41);
    }
  }
  for (let index = 0; index < 3; index++) {
    const wave = phase(time, .40 + index * .065, .82 + index * .049);
    if (wave === 0 || wave === 1) continue;
    const radius = unit * (.18 + easeOut(wave) * .93);
    ring(ctx, radius, unit * (.30 - index * .031), -.08 + index * .09,
      hue + index * 6, (1 - wave) * .77, 3 - index * .55);
  }
  for (const [index, ribbon] of scene.particles.entries()) {
    const flight = phase(time, .43 + ribbon.offset * .13, 1);
    if (!flight || index % 2) continue;
    const spread = unit * (.22 + .81 * easeOut(flight)) * ribbon.depth;
    const x = Math.cos(ribbon.angle) * spread;
    const y = Math.sin(ribbon.angle) * spread * .81 + unit * (flight ** 2 * .56 - .21);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ribbon.angle + flight * 8);
    ctx.fillStyle = tone(index % 6 === 0 ? 25 : 45 + 13 * ribbon.offset, .9 * (1 - flight * .55), 73 + index % 21);
    ctx.fillRect(0, 0, ribbon.size * 3.8, ribbon.size);
    ctx.restore();
  }
}

const choreography = {
  common: { beats: [700, 1050, 1000, 1500], hue: 213, sparks: 30, paint: silver },
  uncommon: { beats: [780, 1130, 1050, 1630], hue: 178, sparks: 48, paint: aqua },
  rare: { beats: [860, 1220, 1170, 1780], hue: 208, sparks: 75, paint: blue },
  epic: { beats: [980, 1340, 1250, 2100], hue: 275, sparks: 110, paint: prism },
  legend: { beats: [1120, 1450, 1320, 2420], hue: 42, sparks: 160, paint: gold },
};

function sparks(ctx, scene) {
  const { time, unit, hue, particles, impact } = scene;
  for (const particle of particles) {
    const released = phase(time, .41 + particle.offset * .12, .93);
    const direction = particle.angle + released * particle.turn;
    const radius = unit * particle.depth * (.08 + .83 * easeOut(released));
    const x = Math.cos(direction) * radius;
    const y = Math.sin(direction) * radius * .72 + unit * released ** 2 * .15;
    const alpha = released ? (1 - released) * .93 : impact * .2;
    const length = 1 + (1 - released) * particle.depth * (2 + particle.size * 6);
    ctx.lineWidth = particle.size;
    ctx.strokeStyle = tone(hue + particle.offset * 45 - 15, alpha, 83);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(direction) * length, y - Math.sin(direction) * length * .72);
    ctx.stroke();
  }
}

function tunnel(ctx, { time, width, height, unit, hue }, tier) {
  const gates = 4 + tier;
  for (let index = 0; index < gates; index++) {
    const flight = (index / gates + time * (1.1 + tier * .11)) % 1;
    const depth = .06 + flight ** 2;
    const x = width * .54 * depth;
    const y = height * .48 * depth;
    ctx.strokeStyle = tone(hue + index * 2, Math.sin(flight * Math.PI) * (.36 + tier * .07));
    ctx.lineWidth = .7 + flight * (1.5 + tier * .45);
    ctx.beginPath();
    ctx.moveTo(-x, y);
    ctx.lineTo(-x, -y * .54);
    ctx.lineTo(-x * .74, -y);
    ctx.lineTo(x * .74, -y);
    ctx.lineTo(x, -y * .54);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  const tear = phase(time, .56, .94);
  glow(ctx, 0, 0, unit * (.18 + tear * .55), hue, Math.sin(tear * Math.PI) * (.38 + tier * .11));
}

function footlights(ctx, { time, width, height, unit, hue }, tier, position) {
  const count = 2 + tier;
  for (let i = 0; i < count; i++) {
    const x = (i / (count - 1) - .5) * width * .91;
    const sweep = Math.sin(time * 2.6 + i * .82);
    const end = x * -.71 + sweep * width * .24;
    beam(ctx, x, height * .45, end, -height * .59, unit * (.085 + tier * .015), hue + i * 7,
      (.13 + tier * .035) * (.60 + .40 * Math.abs(sweep)));
    glow(ctx, x, height * .44, unit * .13, hue + i * 7, .34);
  }
  if (position) {
    const streak = easeOut(phase(time, .02, .62));
    const y = height * (.37 - .80 * streak);
    ctx.fillStyle = tone(hue + 12, Math.sin(streak * Math.PI) * .33);
    ctx.fillRect(-width * .5, y, width, 2);
  }
}

function fireworks(ctx, { width, height, unit, hue, time, particles }, tier) {
  const count = tier === 4 ? 6 : 4;
  for (let index = 0; index < count; index++) {
    const sign = index % 2 ? 1 : -1;
    const bank = Math.floor(index / 2);
    const blast = phase(time, .11 + bank * .16 + (index % 2) * .035, .83 + bank * .07);
    if (blast <= 0 || blast >= 1) continue;
    const x = sign * width * (.35 - bank * .063);
    const y = height * (-.24 + (bank % 2) * .27);
    const color = tier === 4 ? hue - bank * 10 : hue + bank * 32;
    const spread = easeOut(blast) * unit * (.14 + bank * .035);
    const fade = (1 - blast) ** .7;
    glow(ctx, x, y, unit * (.08 + .12 * blast), color, fade * .65);
    for (let i = 0; i < (tier === 4 ? 32 : 23); i++) {
      const p = particles[i + bank * 21];
      const vx = Math.cos(p.angle) * p.depth;
      const vy = Math.sin(p.angle) * p.depth;
      const drop = blast ** 2 * unit * .13;
      ctx.beginPath();
      ctx.moveTo(x + vx * spread * .72, y + vy * spread * .72 + drop * .61);
      ctx.lineTo(x + vx * spread, y + vy * spread + drop);
      ctx.lineWidth = p.size * .66;
      ctx.strokeStyle = tone(color + p.offset * 22, fade, 80 + p.offset * 12);
      ctx.stroke();
    }
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const launch = phase(time, .05 + i * .09, .58 + i * .10);
      if (!launch || launch === 1) continue;
      const x = sign * width * (.18 + i * .085);
      const y = height * (.35 - .29 * easeOut(launch));
      beam(ctx, x, y, x, height * .39, unit * .029, hue,
        Math.sin(launch * Math.PI) * .64);
      glow(ctx, x, y, unit * .044, hue + 7, Math.sin(launch * Math.PI) * .82);
    }
  }
}

function drawGoal(ctx, width, height, move, time) {
  const x = f => f * width;
  const y = f => f * height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#142d36';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#20404a';
  for (let i = 0; i < 10; i += 2) ctx.fillRect(x(i / 10), 0, x(.10), height);
  ctx.strokeStyle = '#c3eaf378';
  ctx.lineWidth = 1;
  ctx.strokeRect(x(.035), y(.075), x(.93), y(.85));
  ctx.strokeRect(x(.035), y(.25), x(.16), y(.50));
  ctx.strokeRect(x(.805), y(.25), x(.16), y(.50));
  ctx.strokeRect(x(.915), y(.38), x(.05), y(.24));
  ctx.strokeRect(x(.965), y(.44), x(.027), y(.12));
  ctx.strokeRect(x(.035), y(.38), x(.05), y(.24));
  ctx.beginPath();
  ctx.moveTo(x(.5), y(.075));
  ctx.lineTo(x(.5), y(.925));
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x(.5), y(.5), x(.087), y(.14), 0, 0, fullCircle);
  ctx.stroke();

  const segments = move.attack
    ? [[move.attack, .07, .32], [move.pass, .32, .47], [move.shot, .48, goalTime]]
    : [[move.pass, .10, .41], [move.shot, .44, goalTime]];
  const ballRadius = Math.max(7.5, Math.min(11, height * .044));
  for (const [curve, start, end] of segments) {
    const fraction = phase(time, start, end);
    if (fraction === 0) continue;
    const [ax, ay, bx, by, cx, cy] = curve;
    const shot = curve === move.shot;
    if (!shot && time >= (move.attack === curve ? .32 : move.attack ? .48 : .44)) {
      ctx.globalAlpha = .64;
    }
    const startX = x(ax);
    const startY = y(ay);
    const midX = startX + (x(bx) - startX) * fraction;
    const midY = startY + (y(by) - startY) * fraction;
    const endX = midX + (x(bx + (cx - bx) * fraction) - midX) * fraction;
    const endY = midY + (y(by + (cy - by) * fraction) - midY) * fraction;
    ctx.strokeStyle = shot ? '#ffe289' : '#91edff';
    ctx.lineWidth = shot ? 4.5 : 2;
    ctx.lineCap = 'round';
    ctx.setLineDash(shot ? [] : [5, 4]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    if (shot) {
      ctx.shadowColor = '#ffac37';
      ctx.shadowBlur = 13;
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    if (!shot && fraction === 1) {
      ctx.globalAlpha = 1;
      continue;
    }
    ctx.fillStyle = shot ? '#fff3b8' : '#d6f7ff';
    if (shot) {
      glow(ctx, endX, endY, ballRadius * 3.2, 40, .78);
      ctx.fillStyle = '#fff1a7';
      ctx.strokeStyle = '#6d390a';
      ctx.lineWidth = 2.25;
    }
    ctx.beginPath();
    ctx.arc(endX, endY, shot ? ballRadius : 4, 0, fullCircle);
    ctx.fill();
    if (shot) {
      ctx.stroke();
      ctx.fillStyle = '#fffdf0';
      ctx.beginPath();
      ctx.arc(endX, endY, ballRadius * .43, 0, fullCircle);
      ctx.fill();
    }
    if (shot && fraction === 1) {
      for (const delay of [0, .075]) {
        const pulse = phase(time, end + delay, end + delay + .25);
        if (!pulse || pulse === 1) continue;
        ctx.strokeStyle = tone(42, 1 - pulse, 88);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(endX, endY, ballRadius + easeOut(pulse) * 32, 0, fullCircle);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}

export function animateOpening(stage, player, onCue, finish, { includePack = true } = {}) {
  const { beats, hue, sparks: count, paint } = choreography[player.tier];
  const tier = TIERS.length - 1 - rarity.get(player.tier);
  const lengths = player.moment ? [...beats, 3920] : beats;
  const firstBeat = includePack ? 0 : 1;
  let duration = 0;
  const timeline = lengths.slice(firstBeat).map((length, index) => {
    const start = duration;
    duration += length;
    return { ...openings[index + firstBeat], start, end: duration, length };
  });
  const canvas = stage.querySelector('.opening-effects');
  const context = canvas.getContext('2d');
  const pitch = stage.querySelector('.opening-goal-pitch');
  const pitchContext = pitch?.getContext('2d');
  const goal = goalMoves[player.id];
  const chapters = [...stage.querySelectorAll('.opening-chapters li')];
  const particles = Array.from({ length: count }, () => ({
    angle: Math.random() * fullCircle,
    depth: .22 + Math.random() * .83,
    offset: Math.random(),
    size: .8 + Math.random() * 2,
    turn: (Math.random() - .5) * 1.2,
  }));

  stage.style.setProperty('--opening-time', duration + 'ms');
  stage.style.setProperty('--goal-time', goalTime);
  let size;
  let pitchSize;
  let start;
  let active;
  let cued = false;
  function resize() {
    const { width, height } = stage.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.8, 1100 / Math.max(1, width));
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    size = { width, height, unit: Math.max(1, Math.min(width, height)) };
    if (pitchContext) {
      const width = pitch.clientWidth;
      const height = pitch.clientHeight;
      pitch.width = Math.max(1, Math.round(width * ratio));
      pitch.height = Math.max(1, Math.round(height * ratio));
      pitchContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      pitchSize = { width, height };
    }
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(stage);

  function render(now) {
    if (start === undefined) {
      start = now;
      stage.classList.add('is-playing');
    }
    const elapsed = now - start;
    const index = timeline.findIndex(beat => elapsed < beat.end);
    if (index === -1) {
      observer.disconnect();
      finish();
      return;
    }
    const beat = timeline[index];
    const time = phase(elapsed, beat.start, beat.end);
    if (beat !== active) {
      stage.style.setProperty('--phase-time', beat.length + 'ms');
      if (stage.dataset.phase !== beat.name) stage.dataset.phase = beat.name;
      chapters.forEach((chapter, step) => {
        chapter.classList.toggle('is-current', step === index);
        chapter.classList.toggle('is-complete', step < index);
      });
      active = beat;
      cued = false;
    }
    if (!cued && time >= beat.cueAt) {
      onCue(beat.cue);
      cued = true;
    }
    if (context) {
      const { width, height, unit } = size;
      const impact = phase(time, .03, .22) * (1 - phase(time, .36, .85));
      const scene = { ...size, hue, time, impact, particles };
      context.clearRect(0, 0, width, height);
      context.save();
      context.translate(width * .5, height * .485);
      context.globalCompositeOperation = 'screen';
      if (beat.name === 'pack') {
        tunnel(context, scene, tier);
      } else if (beat.name === 'flag' || beat.name === 'position') {
        footlights(context, scene, tier, beat.name === 'position');
      } else if (beat.name === 'player') {
        glow(context, 0, 0, unit * .70, hue, .24 + impact * .47);
        const effect = { ...scene, time: .28 + time * .72 };
        paint(context, effect);
        sparks(context, effect);
        if (tier >= 3) fireworks(context, scene, tier);
      } else {
        footlights(context, scene, tier, false);
      }
      context.restore();
    }
    if (pitchContext && beat.name === 'moment') {
      drawGoal(pitchContext, pitchSize.width, pitchSize.height, goal, time);
    }
    frame = requestAnimationFrame(render);
  }

  let frame = requestAnimationFrame(render);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}
