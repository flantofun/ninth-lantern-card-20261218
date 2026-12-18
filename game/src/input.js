// input.js — mouse and keyboard for every screen: hover raises hand cards, click plays,
// click a ready creature then a glowing target, number keys play, E ends the turn, M mutes.

import { handRects, boardRects, WARDEN_PANEL, END_TURN_BTN, WARDEN_ROW_Y, PLAYER_ROW_Y } from './table-render.js';
import { TITLE_BTN, RETRY_BTN, RESTART_BTN, AGAIN_BTN, draftRects } from './screens.js';

function inside(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

export function attachInput(canvas, game, actions) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toGame(event);
    game.mouse = { x, y };
    if (game.screen === 'duel') {
      const rects = handRects(game.state, game.hoverHand);
      let hover = -1;
      rects.forEach((r, i) => { if (inside(x, y, r)) hover = i; });
      game.hoverHand = hover;
    } else if (game.screen === 'draft') {
      let hover = -1;
      draftRects().forEach((r, i) => { if (inside(x, y, r)) hover = i; });
      game.hoverDraft = hover;
    }
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = toGame(event);
    actions.unlockAudio();
    if (game.screen === 'title') { if (inside(x, y, TITLE_BTN)) actions.startCampaign(); return; }
    if (game.screen === 'draft') {
      draftRects().forEach((r, i) => { if (inside(x, y, r)) actions.draftPick(i); });
      return;
    }
    if (game.screen === 'victory') { if (inside(x, y, AGAIN_BTN)) actions.startCampaign(); return; }
    if (game.screen === 'defeat') {
      if (inside(x, y, RETRY_BTN)) actions.retryWarden();
      else if (inside(x, y, RESTART_BTN)) actions.startCampaign();
      return;
    }
    if (game.screen !== 'duel' || game.busy) return;
    if (inside(x, y, END_TURN_BTN)) { actions.endTurn(); return; }
    // hand first (it overlaps the table edge)
    const rects = handRects(game.state, game.hoverHand);
    for (let i = rects.length - 1; i >= 0; i--) {
      if (inside(x, y, rects[i])) { actions.playHand(i); return; }
    }
    for (const r of boardRects(game.state.player.board, PLAYER_ROW_Y)) {
      if (inside(x, y, r)) { actions.selectCreature(r.uid); return; }
    }
    for (const r of boardRects(game.state.warden.board, WARDEN_ROW_Y)) {
      if (inside(x, y, r)) { actions.attackTarget({ uid: r.uid }); return; }
    }
    if (inside(x, y, WARDEN_PANEL)) { actions.attackTarget({ hero: true }); return; }
    game.selectedUid = null;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    actions.unlockAudio();
    if (key === 'm') { actions.toggleMute(); return; }
    if (game.screen === 'title' && (key === 'enter' || key === ' ')) { actions.startCampaign(); return; }
    if (game.screen === 'victory' && key === 'enter') { actions.startCampaign(); return; }
    if (game.screen === 'defeat' && key === 'enter') { actions.retryWarden(); return; }
    if (game.screen === 'draft' && ['1', '2', '3'].includes(key)) { actions.draftPick(Number(key) - 1); return; }
    if (game.screen !== 'duel' || game.busy) return;
    if (key === 'e' || key === 'enter') actions.endTurn();
    else if (key === 'escape') game.selectedUid = null;
    else if (/^[1-7]$/.test(key)) actions.playHand(Number(key) - 1);
  });
}
