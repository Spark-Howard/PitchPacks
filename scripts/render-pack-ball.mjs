// Render two studio-lit match balls for the wrappers. Run with Node, no runtime
// rendering cost or external textures. The 12 pentagons and 20 hexagons are
// the faces of a truncated icosahedron inscribed in a unit sphere.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const dot = (v,w) => v.reduce((s,c,i) => s+c*w[i],0);
const unit = v => v.map(c => c/Math.hypot(...v));
const clamp = x => Math.max(0, Math.min(x, 1));
const phi = (1+Math.sqrt(5))/2;
const vertices = [];
for (const a of [-1,1]) for (const b of [-phi,phi]) {
  vertices.push(unit([0,a,b]),unit([a,b,0]),unit([b,0,a]));
}
const faces = vertices.map(n => ({ n, dark:true, depth:.864 }));
for (const [i,a] of vertices.entries()) for (const [j,b] of vertices.entries()) {
  if (i >= j || dot(a,b)<.4) continue;
  for (const c of vertices.slice(j+1)) {
    if (dot(a,c)>.4 && dot(b,c)>.4) faces.push({ n:unit(a.map((v,k)=>v+b[k]+c[k])), dark:false, depth:.915 });
  }
}
for (const face of faces) {
  const [x,y,z]=face.n;
  const u=y*.90+z*.436, v=z*.90-y*.436;
  face.n=unit([.95*x-.312*u,.312*x+.95*u,v]).map(c=>c/face.depth);
}
const key=unit([-.56,-.62,.61]);
const side=unit([.85,-.22,.26]);
const rim=unit([-.44,.85,-.33]);
function shade(x,y,gold) {
  const r=x*x+y*y;
  if(r>1) return [0,0,0,0];
  const p=[x,y,Math.sqrt(1-r)];
  let best=-1, second=-1, panel;
  for(const f of faces){
    const s=dot(p,f.n);
    if(s>best){ second=best; best=s; panel=f; }
    else if(s>second) second=s;
  }
  const gap=best-second;
  const edge=Math.exp(-gap*86);
  const grain=Math.sin(x*470+y*139)*Math.sin(y*510-x*117);
  const n=unit(p.map((c,i)=>c+(.13-edge*.85)*(panel.n[i]-c)+.009*grain));
  const [nx,ny,nz]=n;
  const light=clamp(dot(n,key));
  const spec=clamp(dot(n,unit([-.39,-.54,1])))**36;
  const shine=clamp(dot(n,side))**12;
  const band=Math.exp(-((ny+.57-.3*nx)**2)*170)*clamp(.35-nx);
  const base=panel.dark?[17,25,47]:gold?[255,177,51]:[202,222,250];
  const ambient=.31+light*.81+grain*.035+shine*.4+clamp(dot(n,rim))*.5;
  const reflection=spec*(panel.dark?86:129)+shine*133+band*67+165*(1-nz)**3;
  const ao=1-.84*Math.exp(-gap*153);
  const out=base.map((v,i)=>Math.min(255,ao*(v*ambient+reflection*(gold&&i===2?.73:1)+[8,17,38][i]*clamp(nx+ny))));
  return [...out,255];
}

function uint(n) { const b=Buffer.alloc(4); b.writeUInt32BE(n>>>0); return b; }
function chunk(type,data){
  const payload=Buffer.concat([Buffer.from(type),data]);
  let crc=-1;
  for(const byte of payload){
    crc^=byte;
    for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return Buffer.concat([uint(data.length),payload,uint(~crc)]);
}
const size=384;
for(const finish of ['gold','silver']){
  const pixels=Buffer.alloc(size*(size*4+1));
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    pixels.set(shade((2*x+1)/size-1,(2*y+1)/size-1,finish==='gold'),y*(size*4+1)+1+x*4);
  }
  const header=Buffer.concat([uint(size),uint(size),Buffer.from([8,6,0,0,0])]);
  writeFileSync(new URL('../assets/ball-'+finish+'.png',import.meta.url), Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))
  ]));
}
