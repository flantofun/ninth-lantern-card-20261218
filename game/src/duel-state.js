// duel-state.js — pure rules of a Ninth Lantern duel: energy, hands, boards, the ascending-cost
// CHAIN that lights nine lanterns, suit RESONANCE, guard/swift combat, fatigue, win and loss.
// No DOM here: the same module runs in the browser and in the Node logic tests.

import { CARD_BY_ID, WARDENS } from './cards.js';

export const BOARD_MAX = 4;
export const HAND_MAX = 7;
export const LANTERNS_TO_UNLEASH = 9;

let uidCounter = 1;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hero(name, hp, deckIds, rng) {
  return {
    name, hp, maxHp: hp, shield: 0,
    deck: shuffle(deckIds, rng), hand: [], board: [], discard: [],
    energy: 0, energyMax: 0, fatigue: 0,
  };
}

export function newDuel({ playerDeck, playerHp = 38, wardenIndex = 0, seed = 1 }) {
  const rng = makeRng(seed);
  const w = WARDENS[wardenIndex];
  const state = {
    rng, wardenIndex, turn: 0, phase: 'player', winner: null,
    player: hero('You, the Lantern-Keeper', playerHp, playerDeck, rng),
    warden: hero(w.name, w.hp, w.deck, rng),
    lanterns: 0, chain: 0, lastCost: -1, lastSuit: null,
    stats: { cardsPlayed: 0, biggestChain: 0, lanternsLit: 0, unleashes: 0, damageDealt: 0, turnsTaken: 0 },
    log: [],
  };
  drawCards(state, 'player', 5);
  drawCards(state, 'warden', 4);
  startTurn(state, 'player');
  return state;
}

export function sideOf(state, who) { return who === 'player' ? state.player : state.warden; }
export function foeOf(state, who) { return who === 'player' ? state.warden : state.player; }

export function drawCards(state, who, n) {
  const h = sideOf(state, who);
  const events = [];
  for (let i = 0; i < n; i++) {
    if (h.deck.length === 0) {
      h.fatigue += 1;
      const dmg = h.fatigue + 1;
      damageHero(state, who, dmg);
      events.push({ type: 'fatigue', who, dmg });
      continue;
    }
    const id = h.deck.pop();
    if (h.hand.length >= HAND_MAX) { h.discard.push(id); events.push({ type: 'burn', who, id }); }
    else { h.hand.push(id); events.push({ type: 'draw', who, id }); }
  }
  return events;
}

export function startTurn(state, who) {
  const h = sideOf(state, who);
  if (who === 'player') { state.turn += 1; state.stats.turnsTaken = state.turn; }
  h.energyMax = Math.min(9, 2 + state.turn);
  h.energy = h.energyMax;
  for (const c of h.board) c.ready = true;
  state.chain = 0; state.lastCost = -1; state.lastSuit = null;
  state.phase = who;
  if (state.turn > 1 || who === 'warden') drawCards(state, who, 2);
  state.log.push(`${h.name} begins turn ${state.turn} with ${h.energy} energy.`);
}

export function canPlay(state, who, handIndex) {
  const h = sideOf(state, who);
  const id = h.hand[handIndex];
  if (!id || state.winner || state.phase !== who) return { ok: false, why: 'not your turn' };
  const card = CARD_BY_ID[id];
  if (card.cost > h.energy) return { ok: false, why: 'not enough energy' };
  if (card.kind === 'creature' && h.board.length >= BOARD_MAX) return { ok: false, why: 'board is full' };
  return { ok: true };
}

export function damageHero(state, who, amount) {
  const h = sideOf(state, who);
  const absorbed = Math.min(h.shield, amount);
  h.shield -= absorbed;
  h.hp -= (amount - absorbed);
  if (who === 'warden') state.stats.damageDealt += amount;
  checkWinner(state);
  return { absorbed, hpLoss: amount - absorbed };
}

function checkWinner(state) {
  if (state.winner) return;
  if (state.warden.hp <= 0) state.winner = 'player';
  else if (state.player.hp <= 0) state.winner = 'warden';
}

function lightLanterns(state, who, n, events) {
  if (who !== 'player') return;
  for (let i = 0; i < n; i++) {
    state.lanterns += 1;
    state.stats.lanternsLit += 1;
    events.push({ type: 'lantern', lit: state.lanterns });
    if (state.lanterns >= LANTERNS_TO_UNLEASH) {
      state.lanterns = 0;
      state.stats.unleashes += 1;
      events.push({ type: 'unleash' });
      damageHero(state, 'warden', 7);
      for (const c of state.warden.board) c.hp -= 2;
      sweepDead(state, events);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 5);
    }
  }
}

function sweepDead(state, events) {
  for (const who of ['player', 'warden']) {
    const h = sideOf(state, who);
    const dead = h.board.filter(c => c.hp <= 0);
    for (const c of dead) { h.discard.push(c.id); events.push({ type: 'death', who, uid: c.uid, id: c.id }); }
    h.board = h.board.filter(c => c.hp > 0);
  }
}

// Plays hand[handIndex] for `who`. Returns an events list the renderer animates.
export function playCard(state, who, handIndex) {
  const verdict = canPlay(state, who, handIndex);
  if (!verdict.ok) return { ok: false, why: verdict.why, events: [] };
  const h = sideOf(state, who);
  const foe = foeOf(state, who);
  const id = h.hand.splice(handIndex, 1)[0];
  const card = CARD_BY_ID[id];
  h.energy -= card.cost;
  const events = [{ type: 'play', who, id, cost: card.cost }];

  // CHAIN: ascending costs within a turn light lanterns (player only — the Warden keeps them dark).
  const chained = card.cost > state.lastCost && state.lastCost >= 0;
  if (chained) {
    state.chain += 1;
    state.stats.biggestChain = Math.max(state.stats.biggestChain, state.chain);
    events.push({ type: 'chain', chain: state.chain });
    lightLanterns(state, who, 1, events);
  } else if (card.cost <= state.lastCost) {
    state.chain = 0;
  }
  // RESONANCE: same suit as the previous card this turn strengthens this one.
  const resonant = state.lastSuit === card.suit;
  if (resonant) events.push({ type: 'resonance', suit: card.suit });
  state.lastCost = card.cost;
  state.lastSuit = card.suit;
  if (who === 'player') state.stats.cardsPlayed += 1;

  if (card.kind === 'creature') {
    const bonus = resonant ? 1 : 0;
    const creature = {
      uid: uidCounter++, id, atk: card.atk + bonus, hp: card.hp + bonus, maxHp: card.hp + bonus,
      kw: card.kw, ready: card.kw.includes('swift'), justPlayed: true,
    };
    h.board.push(creature);
    events.push({ type: 'summon', who, uid: creature.uid, id });
  } else {
    h.discard.push(id);
  }

  const fx = card.onPlay || {};
  const boost = resonant ? 1 : 0;
  if (fx.spark) { damageHero(state, who === 'player' ? 'warden' : 'player', fx.spark + boost); events.push({ type: 'spark', who, dmg: fx.spark + boost }); }
  if (fx.blast) { damageHero(state, who === 'player' ? 'warden' : 'player', fx.blast + boost); events.push({ type: 'blast', who, dmg: fx.blast + boost }); }
  if (fx.wave) { for (const c of foe.board) c.hp -= fx.wave + boost; events.push({ type: 'wave', who, dmg: fx.wave + boost }); sweepDead(state, events); }
  if (fx.mend) { h.hp = Math.min(h.maxHp, h.hp + fx.mend + boost); events.push({ type: 'mend', who, amount: fx.mend + boost }); }
  if (fx.shield) { h.shield += fx.shield + boost; events.push({ type: 'shield', who, amount: fx.shield + boost }); }
  if (fx.oil) { h.energy += fx.oil; events.push({ type: 'oil', who, amount: fx.oil }); }
  if (fx.lamp) lightLanterns(state, who, fx.lamp, events);
  if (fx.draw) events.push(...drawCards(state, who, fx.draw));
  checkWinner(state);
  state.log.push(`${h.name} plays ${card.name}.`);
  return { ok: true, events };
}

export function legalTargets(state, who) {
  const foe = foeOf(state, who);
  const guards = foe.board.filter(c => c.kw.includes('guard'));
  if (guards.length) return { creatures: guards.map(c => c.uid), hero: false };
  return { creatures: foe.board.map(c => c.uid), hero: true };
}

// target: { hero: true } or { uid } of an enemy creature.
export function attack(state, who, attackerUid, target) {
  const h = sideOf(state, who);
  const foe = foeOf(state, who);
  const atk = h.board.find(c => c.uid === attackerUid);
  if (!atk || !atk.ready || state.winner || state.phase !== who) return { ok: false, events: [] };
  const legal = legalTargets(state, who);
  const events = [];
  if (target.hero) {
    if (!legal.hero) return { ok: false, why: 'a Guard blocks the way', events: [] };
    damageHero(state, who === 'player' ? 'warden' : 'player', atk.atk);
    events.push({ type: 'hitHero', who, uid: atk.uid, dmg: atk.atk });
  } else {
    if (!legal.creatures.includes(target.uid)) return { ok: false, why: 'a Guard blocks the way', events: [] };
    const def = foe.board.find(c => c.uid === target.uid);
    def.hp -= atk.atk;
    atk.hp -= def.atk;
    events.push({ type: 'clash', who, uid: atk.uid, targetUid: def.uid, dmg: atk.atk, back: def.atk });
    sweepDead(state, events);
  }
  atk.ready = false;
  checkWinner(state);
  return { ok: true, events };
}

export function endTurn(state, who) {
  const h = sideOf(state, who);
  for (const c of h.board) c.justPlayed = false;
  const next = who === 'player' ? 'warden' : 'player';
  if (!state.winner) startTurn(state, next);
  return { ok: true };
}

export function boardPower(heroState) {
  return heroState.board.reduce((sum, c) => sum + c.atk + c.hp, 0);
}

// Best ascending-cost sequence still playable this turn: the lantern path the table
// shows the player, so each hand reads as a decision ("play 3 then 5, light two")
// instead of a guess. Brute force over hand subsets (hands are at most 8 cards);
// a sequence must strictly ascend, start above the last cost played (that first
// step already lights a lantern), and fit the energy left. Maximises lanterns
// lit, then prefers the cheaper path.
export function lanternPath(state) {
  const hand = state.player.hand.map(id => CARD_BY_ID[id]);
  let best = { costs: [], lights: 0, spend: 0 };
  const n = hand.length;
  for (let mask = 1; mask < (1 << n); mask++) {
    const seq = hand.filter((_, i) => mask & (1 << i)).sort((a, b) => a.cost - b.cost);
    if (seq.filter(c => c.kind === 'creature').length > BOARD_MAX - state.player.board.length) continue;
    let spend = 0, ok = true, prev = state.lastCost;
    for (const card of seq) {
      if (card.cost <= prev) { ok = false; break; }
      prev = card.cost; spend += card.cost;
    }
    if (!ok || spend > state.player.energy) continue;
    const lights = state.lastCost >= 0 ? seq.length : seq.length - 1;
    if (lights > best.lights || (lights === best.lights && spend < best.spend)) {
      best = { costs: seq.map(c => c.cost), lights, spend };
    }
  }
  return best;
}
