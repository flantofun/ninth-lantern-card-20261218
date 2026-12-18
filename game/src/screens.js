// screens.js — title, the between-wardens draft (pick 1 of 3, deck-building made visible),
// victory with grade + deck list + codex, and defeat with the Warden's taunt and a retry.

import { CARD_BY_ID, CARDS, SUITS, WARDENS } from './cards.js';
import { drawCardFace, drawCardBack, drawSuitGlyph, roundRect, wrapText } from './card-art.js';
import { drawPaperLantern, VIEW_W, VIEW_H } from './table-render.js';

export const TITLE_BTN = { x: 460, y: 632, w: 360, h: 66 };
export const RETRY_BTN = { x: 330, y: 612, w: 280, h: 64 };
export const RESTART_BTN = { x: 670, y: 612, w: 280, h: 64 };
export const AGAIN_BTN = { x: 450, y: 668, w: 380, h: 62 };

export function draftRects() {
  return [0, 1, 2].map(i => ({ index: i, x: 262 + i * 268, y: 252, w: 216, h: 284 }));
}

function nightSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0a1230'); g.addColorStop(0.55, '#14295c'); g.addColorStop(1, '#0a2c42');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 130; i++) {
    ctx.globalAlpha = 0.2 + 0.6 * Math.abs(Math.sin(t * 0.8 + i * 1.7));
    ctx.fillRect((i * 149) % VIEW_W, (i * 83) % 420, 2, 2);
  }
  ctx.globalAlpha = 1;
  const mg = ctx.createRadialGradient(1120, 96, 10, 1120, 96, 150);
  mg.addColorStop(0, 'rgba(255,240,200,.9)'); mg.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(1120, 96, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(1120, 96, 40, 0, Math.PI * 2); ctx.fill();
  // harbour water
  ctx.strokeStyle = 'rgba(120,200,255,.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const yy = 660 + i * 24;
    for (let x = 0; x <= VIEW_W; x += 16) ctx.lineTo(x, yy + Math.sin(x * 0.018 + t * 1.5 + i * 2) * 3);
    ctx.stroke();
  }
  // nine lanterns on a string, all lit
  ctx.strokeStyle = 'rgba(217,185,106,.5)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 90; x <= 1190; x += 20) ctx.lineTo(x, 64 + Math.sin((x - 90) / 1100 * Math.PI) * 34);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const lx = 150 + i * 122, ly = 64 + Math.sin(i / 8 * Math.PI) * 34 + 30 + Math.sin(t * 1.6 + i) * 3;
    drawPaperLantern(ctx, lx, ly, 24, i === 4 ? '#ffd76a' : '#ff9a4d');
  }
}

function bigButton(ctx, rect, label, sub) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 18);
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  g.addColorStop(0, '#ffb84d'); g.addColorStop(1, '#e07b24');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#fdf6e3'; ctx.stroke();
  ctx.fillStyle = '#2a1602'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 25px Georgia, serif';
  const labelWidth = ctx.measureText(label).width;
  if (labelWidth > rect.w - 28) ctx.font = `800 ${Math.floor(25 * (rect.w - 28) / labelWidth)}px Georgia, serif`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 11 : 0));
  if (sub) { ctx.font = '700 14px Georgia, serif'; ctx.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 17); }
}

export function drawTitle(ctx, game) {
  const t = game.fx.time;
  nightSky(ctx, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 92px Georgia, serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(30,14,0,.85)';
  ctx.strokeText('NINTH LANTERN', VIEW_W / 2, 196);
  const tg = ctx.createLinearGradient(0, 150, 0, 240);
  tg.addColorStop(0, '#fff3cf'); tg.addColorStop(1, '#ffb84d');
  ctx.fillStyle = tg;
  ctx.fillText('NINTH LANTERN', VIEW_W / 2, 196);
  ctx.fillStyle = '#d9e8ff'; ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('a tide-duel card game — light all nine lanterns, or the Warden keeps the dark', VIEW_W / 2, 256);

  // fan of showcase cards
  const showcase = ['phoenix-koi', 'abyss-lantern', 'cyclone-shepherd', 'basalt-golem', 'storm-kite'];
  showcase.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    ctx.save();
    ctx.translate(640 + (i - 2) * 142, 414 + Math.abs(i - 2) * 14);
    ctx.rotate((i - 2) * 0.09);
    drawCardFace(ctx, -68, -90, 136, 180, card, { t, glow: i === 2 });
    ctx.restore();
  });

  // how to play, three beats
  const beats = [
    ['1 · CHAIN', 'Play cards in ascending cost.\nEach step lights a lantern.'],
    ['2 · RESONATE', 'Match the last suit to\nstrengthen the next card.'],
    ['3 · UNLEASH', 'Nine lanterns burn the Warden\nfor 7 and mend you 5.'],
  ];
  beats.forEach(([head, body], i) => {
    const x = 196 + i * 330;
    roundRect(ctx, x - 150, 572, 300, 0, 0);
    ctx.fillStyle = 'rgba(8,14,34,.72)';
    roundRect(ctx, x - 152, 566, 304, 0, 0);
    ctx.fillStyle = '#ffd76a'; ctx.font = '800 19px Georgia, serif';
    ctx.fillText(head, x, 556);
    ctx.fillStyle = '#d9e8ff'; ctx.font = '16px Georgia, serif';
    body.split('\n').forEach((line, j) => ctx.fillText(line, x, 586 + j * 21));
  });

  ctx.fillStyle = '#bcd2f2'; ctx.font = '700 16px Georgia, serif';
  ctx.fillText('Beat three Wardens · draft a card after each · fill the 18-card codex · Guards block, Swift strikes at once', VIEW_W / 2, 724);
  bigButton(ctx, TITLE_BTN, '▶  LIGHT THE FIRST LANTERN', 'Enter also starts');
  // suit legend
  Object.keys(SUITS).forEach((suit, i) => {
    const x = 470 + i * 116;
    drawSuitGlyph(ctx, suit, x - 34, 756, 11);
    ctx.fillStyle = SUITS[suit].color; ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(SUITS[suit].name, x - 16, 757);
    ctx.textAlign = 'center';
  });
}

export function drawDraft(ctx, game) {
  const t = game.fx.time;
  nightSky(ctx, t);
  const { campaign } = game;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a'; ctx.font = '800 52px Georgia, serif';
  ctx.fillText(`${WARDENS[campaign.wardenIndex - 1].name.toUpperCase()} FALLS`, VIEW_W / 2, 168);
  ctx.fillStyle = '#d9e8ff'; ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText(`You mend 10. Choose one card to add to your deck (${campaign.deck.length} cards) — then ${WARDENS[campaign.wardenIndex].name} awaits.`, VIEW_W / 2, 212);
  draftRects().forEach((r, i) => {
    const card = CARD_BY_ID[campaign.draftChoices[i]];
    const hover = game.hoverDraft === i;
    drawCardFace(ctx, r.x, r.y - (hover ? 16 : 0), r.w, r.h, card, { t, glow: hover });
    ctx.fillStyle = hover ? '#ffd76a' : '#bcd2f2';
    ctx.font = '800 17px Georgia, serif';
    ctx.fillText(hover ? '▼ TAKE THIS CARD ▼' : `press ${i + 1} or click`, r.x + r.w / 2, r.y + r.h + 30);
  });
  ctx.fillStyle = '#bcd2f2'; ctx.font = '16px Georgia, serif';
  ctx.fillText(`Codex ${campaign.codex.size} / ${CARDS.length} discovered · your life carries over, so draft for the Warden ahead`, VIEW_W / 2, 640);
}

function statsPanel(ctx, game, x, y, w) {
  const s = game.campaign.stats;
  const rows = [
    ['Turns taken', s.turnsTaken], ['Cards played', s.cardsPlayed],
    ['Biggest chain', `×${s.biggestChain}`], ['Lanterns lit', s.lanternsLit],
    ['Unleashes', s.unleashes], ['Damage to Wardens', s.damageDealt],
    ['Deck size', game.campaign.deck.length], ['Codex', `${game.campaign.codex.size} / ${CARDS.length}`],
  ];
  roundRect(ctx, x, y, w, rows.length * 30 + 24, 16);
  ctx.fillStyle = 'rgba(8,14,34,.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(217,185,106,.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textBaseline = 'middle';
  rows.forEach(([label, value], i) => {
    const ry = y + 27 + i * 30;
    ctx.textAlign = 'left'; ctx.fillStyle = '#bcd2f2'; ctx.font = '16px Georgia, serif';
    ctx.fillText(label, x + 22, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fdf6e3'; ctx.font = '800 17px Georgia, serif';
    ctx.fillText(String(value), x + w - 22, ry);
  });
}

export function gradeFor(game) {
  const hp = game.state.player.hp, turns = game.campaign.stats.turnsTaken;
  if (hp >= 24 && turns <= 34) return 'S';
  if (hp >= 16) return 'A';
  if (hp >= 8) return 'B';
  return 'C';
}

export function drawVictory(ctx, game) {
  const t = game.fx.time;
  nightSky(ctx, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 76px Georgia, serif';
  ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(30,14,0,.85)';
  ctx.strokeText('ALL NINE LANTERNS BURN', VIEW_W / 2, 168);
  const tg = ctx.createLinearGradient(0, 128, 0, 208);
  tg.addColorStop(0, '#fff3cf'); tg.addColorStop(1, '#ffb84d');
  ctx.fillStyle = tg;
  ctx.fillText('ALL NINE LANTERNS BURN', VIEW_W / 2, 168);
  ctx.fillStyle = '#d9e8ff'; ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText('The Ninth Warden bows. The harbour is yours, Lantern-Keeper.', VIEW_W / 2, 224);
  // grade seal
  const grade = gradeFor(game);
  ctx.save();
  ctx.translate(320, 420); ctx.rotate(-0.12);
  ctx.beginPath(); ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(60,26,4,.9)'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#ffd76a'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,215,106,.6)'; ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.font = '800 92px Georgia, serif';
  ctx.fillText(grade, 0, -8);
  ctx.font = '800 17px Georgia, serif';
  ctx.fillText('KEEPER GRADE', 0, 52);
  ctx.restore();
  drawPaperLantern(ctx, 320, 262, 30, '#ffd76a');
  statsPanel(ctx, game, 520, 272, 380);
  // drafted deck list
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd76a'; ctx.font = '800 18px Georgia, serif';
  ctx.fillText('YOUR FINAL DECK', 946, 292);
  const counts = {};
  for (const id of game.campaign.deck) counts[id] = (counts[id] || 0) + 1;
  Object.entries(counts).slice(0, 12).forEach(([id, n], i) => {
    const card = CARD_BY_ID[id];
    drawSuitGlyph(ctx, card.suit, 958, 324 + i * 27, 8);
    ctx.fillStyle = '#d9e8ff'; ctx.font = '15px Georgia, serif';
    ctx.fillText(`${card.name} ×${n}`, 976, 325 + i * 27, 260);
  });
  // the deck's lantern-bearers: the three dearest cards you drafted, fanned under the stats
  const bearers = [...new Set(game.campaign.deck)]
    .map(id => CARD_BY_ID[id]).sort((a, b) => b.cost - a.cost).slice(0, 3);
  bearers.forEach((card, i) => {
    ctx.save();
    ctx.translate(618 + i * 92, 600); ctx.rotate((i - 1) * 0.14);
    drawCardFace(ctx, -42, -56, 84, 112, card, { t, glow: i === 1 });
    ctx.restore();
  });
  bigButton(ctx, AGAIN_BTN, '↻  KEEP THE LIGHTS AGAIN', 'Enter restarts');
}

export function drawDefeat(ctx, game) {
  const t = game.fx.time;
  nightSky(ctx, t);
  // dim the lanterns: only embers remain
  ctx.fillStyle = 'rgba(4,6,18,.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const warden = WARDENS[game.campaign.wardenIndex];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 80px Georgia, serif';
  ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(10,4,20,.9)';
  ctx.strokeText('THE LIGHTS GO OUT', VIEW_W / 2, 176);
  ctx.fillStyle = '#b78cff';
  ctx.fillText('THE LIGHTS GO OUT', VIEW_W / 2, 176);
  ctx.fillStyle = '#d9e8ff'; ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(`${warden.name}: “${warden.taunt}”`, VIEW_W / 2, 240);
  // fallen card backs
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(440 + i * 100, 400 + (i % 2) * 26);
    ctx.rotate((i - 2) * 0.16);
    drawCardBack(ctx, -52, -72, 104, 144, '#3a2a5e');
    ctx.restore();
  }
  ctx.fillStyle = '#ffd9b8'; ctx.font = '700 19px Georgia, serif';
  wrapText(ctx, `You lit ${game.campaign.stats.lanternsLit} lanterns and chained ×${game.campaign.stats.biggestChain}. Chain ascending costs, resonate suits, and read the Warden's intent.`,
    VIEW_W / 2, 556, 860, 27);
  bigButton(ctx, RETRY_BTN, '↻  RETRY THIS WARDEN', 'same deck, full life');
  bigButton(ctx, RESTART_BTN, 'START OVER', 'fresh deck, Warden I');
}
