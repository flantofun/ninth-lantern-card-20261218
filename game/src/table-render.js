// table-render.js — the duel table at 1280x800: night-harbour backdrop, both hands, both boards,
// hero panels with life and shield, the Warden's intent banner, and the right rail that carries
// the depth signals at a glance: nine lanterns, the chain meter, the warden ladder, the codex.

import { CARD_BY_ID, CARDS, SUITS, WARDENS } from './cards.js';
import { drawCardFace, drawCardBack, drawSuitGlyph, roundRect } from './card-art.js';
import { canPlay, legalTargets, lanternPath } from './duel-state.js';
import { wardenIntent } from './warden-ai.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const RAIL_X = 1064;
export const WARDEN_ROW_Y = 164;
export const PLAYER_ROW_Y = 384;

export function handRects(state, hover = -1) {
  const n = state.player.hand.length;
  const w = 126, h = 162;
  const spacing = n <= 1 ? 0 : Math.min(104, 620 / (n - 1));
  const total = spacing * (n - 1);
  return state.player.hand.map((id, i) => ({
    id, index: i,
    x: 548 - total / 2 - w / 2 + i * spacing,
    y: 590 - (hover === i ? 34 : 0) + Math.abs(i - (n - 1) / 2) * 7,
    w, h, rot: (i - (n - 1) / 2) * 0.045,
  }));
}

export function boardRects(board, rowY) {
  const w = 116, h = 140, spacing = 132;
  const total = spacing * (board.length - 1);
  return board.map((c, i) => ({
    uid: c.uid, creature: c,
    x: 532 - total / 2 - w / 2 + i * spacing, y: rowY, w, h,
  }));
}

export const WARDEN_PANEL = { x: 20, y: 14, w: 336, h: 98 };
export const PLAYER_PANEL = { x: 20, y: 528, w: 300, h: 104 };
export const END_TURN_BTN = { x: 884, y: 548, w: 164, h: 66 };

function backdrop(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0a1230'); g.addColorStop(0.45, '#12244d'); g.addColorStop(0.75, '#0d2f45'); g.addColorStop(1, '#081a2e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // stars
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173) % VIEW_W, sy = (i * 97) % 300;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  const mg = ctx.createRadialGradient(960, 78, 8, 960, 78, 120);
  mg.addColorStop(0, 'rgba(255,240,200,.95)'); mg.addColorStop(0.35, 'rgba(255,230,170,.35)'); mg.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(960, 78, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(960, 78, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200,180,130,.5)';
  ctx.beginPath(); ctx.arc(948, 68, 7, 0, Math.PI * 2); ctx.arc(972, 90, 5, 0, Math.PI * 2); ctx.fill();
  // distant harbour hills + pagoda silhouette
  ctx.fillStyle = '#0a1a33';
  ctx.beginPath(); ctx.moveTo(0, 300);
  for (let x = 0; x <= RAIL_X; x += 40) ctx.lineTo(x, 300 - Math.abs(Math.sin(x * 0.006)) * 90 - 20);
  ctx.lineTo(RAIL_X, 800); ctx.lineTo(0, 800); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#071426';
  const px = 120;
  for (let i = 0; i < 4; i++) {
    const wdt = 92 - i * 18, yy = 268 - i * 34;
    ctx.fillRect(px - wdt / 2, yy, wdt, 10);
    ctx.fillRect(px - wdt / 4, yy + 10, wdt / 2, 24);
  }
  ctx.fillRect(px - 3, 96, 6, 40);
  // string of harbour lanterns across the top
  for (let i = 0; i < 11; i++) {
    const lx = 60 + i * 96, ly = 128 + Math.sin(i * 1.3) * 14 + Math.sin(t * 1.4 + i) * 2;
    drawPaperLantern(ctx, lx, ly, 13, i % 3 === 0 ? '#ffb84d' : '#ff8a5c', 0.55);
  }
  // water sheen at the bottom of the table
  ctx.strokeStyle = 'rgba(120,200,255,.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const yy = 700 + i * 22;
    for (let x = 0; x <= RAIL_X; x += 16) ctx.lineTo(x, yy + Math.sin(x * 0.02 + t * 1.6 + i * 2) * 3);
    ctx.stroke();
  }
  // table felt
  const tg = ctx.createRadialGradient(532, 420, 80, 532, 420, 560);
  tg.addColorStop(0, 'rgba(23,84,74,.88)'); tg.addColorStop(1, 'rgba(10,42,44,.92)');
  roundRect(ctx, 16, 158, RAIL_X - 32, 372, 26);
  ctx.fillStyle = tg; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(217,185,106,.55)'; ctx.stroke();
}

export function drawPaperLantern(ctx, cx, cy, r, color, glowAlpha = 1) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 2.6);
  g.addColorStop(0, `rgba(255,214,106,${0.75 * glowAlpha})`);
  g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.78, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,50,10,.65)'; ctx.lineWidth = 1.4;
  for (const k of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.ellipse(cx + k * r, cy, r * 0.32, r, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = '#7a3c10';
  ctx.fillRect(cx - r * 0.4, cy - r - 4, r * 0.8, 5);
  ctx.fillRect(cx - r * 0.4, cy + r - 1, r * 0.8, 5);
  ctx.restore();
}

function heroPanel(ctx, rect, hero, subtitle, hue, opts = {}) {
  ctx.save();
  if (opts.targetable) { ctx.shadowColor = '#ff5c5c'; ctx.shadowBlur = 24; }
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  g.addColorStop(0, 'rgba(16,26,54,.96)'); g.addColorStop(1, 'rgba(8,14,34,.96)');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5; ctx.strokeStyle = opts.targetable ? '#ff5c5c' : hue; ctx.stroke();
  // portrait medallion
  const cx = rect.x + 46, cy = rect.y + rect.h / 2;
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fillStyle = hue; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#fdf6e3'; ctx.stroke();
  drawPaperLantern(ctx, cx, cy, 17, '#ffd76a');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(hero.name, rect.x + 92, rect.y + 26, rect.w - 100);
  ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = '#bcd2f2';
  ctx.fillText(subtitle, rect.x + 92, rect.y + 48, rect.w - 100);
  // life bar
  const bx = rect.x + 92, bw = rect.w - 108, by = rect.y + rect.h - 30;
  roundRect(ctx, bx, by, bw, 17, 8); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fill();
  const frac = Math.max(0, hero.hp / hero.maxHp);
  roundRect(ctx, bx + 2, by + 2, (bw - 4) * frac, 13, 6);
  ctx.fillStyle = frac > 0.35 ? '#3fd68f' : '#ff5c5c'; ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`♥ ${Math.max(0, hero.hp)} / ${hero.maxHp}${hero.shield ? `   🛡 ${hero.shield}` : ''}`, bx + bw / 2, by + 9);
  ctx.restore();
}

function rail(ctx, game, t) {
  const { state, campaign } = game;
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,26,.94)';
  ctx.fillRect(RAIL_X, 0, VIEW_W - RAIL_X, VIEW_H);
  ctx.strokeStyle = 'rgba(217,185,106,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(RAIL_X, 0); ctx.lineTo(RAIL_X, VIEW_H); ctx.stroke();
  const cx = RAIL_X + (VIEW_W - RAIL_X) / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a'; ctx.font = '800 19px Georgia, serif';
  ctx.fillText('THE NINE LANTERNS', cx, 30);
  ctx.fillStyle = '#bcd2f2'; ctx.font = 'italic 14.5px Georgia, serif';
  ctx.fillText('ascending costs light them', cx, 52);
  // 3x3 lantern grid
  for (let i = 0; i < 9; i++) {
    const lx = RAIL_X + 48 + (i % 3) * 60, ly = 96 + Math.floor(i / 3) * 64;
    if (i < state.lanterns) drawPaperLantern(ctx, lx, ly, 21, '#ffd76a');
    else {
      ctx.strokeStyle = 'rgba(188,210,242,.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(lx, ly, 16, 21, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(188,210,242,.5)'; ctx.font = '700 13px Georgia, serif';
      ctx.fillText(String(i + 1), lx, ly);
    }
  }
  ctx.fillStyle = '#fdf6e3'; ctx.font = '800 20px Georgia, serif';
  ctx.fillText(`${state.lanterns} / 9 LIT`, cx, 292);
  ctx.fillStyle = '#ffb84d'; ctx.font = '700 15.5px Georgia, serif';
  ctx.fillText(state.lanterns >= 9 ? 'IT BURNS!' : state.lanterns >= 7 ? 'ALMOST — THEN IT BURNS' : 'all nine: 7 to the Warden, mend 5', cx, 316);
  // chain meter
  ctx.fillStyle = '#ffd76a'; ctx.font = '800 17px Georgia, serif';
  ctx.fillText(state.chain > 0 ? `CHAIN ×${state.chain}` : 'CHAIN —', cx, 352);
  for (let i = 0; i < 5; i++) {
    const lx = RAIL_X + 52 + i * 28;
    ctx.beginPath(); ctx.arc(lx, 380, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < state.chain ? '#ffb84d' : 'rgba(188,210,242,.22)'; ctx.fill();
  }
  // next-lantern pill: the one rule that matters, big enough to read at thumbnail size
  roundRect(ctx, RAIL_X + 14, 394, VIEW_W - RAIL_X - 28, 30, 15);
  ctx.fillStyle = 'rgba(255,183,77,.18)'; ctx.fill();
  ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffd9b8'; ctx.font = '800 14.5px Georgia, serif';
  ctx.fillText(state.lastCost >= 0 ? `🏮 NEXT: play cost > ${state.lastCost}` : '🏮 NEXT: play cheap, then dearer', cx, 410, VIEW_W - RAIL_X - 36);
  if (state.lastSuit) {
    drawSuitGlyph(ctx, state.lastSuit, cx - 58, 440, 10);
    ctx.textAlign = 'left'; ctx.fillStyle = SUITS[state.lastSuit].color; ctx.font = '700 14px Georgia, serif';
    ctx.fillText(`${SUITS[state.lastSuit].name} resonance ready`, cx - 42, 441);
    ctx.textAlign = 'center';
  }
  // warden ladder
  ctx.fillStyle = '#ffd76a'; ctx.font = '800 16px Georgia, serif';
  ctx.fillText('WARDEN LADDER', cx, 466);
  WARDENS.forEach((w, i) => {
    const y = 492 + i * 34;
    const done = i < campaign.wardenIndex || (game.screen === 'victory');
    const current = i === campaign.wardenIndex && game.screen === 'duel';
    roundRect(ctx, RAIL_X + 18, y - 14, VIEW_W - RAIL_X - 36, 28, 9);
    ctx.fillStyle = current ? 'rgba(255,183,77,.25)' : 'rgba(255,255,255,.05)'; ctx.fill();
    ctx.strokeStyle = current ? '#ffb84d' : 'rgba(188,210,242,.25)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = done ? '#3fd68f' : '#fdf6e3'; ctx.font = '700 13.5px Georgia, serif';
    ctx.fillText(`${done ? '✓ ' : current ? '⚔ ' : '· '}${w.title}: ${w.name}`, cx, y, VIEW_W - RAIL_X - 44);
  });
  // codex
  ctx.fillStyle = '#ffd76a'; ctx.font = '800 16px Georgia, serif';
  ctx.fillText(`CODEX ${campaign.codex.size} / ${CARDS.length}`, cx, 612);
  CARDS.forEach((card, i) => {
    const lx = RAIL_X + 34 + (i % 6) * 30, ly = 640 + Math.floor(i / 6) * 30;
    const known = campaign.codex.has(card.id);
    roundRect(ctx, lx - 12, ly - 12, 24, 24, 6);
    ctx.fillStyle = known ? SUITS[card.suit].deep : 'rgba(255,255,255,.06)'; ctx.fill();
    if (known) drawSuitGlyph(ctx, card.suit, lx, ly, 8);
    else { ctx.fillStyle = 'rgba(188,210,242,.4)'; ctx.font = '700 12px Georgia, serif'; ctx.fillText('?', lx, ly); }
  });
  ctx.fillStyle = '#bcd2f2'; ctx.font = '700 14.5px Georgia, serif';
  ctx.fillText(`deck ${state.player.deck.length} · discard ${state.player.discard.length} · turn ${state.turn}`, cx, 748, VIEW_W - RAIL_X - 24);
  ctx.restore();
}

export function drawDuel(ctx, game) {
  const { state, fx } = game;
  const t = fx.time;
  ctx.save();
  if (fx.shake > 0) ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  backdrop(ctx, t);

  const warden = WARDENS[state.wardenIndex];
  const legal = game.selectedUid ? legalTargets(state, 'player') : { creatures: [], hero: false };
  heroPanel(ctx, WARDEN_PANEL, state.warden, `${warden.title} — “${warden.taunt}”`, warden.hue,
    { targetable: !!game.selectedUid && legal.hero });
  heroPanel(ctx, PLAYER_PANEL, state.player, 'Keeper of the harbour lights', '#3f8fd6');

  // opponent hand: card backs, count readable
  const opp = state.warden.hand.length;
  const revealedId = state.phase === 'player' && !state.winner ? wardenIntent(state).cardId : null;
  const revealedIndex = revealedId ? state.warden.hand.indexOf(revealedId) : -1;
  const drawOppCard = (i) => {
    const x = 690 - (opp - 1) * 33 + i * 66 - 40;
    ctx.save();
    ctx.translate(x + 40, 60); ctx.rotate((i - (opp - 1) / 2) * 0.06); ctx.translate(-40, -56);
    if (i === revealedIndex) {
      ctx.translate(0, -4);
      drawCardFace(ctx, 0, 0, 80, 110, CARD_BY_ID[revealedId], { t, glow: true });
      ctx.fillStyle = '#ff5c5c';
      roundRect(ctx, 3, 3, 74, 18, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 10.5px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('👁 REVEALED', 40, 12.5);
    } else {
      drawCardBack(ctx, 0, 0, 80, 110, warden.hue);
    }
    ctx.restore();
  };
  for (let i = 0; i < opp; i++) if (i !== revealedIndex) drawOppCard(i);
  if (revealedIndex >= 0) drawOppCard(revealedIndex);
  ctx.fillStyle = '#bcd2f2'; ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`Warden's hand · ${opp} cards · deck ${state.warden.deck.length}`, 690, 120);

  // intent banner — the readable, counterable opponent
  if (state.phase === 'player' && !state.winner) {
    const intent = wardenIntent(state);
    roundRect(ctx, 300, 140, 464, 0, 0); // (kept for layout parity)
    ctx.fillStyle = 'rgba(60,16,16,.88)';
    roundRect(ctx, 286, 130, 492, 28, 14); ctx.fill();
    ctx.strokeStyle = '#ff8a5c'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffd9b8'; ctx.font = '800 15px Georgia, serif';
    ctx.fillText(`👁 ${intent.label}`, 532, 145, 480);
  } else if (!state.winner) {
    ctx.fillStyle = 'rgba(16,26,54,.9)';
    roundRect(ctx, 386, 130, 292, 28, 14); ctx.fill();
    ctx.fillStyle = '#ffd9b8'; ctx.font = '800 15px Georgia, serif';
    ctx.fillText('THE WARDEN PLAYS…', 532, 145);
  }

  // boards
  const drawBoard = (board, rowY, mine) => {
    if (!board.length) {
      ctx.fillStyle = 'rgba(253,246,227,.35)'; ctx.font = 'italic 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(mine ? 'your creatures stand here' : 'the Warden’s creatures stand here', 532, rowY + 76);
    }
    for (const r of boardRects(board, rowY)) {
      const card = CARD_BY_ID[r.creature.id];
      const isTarget = !mine && game.selectedUid && legal.creatures.includes(r.uid);
      const ready = mine && r.creature.ready && state.phase === 'player';
      drawCardFace(ctx, r.x, r.y, r.w, r.h, card, {
        t, atk: r.creature.atk, hp: r.creature.hp,
        glow: ready || isTarget, selected: game.selectedUid === r.uid,
        dim: mine && state.phase === 'player' && !r.creature.ready,
      });
      if (r.creature.kw.includes('guard')) {
        ctx.fillStyle = '#1d6fb8';
        roundRect(ctx, r.x + r.w / 2 - 34, r.y + 3, 68, 22, 11); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '800 12px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('🛡 GUARD', r.x + r.w / 2, r.y + 14.5);
      }
      if (ready) {
        ctx.fillStyle = '#b8860b';
        roundRect(ctx, r.x + r.w / 2 - 40, r.y + r.h - 13, 80, 22, 11); ctx.fill();
        ctx.fillStyle = '#fff8e1'; ctx.font = '800 13px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('⚔ READY', r.x + r.w / 2, r.y + r.h - 1.5);
      }
      if (isTarget) {
        ctx.strokeStyle = '#ff5c5c'; ctx.lineWidth = 4;
        roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14); ctx.stroke();
      }
    }
  };
  drawBoard(state.warden.board, WARDEN_ROW_Y, false);
  // centre strip: chain + resonance hint
  ctx.fillStyle = 'rgba(253,246,227,.92)'; ctx.font = '800 17px Georgia, serif'; ctx.textAlign = 'center';
  const centre = fx.banner ? '' : state.chain > 0
    ? `CHAIN ×${state.chain} — next dearer card lights a lantern`
    : 'Play cards in ascending cost to light the nine lanterns';
  ctx.fillText(centre, 532, 344);
  drawBoard(state.player.board, PLAYER_ROW_Y, true);

  // energy gems + end turn
  const p = state.player;
  ctx.textAlign = 'left'; ctx.fillStyle = '#fdf6e3'; ctx.font = '800 16px Georgia, serif';
  ctx.fillText(`ENERGY ${p.energy} / ${p.energyMax}`, PLAYER_PANEL.x + 6, PLAYER_PANEL.y + PLAYER_PANEL.h + 24);
  for (let i = 0; i < p.energyMax; i++) {
    const gx = PLAYER_PANEL.x + 132 + i * 16, gy = PLAYER_PANEL.y + PLAYER_PANEL.h + 24;
    ctx.beginPath(); ctx.arc(gx, gy, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < p.energy ? '#ffd76a' : 'rgba(255,255,255,.15)'; ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  const btn = END_TURN_BTN;
  const canEnd = state.phase === 'player' && !state.winner && !game.busy;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 16);
  const bg = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
  bg.addColorStop(0, canEnd ? '#ffb84d' : '#5a6274'); bg.addColorStop(1, canEnd ? '#e07b24' : '#3c4252');
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#fdf6e3'; ctx.stroke();
  ctx.fillStyle = '#2a1602'; ctx.font = '800 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(canEnd ? 'END TURN ▸' : 'WARDEN…', btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  ctx.fillStyle = 'rgba(253,246,227,.75)'; ctx.font = '13px Georgia, serif';
  ctx.fillText('keys 1–7 play · E ends turn', btn.x + btn.w / 2, btn.y + btn.h + 18);

  // lantern path strip: the best ascending sequence in hand, shown as a decision
  const path = state.phase === 'player' && !state.winner ? lanternPath(state) : { costs: [], lights: 0 };
  if (path.lights > 0) {
    const label = `🏮 LANTERN PATH  ${path.costs.join(' → ')}   lights +${path.lights}${state.lanterns + path.lights >= 9 ? ' — UNLEASH!' : ''}`;
    ctx.font = '800 17px Georgia, serif';
    const wdt = ctx.measureText(label).width + 44;
    roundRect(ctx, 548 - wdt / 2, 532, wdt, 32, 16);
    ctx.fillStyle = 'rgba(46,26,4,.92)'; ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'center';
    ctx.fillText(label, 548, 549);
  }

  // player hand
  const rects = handRects(state, game.hoverHand);
  rects.forEach((r, i) => {
    const card = CARD_BY_ID[r.id];
    const playable = state.phase === 'player' && canPlay(state, 'player', i).ok;
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.rotate(r.rot); ctx.translate(-r.w / 2, -r.h / 2);
    drawCardFace(ctx, 0, 0, r.w, r.h, card, { t, glow: playable && game.hoverHand === i, dim: !playable && state.phase === 'player' });
    ctx.restore();
    ctx.fillStyle = playable ? '#ffd76a' : 'rgba(253,246,227,.4)';
    ctx.font = '800 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), r.x + r.w / 2, r.y + r.h + 12);
    if (playable && path.lights > 0 && card.cost === path.costs[0] && state.lastCost >= 0) {
      ctx.fillStyle = '#b8860b';
      roundRect(ctx, r.x + r.w / 2 - 42, r.y - 24, 84, 20, 10); ctx.fill();
      ctx.fillStyle = '#fff8e1'; ctx.font = '800 12px Georgia, serif';
      ctx.fillText('▲ CHAIN +1', r.x + r.w / 2, r.y - 13);
    } else if (playable && state.lastSuit === card.suit) {
      ctx.fillStyle = SUITS[card.suit].deep;
      roundRect(ctx, r.x + r.w / 2 - 48, r.y - 24, 96, 20, 10); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '800 12px Georgia, serif';
      ctx.fillText('✦ RESONATES', r.x + r.w / 2, r.y - 13);
    }
  });
  if (!state.player.hand.length) {
    ctx.fillStyle = 'rgba(253,246,227,.5)'; ctx.font = 'italic 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('your hand is empty — end the turn to draw', 548, 690);
  }

  // last log line
  ctx.fillStyle = 'rgba(188,210,242,.85)'; ctx.font = 'italic 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(game.lastLog || '', 22, 780, 248);

  rail(ctx, game, t);
  drawFx(ctx, game);
  ctx.restore();
}

export function drawFx(ctx, game) {
  const { fx } = game;
  // attack arcs: a glowing curve from striker to target, so a still frame shows the hit
  for (const a of fx.arcs || []) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, a.life * 1.4);
    ctx.strokeStyle = a.color || '#ffd76a';
    ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.shadowColor = a.color || '#ffd76a'; ctx.shadowBlur = 14;
    const mx = (a.x1 + a.x2) / 2, my = Math.min(a.y1, a.y2) - 46;
    ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.quadraticCurveTo(mx, my, a.x2, a.y2); ctx.stroke();
    const ang = Math.atan2(a.y2 - my, a.x2 - mx);
    ctx.fillStyle = a.color || '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(a.x2, a.y2);
    ctx.lineTo(a.x2 - 20 * Math.cos(ang - 0.42), a.y2 - 20 * Math.sin(ang - 0.42));
    ctx.lineTo(a.x2 - 20 * Math.cos(ang + 0.42), a.y2 - 20 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  for (const p of fx.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of fx.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = `800 ${f.size || 30}px Georgia, serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,10,24,.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  if (fx.banner) {
    // a pill in the centre gap: the payoff lands without hiding either board
    ctx.save();
    ctx.globalAlpha = Math.min(1, fx.banner.life);
    const y = 344;
    ctx.font = '800 34px Georgia, serif'; ctx.textAlign = 'center';
    const wdt = Math.min(RAIL_X - 60, Math.max(ctx.measureText(fx.banner.text).width,
      fx.banner.sub ? ctx.measureText(fx.banner.sub).width * 0.55 : 0) + 90);
    roundRect(ctx, RAIL_X / 2 - wdt / 2, y - 34, wdt, fx.banner.sub ? 68 : 54, 22);
    const g = ctx.createLinearGradient(0, y - 40, 0, y + 44);
    g.addColorStop(0, 'rgba(74,34,4,.96)'); g.addColorStop(1, 'rgba(40,18,2,.96)');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffd76a'; ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(40,16,0,.9)';
    ctx.strokeText(fx.banner.text, RAIL_X / 2, y - 11);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(fx.banner.text, RAIL_X / 2, y - 11);
    if (fx.banner.sub) {
      ctx.font = '700 17px Georgia, serif'; ctx.fillStyle = '#fdf6e3';
      ctx.fillText(fx.banner.sub, RAIL_X / 2, y + 19);
    }
    ctx.restore();
  }
}
