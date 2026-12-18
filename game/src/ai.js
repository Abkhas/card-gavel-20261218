// Rival auctioneer brain: a readable ceiling you can price against.
'use strict';
// Her ceiling is printed on the table (the telegraph): base value scaled by
// nerve, +2 for her favourite suit, +3 when the lot completes her set of
// three, +1 when it makes her pair. She never bids past it — that is the
// habit every rival card promises, and this function keeps the promise.
function rivalCeiling(state, card) {
  const rival = state.rival;
  const held = state.rivalHand.filter(c => c.suit === card.suit).length;
  let ceiling = Math.round(card.value * rival.nerve);
  if (card.suit === rival.fav) ceiling += 2;
  if (held >= 2) ceiling += 3;
  else if (held === 1) ceiling += 1;
  return Math.max(2, Math.min(ceiling, state.rivalCoins));
}
function rivalOpeningBid(state, card) {
  return Math.max(2, Math.min(Math.ceil(card.value / 2), rivalCeiling(state, card)));
}
if (typeof module !== 'undefined') module.exports = { rivalCeiling, rivalOpeningBid };
