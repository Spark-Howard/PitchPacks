import { PLAYERS } from './players.js';

// Curated first-team alumni, indexed by athlete (not a card's tournament team).
// https://en.wikipedia.org/wiki/List_of_Real_Madrid_CF_players
const madrid = new Set([
  'ronaldo', 'zidane', 'modric', 'casillas', 'ramos', 'marcelo', 'james',
  'P-35408', // Karim Benzema
  'P-63927', // Gareth Bale
  'P-81049', // David Beckham
  'P-85176', // Roberto Carlos
  'P-09658', // Thibaut Courtois
  'P-42113', // Ángel Di María
  'P-57496', // Luís Figo
  'P-29398', // Gonzalo Higuaín
  'P-39356', // Toni Kroos
  'P-12818', // Mesut Özil
  'P-81972', // Pepe
  'P-62722', // Ronaldo Nazário
  'P-42326', // Raphaël Varane
  'P-92812', // Vinícius Júnior
  'P-71071', // Dani Carvajal
  'P-05174', // Federico Valverde
]);

// https://en.wikipedia.org/wiki/List_of_FC_Barcelona_players
const barcelona = new Set([
  'messi', 'iniesta',
  'P-01416', // Jordi Alba
  'P-09441', // Dani Alves
  'P-28010', // Sergio Busquets
  'P-50564', // Johan Cruyff
  'P-96343', // Deco
  'P-97778', // Ousmane Dembélé
  'P-81297', // Cesc Fàbregas
  'P-57496', // Luís Figo
  'P-88433', // Gavi
  'P-51395', // Thierry Henry
  'P-59191', // Patrick Kluivert
  'P-00549', // Robert Lewandowski
  'P-87008', // Neymar
  'P-24897', // Pedri
  'P-64348', // Gerard Piqué
  'P-51089', // Carles Puyol
  'P-65979', // Ivan Rakitić
  'P-74261', // Rivaldo
  'P-57361', // Ronaldinho
  'P-30486', // Luis Suárez
  'P-29415', // Xavi
]);

function national(id, name, code, cover) {
  const cards = PLAYERS.filter(p => p.country === name && (p.archive || p.squad === name + '国家队'));
  return { id, name, code, cover, cards, kind: '国家队', description: '只含' + name + '国家队的世界杯球员卡' };
}

function club(id, name, code, cover, alumni) {
  const cards = PLAYERS.filter(p => alumni.has(p.athlete));
  return { id, name, code, cover, cards, kind: '俱乐部', description: '精选 ' + alumni.size + ' 位效力过' + name + '的球员，含国家队版本' };
}

export const SERIES = [
  { id: 'world', name: '世界精选', code: 'WORLD', cover: 'gotze-2014', cards: PLAYERS,
    kind: '全卡池', description: '收录历届世界杯、俱乐部赛季与经典时刻' },
  national('ar', '阿根廷', 'ARGENTINA', 'messi-2022'),
  national('fr', '法国', 'FRANCE', 'mbappe-2022'),
  national('de', '德国', 'GERMANY', 'neuer-2014'),
  club('madrid', '皇家马德里', 'MADRID', 'ronaldo-2017', madrid),
  club('barcelona', '巴塞罗那', 'BARCELONA', 'messi-2012', barcelona),
];
