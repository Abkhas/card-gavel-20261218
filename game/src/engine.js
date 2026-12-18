// Auction engine: lots, bidding, bluffing, sets, contracts, campaign.
'use strict';
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function shuffled(deck, rng) {
  const d = deck.slice();
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function newCampaign(seed) {
  return {
    seed, rng: mulberry(seed), rivalIndex: 0, coins: START_COINS,
    bankedTotal: 0, contracts: [], relics: [], screen: 'title',
    log: [], lastEvent: '', draftChoices: [], setsBanked: 0,
  };
}

function startRival(state) {
  state.rival = RIVALS[state.rivalIndex];
  state.rivalCoins = state.rival.purse;
  state.coinsAtRivalStart = state.coins;
  state.hand = []; state.rivalHand = [];
  state.banked = 0; state.rivalBanked = 0;
  // 9 lots = 3 suits x 3 cards: win all three of a suit to bank its set,
  // split a suit and nobody banks it. Her favourite suit is always on sale.
  const others = shuffled(SUITS.filter(x => x.id !== state.rival.fav), state.rng).slice(0, 2);
  const saleSuits = [suitById(state.rival.fav)].concat(others);
  const deck = buildDeck();
  state.lots = [];
  for (const suit of saleSuits) {
    const ranks = shuffled([2,3,4,5,6,7,8,9,10,11,12], state.rng).slice(0, 3).sort((a,b)=>a-b);
    for (const rank of ranks) state.lots.push(deck.find(c => c.suit === suit.id && c.rank === rank));
  }
  state.lots = shuffled(state.lots, state.rng);
  state.lots.push(deck[Math.floor(state.rng() * deck.length)]); // next-lot preview spare
  state.lotIndex = 0;
  openLot(state);
  state.screen = 'table';
  return state;
}

function openLot(state) {
  state.lot = state.lots[state.lotIndex];
  state.nextLot = state.lots[state.lotIndex + 1] || null;
  state.ceiling = rivalCeiling(state, state.lot);
  state.bid = rivalOpeningBid(state, state.lot);
  state.bidder = 'rival';
  state.bluffed = false;
  state.lastEvent = state.rival.name + ' opens at ' + state.bid + '. Her ceiling is ' + state.ceiling + '.';
}

// What banking this lot would pay you / her, if it completes a set of three.
function setPayout(state, hand, card, isPlayer) {
  const held = hand.filter(c => c.suit === card.suit);
  if (held.length < 2) return 0;
  const trio = held.slice(0, 2).concat([card]);
  state._multApplied = false; let pay = trio.reduce((s, c) => s + c.value, 0) + 12; // set bonus
  if (isPlayer) {
    for (const c of state.contracts) {
      if (c.suit !== card.suit) continue;
      if (c.kind === 'mult' && !state._multApplied) { pay *= c.amount; state._multApplied = true; }
      if (c.kind === 'bonus') pay += c.amount;
    }
    for (const r of state.relics) if (r.kind === 'setbonus') pay += r.amount;
  }
  return pay;
}
function outbidPrice(state) {
  let price = state.ceiling + 1;
  for (const c of state.contracts)
    if (c.kind === 'shield' && c.suit === state.lot.suit) price -= c.amount;
  for (const r of state.relics) if (r.kind === 'discount') price -= r.amount;
  return Math.max(state.bid + 1, price);
}

// The three priced options shown on the table, arithmetic included.
function pricedOptions(state) {
  const card = state.lot;
  const price = outbidPrice(state);
  const yourPay = setPayout(state, state.hand, card, true);
  const herPay = setPayout(state, state.rivalHand, card, false);
  const bluffBid = Math.max(state.bid + 1, state.ceiling - 1);
  return [
    { key: 'outbid', label: 'OUTBID ' + price, detail: yourPay ? 'win lot, BANK SET +' + yourPay : 'win lot for ' + price,
      net: yourPay ? yourPay - price : -price },
    { key: 'bluff', label: 'BLUFF ' + bluffBid, detail: 'she raises to ' + state.ceiling + ', you pass — she pays ' + state.ceiling,
      net: 0 },
    { key: 'pass', label: 'PASS', detail: herPay ? 'she pays ' + state.bid + ', BANKS SET +' + herPay : 'she takes it for ' + state.bid,
      net: herPay ? -herPay : 0 },
  ];
}

function awardLot(state, winner, price) {
  const card = state.lot;
  if (winner === 'player') {
    state.coins -= price;
    state.hand.push(card);
    for (const c of state.contracts)
      if (c.kind === 'coin' && c.suit === card.suit) state.coins += c.amount;
    const pay = setPayout(state, state.hand.slice(0, -1), card, true);
    if (pay) bankSet(state, 'player', card.suit, pay);
    state.lastEvent = 'SOLD to you for ' + price + (pay ? ' — SET BANKED +' + pay + '!' : '.');
  } else {
    let due = price;
    if (state.bluffed) for (const r of state.relics) if (r.kind === 'blufftax') due += r.amount;
    for (const c of state.contracts)
      if (c.kind === 'tax' && c.suit === card.suit) due += c.amount;
    state.rivalCoins -= due;
    state.rivalHand.push(card);
    const pay = setPayout(state, state.rivalHand.slice(0, -1), card, false);
    if (pay) bankSet(state, 'rival', card.suit, pay);
    state.lastEvent = 'SOLD to ' + state.rival.name + ' for ' + due + (pay ? ' — she banks +' + pay + '.' : '.');
  }
  state.log.push(state.lastEvent);
  state.lotIndex++;
  if (state.coins < 0) { state.screen = 'defeat'; state.defeatReason = 'Your purse is empty — the gavel falls on you.'; return; }
  if (state.lotIndex >= LOTS_PER_RIVAL) return finishRival(state);
  openLot(state);
}

function bankSet(state, who, suit, pay) {
  const hand = who === 'player' ? state.hand : state.rivalHand;
  let removed = 0;
  for (let i = hand.length - 1; i >= 0 && removed < 3; i--)
    if (hand[i].suit === suit) { hand.splice(i, 1); removed++; }
  if (who === 'player') { state.coins += pay; state.banked += pay; state.bankedTotal += pay; state.setsBanked++; }
  else { state.rivalCoins += pay; state.rivalBanked += pay; }
}

// Player actions: 'outbid' | 'bluff' (raise then she answers) | 'pass' | 'raise'
function act(state, action) {
  if (state.screen !== 'table') return state;
  if (action === 'outbid') {
    const price = outbidPrice(state);
    if (price > state.coins) { state.lastEvent = 'You cannot cover ' + price + '.'; return state; }
    awardLot(state, 'player', price);
  } else if (action === 'bluff' || action === 'raise') {
    const bluffBid = Math.max(state.bid + 1, state.ceiling - 1);
    if (bluffBid > state.coins) { state.lastEvent = 'You cannot cover a bluff of ' + bluffBid + '.'; return state; }
    if (bluffBid > state.ceiling) { awardLot(state, 'player', bluffBid); return state; }
    state.bid = state.ceiling; state.bidder = 'rival'; state.bluffed = true;
    state.lastEvent = 'You bluff ' + bluffBid + ' — she raises to her ceiling ' + state.ceiling + '. Pass now and she pays it all.';
  } else if (action === 'pass') {
    awardLot(state, 'rival', state.bid);
  }
  return state;
}

function finishRival(state) {
  if (state.banked >= state.rivalBanked || state.rivalCoins <= 0) {
    if (state.rivalIndex >= RIVALS.length - 1) { state.screen = 'victory'; return; }
    state.screen = 'draft';
    const pool = shuffled(CONTRACTS.map(c => ({ ...c, pool: 'contract' }))
      .concat(RELICS.map(r => ({ ...r, pool: 'relic' }))), state.rng);
    state.draftChoices = pool.slice(0, 3);
  } else {
    state.screen = 'defeat';
    state.defeatReason = state.rival.name + ' outbanked you ' + state.rivalBanked + ' to ' + state.banked + '.';
  }
}

function draftPick(state, index) {
  const pick = state.draftChoices[index];
  if (!pick) return state;
  if (pick.pool === 'contract') state.contracts.push(pick);
  else {
    state.relics.push(pick);
    if (pick.kind === 'coin') state.coins += pick.amount;
  }
  state.rivalIndex++;
  return startRival(state);
}

// Bots for verification: greedy prices every lot; reckless always outbids.
function botChoice(state, style) {
  const opts = pricedOptions(state);
  const price = outbidPrice(state);
  const yourPay = setPayout(state, state.hand, state.lot, true);
  const herPay = setPayout(state, state.rivalHand, state.lot, false);
  if (style === 'reckless') return price <= state.coins ? 'outbid' : 'pass';
  const held = state.hand.filter(c => c.suit === state.lot.suit).length;
  const herHeld = state.rivalHand.filter(c => c.suit === state.lot.suit).length;
  if (yourPay && yourPay > price && price <= state.coins) return 'outbid';
  if (held === 1 && herHeld === 0 && price <= state.lot.value + 5 && state.coins - price >= 6 && price <= state.coins) return 'outbid';
  if (held === 0 && herHeld === 0 && state.lot.value >= 8 && price <= state.lot.value + 2 && price <= state.coins) return 'outbid';
  if (herPay && price <= state.coins && price <= herPay) return 'outbid';
  if (!state.bluffed && state.ceiling - state.bid >= 2 && state.ceiling - 1 <= state.coins && (herHeld >= 1 || state.lot.suit === state.rival.fav)) return 'bluff';
  return 'pass';
}
function playCampaign(seed, style) {
  const state = startRival(newCampaign(seed));
  let guard = 0;
  while (!['victory', 'defeat'].includes(state.screen) && guard++ < 2000) {
    if (state.screen === 'draft') draftPick(state, 0);
    else if (state.screen === 'table') act(state, botChoice(state, style));
    else break;
  }
  return state;
}

if (typeof module !== 'undefined') module.exports = { mulberry, shuffled, newCampaign, startRival, openLot, setPayout, outbidPrice, pricedOptions, act, draftPick, botChoice, playCampaign };
