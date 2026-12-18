// card-art.js — every card face and back, drawn in code: suit glyphs told apart by shape and
// colour, a procedural creature portrait per card, big readable cost / attack / health corners.

import { SUITS } from './cards.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSuitGlyph(ctx, suit, cx, cy, r, color) {
  const s = SUITS[suit];
  ctx.save();
  ctx.fillStyle = color || s.color;
  ctx.strokeStyle = color || s.color;
  if (s.shape === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.9, cy + r * 0.75); ctx.lineTo(cx - r * 0.9, cy + r * 0.75);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.25, r * 0.28, 0, Math.PI * 2); ctx.fill();
  } else if (s.shape === 'drop') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.bezierCurveTo(cx + r * 0.95, cy + r * 0.1, cx + r * 0.7, cy + r, cx, cy + r);
    ctx.bezierCurveTo(cx - r * 0.7, cy + r, cx - r * 0.95, cy + r * 0.1, cx, cy - r);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath(); ctx.arc(cx - r * 0.3, cy + r * 0.35, r * 0.2, 0, Math.PI * 2); ctx.fill();
  } else if (s.shape === 'swirl') {
    ctx.lineWidth = r * 0.42; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 3.4; a += 0.25) {
      const rr = r * (a / (Math.PI * 3.4));
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else { // diamond
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.75, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.75, cy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.55); ctx.lineTo(cx + r * 0.4, cy); ctx.lineTo(cx, cy + r * 0.55); ctx.lineTo(cx - r * 0.4, cy);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// Procedural creature / spell portraits: bold silhouettes that read at thumbnail size.
export function drawCardPortrait(ctx, card, x, y, w, h, t) {
  const s = SUITS[card.suit];
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, s.deep); g.addColorStop(1, '#10182e');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  // moon + sea lines backdrop
  ctx.fillStyle = 'rgba(255,240,200,.9)';
  ctx.beginPath(); ctx.arc(x + w * 0.8, y + h * 0.22, h * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const yy = y + h * (0.78 + i * 0.08);
    for (let px = 0; px <= w; px += 8) ctx.lineTo(x + px, yy + Math.sin(px * 0.09 + i * 2 + t) * 2.5);
    ctx.stroke();
  }
  const cx = x + w / 2, cy = y + h * 0.52, u = Math.min(w, h) / 100;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = s.pale; ctx.strokeStyle = s.pale; ctx.lineCap = 'round';
  const bob = Math.sin(t * 2 + cx) * 2 * u;
  ctx.translate(0, bob);
  switch (card.art) {
    case 'moth': case 'finch': case 'kite': {
      const flap = Math.sin(t * 7) * 14 * u;
      ctx.beginPath(); // wings
      ctx.ellipse(-24 * u, -8 * u - flap * 0.4, 26 * u, 11 * u, -0.6, 0, Math.PI * 2);
      ctx.ellipse(24 * u, -8 * u - flap * 0.4, 26 * u, 11 * u, 0.6, 0, Math.PI * 2); ctx.fill();
      if (card.art === 'moth') { // eye-spots + feathery antennae
        ctx.fillStyle = s.deep;
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * 26 * u, -12 * u - flap * 0.4, 6 * u, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#ffe9a8';
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * 26 * u, -12 * u - flap * 0.4, 2.6 * u, 0, Math.PI * 2); ctx.fill(); }
        ctx.strokeStyle = s.pale; ctx.lineWidth = 3 * u;
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -20 * u); ctx.quadraticCurveTo(d * 16 * u, -36 * u, d * 26 * u, -32 * u); ctx.stroke(); }
        ctx.fillStyle = s.pale;
      }
      ctx.beginPath(); ctx.ellipse(0, 4 * u, 10 * u, 20 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(0, -16 * u, 8 * u, 0, Math.PI * 2); ctx.fill();
      if (card.art === 'finch') { // beak + fanned tail feathers
        ctx.fillStyle = '#ffb84d';
        ctx.beginPath(); ctx.moveTo(6 * u, -18 * u); ctx.lineTo(20 * u, -13 * u); ctx.lineTo(6 * u, -9 * u); ctx.closePath(); ctx.fill();
        ctx.fillStyle = s.color;
        for (let i = -1; i <= 1; i++) {
          ctx.save(); ctx.translate(0, 20 * u); ctx.rotate(i * 0.35);
          ctx.beginPath(); ctx.ellipse(0, 14 * u, 5 * u, 16 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
      }
      if (card.art === 'kite') { ctx.strokeStyle = s.color; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(0, 22 * u); ctx.quadraticCurveTo(14 * u, 36 * u, 4 * u, 48 * u); ctx.stroke(); }
      break;
    }
    case 'crab': {
      ctx.beginPath(); ctx.ellipse(0, 6 * u, 30 * u, 18 * u, 0, 0, Math.PI * 2); ctx.fill();
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.arc(d * 36 * u, -14 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 5 * u; ctx.beginPath();
        for (let i = 0; i < 3; i++) { ctx.moveTo(d * 22 * u, 14 * u + i * 4 * u); ctx.lineTo(d * 42 * u, 24 * u + i * 7 * u); }
        ctx.stroke();
        ctx.fillStyle = '#10182e'; ctx.beginPath(); ctx.arc(d * 10 * u, -8 * u, 4 * u, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = s.pale;
      }
      break;
    }
    case 'jelly': case 'angler': {
      ctx.beginPath(); ctx.arc(0, -6 * u, 26 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 4 * u; ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(i * 11 * u, -4 * u);
        ctx.quadraticCurveTo(i * 11 * u + Math.sin(t * 3 + i) * 6 * u, 18 * u, i * 11 * u, 40 * u);
      }
      ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(0, -16 * u, 9 * u, 0, Math.PI * 2); ctx.fill();
      if (card.art === 'angler') { ctx.strokeStyle = s.pale; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(16 * u, -22 * u); ctx.quadraticCurveTo(34 * u, -40 * u, 40 * u, -24 * u); ctx.stroke(); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(40 * u, -22 * u, 6 * u, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'tortoise': case 'golem': {
      ctx.beginPath(); ctx.arc(0, 12 * u, 34 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = s.color;
      for (const [px, py, r] of [[-16, -8, 10], [4, -16, 12], [20, -4, 9]]) { ctx.beginPath(); ctx.arc(px * u, py * u, r * u, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = s.pale;
      ctx.beginPath(); ctx.arc(38 * u, 6 * u, 9 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-30 * u, 12 * u, 12 * u, 14 * u); ctx.fillRect(14 * u, 12 * u, 12 * u, 14 * u);
      if (card.art === 'golem') { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(40 * u, 4 * u, 3 * u, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'fox': case 'eel': case 'koi': {
      if (card.art === 'eel') { // long S-curve body, dorsal fin, no tail flame
        ctx.lineWidth = 15 * u; ctx.beginPath();
        ctx.moveTo(-44 * u, 22 * u);
        ctx.bezierCurveTo(-20 * u, -26 * u, 6 * u, 26 * u, 30 * u, -12 * u);
        ctx.stroke();
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.ellipse(36 * u, -14 * u, 13 * u, 9 * u, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#10182e'; ctx.beginPath(); ctx.arc(40 * u, -17 * u, 3.2 * u, 0, Math.PI * 2); ctx.fill();
        break;
      }
      ctx.beginPath(); // sweeping body
      ctx.moveTo(-38 * u, 16 * u);
      ctx.quadraticCurveTo(-10 * u, -26 * u, 22 * u, -14 * u);
      ctx.quadraticCurveTo(40 * u, -8 * u, 36 * u, 6 * u);
      ctx.quadraticCurveTo(10 * u, 22 * u, -38 * u, 16 * u);
      ctx.fill();
      ctx.fillStyle = s.color; // tail flame / fin
      ctx.beginPath();
      ctx.moveTo(-34 * u, 14 * u); ctx.quadraticCurveTo(-52 * u, -18 * u, -30 * u, -30 * u);
      ctx.quadraticCurveTo(-26 * u, -6 * u, -18 * u, 8 * u); ctx.closePath(); ctx.fill();
      if (card.art === 'fox') { // pointed ears + pale muzzle
        ctx.beginPath();
        ctx.moveTo(14 * u, -16 * u); ctx.lineTo(18 * u, -34 * u); ctx.lineTo(26 * u, -18 * u);
        ctx.moveTo(26 * u, -18 * u); ctx.lineTo(34 * u, -32 * u); ctx.lineTo(36 * u, -12 * u);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff3e0';
        ctx.beginPath(); ctx.ellipse(34 * u, 0, 10 * u, 6 * u, 0.3, 0, Math.PI * 2); ctx.fill();
      } else { // koi: whiskers + scale arcs
        ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.6 * u;
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(36 * u, 2 * u); ctx.quadraticCurveTo(48 * u, d * 8 * u, 52 * u, d * 18 * u); ctx.stroke(); }
        ctx.strokeStyle = s.deep; ctx.lineWidth = 2.4 * u;
        for (const px of [-14, 0, 14]) { ctx.beginPath(); ctx.arc(px * u, 2 * u, 9 * u, -0.9, 0.9); ctx.stroke(); }
      }
      ctx.fillStyle = '#10182e'; ctx.beginPath(); ctx.arc(28 * u, -8 * u, 3.5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'shepherd': {
      ctx.lineWidth = 7 * u; ctx.beginPath();
      for (let a = 0; a <= Math.PI * 5; a += 0.3) {
        const rr = (4 + a * 4.2) * u;
        const px = Math.cos(a + t) * rr * 0.8, py = Math.sin(a + t) * rr * 0.55;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(0, 0, 7 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default: { // spells: a great suit glyph over rays
      ctx.strokeStyle = 'rgba(255,233,168,.5)'; ctx.lineWidth = 3 * u;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + t * 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 26 * u, Math.sin(a) * 26 * u);
        ctx.lineTo(Math.cos(a) * 40 * u, Math.sin(a) * 40 * u);
        ctx.stroke();
      }
      drawSuitGlyph(ctx, card.suit, 0, 0, 24 * u, s.pale);
    }
  }
  ctx.restore();
}

// opts: { dim, glow, selected, playable, atk, hp, ready, guard }
export function drawCardFace(ctx, x, y, w, h, card, opts = {}) {
  const s = SUITS[card.suit];
  const t = opts.t || 0;
  ctx.save();
  if (opts.glow) { ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 22; }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (card.kind === 'spell') { g.addColorStop(0, '#1b2447'); g.addColorStop(1, s.deep); }
  else { g.addColorStop(0, '#fdf6e3'); g.addColorStop(1, s.pale); }
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(2, w * 0.028);
  ctx.strokeStyle = opts.selected ? '#ffd76a' : s.deep;
  ctx.stroke();
  // suit ribbon
  ctx.fillStyle = s.color;
  roundRect(ctx, x + w * 0.05, y + h * 0.035, w * 0.9, h * 0.085, h * 0.04); ctx.fill();
  drawSuitGlyph(ctx, card.suit, x + w * 0.30, y + h * 0.078, h * 0.03, '#ffffff');
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(h * 0.056)}px Georgia, serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(card.name, x + w * 0.38, y + h * 0.08, w * 0.58);
  // portrait
  const px = x + w * 0.07, py = y + h * 0.145, pw = w * 0.86, ph = h * 0.5;
  ctx.save(); roundRect(ctx, px, py, pw, ph, 8); ctx.clip();
  drawCardPortrait(ctx, card, px, py, pw, ph, t);
  ctx.restore();
  ctx.strokeStyle = s.deep; ctx.lineWidth = 2; roundRect(ctx, px, py, pw, ph, 8); ctx.stroke();
  // rules text
  ctx.fillStyle = card.kind === 'spell' ? '#fdf6e3' : '#2a2118';
  ctx.font = `600 ${Math.round(h * 0.064)}px Georgia, serif`;
  ctx.textAlign = 'center';
  wrapText(ctx, card.text, x + w / 2, y + h * 0.72, w * 0.88, h * 0.07);
  ctx.font = `italic ${Math.round(h * 0.05)}px Georgia, serif`;
  ctx.fillStyle = card.kind === 'spell' ? s.pale : s.deep;
  ctx.fillText(`${s.name} ${card.kind === 'spell' ? 'spell' : 'creature'}`, x + w / 2, y + h * 0.845);
  // cost gem (top-left, overlapping)
  gem(ctx, x - w * 0.015, y - h * 0.015, w * 0.135, '#1d6fb8', String(card.cost));
  if (card.kind === 'creature') {
    gem(ctx, x - w * 0.015, y + h * 0.885, w * 0.135, '#c0392b', String(opts.atk ?? card.atk));
    gem(ctx, x + w * 0.745, y + h * 0.885, w * 0.135, '#1e8449', String(opts.hp ?? card.hp));
  }
  if (opts.dim) { roundRect(ctx, x, y, w, h, w * 0.09); ctx.fillStyle = 'rgba(10,14,30,.45)'; ctx.fill(); }
  ctx.restore();
}

function gem(ctx, x, y, r, color, label) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x + r, y + r, r, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#fdf6e3'; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(r * 1.25)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + r, y + r + 1);
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, hue = '#274b73') {
  ctx.save();
  roundRect(ctx, x, y, w, h, w * 0.09);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, hue); g.addColorStop(1, '#10182e');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#d9b96a'; ctx.stroke();
  roundRect(ctx, x + w * 0.09, y + h * 0.06, w * 0.82, h * 0.88, w * 0.07);
  ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(217,185,106,.65)'; ctx.stroke();
  // a lit paper lantern
  const cx = x + w / 2, cy = y + h / 2, r = w * 0.26;
  ctx.strokeStyle = '#d9b96a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, y + h * 0.1); ctx.lineTo(cx, cy - r * 1.15); ctx.stroke();
  const lg = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 1.5);
  lg.addColorStop(0, 'rgba(255,214,106,.95)'); lg.addColorStop(0.55, 'rgba(255,150,60,.75)'); lg.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffdf8e';
  ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.72, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,80,20,.7)'; ctx.lineWidth = 1.6;
  for (const k of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.ellipse(cx + k * r, cy, r * 0.3, r, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

export function wrapText(ctx, text, cx, cy, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * lineHeight));
}
