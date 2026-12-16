import assert from 'node:assert/strict';
import test from 'node:test';
import { newSave, openPacks, PITY, PRICES } from '../src/game.js';
import { SERIES } from '../src/pack-series.js';
import { PLAYERS, TIERS } from '../src/players.js';

test('Default pool and unknown series', () => {
  assert.equal(SERIES[0].cards, PLAYERS);
  const save = newSave();
  assert.deepEqual(openPacks(save, 10, () => .72), openPacks(save, 10, () => .72, 'world'));
  assert.equal(openPacks(save, 1, Math.random, 'missing'), null);
  assert.equal(save.points, newSave().points);
});

for (const series of SERIES) {
  test(series.name + ' · pool, odds and guarantees', () => {
    const { cards, id } = series;
    assert.ok(cards.some(p => p.id === series.cover && p.photo));
    if (series.kind === '国家队') {
      assert.ok(cards.every(p => p.country === series.name && p.event.includes('世界杯')));
    } else if (series.kind === '俱乐部') {
      assert.equal(new Set(cards.map(p => p.athlete)).size, 23);
      assert.equal(cards.length, 24);
    }
    let percentile = 0;
    for (const tier of TIERS) {
      for (const choice of [0, .999]) {
        const rolls = [(percentile + .5) / 100, choice, choice];
        const result = openPacks(newSave(), 1, () => rolls.shift(), id);
        assert.equal(result.cards[0].player.tier, tier.id);
        assert.ok(cards.includes(result.cards[0].player));
      }
      percentile += tier.chance;
    }
    const save = { ...newSave(), draws: PITY - 2, pity: PITY - 2 };
    const before = openPacks(save, 1, () => .99);
    const after = openPacks(before.save, 1, () => .99, id);
    assert.equal(after.cards[0].player.tier, 'legend');
    assert.ok(cards.includes(after.cards[0].player));
    assert.equal(after.save.pity, 0);
    const ten = openPacks(newSave(), 10, () => .99, id);
    assert.ok(ten.cards.every(c => cards.includes(c.player)));
    assert.equal(ten.cards[9].player.tier, 'rare');
    assert.equal(ten.cards[8].count, 9);
    assert.equal(ten.save.points, newSave().points - PRICES[10]);
  });
}
