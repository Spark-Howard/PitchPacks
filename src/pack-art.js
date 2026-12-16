// All editions share a die-cut foil template. Each SVG gets its own paint-server
// IDs so the shelf, both quantities and two halves of the reveal can coexist.
const inks = {
  world: ['#12113f', '#343ea0', '#78c7ff', '#151d62'],
  ar: ['#083c79', '#279add', '#bdeaff', '#f9fdff'],
  fr: ['#091544', '#1a45a4', '#5c9cff', '#ef3349'],
  de: ['#140f22', '#5c2740', '#ffb451', '#ee2e32'],
  madrid: ['#241357', '#7764ce', '#dedcff', '#fffdf5'],
  barcelona: ['#14133e', '#15358d', '#5094fa', '#c61249'],
};

const star = 'M0-9 2-2.7 8.6-2.7 3.4 1.4 5.3 7.4 0 3.6-5.3 7.4-3.4 1.4-8.6-2.7-2-2.7Z';
const repeat = (n, part) => Array.from({ length: n }, (_, i) => part(i)).join('');

function cityShield(id, metal, deep, stripe, key) {
  const shield = 'M-48-39Q-26-39 0-50 25-39 48-39V-3Q47 34 0 56-47 34-48-3Z';
  // Madrid's Puerta de Alcalá and the spires of Barcelona's Sagrada Família.
  const arch = `<path d="M-39 16V-12H-17V-20H-9V-26L0-32 9-26V-20H17V-12H39V16Z"/>
    <path fill="${deep}" d="M-36 16V2H-29V16 M29 16V2H36V16
      ${[-17, 0, 17].map(x => `M${x-6} 16V1a6 7 0 0 1 12 0V16Z`).join(' ')}"/>
    <path d="M-42-12H42M-19-20H19M-39 16H39" stroke="${metal}" stroke-width="3"/>
    <path d="M-39-9H39" stroke="${deep}"/>
    ${[-32, -22, 22, 32].map(x => `<circle cx="${x}" cy="-16" r="2"/>`).join('')}`;
  const spires = `<path d="M-37 18-28 3-22 8 0-21 22 8 28 3 37 18Z"/>
    ${[-27, -16, 0, 16, 27].map(x => {
      const y = -36 + Math.abs(x) * .65;
      return `<g transform="translate(${x} 0)"><path d="M-5 18Q-4 ${y+10} 0 ${y}Q4 ${y+10} 5 18Z"/>
        <circle cy="${y}" r="2.3"/><path d="M0 ${y+8}V10" stroke="${deep}" stroke-width="1.8" stroke-dasharray="4 2"/></g>`;
    }).join('')}
    <path d="M-12 18 0-5 12 18Z" fill="${deep}"/><circle cy="7" r="3" fill="${metal}"/>`;
  return `<path d="${shield}" transform="translate(1 4)" fill="#070a20" stroke="#070a20" stroke-width="8"/>
    <path d="${shield}" transform="translate(0 2)" fill="${deep}" stroke="url(#${key}-rim)" stroke-width="7"/>
    <path d="${shield}" fill="${deep}" stroke="${metal}" stroke-width="5"/>
    <path d="${shield}" transform="scale(.91)" fill="none" stroke="${metal}"/>
    <g filter="url(#${key}-relief)" fill="${metal}">${id === 'madrid' ? arch : spires}</g>
    <path d="M-29 22H29Q16 35 0 42Q-16 35-29 22" fill="${stripe}"/>
    <path d="${star}" transform="translate(0 30) scale(.77)" fill="${id === 'madrid' ? deep : '#ffe8a0'}"/>`;
}

function badge(series, metal, deep, stripe, key, premium) {
  if (series.id === 'world') return `<image href="./assets/ball-${premium ? 'gold' : 'silver'}.png" x="-56" y="-56" width="112" height="112"/>`;
  if (series.kind === '俱乐部') return cityShield(series.id, metal, deep, stripe, key);
  return `<image href="./assets/flags/${series.id}.webp" x="-64" y="-54" width="128" height="108" preserveAspectRatio="${series.id === 'ar' ? 'xMidYMid slice' : 'none'}"/>`;
}

export function wrapperArt(series, quantity, key) {
  const [deep, mid, light, stripe] = inks[series.id];
  const premium = quantity === 10;
  const metal = `url(#${key}-foil)`;
  const radius = series.kind === '俱乐部' ? 60 : series.id === 'world' ? 56 : 53;
  const rim = `url(#${key}-rim)`;
  const glints = repeat(63, i => {
    const x = (i * 71 + 47) % 190 + 5, y = (i * i * 7 + i * 31) % 243 + 26;
    return i % 9 === 0 ? `<path d="M${x} ${y}m0-6 1 5 4 1-4 1-1 6-1-6-4-1 4-1Z"/>`
      : `<circle cx="${x}" cy="${y}" r="${.35 + i % 4 * .24}"/>`;
  });
  return `<svg aria-hidden="true" class="pack-print" viewBox="0 0 200 290" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${key}-foil" x2=".85" y2=".6">
        <stop stop-color="${premium ? '#ce8939' : '#7392ba'}"/><stop offset=".27" stop-color="#fffff4"/>
        <stop offset=".5" stop-color="${premium ? '#fbc658' : '#9dbbea'}"/><stop offset=".67" stop-color="${premium ? '#fff4b8' : '#e6ffff'}"/>
        <stop offset="1" stop-color="${premium ? '#b47428' : '#89a2ca'}"/>
      </linearGradient>
      <radialGradient id="${key}-ink" cy=".4" r=".65">
        <stop stop-color="${light}"/><stop offset=".53" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/>
      </radialGradient>
      <filter id="${key}-relief" x="-25%" y="-25%" width="150%" height="160%">
        <feDropShadow dx=".6" dy="2.4" stdDeviation=".8" flood-color="#060818" flood-opacity=".9"/>
      </filter>
      <linearGradient id="${key}-rim" x1="0" x2=".35" y2="1">
        <stop stop-color="#fff"/><stop offset=".24" stop-color="${premium ? '#ac5b10' : '#445b85'}"/>
        <stop offset=".47" stop-color="${premium ? '#ffdb8e' : '#dcefff'}"/>
        <stop offset=".62" stop-color="${premium ? '#79360c' : '#24345e'}"/>
        <stop offset=".82" stop-color="${premium ? '#f5ac38' : '#93b0e2'}"/>
        <stop offset=".96" stop-color="#fff"/><stop offset="1" stop-color="#2b253f"/>
      </linearGradient>
      <radialGradient id="${key}-glass" cx=".39" cy=".31" r=".68">
        <stop stop-color="#fff" stop-opacity=".39"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/>
        <stop offset=".86" stop-color="#070721" stop-opacity=".38"/><stop offset=".95" stop-color="#05051a" stop-opacity=".78"/>
        <stop offset="1" stop-color="#d4eaff" stop-opacity=".72"/>
      </radialGradient>
      <linearGradient id="${key}-lens" x2=".42" y2=".9">
        <stop stop-color="#fff" stop-opacity=".88"/><stop offset=".7" stop-color="#fff" stop-opacity=".02"/>
      </linearGradient>
      <linearGradient id="${key}-film">
        <stop stop-opacity=".75"/><stop offset=".023" stop-color="#fff" stop-opacity=".46"/>
        <stop offset=".057" stop-opacity=".28"/><stop offset=".12" stop-color="#fff" stop-opacity=".17"/>
        <stop offset=".43" stop-color="#fff" stop-opacity="0"/><stop offset=".82" stop-opacity=".17"/>
        <stop offset=".91" stop-color="#fff" stop-opacity=".23"/><stop offset=".954" stop-opacity=".38"/>
        <stop offset=".984" stop-color="#fff" stop-opacity=".57"/><stop offset="1" stop-opacity=".7"/>
      </linearGradient>
      <clipPath id="${key}-disc"><circle r="${radius}"/></clipPath>
      <pattern id="${key}-seal" width="4" height="15" patternUnits="userSpaceOnUse">
        <rect width="1" height="15" fill="#fff" opacity=".23"/><rect x="2" width="1" height="15" opacity=".45"/>
      </pattern>
    </defs>
    <rect width="200" height="290" fill="url(#${key}-ink)"/>
    <path d="M0 15H41L200 222V275H166L0 57Z" fill="${stripe}" opacity=".64"/>
    <path d="M0 65 154 275H143L0 83ZM55 15 200 204V195L62 15Z" fill="${metal}" opacity=".72"/>
    <g transform="translate(100 123)">
      <g fill="#fff" opacity=".09">${repeat(32, i => `<path transform="rotate(${11.25*i})" d="M0 0-4-142 4-142Z"/>`)}</g>
      <g fill="white" opacity=".88" transform="translate(-100 -123)">${glints}</g>
      <circle r="73" cy="6" opacity=".53" fill="#070922"/>
      <circle r="71" cy="3" fill="${rim}"/>
      <circle r="70" fill="${deep}" stroke="${metal}" stroke-width="3"/>
      <circle r="66" fill="none" stroke="${rim}" stroke-dasharray="1 3" stroke-width="4"/>
      <circle r="61" fill="#080b20" stroke="${rim}" stroke-width="5"/>
      <g class="pack-jewel">
        <g clip-path="url(#${key}-disc)">${badge(series, metal, deep, stripe, key, premium)}</g>
        ${series.id === 'world' ? '' : `<circle r="${radius}" fill="url(#${key}-glass)" stroke="${metal}" stroke-width="1.6"/>
          <path d="M-45-16C-27-60 25-56 41-24Q4-35-45-2Z" fill="url(#${key}-lens)" opacity=".66"/>`}
      </g>
      <path fill="#fff" d="M-42-66l2 10 11 2-11 2-2 10-2-10-10-2 10-2Z"/>
    </g>
    <rect x="7" y="20" width="186" height="250" fill="none" stroke="${metal}" stroke-width="${premium ? 3 : 1}"/>
    <path fill="${metal}" d="M7 43H25L7 61ZM193 43H175L193 61ZM7 270V252L25 270ZM193 270V252L175 270Z"/>
    <g filter="url(#${key}-relief)">
    <path d="M13 201H187L179 219 187 237H13L21 219Z" stroke="${metal}" stroke-width="1.5" fill="${deep}"/>
    <g text-anchor="middle" font-weight="900" fill="#fff">
      <text x="100" y="227" font-size="${series.name.length > 4 ? 20 : 23}" letter-spacing="1">${series.name}包</text>
      <text x="100" y="256" font-size="10" letter-spacing="2" fill="${metal}">${series.code}</text>
    </g>
    <g fill="${metal}">${[-1,0,1].map(i=>`<path d="${star}" transform="translate(${100+i*17} 194) scale(${i ? .65 : .98})"/>`).join('')}</g>
    </g>
    <path d="M0 0H200V18H0ZM0 272H200V290H0Z" fill="${premium ? metal : deep}"/>
    <path d="M0 0H200V16H0ZM0 274H200V290H0Z" fill="url(#${key}-seal)"/>
    <text x="100" y="32" font-size="8" font-weight="800" letter-spacing="2.5" fill="#fff" text-anchor="middle">PITCH PACKS</text>
    <rect width="200" height="290" fill="url(#${key}-film)"/>
    <path fill="url(#${key}-lens)" opacity=".35" d="M0 18H22L52 93ZM200 272H161L138 216ZM197 18H168L148 91ZM0 273H26L41 210Z"/>
    <rect x="153" y="47" width="37" height="20" rx="3" fill="${premium ? '#ffdc89' : '#fff'}"/>
    <text x="171.5" y="61" font-size="12" font-weight="900" fill="#131631" text-anchor="middle">${quantity}张</text>
  </svg>`;
}
