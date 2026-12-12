// enemies.js — clockwork weeds and brass insects of the greenhouse terraces.
// Each enemy cycles a fixed intent pattern so the player can plan around it:
// attack (⚔ N), defend (🛡 N), grow thorns (✦), wind up strength (⬆) or heal (✚).

export const ENEMY_LIBRARY = {
  gearWeed: {
    name: "Gear Weed", hp: 30, art: "weed", tint: "#7fae4c",
    pattern: [{ kind: "attack", n: 7 }, { kind: "attack", n: 7 }, { kind: "thorns", n: 2 }],
  },
  brassBeetle: {
    name: "Brass Beetle", hp: 36, art: "beetle", tint: "#c9973f",
    pattern: [{ kind: "block", n: 8 }, { kind: "attack", n: 9 }, { kind: "attack", n: 6 }],
  },
  clockSnail: {
    name: "Clock Snail", hp: 44, art: "snail", tint: "#b08968",
    pattern: [{ kind: "block", n: 12 }, { kind: "attack", n: 11 }, { kind: "strength", n: 2 }],
  },
  thornSprite: {
    name: "Thorn Sprite", hp: 26, art: "sprite", tint: "#5d9c59",
    pattern: [{ kind: "attack", n: 5 }, { kind: "thorns", n: 3 }, { kind: "attack", n: 8 }],
  },
  pollenMoth: {
    name: "Pollen Moth", hp: 28, art: "moth", tint: "#d9b45b",
    pattern: [{ kind: "attack", n: 6 }, { kind: "attack", n: 6 }, { kind: "heal", n: 6 }],
  },
  canGolem: {
    name: "Watering-Can Golem", hp: 58, art: "golem", tint: "#8a9a5b",
    pattern: [{ kind: "attack", n: 12 }, { kind: "block", n: 10 }, { kind: "attack", n: 15 }],
  },
  vineSerpent: {
    name: "Vine Serpent", hp: 48, art: "serpent", tint: "#4e7a3a",
    pattern: [{ kind: "attack", n: 8 }, { kind: "attack", n: 8 }, { kind: "strength", n: 3 }],
  },
  // Elite: bigger, hits harder, drops a relic.
  rustKnight: {
    name: "Rust Knight", hp: 78, art: "knight", tint: "#a65a3a", elite: true,
    pattern: [{ kind: "attack", n: 14 }, { kind: "block", n: 14 }, { kind: "attack", n: 10 }, { kind: "strength", n: 2 }],
  },
  // Boss at the top terrace.
  clockTree: {
    name: "The Great Clock Tree", hp: 150, art: "tree", tint: "#6b8f3e", boss: true,
    pattern: [
      { kind: "attack", n: 16 }, { kind: "thorns", n: 3 }, { kind: "attack", n: 12 },
      { kind: "block", n: 18 }, { kind: "strength", n: 2 }, { kind: "attack", n: 20 },
    ],
  },
};

export const INTENT_LABEL = {
  attack: (n) => `⚔ ${n}`,
  block: (n) => `🛡 ${n}`,
  thorns: (n) => `✦ thorns ${n}`,
  strength: (n) => `⬆ +${n} str`,
  heal: (n) => `✚ heal ${n}`,
};

export function encounterFor(nodeType, row, rng) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (nodeType === "boss") return ["clockTree"];
  if (nodeType === "elite") return ["rustKnight", pick(["thornSprite", "pollenMoth"])];
  const early = ["gearWeed", "thornSprite", "pollenMoth", "brassBeetle"];
  const late = ["brassBeetle", "clockSnail", "canGolem", "vineSerpent", "gearWeed"];
  const pool = row <= 2 ? early : late;
  const count = row === 0 ? 2 : 2 + (rng() < 0.55 ? 1 : 0);
  return Array.from({ length: count }, () => pick(pool));
}

export function spawnEnemy(id, rng) {
  const base = ENEMY_LIBRARY[id];
  const hp = base.hp + Math.floor(rng() * 7) - 3;
  return {
    id, name: base.name, art: base.art, tint: base.tint,
    hp, maxHp: hp, block: 0, poison: 0, thorns: 0, strength: 0,
    pattern: base.pattern, step: Math.floor(rng() * base.pattern.length),
    elite: Boolean(base.elite), boss: Boolean(base.boss), shake: 0,
  };
}

export function currentIntent(enemy) {
  const move = enemy.pattern[enemy.step % enemy.pattern.length];
  const n = move.kind === "attack" ? move.n + enemy.strength : move.n;
  return { kind: move.kind, n, label: INTENT_LABEL[move.kind](n) };
}
