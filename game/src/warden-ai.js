// warden-ai.js — the Warden's readable brain: it telegraphs an INTENT the player can counter,
// then plays greedily — biggest creature first, spells when they kill or finish, trades up, else face.

import { CARD_BY_ID } from './cards.js';
import { canPlay, legalTargets, playCard, attack } from './duel-state.js';

// What the Warden threatens next turn, shown to the player as an intent banner.
export function wardenIntent(state) {
  const w = state.warden;
  const nextEnergy = Math.min(8, 2 + state.turn + 1);
  const playable = w.hand.map(id => CARD_BY_ID[id]).filter(c => c.cost <= nextEnergy);
  const blast = playable.find(c => c.onPlay && (c.onPlay.blast || c.onPlay.spark));
  if (blast && state.player.hp <= (blast.onPlay.blast || blast.onPlay.spark) + boardAttack(state)) {
    return { kind: 'strike', label: 'INTENT: FINISHING STRIKE', hint: 'Shield up or mend — the Warden smells blood.' };
  }
  const big = playable.filter(c => c.kind === 'creature').sort((a, b) => b.cost - a.cost)[0];
  if (big && big.cost >= 4) return { kind: 'summon', cardId: big.id, label: `INTENT: SUMMON ${big.name.toUpperCase()}`, hint: 'Save a blast, or race before it lands.' };
  const wave = playable.find(c => c.onPlay && c.onPlay.wave);
  if (wave && state.player.board.length >= 2) return { kind: 'wave', cardId: wave.id, label: 'INTENT: RIPTIDE — HITS YOUR WHOLE BOARD', hint: 'Trade now; do not over-commit small creatures.' };
  if (big) return { kind: 'summon', cardId: big.id, label: `INTENT: SUMMON ${big.name.toUpperCase()}`, hint: 'Keep a Guard up and keep chaining.' };
  if (playable.some(c => c.onPlay && c.onPlay.mend)) return { kind: 'mend', label: 'INTENT: MEND AND STALL', hint: 'Push damage before the Warden recovers.' };
  return { kind: 'press', label: 'INTENT: PRESS THE ATTACK', hint: 'Your creatures are the target. Trade well.' };
}

function boardAttack(state) {
  return state.warden.board.reduce((s, c) => s + c.atk, 0);
}

// One AI action per call so the renderer can animate the Warden's turn step by step.
// Returns { label, events } or null when the Warden is done.
export function wardenStep(state) {
  if (state.winner || state.phase !== 'warden') return null;
  const w = state.warden;

  // 1) Lethal / removal spells first.
  for (let i = 0; i < w.hand.length; i++) {
    const card = CARD_BY_ID[w.hand[i]];
    if (!canPlay(state, 'warden', i).ok || card.kind !== 'spell') continue;
    const fx = card.onPlay || {};
    const face = (fx.blast || 0) + (fx.spark || 0);
    if (face && state.player.hp <= face + boardAttack(state)) return act(state, i, card);
    if (fx.wave && state.player.board.filter(c => c.hp <= fx.wave).length >= 2) return act(state, i, card);
    if (fx.mend && w.hp <= w.maxHp - 6) return act(state, i, card);
    if (fx.shield && w.hp <= 14) return act(state, i, card);
    if (fx.oil) return act(state, i, card);
  }
  // 2) Biggest affordable creature.
  let best = -1, bestCost = -1;
  for (let i = 0; i < w.hand.length; i++) {
    const card = CARD_BY_ID[w.hand[i]];
    if (card.kind === 'creature' && card.cost > bestCost && canPlay(state, 'warden', i).ok) { best = i; bestCost = card.cost; }
  }
  if (best >= 0) return act(state, best, CARD_BY_ID[w.hand[best]]);
  // 3) Any remaining spell that does something.
  for (let i = 0; i < w.hand.length; i++) {
    const card = CARD_BY_ID[w.hand[i]];
    if (card.kind === 'spell' && canPlay(state, 'warden', i).ok) return act(state, i, card);
  }
  // 4) Attacks: trade up when a creature can kill and survive (or kill a bigger threat), else face.
  for (const c of w.board) {
    if (!c.ready) continue;
    const legal = legalTargets(state, 'warden');
    let target = null;
    for (const uid of legal.creatures) {
      const def = state.player.board.find(x => x.uid === uid);
      const kills = c.atk >= def.hp;
      const survives = c.hp > def.atk;
      if (kills && (survives || def.atk >= 4 || !legal.hero)) { target = { uid }; break; }
    }
    if (!target && legal.hero) target = { hero: true };
    if (!target && legal.creatures.length) target = { uid: legal.creatures[0] };
    if (target) {
      const res = attack(state, 'warden', c.uid, target);
      if (res.ok) return { label: `${CARD_BY_ID[c.id].name} attacks`, events: res.events };
    }
    c.ready = false;
  }
  return null;
}

function act(state, handIndex, card) {
  const res = playCard(state, 'warden', handIndex);
  return { label: `Warden plays ${card.name}`, events: res.events };
}
