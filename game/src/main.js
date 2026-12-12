// main.js — boot, input (mouse + keyboard), screen flow and screenshot setups.
// Click a card, then click its target; skills that need no target play at once.
// Keys 1-5 select cards, Enter/Space ends the turn, Esc cancels, M mutes, R restarts.

import { CARD_LIBRARY, cardNeedsTarget } from "./cards.js";
import { spawnEnemy } from "./enemies.js";
import {
  createRun, enterNode, playCard, endTurn, gainRelic, addFloater,
} from "./combat.js";
import { renderGame } from "./render.js";
import { sfx, toggleMute, unlockAudio } from "./audio.js";

const stage = document.getElementById("stage");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
let state = createRun(Number(params.get("seed")) || 20261212);

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();

function draw() {
  stage.innerHTML = renderGame(state);
  status.textContent = `Clockwork Garden — ${state.screen}, HP ${state.hp}/${state.maxHp}, deck ${state.deck.length} cards.`;
}
state.onChange = draw;

function newRun(seed) {
  state = createRun(seed);
  state.onChange = draw;
  state.screen = "map";
  draw();
}

function afterAction(beforeScreen) {
  if (state.screen === "reward" && beforeScreen === "combat") {
    if (state.reward.relics.length) gainRelic(state, state.reward.relics[0]);
    sfx.coin();
  }
  if (state.screen === "end") (state.won ? sfx.win : sfx.lose)();
  draw();
}

function tryPlayCard(index) {
  const cardId = state.combat.hand[index];
  if (!cardId) return;
  unlockAudio();
  if (CARD_LIBRARY[cardId].cost > state.combat.energy) {
    state.message = "Not enough Energy for that card!";
    draw();
    return;
  }
  if (cardNeedsTarget(cardId)) {
    state.selectedCard = state.selectedCard === index ? -1 : index;
    state.message = "";
    sfx.select();
    draw();
  } else {
    const before = state.screen;
    if (playCard(state, index, -1)) sfx.playCard();
    afterAction(before);
  }
}

stage.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  const id = el.dataset.id;
  unlockAudio();
  const before = state.screen;
  switch (action) {
    case "start": {
      const input = document.getElementById("seed-input");
      newRun(Number(input && input.value) || state.seed);
      break;
    }
    case "mute": toggleMute(); draw(); break;
    case "node": enterNode(state, id); sfx.select(); draw(); break;
    case "card": tryPlayCard(Number(id)); break;
    case "enemy": {
      if (state.selectedCard >= 0) {
        if (playCard(state, state.selectedCard, Number(id))) { sfx.hit(); sfx.playCard(); }
        afterAction(before);
      }
      break;
    }
    case "endturn": endTurn(state); sfx.block(); afterAction(before); break;
    case "reward":
      state.deck.push(state.reward.cards[Number(id)]);
      state.screen = "map"; sfx.coin(); draw(); break;
    case "reward-skip": state.screen = "map"; draw(); break;
    case "rest-heal":
      state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.3));
      state.screen = "map"; sfx.heal(); draw(); break;
    case "rest-max":
      state.maxHp += 8; state.hp = Math.min(state.maxHp, state.hp + 8);
      state.screen = "map"; sfx.heal(); draw(); break;
    case "shop-card": {
      const item = state.shop.cards[Number(id)];
      if (!item.sold && state.gold >= item.price) {
        state.gold -= item.price; item.sold = true; state.deck.push(item.id); sfx.coin();
      }
      draw(); break;
    }
    case "shop-relic":
      if (state.shop.relic && !state.shop.relic.sold && state.gold >= state.shop.relic.price) {
        state.gold -= state.shop.relic.price; state.shop.relic.sold = true;
        gainRelic(state, state.shop.relic.id); sfx.coin();
      }
      draw(); break;
    case "shop-heal":
      if (!state.shop.healed && state.gold >= state.shop.healPrice) {
        state.gold -= state.shop.healPrice; state.shop.healed = true;
        state.hp = Math.min(state.maxHp, state.hp + 18); sfx.heal();
      }
      draw(); break;
    case "leave": state.screen = "map"; draw(); break;
    case "event":
      state.event.choices[Number(id)].apply(state);
      state.screen = "map"; sfx.heal(); draw(); break;
    case "restart": newRun(Math.floor(Math.random() * 900000) + 1000); break;
    case "same-seed": newRun(state.seed); break;
  }
});

addEventListener("keydown", (event) => {
  unlockAudio();
  const before = state.screen;
  if (event.key === "m" || event.key === "M") { toggleMute(); draw(); return; }
  if (event.key === "Escape") { state.selectedCard = -1; state.message = ""; draw(); return; }
  if ((event.key === "r" || event.key === "R") && state.screen === "end") {
    newRun(Math.floor(Math.random() * 900000) + 1000); return;
  }
  if (state.screen === "title" && (event.key === "Enter" || event.key === " ")) {
    newRun(state.seed); return;
  }
  if (state.screen !== "combat") return;
  const n = Number(event.key);
  if (n >= 1 && n <= state.combat.hand.length) tryPlayCard(n - 1);
  else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    endTurn(state); sfx.block(); afterAction(before);
  }
});

// ---- deterministic screenshot setups (?shot=cover|map|reward|boss) ----
function setupShot(kind) {
  state = createRun(7);
  state.onChange = draw;
  state.hp = 54; state.gold = 132;
  state.deck.push("gearToss", "ivySnare", "thornSeed", "mainspring", "pollenCloud", "rainBarrel");
  gainRelic(state, "brassKey"); gainRelic(state, "thornCrown"); gainRelic(state, "seedPouch");
  // mark early terraces visited so the mini-map shows a journey
  const path = [state.map[0][1], state.map[1][1], state.map[2][1]];
  path.forEach((n) => { n.visited = true; });
  state.currentNodeId = path[2].id;

  if (kind === "map") { state.screen = "map"; draw(); return; }
  if (kind === "reward") {
    state.reward = { gold: 47, cards: ["pendulum", "eternalBloom", "pollenCloud"], relics: [], picked: false };
    state.screen = "reward"; draw(); return;
  }
  enterNode(state, state.currentNodeId);
  const c = state.combat;
  if (kind === "boss") {
    const boss = spawnEnemy("clockTree", () => 0.5);
    boss.hp = 118; boss.block = 0; boss.poison = 5; boss.thorns = 3; boss.step = 0;
    const moth = spawnEnemy("pollenMoth", () => 0.5);
    moth.step = 0;
    c.enemies = [boss, moth];
    c.nodeType = "boss"; c.turn = 4;
    state.currentNodeId = "boss";
    state.map.flat().forEach((n) => { if (n.row < 7) n.visited = n.col === 1; });
    state.map[7][0].visited = true;
  } else {
    const weed = spawnEnemy("gearWeed", () => 0.5); weed.step = 0; weed.poison = 4;
    const beetle = spawnEnemy("brassBeetle", () => 0.5); beetle.step = 0; beetle.block = 8;
    const sprite = spawnEnemy("thornSprite", () => 0.5); sprite.step = 1; sprite.thorns = 3;
    c.enemies = [weed, beetle, sprite];
    c.turn = 3;
  }
  c.hand = ["pendulum", "ivySnare", "hedgeWall", "gearToss", "sunDrop"];
  c.drawPile = state.deck.slice(0, 9);
  c.discardPile = state.deck.slice(0, 4);
  c.energy = 3; c.block = 8; c.thorns = 3; c.strength = 1;
  state.log = ["Brass Beetle winds up behind its shell…", "You play Thorn Seed."];
  state.floaters = [{ id: "shot1", where: "enemy-0", text: "-12", cls: "dmg" }];
  state.screen = "combat";
  draw();
}

const shot = params.get("shot");
if (shot) setupShot(shot); else draw();
window.__clockworkGarden = { get state() { return state; }, newRun, enterNode, playCard, endTurn };
