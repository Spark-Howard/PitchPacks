import { SERIES } from './pack-series.js';
import { BY_ID, FORMATION, PLAYERS, TIERS } from './players.js';

export const STORAGE_KEY = 'pitch-packs-progress-v1';
export const PITY = 40;
export const PRICES = { 1: 100, 10: 900 };
export const REFILL = 1000;
export const SLOTS = FORMATION.flat();

function buildPool(cards) {
  return new Map(TIERS.map(tier => {
    const sameTier = cards.filter(player => player.tier === tier.id);
    if (!sameTier.length) throw new Error('卡包缺少' + tier.label + '卡');
    return [tier.id, {
      featured: sameTier.filter(player => !player.archive),
      archives: sameTier.filter(player => player.archive),
    }];
  }));
}

const pools = new Map(SERIES.map(series => [series.id, buildPool(series.cards)]));

export function newSave() {
  return { points: 1600, draws: 0, pity: 0, owned: {}, squad: SLOTS.map(() => null) };
}

export function loadSave() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!stored || typeof stored !== 'object') return newSave();

    const save = newSave();
    for (const key of ['points', 'draws', 'pity']) {
      if (Number.isSafeInteger(stored[key]) && stored[key] >= 0) save[key] = stored[key];
    }
    save.pity = Math.min(save.pity, PITY - 1, save.draws);
    for (const [id, count] of Object.entries(stored.owned ?? {})) {
      if (BY_ID.has(id) && Number.isSafeInteger(count) && count > 0) save.owned[id] = count;
    }
    const used = new Set();
    for (const [index, slot] of SLOTS.entries()) {
      const id = stored.squad?.[index];
      const player = BY_ID.get(id);
      if (player?.position === slot.position && save.owned[id] && !used.has(player.athlete)) {
        save.squad[index] = id;
        used.add(player.athlete);
      }
    }
    return save;
  } catch {
    return newSave();
  }
}

export function storeSave(save) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
}

function pickTier(tiers, random) {
  let roll = random() * tiers.reduce((sum, tier) => sum + tier.chance, 0);
  for (const tier of tiers) {
    if (roll < tier.chance) return tier.id;
    roll -= tier.chance;
  }
  return tiers.at(-1).id;
}

export function openPacks(save, quantity, random = Math.random, seriesId = 'world') {
  const series = pools.get(seriesId);
  if (!series) return null;
  if (!Object.hasOwn(PRICES, quantity) || save.points < PRICES[quantity]) return null;

  const next = { ...save, points: save.points - PRICES[quantity], owned: { ...save.owned } };
  const cards = [];
  let atLeastRare = false;
  const rareOrBetter = TIERS.slice(0, 3);

  for (let index = 0; index < quantity; index += 1) {
    const guaranteed = next.pity === PITY - 1;
    const forceRare = quantity === 10 && index === 9 && !atLeastRare;
    const tier = guaranteed ? 'legend' : pickTier(forceRare ? rareOrBetter : TIERS, random);
    const { featured, archives } = series.get(tier);
    const useArchive = archives.length && (!featured.length || random() >= .2);
    const pool = useArchive ? archives : featured;
    const player = pool[Math.floor(random() * pool.length)];
    const count = (next.owned[player.id] ?? 0) + 1;

    next.owned[player.id] = count;
    next.draws += 1;
    next.pity = tier === 'legend' ? 0 : next.pity + 1;
    atLeastRare ||= rareOrBetter.some(candidate => candidate.id === tier);
    cards.push({ player, count, guaranteed });
  }
  return { save: next, cards };
}

export function setSlot(save, index, id) {
  const slot = SLOTS[index];
  const player = BY_ID.get(id);
  if (!slot || (id !== null && (player?.position !== slot.position || !save.owned[id]))) {
    return save;
  }

  const squad = [...save.squad];
  const previous = squad.findIndex(cardId => player && BY_ID.get(cardId)?.athlete === player.athlete);
  if (previous >= 0 && previous !== index) squad[previous] = squad[index];
  squad[index] = id;
  return { ...save, squad };
}

export function autoSelect(save) {
  const byRating = PLAYERS.filter(player => save.owned[player.id])
    .sort((first, second) => second.rating - first.rating);
  const bestByAthlete = new Map();
  for (const player of byRating) {
    if (!bestByAthlete.has(player.athlete)) bestByAthlete.set(player.athlete, player);
  }
  const pool = [...bestByAthlete.values()];
  const squad = SLOTS.map(() => null);

  for (const position of new Set(SLOTS.map(slot => slot.position))) {
    const eligibleSlots = SLOTS.map((slot, index) => ({ ...slot, index }))
      .filter(slot => slot.position === position);
    const eligiblePlayers = pool.filter(player => player.position === position).slice(0, eligibleSlots.length);
    for (const player of eligiblePlayers) {
      const slot = eligibleSlots.find(slot => !squad[slot.index] && slot.roles.includes(player.role));
      if (slot) squad[slot.index] = player.id;
    }
    for (const player of eligiblePlayers.filter(player => !squad.includes(player.id))) {
      const slot = eligibleSlots.find(slot => !squad[slot.index]);
      squad[slot.index] = player.id;
    }
  }
  return { ...save, squad };
}
