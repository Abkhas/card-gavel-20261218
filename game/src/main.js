// Boot, input, sound, and screenshot presets (?shot=cover|title|draft|defeat).
'use strict';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let state = newCampaign(20261218);
let buttons = [];
let audio = null;

function gavelKnock() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(180, audio.currentTime);
    o.frequency.exponentialRampToValueAtTime(70, audio.currentTime + 0.12);
    g.gain.setValueAtTime(0.25, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.16);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.18);
  } catch (e) { /* sound is decoration */ }
}

function doAction(action) {
  gavelKnock();
  if (action === 'start') { state = startRival(newCampaign(20261218 + Math.floor(Math.random() * 9999))); }
  else if (action.startsWith('draft')) draftPick(state, Number(action.slice(5)));
  else act(state, action);
}
canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * W / rect.width;
  const y = (e.clientY - rect.top) * H / rect.height;
  const hit = buttons.find(b => !b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (hit) doAction(hit.action);
});
window.addEventListener('keydown', e => {
  if (state.screen === 'table') {
    if (e.key === '1') doAction('outbid');
    else if (e.key === '2' && !state.bluffed) doAction('bluff');
    else if (e.key === '3') doAction('pass');
  } else if (state.screen === 'draft' && ['1', '2', '3'].includes(e.key)) doAction('draft' + (Number(e.key) - 1));
  else if (e.key === 'Enter' || e.key === ' ') doAction('start');
});

// Screenshot presets: real engine states, arranged at the decision that
// defines the game. Cover: both hold two SUN, the SUN 9 lot banks either set.
function shotPreset(name) {
  if (name === 'title') { state = newCampaign(7); return; }
  state = startRival(newCampaign(7));
  if (name === 'cover') {
    state.coins = 34; state.rivalCoins = 21; state.banked = 46; state.rivalBanked = 38;
    state.hand = [{ suit: 'sun', rank: 5, value: 5 }, { suit: 'sun', rank: 4, value: 4 },
      { suit: 'wave', rank: 8, value: 8 }, { suit: 'moon', rank: 6, value: 6 }];
    state.rivalHand = [{ suit: 'sun', rank: 6, value: 6 }, { suit: 'sun', rank: 3, value: 3 },
      { suit: 'leaf', rank: 10, value: 10 }];
    state.lots[5] = { suit: 'sun', rank: 9, value: 9 };
    state.lots[6] = { suit: 'moon', rank: 11, value: 11 };
    state.lotIndex = 5;
    state.contracts = [{ name: 'MOON DOUBLE', suit: 'moon', kind: 'mult', amount: 2, text: 'MOON sets bank x2' }];
    openLot(state); // ceiling/bid recomputed by the real AI from this table
    state.lastEvent = 'VESKA opens at ' + state.bid + '. Her ceiling is ' + state.ceiling + ' — one more coin takes the set.';
  } else if (name === 'draft') {
    state.banked = 58; state.rivalBanked = 31; state.coins = 47;
    state.draftChoices = [
      { ...CONTRACTS[0], pool: 'contract' },
      { ...RELICS[0], pool: 'relic' },
      { ...CONTRACTS[27], pool: 'contract' },
    ];
    state.screen = 'draft';
  } else if (name === 'defeat') {
    state.banked = 24; state.rivalBanked = 52; state.coins = 3;
    state.defeatReason = 'VESKA THE GILDED outbanked you 52 to 24 — she banked the SUN set you let go for 5.';
    state.screen = 'defeat';
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotPreset(shot);

function frame(t) {
  buttons = render(ctx, state, shot ? 1200 : t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
