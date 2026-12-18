// Canvas rendering: auction hall, cards with shape+colour suits, portraits.
'use strict';
const W = 1024, H = 640;
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia,serif') {
  ctx.fillStyle = color; ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lh = 20, align = 'center') {
  ctx.font = 'bold ' + size + 'px Georgia,serif';
  const words = s.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) {
      text(ctx, line, x, yy, size, color, align); yy += lh; line = word;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) text(ctx, line, x, yy, size, color, align);
  return yy;
}

function drawSuitShape(ctx, suit, cx, cy, r, color) {
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = r * 0.22;
  if (suit.shape === 'disc') {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, 7); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
      ctx.lineTo(cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05); ctx.stroke();
    }
  } else if (suit.shape === 'wave') {
    for (let row = -1; row <= 1; row++) {
      ctx.beginPath();
      for (let x = -r; x <= r; x += 4) {
        const y = cy + row * r * 0.55 + Math.sin(x / r * 3.2) * r * 0.28;
        x === -r ? ctx.moveTo(cx + x, y) : ctx.lineTo(cx + x, y);
      }
      ctx.stroke();
    }
  } else if (suit.shape === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.quadraticCurveTo(cx + r, cy - r * 0.2, cx, cy + r);
    ctx.quadraticCurveTo(cx - r, cy - r * 0.2, cx, cy - r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = r * 0.12;
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.85); ctx.lineTo(cx, cy + r * 0.9); ctx.stroke();
  } else { // crescent
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.85, 0, 7);
    ctx.arc(cx + r * 0.45, cy - r * 0.25, r * 0.72, 0, 7);
    ctx.fill('evenodd');
  }
  ctx.restore();
}

function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = suitById(card.suit);
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#fff8e6'); grad.addColorStop(1, '#f3dfae');
  ctx.fillStyle = grad; rr(ctx, x, y, w, h, w * 0.09); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = Math.max(3, w * 0.035); ctx.strokeStyle = suit.dark;
  rr(ctx, x + 3, y + 3, w - 6, h - 6, w * 0.08); ctx.stroke();
  ctx.fillStyle = suit.color; rr(ctx, x + 8, y + 8, w - 16, h * 0.16, 8); ctx.fill();
  text(ctx, suit.name, x + w / 2, y + h * 0.085 + 6, Math.max(13, w * 0.13), suit.ink);
  text(ctx, String(card.rank), x + w / 2, y + h * 0.46, w * 0.52, suit.ink);
  drawSuitShape(ctx, suit, x + w / 2, y + h * 0.76, w * 0.21, suit.dark);
  text(ctx, 'VALUE ' + card.value, x + w / 2, y + h * 0.93, Math.max(12, w * 0.105), suit.dark);
  if (opts.tag) {
    ctx.fillStyle = '#7a1f2b'; rr(ctx, x - 6, y + h - 20, w + 12, 30, 8); ctx.fill();
    text(ctx, opts.tag, x + w / 2, y + h - 4, 16, '#ffe9a8');
  }
  ctx.restore();
}

function drawPortrait(ctx, rival, cx, cy, r) {
  ctx.save();
  ctx.fillStyle = rival.garb;
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.25, r * 1.05, r * 0.8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2b63c';
  ctx.beginPath(); ctx.moveTo(cx - r * 0.3, cy + r * 0.72); ctx.lineTo(cx, cy + r * 1.35);
  ctx.lineTo(cx + r * 0.3, cy + r * 0.72); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rival.skin;
  ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.62, r * 0.78, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.arc(cx - r * 0.24, cy - r * 0.08, r * 0.07, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.24, cy - r * 0.08, r * 0.07, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a3b2e'; ctx.lineWidth = r * 0.07;
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.3, r * 0.26, 0.25, Math.PI - 0.25); ctx.stroke();
  if (rival.hat === 'crown') {
    ctx.fillStyle = '#f2b63c'; ctx.beginPath();
    ctx.moveTo(cx - r * 0.66, cy - r * 0.62);
    for (let i = 0; i <= 4; i++) ctx.lineTo(cx - r * 0.66 + i * r * 0.33, cy - r * (i % 2 ? 1.15 : 0.78));
    ctx.lineTo(cx + r * 0.66, cy - r * 0.62); ctx.closePath(); ctx.fill();
  } else if (rival.hat === 'veil') {
    ctx.fillStyle = rival.garb;
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.45, r * 0.78, r * 0.55, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - r * 0.78, cy - r * 0.5, r * 0.22, r * 1.1);
    ctx.fillRect(cx + r * 0.56, cy - r * 0.5, r * 0.22, r * 1.1);
  } else {
    ctx.fillStyle = rival.garb;
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.55, r * 0.72, r * 0.4, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - r * 0.85, cy - r * 0.58, r * 1.7, r * 0.14);
  }
  ctx.restore();
}

function drawHall(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a1430'); g.addColorStop(0.55, '#4a1f2e'); g.addColorStop(1, '#1d0f1e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {
    const x = 70 + i * 220;
    ctx.strokeStyle = 'rgba(242,182,60,.28)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, 250, 92, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 92, 250); ctx.lineTo(x - 92, 560);
    ctx.moveTo(x + 92, 250); ctx.lineTo(x + 92, 560); ctx.stroke();
    const flicker = 0.75 + Math.sin(t / 300 + i * 2) * 0.2;
    const lamp = ctx.createRadialGradient(x, 96, 2, x, 96, 70);
    lamp.addColorStop(0, 'rgba(255,214,120,' + flicker + ')'); lamp.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(x, 96, 70, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd678'; ctx.beginPath(); ctx.arc(x, 96, 7, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#14532d';
  ctx.beginPath(); ctx.ellipse(W / 2, 700, 640, 235, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f2b63c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(W / 2, 700, 640, 235, 0, 0, 7); ctx.stroke();
}
function footerCounts(ctx) {
  ctx.fillStyle = 'rgba(10,6,14,.88)'; ctx.fillRect(0, H - 34, W, 34);
  text(ctx, '144 CARDS  ·  12 AUCTIONEERS  ·  36 CONTRACTS  ·  24 RELICS  ·  9 LOTS EACH  ·  WIN ALL 3 OF A SUIT TO BANK',
    W / 2, H - 17, 17, '#ffd678');
}
function chipStack(ctx, x, y, n, color) {
  for (let i = 0; i < Math.min(6, Math.ceil(n / 8)); i++) {
    ctx.fillStyle = i % 2 ? '#f5e6c4' : color;
    ctx.beginPath(); ctx.ellipse(x, y - i * 7, 24, 8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke();
  }
}

function renderTable(ctx, state, t, buttons) {
  drawHall(ctx, t);
  const rival = state.rival, card = state.lot, suit = suitById(card.suit);
  const opts = pricedOptions(state);
  const yourPay = setPayout(state, state.hand, card, true);
  const herPay = setPayout(state, state.rivalHand, card, false);
  // top bar
  ctx.fillStyle = 'rgba(10,6,14,.92)'; ctx.fillRect(0, 0, W, 56);
  text(ctx, 'THE LAST GAVEL', 16, 28, 26, '#ffd678', 'left');
  text(ctx, 'YOU  ' + state.coins + ' coins · BANKED ' + state.banked, 512, 28, 25, '#a7f3c9');
  text(ctx, rival.name.split(' ')[0] + '  ' + state.rivalCoins + ' · BANKED ' + state.rivalBanked, 1008, 28, 25, '#ffb3ab', 'right');
  // headline decision + number + loss
  ctx.fillStyle = '#7a1f2b'; ctx.fillRect(0, 56, W, 50);
  let headline;
  if (yourPay && herPay) headline = 'OUTBID BY 1 — PAY ' + outbidPrice(state) + ', BANK +' + yourPay + ' — OR SHE BANKS +' + herPay;
  else if (yourPay) headline = 'PAY ' + outbidPrice(state) + ' TO BANK THE ' + suit.name + ' SET +' + yourPay + ' — OR LOSE IT';
  else if (herPay) headline = 'DENY HER SET: PAY ' + outbidPrice(state) + ' — OR SHE BANKS +' + herPay;
  else headline = 'HER CEILING IS ' + state.ceiling + ' — BLUFF HER UP TO IT, THEN PASS';
  text(ctx, headline, W / 2, 81, headline.length > 58 ? 25 : 29, '#fff3cf');
  // left rival panel
  ctx.fillStyle = 'rgba(16,10,24,.86)'; rr(ctx, 14, 118, 218, 348, 16); ctx.fill();
  ctx.strokeStyle = '#f2b63c'; ctx.lineWidth = 2; rr(ctx, 14, 118, 218, 348, 16); ctx.stroke();
  drawPortrait(ctx, rival, 123, 190, 52);
  wrap(ctx, rival.name, 123, 272, 205, 21, '#ffd678', 24);
  wrap(ctx, rival.habit, 123, 322, 198, 16, '#f5e6c4', 20);
  text(ctx, 'HER CEILING', 123, 384, 17, '#ffb3ab');
  text(ctx, String(state.ceiling), 123, 420, 52, '#fff3cf');
  if (state.nextLot) {
    text(ctx, 'NEXT LOT', 66, 486, 15, '#ffd678');
    drawCard(ctx, 34, 500, 64, 92, state.nextLot);
    chipStack(ctx, 168, 580, state.rivalCoins, '#b23a48');
    text(ctx, state.rivalCoins + '', 168, 540, 22, '#ffb3ab');
  }
  // rival hand (top centre) + lot card
  text(ctx, 'HER HAND', 300, 126, 16, '#ffb3ab', 'left');
  state.rivalHand.slice(0, 6).forEach((c, i) => drawCard(ctx, 300 + i * 72, 140, 64, 92, c));
  const bob = Math.sin(t / 500) * 4;
  drawCard(ctx, 436, 242 + bob, 152, 208, card, { tag: 'LOT ' + (state.lotIndex + 1) + ' OF 9 · BID ' + state.bid + ' HERS' });
  chipStack(ctx, 372, 470, state.bid, '#f2b63c');
  text(ctx, 'BID ' + state.bid, 372, 428, 22, '#ffd678');
  // your hand bottom centre
  const heldSuit = state.hand.filter(c => c.suit === card.suit).length;
  text(ctx, 'YOUR HAND — ' + suit.name + ' ' + heldSuit + '/3' + (heldSuit === 2 ? ' · THIS LOT BANKS IT' : ''),
    512, 502, 19, '#a7f3c9');
  const hand = state.hand.slice(-6);
  hand.forEach((c, i) => drawCard(ctx, 512 - hand.length * 42 + i * 84, 514, 78, 86, c));
  if (!hand.length) text(ctx, '(no lots won yet — outbid her to start a set)', 512, 552, 18, '#cfe8d8');
  // right priced options
  text(ctx, 'YOUR MOVE — KEYS 1 · 2 · 3', 874, 126, 18, '#ffd678');
  opts.forEach((o, i) => {
    const x = 742, y = 142 + i * 112, w = 268, h = 100;
    const disabled = o.key === 'bluff' && state.bluffed;
    ctx.fillStyle = disabled ? 'rgba(60,50,60,.9)' : ['#14532d', '#6e4a08', '#4a2436'][i];
    rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 2.5; rr(ctx, x, y, w, h, 14); ctx.stroke();
    ctx.fillStyle = '#ffd678'; ctx.beginPath(); ctx.arc(x + 30, y + 32, 20, 0, 7); ctx.fill();
    text(ctx, String(i + 1), x + 30, y + 33, 26, '#3a2403');
    text(ctx, o.label, x + 60, y + 32, 27, '#fff3cf', 'left');
    wrap(ctx, o.detail, x + w / 2, y + 68, w - 24, 17, '#f5e6c4', 20);
    buttons.push({ x, y, w, h, action: o.key, disabled });
  });
  // event + contract strip
  ctx.fillStyle = 'rgba(10,6,14,.85)'; rr(ctx, 246, 462, 484, 32, 10); ctx.fill();
  wrap(ctx, state.lastEvent, 488, 478, 470, 16, '#ffe9a8', 18);
  const strip = state.contracts.length
    ? state.contracts.slice(-2).map(c => c.text.toUpperCase()).join('  ·  ')
    : 'NO CONTRACT YET — DRAFT ONE AFTER THIS RIVAL';
  text(ctx, strip, 874, 492, 15, '#cdbcf5');
  footerCounts(ctx);
}

function renderTitle(ctx, state, t, buttons) {
  drawHall(ctx, t);
  SUITS.forEach((s, i) => drawCard(ctx, 300 + i * 112, 330, 104, 150,
    { suit: s.id, rank: [12, 11, 10, 9][i], value: [12, 11, 10, 9][i] }, { angle: (i - 1.5) * 0.09 }));
  text(ctx, 'THE LAST GAVEL', W / 2, 128, 88, '#ffd678');
  text(ctx, 'OUTBID HER BY 1 — OR BLUFF HER TO HER CEILING AND PASS', W / 2, 196, 29, '#fff3cf');
  wrap(ctx, 'Nine lots a night. Her ceiling is printed on the table. Win all 3 cards of a suit to bank the set — split a suit and nobody banks it. Outbank 12 auctioneers before your purse runs dry.',
    W / 2, 248, 860, 21, '#f5e6c4', 27);
  ctx.fillStyle = '#7a1f2b'; rr(ctx, 362, 506, 300, 58, 14); ctx.fill();
  ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 3; rr(ctx, 362, 506, 300, 58, 14); ctx.stroke();
  text(ctx, '▶  START THE AUCTION', W / 2, 536, 27, '#fff3cf');
  buttons.push({ x: 362, y: 506, w: 300, h: 58, action: 'start' });
  footerCounts(ctx);
}

function renderDraft(ctx, state, t, buttons) {
  drawHall(ctx, t);
  text(ctx, 'VICTORY — ' + state.rival.name + ' OUTBANKED', W / 2, 74, 44, '#ffd678');
  text(ctx, 'YOU BANKED ' + state.banked + '  ·  SHE BANKED ' + state.rivalBanked + '  ·  YOUR PURSE ' + state.coins + ' COINS',
    W / 2, 128, 27, '#a7f3c9');
  text(ctx, 'DRAFT 1 OF 3 — IT RE-PRICES EVERY LOT TO COME', W / 2, 176, 24, '#fff3cf');
  state.draftChoices.forEach((c, i) => {
    const x = 92 + i * 300, y = 216, w = 268, h = 300;
    ctx.fillStyle = c.pool === 'contract' ? '#241d4d' : '#4a2c08';
    rr(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 18); ctx.stroke();
    text(ctx, c.pool.toUpperCase(), x + w / 2, y + 38, 19, '#ffd678');
    if (c.suit) drawSuitShape(ctx, suitById(c.suit), x + w / 2, y + 108, 42, suitById(c.suit).color);
    else text(ctx, '✦', x + w / 2, y + 108, 64, '#ffd678');
    wrap(ctx, c.name, x + w / 2, y + 178, w - 28, 27, '#fff3cf', 32);
    wrap(ctx, c.text, x + w / 2, y + 238, w - 32, 21, '#f5e6c4', 26);
    text(ctx, 'KEY ' + (i + 1), x + w / 2, y + h - 26, 18, '#ffd678');
    buttons.push({ x, y, w, h, action: 'draft' + i });
  });
  text(ctx, 'NEXT: ' + RIVALS[state.rivalIndex + 1].name + ' — ' + RIVALS[state.rivalIndex + 1].habit, W / 2, 562, 20, '#ffb3ab');
  footerCounts(ctx);
}

function renderEnd(ctx, state, t, buttons, won) {
  drawHall(ctx, t);
  drawPortrait(ctx, state.rival, W / 2, 210, 84);
  text(ctx, won ? 'THE LAST GAVEL IS YOURS' : 'THE GAVEL FALLS ON YOU', W / 2, 356, 58, won ? '#ffd678' : '#ffb3ab');
  wrap(ctx, won
    ? 'All 12 auctioneers outbanked. Banked ' + state.bankedTotal + ' across ' + state.setsBanked + ' sets, purse ' + state.coins + ' coins.'
    : state.defeatReason + ' Banked ' + state.banked + ' to her ' + state.rivalBanked + ', purse ' + state.coins + ' coins.',
    W / 2, 420, 820, 24, '#f5e6c4', 31);
  ctx.fillStyle = '#7a1f2b'; rr(ctx, 362, 486, 300, 58, 14); ctx.fill();
  ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 3; rr(ctx, 362, 486, 300, 58, 14); ctx.stroke();
  text(ctx, won ? '▶  AUCTION AGAIN' : '▶  RETRY THE NIGHT', W / 2, 516, 27, '#fff3cf');
  buttons.push({ x: 362, y: 486, w: 300, h: 58, action: 'start' });
  footerCounts(ctx);
}

function render(ctx, state, t) {
  const buttons = [];
  if (state.screen === 'title') renderTitle(ctx, state, t, buttons);
  else if (state.screen === 'table') renderTable(ctx, state, t, buttons);
  else if (state.screen === 'draft') renderDraft(ctx, state, t, buttons);
  else if (state.screen === 'victory') renderEnd(ctx, state, t, buttons, true);
  else renderEnd(ctx, state, t, buttons, false);
  return buttons;
}
