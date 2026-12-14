import { archiveRows } from './archive-data.js';
import { tournamentPhotoFor } from './photo-audit.js';

const archiveSource = 'https://github.com/jfjelstul/worldcup';
const abdulghaniProfile = 'https://www.fifa.com/ar/articles/saudi-arabia-team-profile-history-ar';
const abdulghaniMatchPhotos = {
  'P-73110': 'https://www.gettyimages.at/detail/nachrichtenfoto/zinedine-zidane-of-france-and-hussein-al-sulaimani-of-nachrichtenfoto/1305869212',
  'P-77199': 'https://www.sporting-heroes.net/football/saudi-arabia/hussein-sulaimani-7114/fifa-world-cup-2006_a24670/',
};
const chineseNames = {
  'P-73924': '哈维·阿隆索',
  'P-78756': '罗伯托·巴乔',
  'P-84542': '巴蒂斯图塔',
  'P-72864': '贝肯鲍尔',
  'P-81049': '贝克汉姆',
  'P-35408': '本泽马',
  'P-11392': '布冯',
  'P-88863': '卡纳瓦罗',
  'P-85176': '罗伯托·卡洛斯',
  'P-50564': '克鲁伊夫',
  'P-99466': '德罗巴',
  'P-24535': '范志毅',
  'P-89750': '吉鲁',
  'P-90908': '格列兹曼',
  'P-72011': '阿扎尔',
  'P-51395': '亨利',
  'P-58388': '卡卡',
  'P-58924': '哈里·凯恩',
  'P-27787': '克洛泽',
  'P-00549': '莱万多夫斯基',
  'P-43222': '马尔蒂尼',
  'P-79299': '马内',
  'P-80404': '马拉多纳',
  'P-07458': '玛塔',
  'P-72441': '盖德·穆勒',
  'P-28154': '托马斯·穆勒',
  'P-87008': '内马尔',
  'P-38906': '贝利',
  'P-99537': '皮尔洛',
  'P-52478': '普林茨',
  'P-09273': '拉皮诺',
  'P-57361': '罗纳尔迪尼奥',
  'P-62722': '罗纳尔多',
  'P-72113': '泽穗希',
  'P-43400': '施魏因施泰格',
  'P-77335': '孙兴慜',
  'P-30486': '苏亚雷斯',
  'P-50519': '孙继海',
  'P-14903': '孙雯',
  'P-42038': '托蒂',
  'P-44934': '亚亚·图雷',
  'P-49097': '比利亚',
  'P-89236': '瓦姆巴赫',
  'P-29415': '哈维',
};
const tiers = ['common', 'uncommon', 'rare', 'epic'];
const attributes = {
  GK: [2, 0, -3, 4, -24, 1], DF: [-4, -24, -6, -9, 4, 2],
  MF: [-2, -5, 4, 2, -7, -3], FW: [3, 4, -5, 2, -30, -2],
};

export const archiveCards = archiveRows.map(row => {
  const [id, name, country, teamCode, position, year, shirt, tournaments, women, wiki] = row;
  const rating = Math.min(92, 65 + tournaments * 4 + Number(id.slice(-2)) % 5);
  const event = women ? '女足世界杯' : '男足世界杯';
  const tournament = year + ' ' + event;
  const matchPhoto = abdulghaniMatchPhotos[id];
  return {
    id, athlete: matchPhoto ? 'P-77199' : id, name: chineseNames[id] ?? name, latin: name,
    country, teamCode, position, role: position, matchPhoto,
    ...tournamentPhotoFor(id),
    squad: country + (women ? '女足' : '男足'), year, event, archive: true, shirt: Number(shirt),
    tier: tiers[Math.min(tournaments, 4) - 1], rating, highlight: '世界杯参赛档案',
    note: name + ' 入选' + country + '的 ' + tournament + ' 名单。' + (matchPhoto
      ? '他曾参加 1998、2002 和 2006 三届世界杯。'
      : '数据库共收录该球员 ' + tournaments + ' 届世界杯名单记录。'),
    skills: attributes[position].map(delta => rating + delta),
    source: matchPhoto ? abdulghaniProfile : wiki === 'not available' ? archiveSource : 'https://en.wikipedia.org/wiki/' + wiki,
  };
});
