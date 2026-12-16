// Project a strip of foil onto a circular bend. Beyond the bend, the free
// end continues along the tangent. Draw from the attached end to the tip so
// the reflective underside naturally occludes the front as it folds back.
const clamp = x => Math.min(1, Math.max(0, x));
const edge = x => (Math.sin(x * 1.61) + Math.cos(x * 2.45)) * .86;
function curl(distance, progress, lift) {
  const radius = 32 - 13 * progress;
  const angle = Math.min(distance / radius, 2.64 - .52 * progress ** 3);
  const tail = distance - radius * angle;
  const depth = radius * (1 - Math.cos(angle)) + tail * Math.sin(angle);
  const rise = .22 * depth + (.09 + lift) * distance;
  return {
    x: progress * 200 - radius * Math.sin(angle) - tail * Math.cos(angle),
    y: -rise, z: depth, angle,
  };
}

function drawFold(ctx, progress, lift, gold, fly) {
  const end = progress * 200;
  const slices = Math.ceil(end * 1.4);
  const color = gold ? [255, 214, 139] : [201, 224, 255];
  for (let i = 0; i < slices; i++) {
    const d = i * end / slices;
    const {x,y,z,angle} = curl(d,progress,lift);
    const next = curl((i+1)*end/slices,progress,lift);
    const back = angle > Math.PI/2;
    const dx = next.x-x;
    const scale = 1+z/650;
    const light = .47 + .28*Math.cos(4*angle) + .54*Math.exp(-((angle-1.89)**2)*38)
      + .38*Math.exp(-((angle-2.52)**2)*160) + .08*Math.sin(.21*d);
    const rgb = color.map(n=>Math.round(n*light));
    const tint = 'rgb('+rgb.join(',')+')';
    // Each narrow slice shears with the local normal. A small overlap hides
    // antialiasing gaps at fractional device scales.
    ctx.setTransform(2,0,0,2,2*(70+x+fly*32),2*(105+y-fly*(38+d*.21)));
    ctx.transform(dx+Math.sign(dx || 1)*.58,next.y-y,-.12*Math.sin(angle),scale,0,0);
    ctx.fillStyle = back ? tint : gold ? '#813f1b' : '#17284d';
    ctx.fillRect(0,0,1,40+edge(end-d));
    ctx.fillStyle = tint;
    ctx.fillRect(0,0,1,16);
    ctx.fillStyle = d%4<2 ? '#040c24aa' : '#ffffff35';
    ctx.fillRect(0,0,1,15);
    ctx.fillStyle = '#ffffffe0';
    ctx.fillRect(0,16,1,1);
    ctx.fillRect(0,38+edge(end-d),1,1);
    if (!back) {
      ctx.fillStyle = '#ffffff38';
      ctx.fillRect(0,21,1,2);
    }
  }
}

export function paintFoil(canvas, p, lift, gold, chips, now, fly) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if (!p && !chips.length) return;
  ctx.save();
  ctx.setTransform(2,0,0,2,140,210);
  const x = 200*p;
  const light = gold ? '#ffbd38' : '#83dfff';
  if (p>0) {
    ctx.strokeStyle = '#fffbe4';
    ctx.lineWidth = 2;
    ctx.shadowColor = light;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    for (let i=0;i<=x;i++) ctx.lineTo(i,41+edge(i));
    ctx.stroke();
    ctx.shadowBlur = 0;
    const flare = ctx.createRadialGradient(x,40,0,x,40,17);
    flare.addColorStop(0,'#fff'); flare.addColorStop(.27,light); flare.addColorStop(1,light+'00');
    ctx.fillStyle=flare;
    ctx.fillRect(x-17,23,34,34);
    ctx.save();
    ctx.globalAlpha = 1-fly;
    drawFold(ctx,p,lift,gold,fly);
    ctx.restore();
  }
  for (const bit of chips) {
    const age = (now-bit.born)/1000;
    if(age<0 || age>.42) continue;
    ctx.save();
    ctx.translate(bit.x+bit.vx*age,40+bit.vy*age+330*age*age);
    ctx.rotate(age*bit.spin);
    ctx.globalAlpha = clamp(1-age/.42);
    ctx.fillStyle = bit.spin>0 ? '#fffbe6' : gold ? '#d68921' : '#5c9cda';
    ctx.fillRect(-bit.size,-1,bit.size*2,2);
    ctx.restore();
  }
  ctx.restore();
}
