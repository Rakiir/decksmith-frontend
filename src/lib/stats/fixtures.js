// Scryfall-shaped test cards (only the fields the statistics read).
let n = 0
const card = (fields) => ({ id: fields.id || `card-${++n}`, rarity: 'common', color_identity: [], ...fields })

export const plains = card({
  id: 'plains',
  name: 'Plains',
  type_line: 'Basic Land — Plains',
  cmc: 0,
  mana_cost: '',
  oracle_text: '({T}: Add {W}.)',
  produced_mana: ['W'],
})
export const island = card({
  id: 'island',
  name: 'Island',
  type_line: 'Basic Land — Island',
  cmc: 0,
  mana_cost: '',
  oracle_text: '({T}: Add {U}.)',
  produced_mana: ['U'],
})
export const forest = card({
  id: 'forest',
  name: 'Forest',
  type_line: 'Basic Land — Forest',
  cmc: 0,
  mana_cost: '',
  oracle_text: '({T}: Add {G}.)',
  produced_mana: ['G'],
})
export const hallowedFountain = card({
  id: 'shock',
  name: 'Hallowed Fountain',
  type_line: 'Land — Plains Island',
  cmc: 0,
  mana_cost: '',
  oracle_text: "({T}: Add {W} or {U}.)\nAs Hallowed Fountain enters, you may pay 2 life. If you don't, it enters tapped.",
  produced_mana: ['W', 'U'],
})
export const azoriusChancery = card({
  id: 'bounce',
  name: 'Azorius Guildgate',
  type_line: 'Land — Gate',
  cmc: 0,
  mana_cost: '',
  oracle_text: 'Azorius Guildgate enters tapped.\n{T}: Add {W} or {U}.',
  produced_mana: ['W', 'U'],
})
export const glacialFortress = card({
  id: 'check',
  name: 'Glacial Fortress',
  type_line: 'Land',
  cmc: 0,
  mana_cost: '',
  oracle_text: 'Glacial Fortress enters tapped unless you control a Plains or an Island.\n{T}: Add {W} or {U}.',
  produced_mana: ['W', 'U'],
})
export const floodedStrand = card({
  id: 'fetch',
  name: 'Flooded Strand',
  type_line: 'Land',
  cmc: 0,
  mana_cost: '',
  oracle_text: '{T}, Pay 1 life, Sacrifice Flooded Strand: Search your library for a Plains or Island card, put it onto the battlefield, then shuffle.',
})
export const fabledPassage = card({
  id: 'passage',
  name: 'Fabled Passage',
  type_line: 'Land',
  cmc: 0,
  mana_cost: '',
  oracle_text:
    '{T}, Sacrifice Fabled Passage: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle. Then if you control four or more lands, untap that land.',
})
export const commandTower = card({
  id: 'tower',
  name: 'Command Tower',
  type_line: 'Land',
  cmc: 0,
  mana_cost: '',
  oracle_text: "{T}: Add one mana of any color in your commander's color identity.",
  produced_mana: ['W', 'U', 'B', 'R', 'G'],
})
export const exoticOrchard = card({
  id: 'orchard',
  name: 'Exotic Orchard',
  type_line: 'Land',
  cmc: 0,
  mana_cost: '',
  oracle_text: '{T}: Add one mana of any color that a land an opponent controls could produce.',
  produced_mana: ['W', 'U', 'B', 'R', 'G'],
})
export const solRing = card({
  id: 'sol',
  name: 'Sol Ring',
  type_line: 'Artifact',
  cmc: 1,
  mana_cost: '{1}',
  oracle_text: '{T}: Add {C}{C}.',
  produced_mana: ['C'],
})
export const azoriusSignet = card({
  id: 'signet',
  name: 'Azorius Signet',
  type_line: 'Artifact',
  cmc: 2,
  mana_cost: '{2}',
  oracle_text: '{1}, {T}: Add {W}{U}.',
  produced_mana: ['W', 'U'],
})
export const arcaneSignet = card({
  id: 'arcane',
  name: 'Arcane Signet',
  type_line: 'Artifact',
  cmc: 2,
  mana_cost: '{2}',
  oracle_text: "{T}: Add one mana of any color in your commander's color identity.",
  produced_mana: ['W', 'U', 'B', 'R', 'G'],
})
export const llanowarElves = card({
  id: 'elves',
  name: 'Llanowar Elves',
  type_line: 'Creature — Elf Druid',
  cmc: 1,
  mana_cost: '{G}',
  oracle_text: '{T}: Add {G}.',
  produced_mana: ['G'],
  color_identity: ['G'],
})
export const rampantGrowth = card({
  id: 'rampant',
  name: 'Rampant Growth',
  type_line: 'Sorcery',
  cmc: 2,
  mana_cost: '{1}{G}',
  oracle_text: 'Search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.',
  color_identity: ['G'],
})
export const cultivate = card({
  id: 'cultivate',
  name: 'Cultivate',
  type_line: 'Sorcery',
  cmc: 3,
  mana_cost: '{2}{G}',
  oracle_text:
    'Search your library for up to two basic land cards, reveal those cards, put one onto the battlefield tapped and the other into your hand, then shuffle.',
  color_identity: ['G'],
})
export const unexpectedWindfall = card({
  id: 'windfall',
  name: 'Unexpected Windfall',
  type_line: 'Instant',
  cmc: 4,
  mana_cost: '{2}{R}{R}',
  oracle_text: 'As an additional cost to cast this spell, discard a card.\nDraw two cards and create two Treasure tokens.',
  color_identity: ['R'],
})
export const smothering = card({
  id: 'tithe',
  name: 'Smothering Tithe',
  type_line: 'Enchantment',
  cmc: 4,
  mana_cost: '{3}{W}',
  oracle_text: "Whenever an opponent draws a card, that player may pay {2}. If the player doesn't, you create a Treasure token.",
  color_identity: ['W'],
})
export const emeriaMdfc = card({
  id: 'mdfc',
  name: "Emeria's Call // Emeria, Shattered Skyclave",
  layout: 'modal_dfc',
  rarity: 'mythic',
  cmc: 7,
  mana_cost: '{4}{W}{W}{W} // ',
  type_line: 'Sorcery // Land',
  color_identity: ['W'],
  card_faces: [
    { name: "Emeria's Call", mana_cost: '{4}{W}{W}{W}', type_line: 'Sorcery', oracle_text: 'Create two 4/4 white Angel Warrior creature tokens with flying.' },
    {
      name: 'Emeria, Shattered Skyclave',
      mana_cost: '',
      type_line: 'Land',
      oracle_text: "As Emeria, Shattered Skyclave enters, you may pay 3 life. If you don't, it enters tapped.\n{T}: Add {W}.",
    },
  ],
})
export const pathway = card({
  id: 'pathway',
  name: 'Hengegate Pathway // Mistgate Pathway',
  layout: 'modal_dfc',
  rarity: 'rare',
  cmc: 0,
  mana_cost: '',
  type_line: 'Land // Land',
  card_faces: [
    { name: 'Hengegate Pathway', mana_cost: '', type_line: 'Land', oracle_text: '{T}: Add {W}.' },
    { name: 'Mistgate Pathway', mana_cost: '', type_line: 'Land', oracle_text: '{T}: Add {U}.' },
  ],
})
export const counterspell = card({
  id: 'counter',
  name: 'Counterspell',
  type_line: 'Instant',
  cmc: 2,
  mana_cost: '{U}{U}',
  oracle_text: 'Counter target spell.',
  color_identity: ['U'],
})
export const swords = card({
  id: 'swords',
  name: 'Swords to Plowshares',
  type_line: 'Instant',
  cmc: 1,
  mana_cost: '{W}',
  oracle_text: 'Exile target creature.',
  color_identity: ['W'],
})
export const absorb = card({
  id: 'absorb',
  name: 'Absorb',
  type_line: 'Instant',
  cmc: 3,
  mana_cost: '{W}{U}{U}',
  oracle_text: 'Counter target spell. You gain 3 life.',
  color_identity: ['W', 'U'],
})
export const hybridSpell = card({
  id: 'hybrid',
  name: 'Hybrid Test Spell',
  type_line: 'Instant',
  cmc: 2,
  mana_cost: '{1}{W/U}',
  oracle_text: 'Draw a card.',
  color_identity: ['W', 'U'],
})
export const thoughtKnot = card({
  id: 'tks',
  name: 'Thought-Knot Seer',
  type_line: 'Creature — Eldrazi',
  cmc: 4,
  mana_cost: '{3}{C}',
  oracle_text: 'When this enters, target opponent reveals their hand.',
})
export const fireball = card({
  id: 'fireball',
  name: 'Fireball',
  type_line: 'Sorcery',
  cmc: 1,
  mana_cost: '{X}{R}',
  oracle_text: 'Fireball deals X damage divided as you choose.',
  color_identity: ['R'],
})
export const steelOverseer = card({
  id: 'artcreature',
  name: 'Steel Overseer',
  type_line: 'Artifact Creature — Construct',
  cmc: 2,
  mana_cost: '{2}',
  oracle_text: '{T}: Put a +1/+1 counter on each artifact creature you control.',
})
export const commander = card({
  id: 'cmdr',
  name: 'Raffine, Scheming Seer',
  type_line: 'Legendary Creature — Sphinx Demon',
  cmc: 3,
  mana_cost: '{W}{U}{B}',
  color_identity: ['W', 'U', 'B'],
})
export const wuCommander = card({
  id: 'wu',
  name: 'Brago, King Eternal',
  type_line: 'Legendary Creature — Spirit',
  cmc: 4,
  mana_cost: '{2}{W}{U}',
  color_identity: ['W', 'U'],
})

/** Build a deck object and cardsById from [card, quantity, board?, tags?] tuples. */
export function makeDeck(rows, format = 'commander') {
  const cardsById = {}
  const cards = rows.map(([c, quantity, board = 'main', tags]) => {
    cardsById[c.id] = c
    return { scryfall_id: c.id, quantity, board, ...(tags ? { tags } : {}) }
  })
  return { deck: { id: 1, format, cards }, cardsById }
}
