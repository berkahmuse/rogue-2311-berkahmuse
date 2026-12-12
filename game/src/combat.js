// combat.js — run state and turn-based combat rules.
// Energy, draw/discard piles, Block, Poison, Thorns, Strength; enemies act
// on their telegraphed intent after you end the turn. Pure logic + floaters,
// rendering lives in render.js.

import { CARD_LIBRARY, STARTER_DECK, RELIC_LIBRARY, rewardPool } from "./cards.js";
import { encounterFor, spawnEnemy, currentIntent } from "./enemies.js";
import { generateTerraceMap, findNode } from "./map.js";

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createRun(seed) {
  const rng = seededRng(seed);
  return {
    seed, rng,
    screen: "title",           // title | map | combat | reward | rest | shop | event | end
    hp: 72, maxHp: 72, gold: 45,
    deck: [...STARTER_DECK],
    relics: [],
    map: generateTerraceMap(rng),
    currentNodeId: null,
    combat: null,
    reward: null, shop: null, event: null,
    selectedCard: -1,
    floaters: [], log: [],
    won: false, kills: 0, turn: 0,
    message: "",
  };
}

function shuffle(state, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(state.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function addFloater(state, where, text, cls = "") {
  const id = Math.random().toString(36).slice(2);
  state.floaters.push({ id, where, text, cls });
  setTimeout(() => {
    state.floaters = state.floaters.filter((f) => f.id !== id);
    if (state.onChange) state.onChange();
  }, 1150);
}

export function enterNode(state, nodeId) {
  const node = findNode(state.map, nodeId);
  if (!node) return;
  node.visited = true;
  state.currentNodeId = nodeId;
  state.selectedCard = -1;
  if (node.type === "combat" || node.type === "elite" || node.type === "boss") {
    startCombat(state, node);
  } else if (node.type === "rest") {
    state.screen = "rest";
  } else if (node.type === "shop") {
    state.shop = makeShop(state);
    state.screen = "shop";
  } else if (node.type === "event") {
    state.event = makeEvent(state);
    state.screen = "event";
  }
}

export function startCombat(state, node) {
  const ids = encounterFor(node.type, node.row, state.rng);
  const enemies = ids.map((id) => spawnEnemy(id, state.rng));
  if (state.relics.includes("moonMoth")) enemies.forEach((e) => { e.poison += 3; });
  state.combat = {
    nodeType: node.type, row: node.row, enemies,
    drawPile: shuffle(state, [...state.deck]),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, block: state.relics.includes("brassKey") ? 6 : 0,
    thorns: state.relics.includes("thornCrown") ? 2 : 0,
    strength: 0, bonusEnergyPerTurn: 0, turn: 1, over: false,
  };
  if (state.relics.includes("cogCharm")) state.combat.energy += 1;
  drawCards(state, 5 + (state.relics.includes("seedPouch") ? 1 : 0));
  state.screen = "combat";
  state.log = [`${enemies.map((e) => e.name).join(" + ")} rustle into the terrace!`];
}

export function drawCards(state, n) {
  const c = state.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discardPile.length) return;
      c.drawPile = shuffle(state, c.discardPile);
      c.discardPile = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function damageEnemy(state, enemy, amount) {
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.shake = Date.now();
  addFloater(state, `enemy-${state.combat.enemies.indexOf(enemy)}`,
    blocked && !dealt ? `🛡 blocked` : `-${dealt}`, dealt ? "dmg" : "blk");
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    state.kills++;
    addFloater(state, `enemy-${state.combat.enemies.indexOf(enemy)}`, "✂ pruned!", "kill");
  }
  return dealt;
}

function damagePlayer(state, amount, sourceEnemy) {
  const c = state.combat;
  const blocked = Math.min(c.block, amount);
  c.block -= blocked;
  const dealt = amount - blocked;
  state.hp -= dealt;
  addFloater(state, "player", dealt ? `-${dealt} HP` : "🛡 blocked", dealt ? "hurt" : "blk");
  if (c.thorns > 0 && sourceEnemy && !sourceEnemy.dead) {
    addFloater(state, `enemy-${c.enemies.indexOf(sourceEnemy)}`, `✦ -${c.thorns}`, "thorn");
    damageEnemy(state, sourceEnemy, c.thorns);
  }
  if (state.hp <= 0) { state.hp = 0; finishRun(state, false); }
}

export function playCard(state, handIndex, targetIndex) {
  const c = state.combat;
  if (!c || c.over) return false;
  const cardId = c.hand[handIndex];
  if (!cardId) return false;
  const card = CARD_LIBRARY[cardId];
  if (card.cost > c.energy) { state.message = "Not enough Energy!"; return false; }
  const fx = card.fx;
  const targets = fx.aoe
    ? c.enemies.filter((e) => !e.dead)
    : (fx.dmg || fx.poison)
      ? [c.enemies[targetIndex]].filter((e) => e && !e.dead)
      : [];
  if ((fx.dmg || fx.poison) && !targets.length) return false;

  c.energy -= card.cost;
  c.hand.splice(handIndex, 1);
  state.selectedCard = -1;
  state.message = "";

  for (const enemy of targets) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits && fx.dmg; h++) {
      damageEnemy(state, enemy, fx.dmg + c.strength);
      if (enemy.thorns > 0 && !enemy.dead) damagePlayer(state, enemy.thorns, null);
    }
    if (fx.poison && !enemy.dead) {
      enemy.poison += fx.poison;
      addFloater(state, `enemy-${c.enemies.indexOf(enemy)}`, `☠ +${fx.poison}`, "poison");
    }
  }
  if (fx.block) { c.block += fx.block; addFloater(state, "player", `🛡 +${fx.block}`, "blk"); }
  if (fx.thorns) { c.thorns += fx.thorns; addFloater(state, "player", `✦ thorns ${c.thorns}`, "thorn"); }
  if (fx.strength) { c.strength += fx.strength; addFloater(state, "player", `⬆ str ${c.strength}`, "buff"); }
  if (fx.energy) { c.energy += fx.energy; addFloater(state, "energy", `+${fx.energy} ⚡`, "buff"); }
  if (fx.energyPerTurn) c.bonusEnergyPerTurn += fx.energyPerTurn;
  if (fx.heal) {
    state.hp = Math.min(state.maxHp, state.hp + fx.heal);
    addFloater(state, "player", `✚ +${fx.heal}`, "heal");
  }
  if (fx.draw) drawCards(state, fx.draw);
  (fx.exhaust ? c.exhaustPile : c.discardPile).push(cardId);
  state.log.unshift(`You play ${card.name}.`);
  checkCombatEnd(state);
  return true;
}

export function endTurn(state) {
  const c = state.combat;
  if (!c || c.over) return;
  c.discardPile.push(...c.hand);
  c.hand = [];
  state.selectedCard = -1;

  for (const enemy of c.enemies) {
    if (enemy.dead) continue;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      addFloater(state, `enemy-${c.enemies.indexOf(enemy)}`, `☠ -${enemy.poison}`, "poison");
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) { enemy.dead = true; state.kills++; continue; }
    }
    enemy.block = 0;
    const intent = currentIntent(enemy);
    enemy.step++;
    if (intent.kind === "attack") {
      state.log.unshift(`${enemy.name} attacks for ${intent.n}!`);
      damagePlayer(state, intent.n, enemy);
      if (state.screen === "end") return;
    } else if (intent.kind === "block") {
      enemy.block += intent.n;
      addFloater(state, `enemy-${c.enemies.indexOf(enemy)}`, `🛡 +${intent.n}`, "blk");
    } else if (intent.kind === "thorns") {
      enemy.thorns += intent.n;
      addFloater(state, `enemy-${c.enemies.indexOf(enemy)}`, `✦ thorns ${enemy.thorns}`, "thorn");
    } else if (intent.kind === "strength") {
      enemy.strength += intent.n;
      addFloater(state, `enemy-${c.enemies.indexOf(enemy)}`, `⬆ +${intent.n} str`, "buff");
    } else if (intent.kind === "heal") {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.n);
      addFloater(state, `enemy-${c.enemies.indexOf(enemy)}`, `✚ +${intent.n}`, "heal");
    }
  }
  if (checkCombatEnd(state)) return;

  c.turn++;
  state.turn++;
  c.block = 0;
  c.energy = c.maxEnergy + c.bonusEnergyPerTurn;
  drawCards(state, 5 + (state.relics.includes("seedPouch") ? 1 : 0));
}

function checkCombatEnd(state) {
  const c = state.combat;
  if (!c || c.over) return false;
  if (c.enemies.every((e) => e.dead)) {
    c.over = true;
    if (c.nodeType === "boss") { finishRun(state, true); return true; }
    let gold = 18 + Math.floor(state.rng() * 14) + c.row * 3;
    if (c.nodeType === "elite") gold += 35;
    if (state.relics.includes("gildedTrowel")) gold = Math.round(gold * 1.4);
    state.gold += gold;
    if (state.relics.includes("wateringTin")) {
      state.hp = Math.min(state.maxHp, state.hp + 4);
    }
    const relicChoices = c.nodeType === "elite" ? [randomRelic(state)].filter(Boolean) : [];
    state.reward = { gold, cards: rewardPool(state.rng, 3), relics: relicChoices, picked: false };
    state.screen = "reward";
    return true;
  }
  return false;
}

export function randomRelic(state) {
  const left = Object.keys(RELIC_LIBRARY).filter((id) => !state.relics.includes(id));
  return left.length ? left[Math.floor(state.rng() * left.length)] : null;
}

export function gainRelic(state, relicId) {
  if (!relicId || state.relics.includes(relicId)) return;
  state.relics.push(relicId);
  if (relicId === "sunDial") { state.maxHp += 12; state.hp = Math.min(state.maxHp, state.hp + 12); }
}

function makeShop(state) {
  return {
    cards: rewardPool(state.rng, 3).map((id) => ({
      id, price: 45 + Math.floor(state.rng() * 40), sold: false,
    })),
    relic: (() => { const id = randomRelic(state); return id ? { id, price: 140, sold: false } : null; })(),
    healPrice: 35, healed: false,
  };
}

function makeEvent(state) {
  const events = [
    {
      title: "The Singing Fountain",
      text: "A brass fountain hums an old waltz. Its water sparkles like bottled morning.",
      choices: [
        { label: "Drink deeply — heal 14 HP", apply: (s) => { s.hp = Math.min(s.maxHp, s.hp + 14); } },
        { label: "Fish for coins — gain 55 gold, lose 6 HP", apply: (s) => { s.gold += 55; s.hp = Math.max(1, s.hp - 6); } },
      ],
    },
    {
      title: "A Travelling Tinker",
      text: "“Fine gears, fine seeds! Trade me a memory, gardener.”",
      choices: [
        { label: "Trade — remove a random starter card", apply: (s) => {
            const i = s.deck.findIndex((id) => id === "prune" || id === "barkShield");
            if (i >= 0) s.deck.splice(i, 1);
          } },
        { label: "Buy a mystery seed — 40 gold, gain a random card", apply: (s) => {
            if (s.gold >= 40) { s.gold -= 40; s.deck.push(rewardPool(s.rng, 1)[0]); }
          } },
        { label: "Walk on — heal 6 HP", apply: (s) => { s.hp = Math.min(s.maxHp, s.hp + 6); } },
      ],
    },
    {
      title: "The Overgrown Sundial",
      text: "Vines choke a sundial. Beneath them, something glints in the moss.",
      choices: [
        { label: "Clear the vines — gain a relic, lose 8 HP", apply: (s) => {
            gainRelic(s, randomRelic(s)); s.hp = Math.max(1, s.hp - 8);
          } },
        { label: "Rest in its shade — heal 10 HP", apply: (s) => { s.hp = Math.min(s.maxHp, s.hp + 10); } },
      ],
    },
  ];
  return events[Math.floor(state.rng() * events.length)];
}

export function finishRun(state, won) {
  state.won = won;
  state.screen = "end";
}
