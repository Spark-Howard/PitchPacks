import { archiveCards } from './archive.js';
import { PHOTO_CREDITS } from './photos.js';
import { tournamentPhotoFor } from './photo-audit.js';

export const TIERS = [
  { id: 'legend', label: '传奇', chance: 1 },
  { id: 'epic', label: '史诗', chance: 5 },
  { id: 'rare', label: '稀有', chance: 14 },
  { id: 'uncommon', label: '进阶', chance: 30 },
  { id: 'common', label: '基础', chance: 50 },
];

export const POSITIONS = {
  FW: '前锋',
  MF: '中场',
  DF: '后卫',
  GK: '门将',
};

const profiles = {
  gotze: ['格策', 'Mario Götze', '德国', 'FW'],
  james: ['哈梅斯·罗德里格斯', 'James Rodríguez', '哥伦比亚', 'MF'],
  pavard: ['帕瓦尔', 'Benjamin Pavard', '法国', 'DF'],
  chadli: ['查德利', 'Nacer Chadli', '比利时', 'MF'],
  vanpersie: ['范佩西', 'Robin van Persie', '荷兰', 'FW'],
  zidane: ['齐达内', 'Zinédine Zidane', '法国', 'MF'],
  messi: ['梅西', 'Lionel Messi', '阿根廷', 'FW'],
  ronaldo: ['C 罗', 'Cristiano Ronaldo', '葡萄牙', 'FW'],
  mbappe: ['姆巴佩', 'Kylian Mbappé', '法国', 'FW'],
  modric: ['莫德里奇', 'Luka Modrić', '克罗地亚', 'MF'],
  neuer: ['诺伊尔', 'Manuel Neuer', '德国', 'GK'],
  iniesta: ['伊涅斯塔', 'Andrés Iniesta', '西班牙', 'MF'],
  salah: ['萨拉赫', 'Mohamed Salah', '埃及', 'FW'],
  vandijk: ['范戴克', 'Virgil van Dijk', '荷兰', 'DF'],
  debruyne: ['德布劳内', 'Kevin De Bruyne', '比利时', 'MF'],
  ramos: ['拉莫斯', 'Sergio Ramos', '西班牙', 'DF'],
  lahm: ['拉姆', 'Philipp Lahm', '德国', 'DF'],
  marcelo: ['马塞洛', 'Marcelo Vieira', '巴西', 'DF'],
  casillas: ['卡西利亚斯', 'Iker Casillas', '西班牙', 'GK'],
};

const ramosFinal = 'https://www.uefa.com/uefachampionsleague/news/025e-0f8f9e5c1596-c70c78003eac-1000--champions-league-classics-real-madrid-4-1-atletico/';

const cards = [
  {
    id: 'gotze-2014', athlete: 'gotze', squad: '德国国家队', role: 'CF', tier: 'legend', rating: 97,
    year: '2014', event: '世界杯决赛', highlight: '加时凌空绝杀',
    note: '格策胸部停下许尔勒的传中，随即左脚凌空打向远角。德国凭这粒进球以 1 比 0 夺冠。',
    source: 'https://www.fifa.com/en/articles/mario-gotze-goal-germany-argentina-2014',
    moment: { minute: '113', opponent: '阿根廷', bvid: 'BV1zG4y1V775', replay: 'https://www.fifa.com/en/webview/video-player/6oJ4db4zevwUB8ZfDGXSgF' },
    skills: [88, 97, 92, 95, 47, 80],
  },
  {
    id: 'james-2014', athlete: 'james', squad: '哥伦比亚国家队', role: 'CAM', tier: 'epic', rating: 95,
    year: '2014', event: '世界杯八分之一决赛', highlight: '转身凌空世界波',
    note: '背对球门胸部卸球，哈梅斯转身左脚凌空抽射，皮球击中横梁下沿弹入网窝。',
    source: 'https://www.fifa.com/en/watch/4EIyZ3Ozvw2vKPBOM6n18r',
    moment: { minute: '28', opponent: '乌拉圭', bvid: 'BV18C4y1H7qC', replay: 'https://www.fifa.com/en/watch/4EIyZ3Ozvw2vKPBOM6n18r' },
    skills: [85, 97, 94, 94, 51, 78],
  },
  {
    id: 'pavard-2018', athlete: 'pavard', squad: '法国国家队', role: 'RB', tier: 'rare', rating: 93,
    year: '2018', event: '世界杯八分之一决赛', highlight: '禁区外扳平比分',
    note: '法国以 1 比 2 落后。帕瓦尔赶到禁区右侧迎球抽射，带着外旋的皮球飞入远角。',
    source: 'https://inside.fifa.com/tournaments/mens/worldcup/2018russia/news/pavard-s-stunner-voted-hyundai-goal-of-the-tournament',
    moment: { minute: '57', opponent: '阿根廷', bvid: 'BV1pZ4y1p71a', replay: 'https://www.fifa.com/en/watch/1qlNXw7TM9iZwhR4RzrP0y' },
    skills: [85, 92, 84, 81, 92, 86],
  },
  {
    id: 'chadli-2018', athlete: 'chadli', squad: '比利时国家队', role: 'LM', tier: 'uncommon', rating: 91,
    year: '2018', event: '世界杯八分之一决赛', highlight: '补时反击绝杀',
    note: '日本开出角球后，比利时从门前发动反击。卢卡库将传中漏过，查德利后点包抄，完成从 0 比 2 到 3 比 2 的逆转。',
    source: 'https://inside.fifa.com/tournaments/mens/worldcup/2018russia/news/worldcupathome-belgium-japan-russia2018-3071468',
    moment: { minute: '90+4', opponent: '日本', bvid: 'BV1THsxzhER2', replay: 'https://www.fifa.com/en/watch/66MyanBJyviIBITrthoacx' },
    skills: [90, 89, 84, 86, 72, 86],
  },
  {
    id: 'vanpersie-2014', athlete: 'vanpersie', squad: '荷兰国家队', role: 'ST', tier: 'epic', rating: 95,
    year: '2014', event: '世界杯小组赛', highlight: '鱼跃头球',
    note: '布林德从左路送出长传。范佩西前插鱼跃顶出吊射，越过卡西利亚斯，将比分扳成 1 比 1。',
    source: 'https://www.fifa.com/en/articles/robin-van-persie-netherlands-spain-2014',
    moment: { minute: '44', opponent: '西班牙', bvid: 'BV1Zq4y1E75Y', replay: 'https://www.fifa.com/en/articles/robin-van-persie-netherlands-spain-2014' },
    skills: [88, 97, 88, 91, 43, 84],
  },
  {
    id: 'zidane-1998', athlete: 'zidane', squad: '法国国家队', role: 'CAM', tier: 'legend', rating: 98,
    year: '1998', event: '世界杯决赛', highlight: '头球首开纪录',
    note: '巴黎近郊的法兰西大球场，齐达内接角球头槌破门。半场结束前他再次头球得分，法国最终以 3 比 0 夺冠。',
    source: 'https://www.fifa.com/en/watch/4c3gAJUtmob8QZdUMSRRXp',
    moment: { minute: '27', opponent: '巴西', bvid: 'BV1KG4y117bp', replay: 'https://www.fifa.com/en/watch/4c3gAJUtmob8QZdUMSRRXp' },
    skills: [86, 94, 98, 99, 65, 87],
  },
  {
    id: 'messi-2022', athlete: 'messi', squad: '阿根廷国家队', role: 'CF', tier: 'legend', rating: 98,
    year: '2022', event: '世界杯', highlight: '捧起大力神杯',
    note: '对法国的决赛中梅西两次破门。阿根廷在点球大战获胜，他也拿到了该届世界杯金球奖。',
    source: 'https://publications.fifa.com/en/annual-report-2022/2022-at-a-glance/fifa-world-cup-qatar-2022-summary/',
    skills: [88, 97, 98, 99, 38, 72],
  },
  {
    id: 'ronaldo-2017', athlete: 'ronaldo', squad: '皇家马德里', role: 'ST', tier: 'legend', rating: 97,
    year: '2016/17', event: '欧冠赛季', highlight: '卡迪夫之夜',
    note: '决赛面对尤文图斯打进两球，帮助皇马以 4 比 1 获胜。他以 12 球成为当季欧冠最佳射手。',
    source: 'https://www.uefa.com/uefachampionsleague/history/seasons/2017/',
    skills: [93, 99, 87, 94, 37, 88],
  },
  {
    id: 'messi-2012', athlete: 'messi', squad: '巴塞罗那', role: 'CF', tier: 'epic', rating: 97,
    year: '2011/12', event: '俱乐部赛季', highlight: '单赛季 73 球',
    note: '梅西为巴塞罗那在各项正式比赛中打入 73 球，其中西甲 50 球、欧冠 14 球。',
    source: 'https://www.fcbarcelona.com/en/football/first-team/news/2070529/leo-messi-fc-barcelonas-historic-record-breaker/featured',
    skills: [96, 97, 91, 99, 36, 68],
  },
  {
    id: 'mbappe-2022', athlete: 'mbappe', squad: '法国国家队', role: 'ST', tier: 'epic', rating: 96,
    year: '2022', event: '世界杯决赛', highlight: '决赛帽子戏法',
    note: '姆巴佩在对阿根廷的世界杯决赛中打进三球，并以赛事总计 8 球赢得金靴奖。',
    source: 'https://publications.fifa.com/en/annual-report-2022/2022-at-a-glance/fifa-world-cup-qatar-2022-summary/',
    skills: [99, 96, 84, 95, 39, 82],
  },
  {
    id: 'modric-2018', athlete: 'modric', squad: '克罗地亚国家队', role: 'CM', tier: 'epic', rating: 95,
    year: '2018', event: '世界杯', highlight: '世界杯金球',
    note: '莫德里奇带领克罗地亚打进决赛并获得亚军，个人获评该届世界杯最佳球员。',
    source: 'https://www.fifa.com/en/tournaments/mens/worldcup/russia-2018/awards',
    skills: [83, 86, 98, 96, 81, 77],
  },
  {
    id: 'neuer-2014', athlete: 'neuer', squad: '德国国家队', role: 'GK', tier: 'rare', rating: 94,
    year: '2014', event: '世界杯', highlight: '冠军与金手套',
    note: '诺伊尔随德国队赢得巴西世界杯，并获颁该届赛事金手套。',
    source: 'https://www.fifa.com/es/tournaments/mens/worldcup/brazil-2014',
    skills: [94, 94, 96, 95, 73, 94],
  },
  {
    id: 'iniesta-2010', athlete: 'iniesta', squad: '西班牙国家队', role: 'CM', tier: 'rare', rating: 94,
    year: '2010', event: '世界杯决赛', highlight: '加时绝杀荷兰',
    moment: { minute: '116', opponent: '荷兰', bvid: 'BV1t64y1q7bM', replay: 'https://www.fifa.com/en/watch/5K4GITGnR7rXaJHF0s0G1T' },
    note: '决赛加时赛第 116 分钟，伊涅斯塔接法布雷加斯传球破门，西班牙由此赢得队史首座世界杯。',
    source: 'https://inside.fifa.com/en/tournaments/mens/worldcup/2010south-africa/news/pride-for-africa-spain-strike-gold-2247372',
    skills: [83, 86, 96, 98, 71, 70],
  },
  {
    id: 'ronaldo-2018', athlete: 'ronaldo', squad: '皇家马德里', role: 'ST', tier: 'rare', rating: 94,
    year: '2018', event: '欧冠四分之一决赛', highlight: '都灵倒钩',
    note: '皇马客场 3 比 0 战胜尤文图斯，C 罗在下半场用倒挂金钩打进个人当晚的第二球。',
    source: 'https://www.uefa.com/uefachampionsleague/news/0244-0e9cc700ac91-9a60690bf9e1-1000--ronaldo-brilliance-puts-madrid-in-charge-against-juventus/',
    skills: [91, 98, 84, 91, 36, 88],
  },
  {
    id: 'salah-2018', athlete: 'salah', squad: '利物浦', role: 'RW', tier: 'uncommon', rating: 93,
    year: '2017/18', event: '英超赛季', highlight: '32 球英超金靴',
    note: '加盟利物浦后的首个赛季，萨拉赫在 36 场英超比赛中打入 32 球并赢得金靴。',
    source: 'https://www.premierleague.com/en/news/4299108',
    skills: [96, 94, 85, 93, 43, 76],
  },
  {
    id: 'vandijk-2019', athlete: 'vandijk', squad: '利物浦', role: 'CB', tier: 'uncommon', rating: 93,
    year: '2018/19', event: '欧冠赛季', highlight: '欧足联年度最佳球员',
    note: '范戴克随利物浦夺得欧冠，随后被评为欧足联 2018/19 年度最佳男子球员。',
    source: 'https://www.uefa.com/uefachampionsleague/news/0254-0e99dfdb0a8a-83156f467259-1000--virgil-van-dijk-wins-uefa-men-s-player-of-the-year-award/',
    skills: [87, 62, 85, 77, 96, 95],
  },
  {
    id: 'debruyne-2023', athlete: 'debruyne', squad: '曼城', role: 'CM', tier: 'uncommon', rating: 93,
    year: '2022/23', event: '俱乐部赛季', highlight: '三冠王助攻手',
    note: '德布劳内随曼城赢得英超、足总杯和欧冠，并凭 16 次联赛助攻成为当季英超助攻王。',
    source: 'https://www.mancity.com/annualreport2023/mens-team/',
    skills: [81, 91, 98, 89, 72, 83],
  },
  {
    id: 'ramos-2014', athlete: 'ramos', squad: '皇家马德里', role: 'CB', tier: 'common', rating: 92,
    year: '2014', event: '欧冠决赛', highlight: '第 93 分钟的头球',
    note: '拉莫斯在对马德里竞技的决赛补时阶段头球扳平。皇马在加时赛取胜，夺得队史第十座欧冠。',
    source: ramosFinal,
    skills: [84, 72, 82, 79, 94, 93],
  },
  {
    id: 'lahm-2014', athlete: 'lahm', squad: '德国国家队', role: 'RB', tier: 'common', rating: 92,
    year: '2014', event: '世界杯', highlight: '冠军队长',
    note: '拉姆作为德国队队长在马拉卡纳球场捧起世界杯，距离德国上一次夺冠已经过去 24 年。',
    source: 'https://inside.fifa.com/tournaments/mens/worldcup/2018russia/news/lahm-we-will-pass-on-our-pride-to-the-winners-2985215',
    skills: [88, 67, 90, 90, 93, 79],
  },
  {
    id: 'marcelo-2014', athlete: 'marcelo', squad: '皇家马德里', role: 'LB', tier: 'common', rating: 91,
    year: '2014', event: '欧冠决赛', highlight: '加时赛扩大比分',
    note: '马塞洛在欧冠决赛替补出场，并在加时赛打入皇马的第三球，球队最终以 4 比 1 获胜。',
    source: ramosFinal,
    skills: [88, 78, 89, 94, 85, 80],
  },
  {
    id: 'casillas-2010', athlete: 'casillas', squad: '西班牙国家队', role: 'GK', tier: 'common', rating: 91,
    year: '2010', event: '世界杯', highlight: '西班牙的金手套',
    note: '卡西利亚斯以队长身份帮助西班牙夺得首座世界杯，并获评该届赛事最佳门将。',
    source: 'https://inside.fifa.com/news/casillas-hangs-up-his-gloves',
    skills: [93, 90, 81, 96, 69, 91],
  },
];

export const PLAYERS = cards.map(card => {
  const [name, latin, country, position] = profiles[card.athlete];
  const photoKey = card.id in PHOTO_CREDITS ? card.id : card.athlete;
  const artwork = card.event.includes('世界杯') ? tournamentPhotoFor(card.id) : { photoKey, photo: PHOTO_CREDITS[photoKey] };
  return { ...card, name, latin, country, position, ...artwork };
});

PLAYERS.push(...archiveCards);

export const BY_ID = new Map(PLAYERS.map(player => [player.id, player]));
export const BY_TIER = new Map(TIERS.map(tier => [tier.id, tier]));
export const FORMATION = [
  [{ label: '左边锋', position: 'FW', roles: ['LW'] }, { label: '中锋', position: 'FW', roles: ['ST', 'CF'] }, { label: '右边锋', position: 'FW', roles: ['RW'] }],
  [{ label: '左中场', position: 'MF', roles: ['LM'] }, { label: '中前卫', position: 'MF', roles: ['CM'] }, { label: '右中场', position: 'MF', roles: ['RM'] }],
  [{ label: '左后卫', position: 'DF', roles: ['LB'] }, { label: '中后卫', position: 'DF', roles: ['CB'] }, { label: '中后卫', position: 'DF', roles: ['CB'] }, { label: '右后卫', position: 'DF', roles: ['RB'] }],
  [{ label: '门将', position: 'GK', roles: ['GK'] }],
];
