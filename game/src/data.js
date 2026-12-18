// THE LAST GAVEL — all game data: suits, deck, auctioneers, contracts, relics.
'use strict';
const SUITS = [
  { id: 'sun',  name: 'SUN',  shape: 'disc',     color: '#f2b63c', dark: '#8a5a08', ink: '#5c3d05' },
  { id: 'wave', name: 'WAVE', shape: 'wave',     color: '#2fb7a5', dark: '#0d5f56', ink: '#073f39' },
  { id: 'leaf', name: 'LEAF', shape: 'leaf',     color: '#7ec850', dark: '#386b18', ink: '#24470e' },
  { id: 'moon', name: 'MOON', shape: 'crescent', color: '#8d7bf0', dark: '#463a8f', ink: '#2c2363' },
];
const suitById = id => SUITS.find(s => s.id === id);

// 144 cards: 4 suits x ranks 1..12 x 3 copies. Value = rank.
function buildDeck() {
  const deck = [];
  for (const suit of SUITS)
    for (let rank = 1; rank <= 12; rank++)
      for (let copy = 0; copy < 3; copy++)
        deck.push({ suit: suit.id, rank, value: rank, copy });
  return deck;
}

// 12 rival auctioneers. Each pays extra for a favourite suit, has a printed
// habit the AI really follows, and a purse that grows down the ladder.
const RIVALS = [
  { name: 'VESKA THE GILDED',  fav: 'sun',  purse: 30, nerve: 1.10, habit: 'Pays +2 for SUN. Never bluffs past her ceiling.', skin: '#e8b48c', garb: '#7a1f2b', hat: 'crown' },
  { name: 'OLD MARROW',        fav: 'leaf', purse: 32, nerve: 1.00, habit: 'Pays +2 for LEAF. Folds early on MOON.', skin: '#c98d5f', garb: '#33482a', hat: 'cap' },
  { name: 'SISTER TEMPEST',    fav: 'wave', purse: 34, nerve: 1.20, habit: 'Pays +2 for WAVE. Chases every set she smells.', skin: '#8a5a3b', garb: '#14424f', hat: 'veil' },
  { name: 'THE PALE COUNT',    fav: 'moon', purse: 36, nerve: 1.15,  habit: 'Pays +2 for MOON. Drains bluffers with a smile.', skin: '#e6d3c3', garb: '#2c2363', hat: 'crown' },
  { name: 'BRAMBLE JUNE',      fav: 'leaf', purse: 38, nerve: 1.25,  habit: 'Pays +2 for LEAF. Never lets a pair go cheap.', skin: '#a06a42', garb: '#4a5d23', hat: 'cap' },
  { name: 'CAPTAIN SORREL',    fav: 'wave', purse: 40, nerve: 1.20, habit: 'Pays +2 for WAVE. Opens high, stops dead.', skin: '#d9a06b', garb: '#1d4e5e', hat: 'veil' },
  { name: 'MOTHER CINDER',     fav: 'sun',  purse: 42, nerve: 1.30, habit: 'Pays +2 for SUN. Would burn coins to deny you.', skin: '#7a4a2e', garb: '#6e2a12', hat: 'crown' },
  { name: 'THE QUIET LEDGER',  fav: 'moon', purse: 44, nerve: 1.15,  habit: 'Pays +2 for MOON. Counts every coin you spend.', skin: '#caa27e', garb: '#3a3a44', hat: 'cap' },
  { name: 'AUNTIE VERDIGRIS',  fav: 'wave', purse: 46, nerve: 1.35,  habit: 'Pays +2 for WAVE. Bluff her and she remembers.', skin: '#b57e52', garb: '#0d5f56', hat: 'veil' },
  { name: 'KING OF SMALL HOURS', fav: 'moon', purse: 48, nerve: 1.35, habit: 'Pays +2 for MOON. Buys the night, lot by lot.', skin: '#e0bfa0', garb: '#241d4d', hat: 'crown' },
  { name: 'THE SUN WIDOW',     fav: 'sun',  purse: 50, nerve: 1.40, habit: 'Pays +2 for SUN. Her ceiling is a wall of gold.', skin: '#dcae86', garb: '#8a5a08', hat: 'veil' },
  { name: 'GRAND AUCTIONEER NOX', fav: 'leaf', purse: 54, nerve: 1.45, habit: 'Pays +2 for LEAF. The last gavel is his to drop.', skin: '#96684a', garb: '#191924', hat: 'crown' },
];

// 36 contracts: drafted 1-of-3 between rivals, they re-price sets by suit.
function buildContracts() {
  const out = [];
  for (const suit of SUITS) {
    out.push({ name: suit.name + ' DOUBLE', suit: suit.id, kind: 'mult', amount: 2, text: suit.name + ' sets bank x2' });
    out.push({ name: suit.name + ' TITHE', suit: suit.id, kind: 'bonus', amount: 6, text: suit.name + ' sets bank +6' });
    out.push({ name: suit.name + ' TITHE II', suit: suit.id, kind: 'bonus', amount: 9, text: suit.name + ' sets bank +9' });
    out.push({ name: suit.name + ' BOUNTY', suit: suit.id, kind: 'coin', amount: 8, text: 'Win a ' + suit.name + ' lot: +8 coins' });
    out.push({ name: suit.name + ' BOUNTY II', suit: suit.id, kind: 'coin', amount: 12, text: 'Win a ' + suit.name + ' lot: +12 coins' });
    out.push({ name: suit.name + ' SHIELD', suit: suit.id, kind: 'shield', amount: 3, text: 'Outbidding for ' + suit.name + ' costs 3 less' });
    out.push({ name: suit.name + ' SHIELD II', suit: suit.id, kind: 'shield', amount: 5, text: 'Outbidding for ' + suit.name + ' costs 5 less' });
    out.push({ name: suit.name + ' TAX', suit: suit.id, kind: 'tax', amount: 4, text: 'Rival winning ' + suit.name + ' pays +4' });
    out.push({ name: suit.name + ' TAX II', suit: suit.id, kind: 'tax', amount: 7, text: 'Rival winning ' + suit.name + ' pays +7' });
  }
  return out; // 4 suits x 9 = 36
}

// 24 relics: drafted alongside contracts, permanent passive edges.
function buildRelics() {
  const kinds = [
    ['coin', 10, '+10 coins now'], ['coin', 16, '+16 coins now'],
    ['setbonus', 4, 'Every set banks +4'], ['setbonus', 7, 'Every set banks +7'],
    ['discount', 1, 'Outbid costs 1 less'], ['discount', 2, 'Outbid costs 2 less'],
    ['blufftax', 2, 'Bluffed rival pays +2'], ['blufftax', 4, 'Bluffed rival pays +4'],
  ];
  const names = ['BRASS GAVEL', 'IVORY PADDLE', 'VELVET ROPE', 'COIN SCALE', 'SEALED ENVELOPE', 'AUCTION BELL',
    'GILDED LEDGER', 'POCKET CLOCK', 'SILK GLOVE', 'OAK MALLET', 'PEARL ABACUS', 'NIGHT KEY',
    'COPPER TOKEN', 'JADE STAMP', 'WAX SEAL', 'SILVER TONGUE', 'BONE DICE', 'GLASS EYE',
    'IRON STRONGBOX', 'PAPER CROWN', 'AMBER LENS', 'TIN TRUMPET', 'EBONY PADDLE', 'FINAL GAVEL'];
  return names.map((name, i) => {
    const [kind, amount, text] = kinds[i % kinds.length];
    return { name, kind, amount, text };
  });
}

const CONTRACTS = buildContracts();
const RELICS = buildRelics();
const LOTS_PER_RIVAL = 9;
const START_COINS = 50;

if (typeof module !== 'undefined') module.exports = { SUITS, suitById, buildDeck, RIVALS, CONTRACTS, RELICS, LOTS_PER_RIVAL, START_COINS };
