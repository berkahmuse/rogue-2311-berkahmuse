// cards.js — every card the gardener can plant, plus relics (passive artefacts).
// A card is data: cost, type, rarity and an effect bag combat.js interprets.
// Synergies on purpose: Poison ticks while you Block, Thorns punishes attackers,
// Draw + Energy cards chain into heavy Gear attacks, Strength scales multi-hits.

export const CARD_LIBRARY = {
  // ---- starter deck ----
  prune:      { name: "Prune",          cost: 1, type: "Attack", rarity: "starter", icon: "✂", art: "shears",
                text: "Deal 6 damage.", fx: { dmg: 6 } },
  barkShield: { name: "Bark Shield",    cost: 1, type: "Skill",  rarity: "starter", icon: "🛡", art: "bark",
                text: "Gain 5 Block.", fx: { block: 5 } },
  sunDrop:    { name: "Sun Drop",       cost: 0, type: "Skill",  rarity: "starter", icon: "☀", art: "sun",
                text: "Gain 1 Energy.", fx: { energy: 1 } },
  // ---- common rewards ----
  gearToss:   { name: "Gear Toss",      cost: 1, type: "Attack", rarity: "common", icon: "⚙", art: "gear",
                text: "Deal 4 damage twice.", fx: { dmg: 4, hits: 2 } },
  thornSeed:  { name: "Thorn Seed",     cost: 1, type: "Skill",  rarity: "common", icon: "✦", art: "thorn",
                text: "Gain 3 Thorns. Attackers take 3.", fx: { thorns: 3 } },
  ivySnare:   { name: "Ivy Snare",      cost: 1, type: "Skill",  rarity: "common", icon: "❀", art: "ivy",
                text: "Apply 4 Poison. Poison ticks each turn.", fx: { poison: 4 } },
  rainBarrel: { name: "Rain Barrel",    cost: 1, type: "Skill",  rarity: "common", icon: "☂", art: "rain",
                text: "Gain 7 Block. Draw 1 card.", fx: { block: 7, draw: 1 } },
  compost:    { name: "Compost Heap",   cost: 0, type: "Skill",  rarity: "common", icon: "♻", art: "compost",
                text: "Draw 2 cards. Exhaust.", fx: { draw: 2, exhaust: true } },
  brassBeetle:{ name: "Brass Beetle",   cost: 1, type: "Attack", rarity: "common", icon: "🪲", art: "beetle",
                text: "Deal 5 damage. Apply 2 Poison.", fx: { dmg: 5, poison: 2 } },
  wateringCan:{ name: "Watering Can",   cost: 1, type: "Skill",  rarity: "common", icon: "💧", art: "can",
                text: "Heal 4 HP. Gain 4 Block.", fx: { heal: 4, block: 4 } },
  // ---- uncommon ----
  mainspring: { name: "Mainspring",     cost: 1, type: "Power",  rarity: "uncommon", icon: "🌀", art: "spring",
                text: "Gain 2 Strength. Attacks hit harder.", fx: { strength: 2, exhaust: true } },
  hedgeWall:  { name: "Hedge Wall",     cost: 2, type: "Skill",  rarity: "uncommon", icon: "🌿", art: "hedge",
                text: "Gain 14 Block and 2 Thorns.", fx: { block: 14, thorns: 2 } },
  pollenCloud:{ name: "Pollen Cloud",   cost: 1, type: "Attack", rarity: "uncommon", icon: "🌼", art: "pollen",
                text: "ALL enemies take 5 and 3 Poison.", fx: { dmg: 5, poison: 3, aoe: true } },
  overwind:   { name: "Overwind",       cost: 0, type: "Skill",  rarity: "uncommon", icon: "⏱", art: "clock",
                text: "Gain 2 Energy. Draw 1. Exhaust.", fx: { energy: 2, draw: 1, exhaust: true } },
  venomVine:  { name: "Venom Vine",     cost: 2, type: "Attack", rarity: "uncommon", icon: "🐍", art: "vine",
                text: "Deal 8 damage. Apply 6 Poison.", fx: { dmg: 8, poison: 6 } },
  seedVault:  { name: "Seed Vault",     cost: 1, type: "Skill",  rarity: "uncommon", icon: "🌰", art: "seed",
                text: "Draw 3 cards.", fx: { draw: 3 } },
  // ---- rare ----
  grandHarvest:{ name: "Grand Harvest", cost: 2, type: "Attack", rarity: "rare", icon: "🌻", art: "harvest",
                text: "Deal 7 damage to ALL. Heal 3.", fx: { dmg: 7, aoe: true, heal: 3 } },
  pendulum:   { name: "Pendulum Blade", cost: 2, type: "Attack", rarity: "rare", icon: "⚔", art: "blade",
                text: "Deal 9 damage twice.", fx: { dmg: 9, hits: 2 } },
  eternalBloom:{ name: "Eternal Bloom", cost: 2, type: "Power",  rarity: "rare", icon: "🌸", art: "bloom",
                text: "Gain 4 Thorns, 1 Strength, heal 6.", fx: { thorns: 4, strength: 1, heal: 6, exhaust: true } },
  solarArray: { name: "Solar Array",    cost: 1, type: "Power",  rarity: "rare", icon: "🔆", art: "solar",
                text: "+1 Energy every turn. Exhaust.", fx: { energyPerTurn: 1, exhaust: true } },
  meteorSeed: { name: "Meteor Seed",    cost: 3, type: "Attack", rarity: "rare", icon: "☄", art: "meteor",
                text: "Deal 24 damage. Exhaust.", fx: { dmg: 24, exhaust: true } },
};

export const STARTER_DECK = [
  "prune", "prune", "prune", "prune", "prune",
  "barkShield", "barkShield", "barkShield", "barkShield",
  "sunDrop",
];

export const RELIC_LIBRARY = {
  brassKey:    { name: "Brass Key",     icon: "🗝", text: "Start each combat with 6 Block." },
  wateringTin: { name: "Watering Tin",  icon: "🫖", text: "Heal 4 HP after every combat." },
  cogCharm:    { name: "Cog Charm",     icon: "⚙", text: "+1 Energy on your first turn." },
  thornCrown:  { name: "Thorn Crown",   icon: "👑", text: "Start each combat with 2 Thorns." },
  seedPouch:   { name: "Seed Pouch",    icon: "👝", text: "Draw 1 extra card each turn." },
  sunDial:     { name: "Sun Dial",      icon: "🧭", text: "+12 Max HP. Heal 12 now." },
  gildedTrowel:{ name: "Gilded Trowel", icon: "🥄", text: "Gain 40% more gold." },
  moonMoth:    { name: "Moon Moth",     icon: "🦋", text: "Enemies start with 3 Poison." },
};

export function cardNeedsTarget(cardId) {
  const fx = CARD_LIBRARY[cardId].fx;
  return Boolean((fx.dmg || fx.poison) && !fx.aoe);
}

export function rewardPool(rng, count = 3) {
  const ids = Object.keys(CARD_LIBRARY).filter((id) => CARD_LIBRARY[id].rarity !== "starter");
  const picked = [];
  while (picked.length < count && ids.length) {
    const roll = rng();
    const want = roll < 0.55 ? "common" : roll < 0.88 ? "uncommon" : "rare";
    const tier = ids.filter((id) => CARD_LIBRARY[id].rarity === want);
    const from = tier.length ? tier : ids;
    const id = from[Math.floor(rng() * from.length)];
    picked.push(id);
    ids.splice(ids.indexOf(id), 1);
  }
  return picked;
}
