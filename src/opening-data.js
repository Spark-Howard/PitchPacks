import { POSITIONS } from './players.js';

const flags = {
  AGO: 'ao', ARE: 'ae', ARG: 'ar', AUS: 'au', AUT: 'at', BEL: 'be', BGR: 'bg',
  BIH: 'ba', BOL: 'bo', BRA: 'br', CAN: 'ca', CHE: 'ch', CHL: 'cl', CHN: 'cn',
  CIV: 'ci', CMR: 'cm', COD: 'zaire', COL: 'co', CRI: 'cr', CSK: 'cz', CUB: 'cu',
  CZE: 'cz', DDR: 'east-germany', DEU: 'de', DNK: 'dk', DZA: 'dz', ECU: 'ec',
  EGY: 'eg', ENG: 'gb-eng', ESP: 'es', FRA: 'fr', GHA: 'gh', GNQ: 'gq',
  GRC: 'gr', HND: 'hn', HRV: 'hr', HTI: 'ht', HUN: 'hu', IDN: 'nl', IRL: 'ie',
  IRN: 'ir', IRQ: 'iq', ISL: 'is', ISR: 'il', ITA: 'it', JAM: 'jm', JPN: 'jp',
  KOR: 'kr', KWT: 'kw', MAR: 'ma', MEX: 'mx', NGA: 'ng', NIR: 'gb-nir',
  NLD: 'nl', NOR: 'no', NZL: 'nz', PAN: 'pa', PER: 'pe', POL: 'pl', PRK: 'kp',
  PRT: 'pt', PRY: 'py', QAT: 'qa', ROU: 'ro', RUS: 'ru', SAU: 'sa',
  SCG: 'serbia-montenegro', SCO: 'gb-sct', SEN: 'sn', SLV: 'sv', SRB: 'rs',
  SUN: 'soviet-union', SVK: 'sk', SVN: 'si', SWE: 'se', TGO: 'tg', THA: 'th',
  TTO: 'tt', TUN: 'tn', TUR: 'tr', TWN: 'chinese-taipei', UKR: 'ua', URY: 'uy',
  USA: 'us', WAL: 'gb-wls', ZAF: 'za',
};
const nationalTeams = {
  德国: 'DEU', 哥伦比亚: 'COL', 法国: 'FRA', 比利时: 'BEL', 荷兰: 'NLD',
  阿根廷: 'ARG', 葡萄牙: 'PRT', 克罗地亚: 'HRV', 西班牙: 'ESP', 埃及: 'EGY', 巴西: 'BRA',
};

export function openingTeam(player) {
  const code = player.teamCode || nationalTeams[player.country];
  if (code === 'YUG') {
    if (Number(player.year) < 1946) return { code, flag: 'yugoslavia-kingdom' };
    return { code, flag: Number(player.year) >= 1992 ? 'serbia-montenegro' : 'yugoslavia' };
  }
  return { code, flag: flags[code] };
}

const roles = {
  GK: ['门将', 50, 89], DF: ['后卫', 50, 72], MF: ['中场', 50, 49], FW: ['前锋', 50, 20],
  CF: ['中锋', 50, 24], CAM: ['前腰', 50, 38], CM: ['中前卫', 50, 51],
  RB: ['右后卫', 80, 72], LB: ['左后卫', 20, 72], CB: ['中后卫', 50, 72],
  LM: ['左中场', 20, 50], ST: ['中锋', 50, 18], RW: ['右边锋', 80, 23],
};

export function openingPosition(player) {
  const [label, x, y] = roles[player.role] || roles[player.position]
    || [POSITIONS[player.position] || '场上位置', 50, 50];
  return { label, x, y };
}

// Each segment records start, quadratic control point, and end as pitch fractions.
export const goalMoves = {
  'gotze-2014': {
    beat: '左路传中 · 胸部停球 · 左脚凌空', score: '1–0',
    pass: [.80, .10, .84, .22, .86, .40], shot: [.86, .40, .91, .44, .965, .53],
  },
  'james-2014': {
    beat: '胸部卸球 · 转身凌空 · 击横梁入网', score: '1–0',
    pass: [.56, .33, .66, .26, .75, .43], shot: [.75, .43, .87, .24, .965, .45],
  },
  'pavard-2018': {
    beat: '左路送球 · 禁区右侧迎球 · 外旋远角', score: '2–2',
    pass: [.86, .10, .64, .45, .78, .76], shot: [.78, .76, .94, .63, .965, .44],
  },
  'chadli-2018': {
    beat: '全场反击 · 右路低平球 · 后点包抄', score: '3–2',
    attack: [.08, .43, .44, .67, .84, .86],
    pass: [.84, .86, .86, .61, .90, .39], shot: [.90, .39, .93, .48, .965, .52],
  },
  'vanpersie-2014': {
    beat: '布林德长传 · 鱼跃冲顶 · 吊过门将', score: '1–1',
    pass: [.32, .17, .62, .08, .79, .49], shot: [.79, .49, .89, .30, .965, .48],
  },
  'zidane-1998': {
    beat: '角球开出 · 前点抢位 · 头槌破门', score: '1–0',
    pass: [.966, .08, .79, .17, .91, .40], shot: [.91, .40, .95, .49, .965, .52],
  },
  'iniesta-2010': {
    beat: '法布雷加斯直传 · 禁区右侧 · 右脚制胜', score: '1–0',
    pass: [.68, .43, .77, .40, .86, .69], shot: [.86, .69, .93, .63, .965, .48],
  },
};
