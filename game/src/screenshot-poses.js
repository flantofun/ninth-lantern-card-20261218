// screenshot-poses.js — deterministic tableaus for the maker's screenshots (?pose=cover|title|
// victory|defeat). Each pose builds a real game state through the same rules module, then stages
// the payoff moment: the ninth lantern unleashing over a full board, chain ×4, both hands visible.

import { STARTER_DECK } from './cards.js';
import { newDuel } from './duel-state.js';

function creature(id, atk, hp, kw = [], ready = false) {
  return { uid: 9000 + Math.floor(Math.random() * 0) + creature.seq++, id, atk, hp, maxHp: hp, kw, ready, justPlayed: false };
}
creature.seq = 1;

export function applyPose(game, pose) {
  game.frozen = true;
  game.fx.time = 2.4;
  if (pose === 'title') { game.screen = 'title'; return; }

  const campaign = game.campaign;
  campaign.wardenIndex = pose === 'cover' ? 1 : 2;
  campaign.deck = [...STARTER_DECK, 'phoenix-koi', 'riptide', 'ninth-bell'];
  campaign.codex = new Set(['cinder-moth', 'harbor-crab', 'gale-finch', 'lantern-jelly', 'stone-tortoise',
    'ember-fox', 'tide-eel', 'storm-kite', 'basalt-golem', 'phoenix-koi', 'oil-the-lamps', 'second-wind',
    'emberfall', 'aegis-of-salt', 'riptide', 'ninth-bell']);
  campaign.stats = { turnsTaken: 27, cardsPlayed: 31, biggestChain: 4, lanternsLit: 19, unleashes: 2, damageDealt: 86 };

  const state = newDuel({ playerDeck: campaign.deck, playerHp: 36, wardenIndex: campaign.wardenIndex, seed: 777 });
  game.state = state;

  if (pose === 'cover') {
    game.screen = 'duel';
    state.turn = 7;
    state.phase = 'player';
    state.player.hp = 24; state.player.maxHp = 38; state.player.shield = 4;
    state.player.energy = 8; state.player.energyMax = 9;
    state.player.hand = ['storm-kite', 'riptide', 'ninth-bell', 'basalt-golem', 'second-wind'];
    state.player.deck = state.player.deck.slice(0, 6);
    state.player.discard = ['cinder-moth', 'gale-finch', 'oil-the-lamps', 'emberfall'];
    state.player.board = [
      creature('ember-fox', 5, 3, [], true),
      creature('stone-tortoise', 1, 5, ['guard'], true),
      creature('phoenix-koi', 6, 4, [], true),
      creature('gale-finch', 3, 2, ['swift'], true),
    ];
    state.warden.hp = 13;
    state.warden.hand = ['emberfall', 'storm-kite', 'second-wind', 'cinder-moth'];
    state.warden.deck = state.warden.deck.slice(0, 8);
    state.warden.board = [
      creature('basalt-golem', 4, 6, ['guard']),
      creature('ember-fox', 4, 2),
      creature('tide-eel', 3, 4),
    ];
    state.lanterns = 9;
    state.chain = 4;
    state.lastCost = 2; state.lastSuit = 'ember';
    game.lastLog = 'You play Emberfall — the ninth lantern catches.';
    game.fx.banner = { text: 'THE NINTH LANTERN!', sub: '7 to the Warden · every enemy scorched · you mend 5', life: 1 };
    game.fx.arcs = [
      { x1: 532, y1: 330, x2: 400, y2: 250, color: '#ffb84d', life: 1 },
      { x1: 532, y1: 330, x2: 532, y2: 250, color: '#ffd76a', life: 1 },
      { x1: 532, y1: 330, x2: 664, y2: 250, color: '#ffb84d', life: 1 },
    ];
    game.fx.floaters = [
      { text: '-7', x: 310, y: 44, color: '#ff8a5c', size: 44, life: 1 },
      { text: '+5 ♥', x: 170, y: 520, color: '#3fd68f', size: 34, life: 1 },
      { text: '-2', x: 400, y: 210, color: '#ffb84d', size: 28, life: 1 },
      { text: '-2', x: 532, y: 210, color: '#ffb84d', size: 28, life: 1 },
      { text: '-2', x: 664, y: 210, color: '#ffb84d', size: 28, life: 1 },
    ];
    game.fx.particles = [];
    for (let i = 0; i < 70; i++) {
      game.fx.particles.push({
        x: 120 + (i * 53) % 820, y: 120 + (i * 37) % 420,
        r: 2 + (i % 4), color: i % 3 ? '#ffd76a' : '#ff8a5c', life: 0.9, vx: 0, vy: 0,
      });
    }
    return;
  }

  if (pose === 'victory') {
    game.screen = 'victory';
    state.player.hp = 27;
    state.warden.hp = 0;
    return;
  }
  if (pose === 'defeat') {
    game.screen = 'defeat';
    campaign.wardenIndex = 2;
    state.player.hp = 0;
    state.warden.hp = 9;
    return;
  }
  if (pose === 'draft') {
    game.screen = 'draft';
    campaign.wardenIndex = 1;
    campaign.draftChoices = ['phoenix-koi', 'riptide', 'abyss-lantern'];
    game.hoverDraft = 0;
  }
}
