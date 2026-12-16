import { SERIES } from './pack-series.js';
import { wrapperArt } from './pack-art.js';
import { animateOpening, openingLineup } from './reveal.js';
import { goalMoves, openingPosition, openingTeam } from './opening-data.js';
import { createReplayFrame, openingClips, playOpeningReplay } from './replay.js';
import { isSoundStorageEvent, openingSoundState, playOpeningCue, setOpeningMuted, stopOpeningSound, unlockOpeningAudio } from './opening-audio.js';
import { bindPackTear } from './pack-tear.js';
import { BY_ID, BY_TIER, FORMATION, PLAYERS, POSITIONS, TIERS } from './players.js';
import { autoSelect, loadSave, openPacks, PITY, PRICES, REFILL, setSlot, SLOTS, STORAGE_KEY, storeSave } from './game.js';

const icons = {
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  packs: '<rect x="8" y="4" width="12" height="16" rx="2"/><path d="M5 7H4a1 1 0 0 0-1 1v11a2 2 0 0 0 2 2h9m-2-9h4m-2-2v4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  pitch: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M12 5v14M2 9h4v6H2m20-6h-4v6h4"/><circle cx="12" cy="12" r="3"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="m13 7-4 6h3l-1 4 4-6h-3z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  star: '<path d="m12 3 2.8 5.6 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.5l6.2-.9z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  sound: '<path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  'sound-off': '<path d="M11 5 6 9H3v6h3l5 4V5Zm5 5 5 5m0-5-5 5"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
};

const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
const $ = selector => document.querySelector(selector);
const dialog = $('#dialog');
const dialogContent = $('#dialog-content');
const format = value => value.toLocaleString('zh-CN');
const views = ['packs', 'collection', 'squad'];
const featured = ['gotze-2014', 'james-2014', 'pavard-2018', 'chadli-2018', 'vanpersie-2014', 'zidane-1998'];
const searchKey = value => value.normalize('NFD').replace(/\p{Diacritic}|\s/gu, '').toLowerCase();
const escapeText = value => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const pageSize = 48;
const photoCount = PLAYERS.filter(player => player.photo).length;
let collectionPage = 1;
const searchIndex = new Map(PLAYERS.map(p => [p.id, searchKey([p.name, p.latin, p.squad, p.country, p.year, p.highlight, p.year + p.event, p.moment?.opponent].join('|'))]));
let save = loadSave();
let selected = SERIES[0];
let currentView;
let lastResult = null;
let dialogSource = null;
let walletRetry;
let statusTimeout;
let stopOpening;
let nextOpening;
let drawing = false;
const packControls = new Map();

for (const element of document.querySelectorAll('[data-icon]')) {
  element.innerHTML = icon(element.dataset.icon);
}

function syncSoundControls() {
  const enabled = openingSoundState() === 'on';
  for (const control of document.querySelectorAll('[data-action="sound"]')) {
    control.innerHTML = icon(enabled ? 'sound' : 'sound-off');
    control.setAttribute('aria-pressed', String(enabled));
    control.title = enabled ? '静音开包音效' : '开启开包音效';
    control.setAttribute('aria-label', control.title);
  }
}

function prepareSound() {
  if (openingSoundState() === 'waiting') unlockOpeningAudio().then(syncSoundControls);
}

function toggleSound() {
  if (openingSoundState() === 'on') setOpeningMuted(true);
  else {
    setOpeningMuted(false);
    prepareSound();
  }
  syncSoundControls();
}

function notify(message) {
  const status = $('#status');
  status.textContent = message;
  status.hidden = false;
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => { status.hidden = true; }, 3500);
}

function playerPortrait(player) {
  if (!player.photo) {
    const team = player.teamCode ?? player.country;
    return '--team-hue:' + (team.charCodeAt(0) * 23 + team.charCodeAt(team.length - 1) * 17) % 360;
  }
  const positionY = player.photo.focusY ?? (player.athlete === 'mbappe' ? '20%' : '0%');
  return "--portrait: url('./assets/players/" + player.photoKey + ".webp');--portrait-y:" + positionY;
}

function jersey(player) {
  if (player.photo) return '';
  return `<span class="jersey-art" aria-hidden="true"><b>${player.teamCode ?? player.country}</b><strong>${player.shirt || player.role}</strong></span>`;
}

function playerCard(player, { count = save.owned[player.id] ?? 0, result = false, guaranteed = false } = {}) {
  const label = BY_TIER.get(player.tier).label;
  const status = result ? count === 1 ? '新版本' : '重复 ×' + count : count ? '×' + count : '';
  const photoStatus = player.photo?.groupPosition ? '合照' : player.photoPending ? '待补照片' : '';
  const card = `<button type="button" class="player-card ${player.moment ? 'moment-card' : ''} tier-${player.tier}" data-player="${player.id}"
    aria-label="${player.name}，${player.year} ${player.event}，${label}，${player.rating} 分${photoStatus ? '，' + photoStatus : ''}${status ? '，' + status : ''}">
    <span class="card-art" style="${playerPortrait(player)}">
      ${jersey(player)}<span class="card-grade"><strong>${player.rating}</strong><span>${player.role}</span></span>
      ${player.moment ? `<span class="moment-stamp">时刻卡 · ${player.moment.minute}′</span>` : ''}
      ${status ? `<span class="card-owned${result && count === 1 ? ' is-new' : ''}">${status}</span>` : ''}
    </span>
    <span class="card-caption"><strong>${player.name}</strong><span class="card-meta"><span>${player.year} ${player.archive ? player.country : player.event}</span><span class="tier-tag">${guaranteed ? '传奇保底' : label}</span></span><span class="card-highlight">${player.photo?.date ? '球员照摄于 ' + player.photo.date.slice(0, 4) + ' 年' : player.highlight}</span> ${photoStatus ? `<span class="card-photo-status">${photoStatus}</span>` : ''}</span>
  </button>`;
  if (!player.moment) return card;
  return `<div class="moment-frame">${card}<button type="button" class="card-watch" data-watch="${player.id}" aria-label="播放${player.name}的时刻录像">▶ 比赛录像</button></div>`;
}

function renderOverview() {
  const count = Object.keys(save.owned).length;
  $('#balance').textContent = format(save.points);
  $('#overview-collection').textContent = count + ' / ' + PLAYERS.length;
  $('#collection-progress').style.width = (count / PLAYERS.length * 100) + '%';
  $('#overview-draws').innerHTML = format(save.draws) + ' <small>抽</small>';
  $('#overview-pity').innerHTML = (PITY - save.pity) + ' <small>抽</small>';
  $('#pity-progress').style.width = (save.pity / PITY * 100) + '%';
  $('#featured-cards').innerHTML = featured.map(id => playerCard(BY_ID.get(id))).join('');
}

function renderCollection() {
  const query = searchKey($('#player-search').value);
  const position = $('#position-filter').value;
  const tier = $('#tier-filter').value;
  const type = $('#type-filter').value;
  const photos = $('#photo-filter').value;
  const ownedOnly = $('#owned-filter').checked;
  const results = PLAYERS.filter(player =>
    (!type || (type === 'moment' ? player.moment : player.archive)) &&
    (type !== 'photo-archive' || player.photo) &&
    (!photos || (photos === 'approved' ? player.photo : player.photoPending)) &&
    (!position || player.position === position) &&
    (!tier || player.tier === tier) &&
    (!ownedOnly || save.owned[player.id]) &&
    (!query || searchIndex.get(player.id).includes(query))
  );
  $('#collection-summary').textContent = '已收集 ' + format(Object.keys(save.owned).length) + ' / ' + format(PLAYERS.length) +
    ' 张 · 已配图 ' + format(photoCount) + ' 张 · 待补 ' + format(PLAYERS.length - photoCount) + ' 张';
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  collectionPage = Math.min(collectionPage, pages);
  const start = (collectionPage - 1) * pageSize;
  $('#collection-pages').innerHTML = pages === 1 ? '' : `
    <button data-page="-1" ${collectionPage === 1 ? 'disabled' : ''}>上一页</button>
    <span>第 ${collectionPage} / ${pages} 页 · 共 ${format(results.length)} 张</span>
    <button data-page="1" ${collectionPage === pages ? 'disabled' : ''}>下一页</button>`;
  $('#collection-cards').innerHTML = results.slice(start, start + pageSize).map(player => playerCard(player)).join('');
  $('#collection-empty').hidden = results.length > 0;
}

function renderSquad() {
  let index = 0;
  $('#squad-field').innerHTML = FORMATION.map(row => {
    const players = row.map(slot => {
      const value = index++;
      const player = BY_ID.get(save.squad[value]);
      const face = player
        ? `<span class="slot-face tier-${player.tier}" style="${playerPortrait(player)}">${jersey(player)}<strong>${player.rating}</strong></span>`
        : `<span class="slot-face empty-slot">${icon('plus')}</span>`;
      return `<button class="field-slot" type="button" data-slot="${value}" aria-label="${slot.label}，${player?.name ?? '空位'}">
        ${face}<strong>${player?.name ?? slot.label}</strong>${player ? '<small>' + player.year + ' · ' + slot.label + '</small>' : ''}
      </button>`;
    }).join('');
    return '<div class="formation-row">' + players + '</div>';
  }).join('');

  const starters = save.squad.map(id => BY_ID.get(id)).filter(Boolean);
  const average = starters.length ? Math.round(starters.reduce((total, player) => total + player.rating, 0) / starters.length) : '—';
  $('#squad-metrics').innerHTML = `<div><span>首发球员</span><strong>${starters.length}<small> / ${SLOTS.length}</small></strong></div>
    <div><span>阵容平均评分</span><strong>${average}</strong></div>`;
}

function renderView() {
  if (currentView === 'packs') renderOverview();
  if (currentView === 'collection') renderCollection();
  if (currentView === 'squad') renderSquad();
  $('#balance').textContent = format(save.points);
}

function selectView() {
  const view = location.hash.slice(1);
  const next = views.includes(view) ? view : 'packs';
  if (next === currentView) return;
  currentView = next;
  for (const name of views) {
    $('#' + name).hidden = name !== currentView;
    const link = document.querySelector('[data-view="' + name + '"]');
    if (name === currentView) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  renderView();
  window.scrollTo(0, 0);
}

function showDialog(kind, title, markup) {
  stopOpening?.();
  stopOpening = undefined;
  dialog.dataset.kind = kind;
  $('#dialog-title').textContent = title;
  dialogContent.innerHTML = markup;
  if (!dialog.open) {
    dialog.showModal();
  }
  dialog.scrollTop = 0;
  dialogContent.scrollTop = 0;
  const close = dialog.querySelector('[data-action="close"]');
  close.setAttribute('aria-label', kind === 'opening' ? '跳过开包动画' : '关闭');
  close.focus({ preventScroll: true });
}

function selectSeries(series) {
  if (drawing || dialog.open || !series) return;
  selected = series;
  const cover = BY_ID.get(series.cover);
  const story = $('.cover-story');
  story.dataset.player = cover.id;
  story.setAttribute('style', playerPortrait(cover));
  story.setAttribute('aria-label', '查看' + cover.name + ' ' + cover.year + ' 年球员卡');
  $('.cover-caption').textContent = cover.name + ' · ' + cover.year + ' ↗';
  $('.season').textContent = series.kind + '  /  ' + format(series.cards.length) + ' 张卡';
  $('#hero-title').textContent = series.name + '包';
  $('#series-description').textContent = series.description;

  for (const item of document.querySelectorAll('[data-series]')) {
    item.setAttribute('aria-pressed', item.dataset.series === series.id);
  }
  for (const button of document.querySelectorAll('.tear-pack')) {
    packControls.get(button)?.reset();
    const quantity = Number(button.dataset.draw);
    const label = quantity === 1 ? '单抽' : '十连';
    button.setAttribute('aria-label', series.name + '包，' + label + '，' + PRICES[quantity] + ' 点');
    button.innerHTML = `
      <span class="foil-object" aria-hidden="true">
        <span class="pack-lining"></span>
        <span class="tear-pack-rim">${wrapperArt(series, quantity, 'rim' + quantity)}</span>
        <span class="tear-pack-face">${wrapperArt(series, quantity, 'pack' + quantity)}</span>
        <span class="tear-pack-seal"><span>${icon('arrow')}</span></span>
        <canvas width="820" height="440"></canvas>
      </span>
      <span class="tear-pack-title" aria-hidden="true"><strong>${label}</strong>${icon('coin')}${PRICES[quantity]}</span>`;
  }
}

function showOdds() {
  const tiers = TIERS.map(tier => {
    const cards = selected.cards.filter(card => card.tier === tier.id);
    const heading = `<span><i></i>${tier.label} · ${format(cards.length)} 张</span><strong>${tier.chance}%</strong>`;
    if (selected.id === 'world') return `<div class="tier-${tier.id}">${heading}</div>`;
    return `<details class="tier-${tier.id}"><summary>${heading}</summary>
      <ul>${cards.map(card => `<li>${escapeText(card.name)} · ${escapeText(String(card.year))}</li>`).join('')}</ul>
    </details>`;
  });
  showDialog('odds', selected.name + '包 · 卡池概率', `
    <p class="dialog-intro">${selected.description}，共 ${format(selected.cards.length)} 张。</p>
    <p class="dialog-intro">每抽先决定稀有度。同档内同时有精选卡与世界杯档案卡时，20% 抽精选、80% 抽档案，再在对应卡组中等概率抽取一张。仅有一组时直接从该组抽取。</p>
    <div class="odds-list">${tiers.join('')}</div>
    <div class="dialog-rules">
      <p><strong>传奇保底</strong>　连续未抽到传奇时，第 ${PITY} 抽必出传奇。抽到传奇后重新计数。</p>
      <p><strong>十连保底</strong>　前九张均低于稀有时，第十张从稀有、史诗、传奇中按原权重抽取。</p>
      <p>所有系列的单抽与十连共享传奇保底进度。重复卡会累计持有张数。</p>
    </div>`);
}

function showWallet(quantity) {
  walletRetry = quantity;
  showDialog('wallet', '抽卡点数', `
    <div class="wallet-total">${icon('coin')}<strong>${format(save.points)}</strong></div>
    <p class="dialog-intro">${quantity ? '这次开包需要 ' + PRICES[quantity] + ' 点。' : '点数可用于开启球员卡包。'}点数可以随时免费补充。</p>
    <button class="button button-primary" type="button" data-action="refill">${icon('plus')}补充 ${format(REFILL)} 点${quantity ? '并开包' : ''}</button>`);
}

function revealPack(index, alreadyTorn = false) {
  const { lineup, quantity } = lastResult;
  const { player: star, count, guaranteed } = lineup[index];
  const includePack = index === 0;
  const focusedAction = includePack ? 'result' : document.activeElement?.dataset.action;
  const hasNext = index + 1 < lineup.length;
  const tier = BY_TIER.get(star.tier);
  const team = openingTeam(star);
  const position = openingPosition(star);
  const move = goalMoves[star.id];
  const clip = openingClips[star.id];
  const labels = [
    ...(includePack ? ['开包'] : []), '代表队', '场上位置', '球员亮相',
    ...(star.moment ? ['比赛时刻'] : []), ...(clip ? ['录像回放'] : []),
  ];
  const title = quantity === 1 ? '开启球员卡' : lineup.length > 1 ? `十连开包 · ${index + 1} / ${lineup.length}` : '十连开包';
  const packFace = half => wrapperArt(lastResult.series, quantity, half);
  showDialog('opening', title, `
    <div class="opening-stage tier-${star.tier}${star.moment ? ' opening-moment' : ''}" data-tier="${star.tier}" data-phase="${includePack ? 'pack' : 'flag'}">
      <div class="opening-tunnel" aria-hidden="true"></div>
      <div class="opening-stadium" aria-hidden="true"></div>
      <div class="opening-architecture" aria-hidden="true"><i></i><i></i></div>
      <canvas class="opening-effects" aria-hidden="true"></canvas>
      ${includePack ? `<div class="opening-scene opening-pack-scene" aria-hidden="true">
        ${alreadyTorn ? `<div class="opening-wrapper pack-back">
          <img src="./assets/ball-${quantity === 10 ? 'gold' : 'silver'}.png" alt="">
          <strong>${lastResult.series.name}包</strong></div>` :
          `<div class="opening-wrapper">
            <div class="opening-wrapper-half opening-wrapper-top">${packFace('top')}</div>
            <div class="opening-wrapper-half opening-wrapper-bottom">${packFace('bottom')}</div>
          </div>`}
      </div>` : ''}
      <div class="opening-scene opening-flag-scene" aria-hidden="true">
        <div class="opening-flag-display">
          <div class="opening-flag-wings"></div>
          <div class="opening-flag-board">
            ${team.flag ? `<img src="./assets/flags/${team.flag}.webp" alt="" fetchpriority="high">` : icon('pitch')}
          </div>
        </div>
        <div class="opening-flag-name"><span>${escapeText(team.code || star.year)}</span><strong>${escapeText(star.country)}</strong></div>
      </div>
      <div class="opening-scene opening-position-scene" aria-hidden="true">
        <div class="opening-position-pitch" style="--role-x:${position.x}%;--role-y:${position.y}%">
          <span class="opening-pitch-line"></span><span class="opening-role-pin"></span>
        </div>
        <div class="opening-position-caption"><strong>${escapeText(star.role)}</strong><span>${escapeText(position.label)}</span></div>
      </div>
      <div class="opening-scene opening-player-scene" aria-hidden="true">
        <div class="opening-player-dais"></div>
        <div class="opening-card${star.shirt ? ' has-kit-number' : ''}" data-featured="${star.id}">
          <div class="card-art" style="${playerPortrait(star)}">
            ${jersey(star)}<span class="card-grade"><strong>${star.rating}</strong><span>${star.role}</span></span>
            ${count > 1 ? `<span class="card-owned">重复 ×${count}</span>` : ''}
            ${star.moment ? `<span class="moment-stamp">时刻卡 · ${star.moment.minute}′</span>` : ''}
          </div>
          <div class="opening-card-caption">
            <span class="opening-chip">${guaranteed ? '传奇保底' : tier.label}</span>
            <strong>${escapeText(star.name)}</strong>
            <span>${escapeText(star.year + ' · ' + star.squad)}</span>
          </div>
        </div>
        <div class="opening-player-event"><span>${escapeText(star.year + ' ' + star.event)}</span><strong>${escapeText(star.highlight)}</strong></div>
      </div>
      ${star.moment ? `
        <div class="opening-scene opening-moment-scene" aria-hidden="true">
          <div class="opening-moment-film">
            <div class="opening-moment-caption">
              <span class="opening-replay-label"><i></i>比赛时刻</span>
              <span class="opening-match-meta">${escapeText(star.year + ' ' + star.event)}</span>
              <div class="opening-match-score"><b>${escapeText(star.moment.minute)}′</b><span>${escapeText(star.country)}<strong>${move?.score ?? 'vs'}</strong>${escapeText(star.moment.opponent)}</span></div>
              <strong>${escapeText(star.highlight)}</strong>
              ${move ? `<span class="opening-goal-beat">${escapeText(move.beat)}</span>` : ''}
            </div>
            ${move ? `<div class="opening-goal"><span class="opening-goal-label">进球示意</span><canvas class="opening-goal-pitch"></canvas><strong class="opening-goal-call">进球</strong></div>` : ''}
          </div>
        </div>` : ''}
      ${clip ? `
        <section class="opening-scene opening-replay-scene" aria-label="比赛录像" hidden>
          <div class="opening-replay-panel">
            <div class="opening-replay-heading">
              <div><span>${escapeText(star.year + ' ' + star.event)} · ${escapeText(star.moment.minute)}′</span><strong>${escapeText(star.name + ' · ' + star.highlight)}</strong></div>
              <a class="opening-replay-source" href="${escapeText(star.moment.replay)}" target="_blank" rel="noopener">FIFA 原回放 ↗</a>
            </div>
            <div class="opening-replay-screen"></div>
          </div>
        </section>` : ''}
      <div class="opening-wipe" aria-hidden="true"></div>
      <div class="opening-vignette" aria-hidden="true"></div>
      <ol class="opening-chapters" aria-hidden="true">${labels.map(label => `<li>${label}</li>`).join('')}</ol>
      <div class="opening-progress" aria-hidden="true"></div>
      <div class="opening-controls">
        <button class="opening-sound icon-button sound-toggle" type="button" data-action="sound" aria-label="开启开包音效" aria-pressed="false"></button>
        ${hasNext ? `<button class="opening-next button button-secondary" type="button" data-action="opening-next">下一张 ${icon('arrow')}</button>` : ''}
        <button class="opening-skip button button-secondary" type="button" data-action="result">${lineup.length > 1 ? '跳过全部' : '跳过动画'} ${icon('arrow')}</button>
      </div>
    </div>`);
  syncSoundControls();
  const controls = dialog.querySelector('.opening-controls');
  const focus = [...controls.children].find(control => control.dataset.action === focusedAction) ?? controls.lastElementChild;
  focus.focus({ preventScroll: true });
  const advance = () => {
    if (!dialog.open || dialog.dataset.kind !== 'opening') return;
    if (hasNext) revealPack(index + 1);
    else showResult();
  };
  nextOpening = hasNext ? advance : undefined;
  const stage = dialog.querySelector('.opening-stage');
  let stopReplay;
  const stopAnimation = animateOpening(stage, star, cue => {
    if (cue !== 'pack' || !alreadyTorn) playOpeningCue(cue, star.tier);
  }, () => {
    if (clip) {
      stopOpeningSound();
      stopReplay = playOpeningReplay(stage, star, clip, advance);
    } else advance();
  }, { includePack });
  stopOpening = () => {
    nextOpening = undefined;
    stopAnimation();
    stopReplay?.();
    stopOpeningSound();
  };
}

function showResult() {
  const { cards, quantity, lineup: [best] } = lastResult;
  const newCount = cards.filter(card => card.count === 1).length;
  const hasLegend = cards.some(card => card.player.tier === 'legend');
  showDialog(quantity === 1 ? 'single' : 'results', hasLegend ? '开出传奇球员！' : quantity === 1 ? '开包结果' : '十连抽结果', `
    <p class="dialog-intro">${lastResult.series.name}包 · 获得 ${cards.length} 张卡 · 新收集 ${newCount} 个版本</p>
    <div class="result-grid">${cards.map((card, index) => `<div class="result-entry${card === best ? ' result-featured' : ''}" style="--result-index:${index}">${playerCard(card.player, { ...card, result: true })}</div>`).join('')}</div>
    <div class="dialog-actions"><button class="button button-secondary" type="button" data-action="close">收下卡片</button>
    <button class="button button-primary" type="button" data-draw="${quantity}">${icon('bolt')}再抽一次<span class="button-cost">${PRICES[quantity]}</span></button></div>`);
}

function showPlayer(player) {
  dialogSource = ['single', 'results'].includes(dialog.dataset.kind) && dialog.open ? 'result' : null;
  const count = save.owned[player.id] ?? 0;
  const skills = player.position === 'GK'
    ? ['扑救', '接球', '开球', '反应', '速度', '站位']
    : ['速度', '射门', '传球', '盘带', '防守', '体格'];

  showDialog('player', player.name, `
    <div class="player-detail tier-${player.tier}">
      <div class="detail-portrait" style="${playerPortrait(player)}">${jersey(player)}
        <span class="card-grade"><strong>${player.rating}</strong><span>${player.role}</span></span>
      </div>
      <div class="detail-info">
        <p class="latin-name">${player.latin}</p>
        <div class="detail-tags"><span class="tier-tag">${BY_TIER.get(player.tier).label}</span><span>${POSITIONS[player.position]}</span><span>${count ? '持有 ×' + count : '尚未收集'}</span></div>
        <p class="player-club">${player.country} · ${player.squad}</p>
        <p class="detail-event">${player.year} ${player.event}</p>
        <h3 class="detail-highlight">${player.highlight}</h3>
        <p class="player-bio">${player.note}</p>
        <a class="source-link" href="${player.source}" target="_blank" rel="noopener">查阅赛事资料 ${icon('arrow')}</a>
        ${player.matchPhoto ? `<a class="source-link" href="${player.matchPhoto}" target="_blank" rel="noopener">查看 ${player.year} 年比赛照片 ${icon('arrow')}</a>` : ''}
        <dl class="skill-grid">${skills.map((skill, index) => `<div><dt>${skill}</dt><dd>${player.skills[index]}</dd></div>`).join('')}</dl>
        <small class="ratings-note">评分及属性为游戏数值</small>
      </div>
    </div>
    ${player.moment ? `<section class="match-replay">
      <div class="match-heading"><strong>${player.country} 对 ${player.moment.opponent}</strong><span>${player.moment.minute}′ · 时刻卡</span></div>
      <div class="replay-screen"><button class="play-replay" type="button" data-replay="${player.id}">▶　播放赛事回放</button></div>
      <a href="${player.moment.replay}" target="_blank" rel="noopener">在 FIFA 官网观看进球 ↗</a>
    </section>` : ''}
    ${player.photo ? `<p class="photo-credit">${player.photo.groupPosition ? '合照' : '球员照片'} · ${player.photo.date ? '摄于 ' + player.photo.date + ' · ' : ''}${photoCredit(player.photo)}</p>` : ''}
    ${player.photo?.groupPosition ? `<p class="photo-credit">球员位置 · ${escapeText(player.photo.groupPosition)}</p>` : ''}
    ${player.photo?.evidence ? `<p class="photo-credit">${escapeText(player.photo.context)} · <a href="${escapeText(player.photo.evidence)}" target="_blank" rel="noopener">拍摄届次与身份依据</a></p>` : ''}
    ${player.photoPending ? `<p class="photo-credit"><strong>待补照片</strong> · ${player.photoPending}</p>` : ''}
    ${player.archive ? '<p class="photo-credit">世界杯档案 · © 2023 Joshua C. Fjelstul, Ph.D. · CC BY-SA 4.0</p>' : ''}
    ${dialogSource === 'result' ? `<div class="dialog-actions"><button class="button button-secondary" data-action="result" type="button">${icon('back')}返回抽卡结果</button></div>` : ''}`);
}

function playReplay(card) {
  const frame = createReplayFrame(card);
  document.querySelector('.replay-screen').replaceChildren(frame);
  frame.scrollIntoView({ block: 'nearest' });
}

function showSlot(index) {
  const slot = SLOTS[index];
  if (!slot) return;

  const candidates = PLAYERS.filter(player => player.position === slot.position && save.owned[player.id]);
  const active = save.squad[index];
  showDialog('slot', '选择' + slot.label, `
    <p class="dialog-intro">可从已收集的${POSITIONS[slot.position]}中选择。同一球员的不同版本共用一个首发名额。</p>
    ${candidates.length ? `<div class="slot-list">${candidates.map(player => `
      <button class="slot-candidate tier-${player.tier}" type="button" data-assign="${player.id}" data-index="${index}">
        <span class="mini-face" style="${playerPortrait(player)}">${jersey(player)}</span><strong>${player.name}<small>${player.year} · ${player.highlight}</small></strong><span>${player.rating}</span>
        <small>${player.id === active ? '当前位置' : save.squad.includes(player.id) ? '已首发' : '可上场'}</small>
      </button>`).join('')}</div>` : '<p class="empty">你还没有收集到这个位置的球员。</p>'}
    ${active ? `<div class="dialog-actions"><button class="button button-secondary" type="button" data-assign="" data-index="${index}">移出首发</button></div>` : ''}`);
}

function photoCredit(photo) {
  return `<a href="${escapeText(photo.url)}" target="_blank" rel="noopener">${escapeText(photo.artist)}</a> ·
    <a href="${escapeText(photo.licenseUrl)}" target="_blank" rel="noopener">${escapeText(photo.license)}</a>`;
}

function showCredits() {
  const photos = [...new Map(PLAYERS.filter(p => p.photo).map(player => [player.photoKey, player])).values()];
  showDialog('credits', '资料与照片授权', `
    <p class="dialog-intro">球员卡详情附有照片来源、许可和拍摄背景。卡面使用缩放后的 WebP 照片，部分照片从原图裁切。本期封面使用格策在 2014 年世界杯决赛的进球照片。</p>
    <p class="photo-credit">世界杯名单 © 2023 Joshua C. Fjelstul, Ph.D.。档案按球员去重、翻译队名并加入游戏评分。<a href="https://github.com/jfjelstul/worldcup" target="_blank" rel="noopener">原始数据库</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/legalcode" target="_blank" rel="noopener">CC BY-SA 4.0</a></p>
    <ul class="credits-list">${photos.map(player => `<li><strong>${player.name} · ${player.year}</strong><span>${photoCredit(player.photo)}</span></li>`).join('')}</ul>`);
}

async function updateSave(change) {
  const apply = () => {
    const latest = loadSave();
    const result = change(latest);
    if (result) storeSave(result.save);
    save = result?.save ?? latest;
    renderView();
    return result;
  };

  try {
    return navigator.locks ? await navigator.locks.request(STORAGE_KEY, apply) : apply();
  } catch (error) {
    console.error(error);
    notify('无法保存进度，请检查浏览器的站点存储设置。');
    return undefined;
  }
}

async function draw(quantity, pack) {
  if (drawing || (dialog.open && dialog.dataset.kind === 'opening')) return;
  drawing = true;
  try {
    const result = await updateSave(current => openPacks(current, quantity, Math.random, selected.id));
    if (result === null) showWallet(quantity);
    if (result) {
      const lineup = openingLineup(result.cards);
      lastResult = { cards: result.cards, quantity, lineup, series: selected };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return showResult();
      if (pack) await packControls.get(pack).finish(lineup[0].player.tier);
      revealPack(0, Boolean(pack));
    }
  } finally {
    drawing = false;
  }
}

async function openFromButton(button) {
  if (button.disabled) return;
  button.disabled = true;
  try {
    await draw(Number(button.dataset.draw), button.matches('.tear-pack') ? button : null);
  } finally {
    packControls.get(button)?.reset();
    button.disabled = false;
  }
}

async function refill() {
  const retry = walletRetry;
  const result = await updateSave(current => ({ save: { ...current, points: current.points + REFILL } }));
  if (!result) return;
  notify('已补充 ' + format(REFILL) + ' 点');
  if (retry) await draw(retry);
  else dialog.close();
}

const actions = {
  odds: showOdds,
  credits: showCredits,
  wallet: () => showWallet(),
  sound: toggleSound,
  'opening-next': () => nextOpening?.(),
  refill,
  close: () => dialog.dataset.kind === 'opening' ? showResult() : dialog.close(),
  result: showResult,
  'auto-squad': async () => {
    const result = await updateSave(current => ({ save: autoSelect(current) }));
    if (result) notify(result.save.squad.some(Boolean) ? '已按评分完成自动排阵' : '收集球员后即可自动排阵');
  },
};

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { action, draw: quantity, player, slot, assign, index } = button.dataset;
  if (button.dataset.series) {
    selectSeries(SERIES.find(item => item.id === button.dataset.series));
    return;
  }
  if (button.dataset.page) {
    collectionPage += Number(button.dataset.page);
    renderCollection();
    $('#collection').scrollIntoView();
    return;
  }
  if (button.dataset.watch) {
    const card = BY_ID.get(button.dataset.watch);
    showPlayer(card);
    playReplay(card);
    return;
  }
  if (quantity) {
    await openFromButton(button);
  } else if (button.dataset.replay) {
    playReplay(BY_ID.get(button.dataset.replay));
  } else if (player) showPlayer(BY_ID.get(player));
  else if (slot !== undefined) showSlot(Number(slot));
  else if (assign !== undefined) {
    const result = await updateSave(current => ({ save: setSlot(current, Number(index), assign || null) }));
    if (result) {
      dialog.close();
      document.querySelector('[data-slot="' + index + '"]')?.focus();
    }
  } else if (action) await actions[action]();
});

dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) actions.close();
});

dialog.addEventListener('close', () => {
  if (dialog.open) return;
  stopOpening?.();
  stopOpening = undefined;
  dialog.querySelector('iframe')?.remove();
});

dialog.addEventListener('cancel', event => {
  if (dialog.dataset.kind === 'opening' || (dialog.dataset.kind === 'player' && dialogSource === 'result')) {
    event.preventDefault();
    showResult();
  }
});

for (const [id, label] of Object.entries(POSITIONS)) $('#position-filter').add(new Option(label, id));
for (const tier of TIERS) $('#tier-filter').add(new Option(tier.label, tier.id));
function filterCollection() {
  collectionPage = 1;
  renderCollection();
}
$('.series-shelf').innerHTML = SERIES.map(series => `
  <button type="button" data-series="${series.id}" aria-label="${series.name}包，${series.kind}">
    ${wrapperArt(series, 1, 'mini-' + series.id)}
    <span><small>${series.kind}</small><strong>${series.id === 'madrid' ? '<span class="full-club-name">皇家马德里</span><span class="short-club-name">皇马</span>' : series.name}</strong></span>
  </button>`).join('');
selectSeries(selected);
for (const pack of document.querySelectorAll('.tear-pack')) {
  packControls.set(pack, bindPackTear(pack, openFromButton, prepareSound,
    () => !drawing && !dialog.open && currentView === 'packs'));
}
document.addEventListener('pointerdown', event => {
  if (event.isTrusted && event.pointerType === 'mouse' && !event.target.closest('[data-action="sound"]')) prepareSound();
});
document.addEventListener('pointerup', event => {
  if (event.isTrusted && event.pointerType !== 'mouse' && !event.target.closest('[data-action="sound"]')) prepareSound();
});
document.addEventListener('keydown', event => {
  if (event.isTrusted && ['Enter', ' '].includes(event.key) && !event.target.closest?.('[data-action="sound"]')) prepareSound();
});

$('#player-search').addEventListener('input', filterCollection);
for (const selector of ['#position-filter', '#tier-filter', '#owned-filter', '#type-filter', '#photo-filter']) $(selector).addEventListener('change', filterCollection);
window.addEventListener('hashchange', selectView);
window.addEventListener('storage', event => {
  if (isSoundStorageEvent(event)) syncSoundControls();
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  save = loadSave();
  renderView();
});

syncSoundControls();
selectView();
