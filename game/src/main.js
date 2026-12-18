// main.js — boots Ninth Lantern: campaign flow (title → three Wardens, drafting between them →
// victory / defeat), animation effects from rule events, the Warden's animated turn, and rendering.

import { CARDS, CARD_BY_ID, STARTER_DECK, WARDENS } from './cards.js';
import { newDuel, playCard, attack, endTurn, makeRng, shuffle } from './duel-state.js';
import { wardenStep } from './warden-ai.js';
import { drawDuel, boardRects, WARDEN_PANEL, PLAYER_PANEL, WARDEN_ROW_Y, PLAYER_ROW_Y } from './table-render.js';
import { drawTitle, drawDraft, drawVictory, drawDefeat } from './screens.js';
import { attachInput } from './input.js';
import { applyPose } from './screenshot-poses.js';
import { sfx, setMuted, isMuted } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  screen: 'title',
  state: null,
  campaign: freshCampaign(),
  fx: { time: 0, floaters: [], particles: [], arcs: [], banner: null, shake: 0 },
  hoverHand: -1, hoverDraft: -1, selectedUid: null,
  busy: false, frozen: false, lastLog: '', mouse: { x: 0, y: 0 },
  aiTimer: 0, endTimer: 0, seed: (Date.now() % 100000) + 17,
};

function freshCampaign() {
  return {
    wardenIndex: 0, deck: [...STARTER_DECK], codex: new Set(), playerHp: 38,
    draftChoices: [],
    stats: { turnsTaken: 0, cardsPlayed: 0, biggestChain: 0, lanternsLit: 0, unleashes: 0, damageDealt: 0 },
  };
}

function noteCodex(ids) { for (const id of ids) if (id) game.campaign.codex.add(id); }

function startCampaign() {
  game.campaign = freshCampaign();
  game.seed = (Date.now() % 100000) + 17;
  startDuel();
}

function startDuel() {
  const c = game.campaign;
  game.state = newDuel({ playerDeck: c.deck, playerHp: c.playerHp, wardenIndex: c.wardenIndex, seed: game.seed + c.wardenIndex * 131 });
  game.screen = 'duel';
  game.selectedUid = null; game.hoverHand = -1; game.busy = false; game.endTimer = 0;
  noteCodex(game.state.player.hand);
  game.lastLog = `${WARDENS[c.wardenIndex].name} waits across the water. Chain ascending costs to light the lanterns.`;
  banner(WARDENS[c.wardenIndex].title.toUpperCase(), WARDENS[c.wardenIndex].name);
  sfx.flip();
}

function banner(text, sub = '') { game.fx.banner = { text, sub, life: 1.6 }; }

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
    game.fx.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, r: 2 + Math.random() * 3.5, color, life: 0.8 });
  }
}

function floater(text, x, y, color, size = 30) {
  game.fx.floaters.push({ text, x, y, color, size, life: 1.15 });
}

function arc(from, to, color = '#ffd76a') {
  if (from && to) game.fx.arcs.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, color, life: 0.9 });
}

function creaturePos(uid) {
  for (const [board, rowY] of [[game.state.warden.board, WARDEN_ROW_Y], [game.state.player.board, PLAYER_ROW_Y]]) {
    const r = boardRects(board, rowY).find(r => r.uid === uid);
    if (r) return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }
  return { x: 532, y: 320 };
}

function applyEvents(events, who) {
  for (const e of events) {
    if (e.type === 'play') { sfx.play(); noteCodex([e.id]); game.lastLog = `${who === 'player' ? 'You play' : 'Warden plays'} ${CARD_BY_ID[e.id].name}.`; }
    else if (e.type === 'chain') { sfx.chain(e.chain); floater(`CHAIN ×${e.chain}`, 532, 300, '#ffd76a', 32); }
    else if (e.type === 'resonance') floater('RESONANCE +1', 532, 268, '#9fe8ff', 24);
    else if (e.type === 'lantern') { sfx.lantern(); burst(1172, 96 + Math.floor((e.lit - 1) / 3) * 64, '#ffd76a', 10); }
    else if (e.type === 'unleash') {
      sfx.unleash(); game.fx.shake = 9;
      banner('THE NINTH LANTERN!', '7 to the Warden · every enemy scorched · you mend 5');
      floater('-7', WARDEN_PANEL.x + 170, 60, '#ff8a5c', 44);
      floater('+5 ♥', PLAYER_PANEL.x + 150, PLAYER_PANEL.y - 6, '#3fd68f', 32);
      burst(532, 250, '#ffd76a', 46);
      for (const c of game.state.warden.board) arc({ x: 532, y: 330 }, creaturePos(c.uid), '#ffb84d');
    }
    else if (e.type === 'blast' || e.type === 'spark') {
      const foePanel = who === 'player' ? WARDEN_PANEL : PLAYER_PANEL;
      floater(`-${e.dmg}`, foePanel.x + 170, foePanel.y + 40, '#ff8a5c', 36); sfx.hurt(); game.fx.shake = Math.max(game.fx.shake, 5);
    }
    else if (e.type === 'wave') { floater('RIPTIDE!', 532, 240, '#7fd8ff', 34); sfx.clash(); }
    else if (e.type === 'mend') { const p = who === 'player' ? PLAYER_PANEL : WARDEN_PANEL; floater(`+${e.amount} ♥`, p.x + 150, p.y + 40, '#3fd68f', 30); sfx.mend(); }
    else if (e.type === 'shield') { const p = who === 'player' ? PLAYER_PANEL : WARDEN_PANEL; floater(`🛡 +${e.amount}`, p.x + 150, p.y + 40, '#9fd0ff', 28); }
    else if (e.type === 'oil') floater(`+${e.amount} ENERGY`, 200, 560, '#ffd76a', 26);
    else if (e.type === 'clash') {
      const a = creaturePos(e.uid), b = creaturePos(e.targetUid);
      arc(a, b, who === 'player' ? '#ffd76a' : '#ff8a5c');
      floater(`-${e.dmg}`, b.x, b.y - 30, '#ffb84d', 32);
      floater(`-${e.back}`, a.x, a.y - 30, '#ff8a5c', 28);
      burst(b.x, b.y, '#ffb84d', 14); sfx.clash(); game.fx.shake = Math.max(game.fx.shake, 4);
    }
    else if (e.type === 'hitHero') {
      const p = who === 'player' ? WARDEN_PANEL : PLAYER_PANEL;
      arc(creaturePos(e.uid), { x: p.x + 170, y: p.y + 49 }, who === 'player' ? '#ffd76a' : '#ff8a5c');
      floater(`-${e.dmg}`, p.x + 170, p.y + 40, '#ff8a5c', 40); sfx.hurt(); game.fx.shake = Math.max(game.fx.shake, 6);
    }
    else if (e.type === 'death') { const p = creaturePos(e.uid); burst(p.x, p.y, '#bcd2f2', 18); }
    else if (e.type === 'draw' && who === 'player') noteCodex([e.id]);
    else if (e.type === 'fatigue') floater(`FATIGUE -${e.dmg}`, who === 'player' ? 170 : 188, who === 'player' ? 560 : 60, '#ff5c5c', 26);
  }
  checkDuelEnd();
}

function checkDuelEnd() {
  if (!game.state.winner || game.endTimer > 0) return;
  game.endTimer = 1.15;
  game.busy = true;
  if (game.state.winner === 'player') { banner('WARDEN FALLS!', ''); sfx.win(); }
  else { banner('THE LIGHTS GO OUT', ''); sfx.lose(); }
}

function finishDuel() {
  const c = game.campaign, s = game.state.stats;
  c.stats.turnsTaken += s.turnsTaken;
  c.stats.cardsPlayed += s.cardsPlayed;
  c.stats.biggestChain = Math.max(c.stats.biggestChain, s.biggestChain);
  c.stats.lanternsLit += s.lanternsLit;
  c.stats.unleashes += s.unleashes;
  c.stats.damageDealt += s.damageDealt;
  game.busy = false;
  if (game.state.winner === 'warden') { game.screen = 'defeat'; return; }
  c.playerHp = Math.min(38, game.state.player.hp + 10);
  if (c.wardenIndex >= WARDENS.length - 1) { game.screen = 'victory'; burst(640, 300, '#ffd76a', 60); return; }
  c.wardenIndex += 1;
  const rng = makeRng(game.seed + c.wardenIndex * 977);
  const pool = shuffle(CARDS.map(card => card.id), rng);
  c.draftChoices = pool.slice(0, 3);
  noteCodex(c.draftChoices);
  game.hoverDraft = -1;
  game.screen = 'draft';
  sfx.draft();
}

const actions = {
  unlockAudio() { /* first click/key creates the AudioContext inside sfx */ },
  toggleMute() { setMuted(!isMuted()); game.lastLog = isMuted() ? 'Sound off.' : 'Sound on.'; },
  startCampaign,
  retryWarden() { game.campaign.playerHp = 38; game.seed += 57; startDuel(); },
  draftPick(i) {
    const id = game.campaign.draftChoices[i];
    if (!id) return;
    game.campaign.deck.push(id);
    sfx.draft();
    startDuel();
    game.lastLog = `${CARD_BY_ID[id].name} joins your deck. ${game.lastLog}`;
  },
  playHand(i) {
    if (game.screen !== 'duel' || game.busy || game.state.phase !== 'player') return;
    const res = playCard(game.state, 'player', i);
    if (!res.ok) { sfx.denied(); game.lastLog = `Cannot play that: ${res.why}.`; return; }
    game.selectedUid = null;
    applyEvents(res.events, 'player');
  },
  selectCreature(uid) {
    if (game.state.phase !== 'player' || game.busy) return;
    const c = game.state.player.board.find(x => x.uid === uid);
    if (!c) return;
    if (!c.ready) { sfx.denied(); game.lastLog = `${CARD_BY_ID[c.id].name} is spent or just summoned — Swift creatures strike at once.`; return; }
    game.selectedUid = game.selectedUid === uid ? null : uid;
    sfx.flip();
    if (game.selectedUid) game.lastLog = `${CARD_BY_ID[c.id].name} ready — click a glowing enemy, or the Warden.`;
  },
  attackTarget(target) {
    if (!game.selectedUid || game.busy) return;
    const res = attack(game.state, 'player', game.selectedUid, target);
    if (!res.ok) { sfx.denied(); game.lastLog = res.why === 'a Guard blocks the way' ? 'A Guard blocks the way — bring it down first.' : 'That attack is not legal.'; return; }
    game.selectedUid = null;
    applyEvents(res.events, 'player');
  },
  endTurn() {
    if (game.screen !== 'duel' || game.busy || game.state.phase !== 'player' || game.state.winner) return;
    game.selectedUid = null;
    endTurn(game.state, 'player');
    noteCodex([]);
    game.busy = true;
    game.aiTimer = 0.55;
    game.lastLog = 'The Warden considers the water…';
  },
};

attachInput(canvas, game, actions);

const pose = new URLSearchParams(location.search).get('pose');
if (pose) applyPose(game, pose);
else {
  // a living title backdrop state so the rail-less screens never read null
  game.state = newDuel({ playerDeck: STARTER_DECK, wardenIndex: 0, seed: 42 });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) {
    game.fx.time += dt;
    for (const f of game.fx.floaters) { f.y -= 42 * dt; f.life -= dt; }
    game.fx.floaters = game.fx.floaters.filter(f => f.life > 0);
    for (const p of game.fx.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
    game.fx.particles = game.fx.particles.filter(p => p.life > 0);
    for (const a of game.fx.arcs) a.life -= dt;
    game.fx.arcs = game.fx.arcs.filter(a => a.life > 0);
    if (game.fx.banner) { game.fx.banner.life -= dt; if (game.fx.banner.life <= 0) game.fx.banner = null; }
    game.fx.shake = Math.max(0, game.fx.shake - dt * 26);

    if (game.endTimer > 0) {
      game.endTimer -= dt;
      if (game.endTimer <= 0) finishDuel();
    } else if (game.screen === 'duel' && game.busy && game.state.phase === 'warden' && !game.state.winner) {
      game.aiTimer -= dt;
      if (game.aiTimer <= 0) {
        const step = wardenStep(game.state);
        if (step) { applyEvents(step.events, 'warden'); game.aiTimer = 0.72; }
        else {
          endTurn(game.state, 'warden');
          game.busy = false;
          noteCodex(game.state.player.hand);
          game.lastLog = `Your turn ${game.state.turn}. ${game.state.lanterns} of 9 lanterns lit — keep the chain climbing.`;
          sfx.flip();
        }
      }
    }
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (game.screen === 'title') drawTitle(ctx, game);
  else if (game.screen === 'draft') drawDraft(ctx, game);
  else if (game.screen === 'victory') drawVictory(ctx, game);
  else if (game.screen === 'defeat') drawDefeat(ctx, game);
  else drawDuel(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// exposed for the maker's headless play-test (read-only handle)
window.__ninthLantern = { game, actions };
