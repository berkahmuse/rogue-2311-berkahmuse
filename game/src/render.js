// render.js — draws every screen as DOM: title, terrace map, combat arena
// (hand fan, energy orb, deck/discard piles, enemy intents, mini-map strip),
// card rewards, rest/shop/event panels and the run's end. Art is inline SVG.

import { CARD_LIBRARY, RELIC_LIBRARY, cardNeedsTarget } from "./cards.js";
import { currentIntent } from "./enemies.js";
import { NODE_META, availableNodes } from "./map.js";
import { isMuted } from "./audio.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- SVG art: brass gears, weeds, insects, the gardener ----------
function gear(cx, cy, r, fill = "#c9973f") {
  let teeth = "";
  for (let i = 0; i < 8; i++) {
    teeth += `<rect x="${cx - r * 0.16}" y="${cy - r * 1.22}" width="${r * 0.32}" height="${r * 0.42}" rx="3" fill="${fill}" transform="rotate(${i * 45} ${cx} ${cy})"/>`;
  }
  return `${teeth}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="#5d3c0d"/><circle cx="${cx}" cy="${cy}" r="${r * 0.2}" fill="#f3e9cf"/>`;
}
function leaf(x, y, s, rot, fill = "#5d9c59") {
  return `<path d="M0 0 Q ${s} ${-s * 0.7} ${s * 1.7} 0 Q ${s} ${s * 0.7} 0 0" fill="${fill}" transform="translate(${x} ${y}) rotate(${rot})"/>`;
}
const eyes = (x1, x2, y, r = 7) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="#fff8e2"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#fff8e2"/>` +
  `<circle cx="${x1}" cy="${y + 1}" r="${r * 0.45}" fill="#241a08"/><circle cx="${x2}" cy="${y + 1}" r="${r * 0.45}" fill="#241a08"/>`;

export function enemyArt(art, tint) {
  const open = `<svg width="210" height="230" viewBox="0 0 210 230">`;
  const close = `</svg>`;
  switch (art) {
    case "weed": return open +
      `<path d="M105 225 Q95 150 105 95" stroke="#46663f" stroke-width="13" fill="none"/>` +
      leaf(102, 170, 34, -160) + leaf(108, 140, 30, -15) + leaf(100, 200, 28, 175, "#7fae4c") +
      gear(105, 72, 44) + eyes(90, 120, 66) +
      `<path d="M88 92 Q105 80 122 92" stroke="#241a08" stroke-width="5" fill="none"/>` + close;
    case "beetle": return open +
      `<path d="M45 200 L20 225 M70 210 L55 230 M140 210 L155 230 M165 200 L190 225" stroke="#5d3c0d" stroke-width="9"/>` +
      `<ellipse cx="105" cy="140" rx="72" ry="78" fill="${tint}"/>` +
      `<path d="M105 66 L105 214" stroke="#7a4d0d" stroke-width="6"/>` +
      gear(70, 120, 20, "#e8c877") + gear(140, 165, 16, "#e8c877") +
      `<path d="M78 62 Q55 25 35 30 M132 62 Q155 25 175 30" stroke="#5d3c0d" stroke-width="7" fill="none"/>` +
      eyes(84, 126, 92, 9) + close;
    case "snail": return open +
      `<path d="M25 222 Q30 175 95 172 L165 172 Q195 172 192 205 Q190 224 160 224 Z" fill="#a8bf7a"/>` +
      gear(88, 108, 66, tint) + gear(88, 108, 30, "#e8c877") +
      `<path d="M168 172 Q175 120 160 92 M186 172 Q198 125 188 98" stroke="#a8bf7a" stroke-width="9" fill="none"/>` +
      eyes(158, 190, 88, 8) + close;
    case "sprite": return open +
      `<ellipse cx="52" cy="95" rx="42" ry="18" fill="rgba(255,248,226,.75)" transform="rotate(-28 52 95)"/>` +
      `<ellipse cx="158" cy="95" rx="42" ry="18" fill="rgba(255,248,226,.75)" transform="rotate(28 158 95)"/>` +
      `<path d="M105 60 Q140 120 122 190 Q105 225 88 190 Q70 120 105 60" fill="${tint}"/>` +
      `<path d="M78 130 L48 118 M132 130 L162 118 M84 168 L56 168 M126 168 L154 168" stroke="#2c4a30" stroke-width="7"/>` +
      gear(105, 52, 22) + eyes(92, 118, 108, 8) + close;
    case "moth": return open +
      `<ellipse cx="52" cy="115" rx="52" ry="72" fill="#e8d29a" transform="rotate(24 52 115)"/>` +
      `<ellipse cx="158" cy="115" rx="52" ry="72" fill="#e8d29a" transform="rotate(-24 158 115)"/>` +
      `<circle cx="48" cy="100" r="15" fill="#b8860b"/><circle cx="162" cy="100" r="15" fill="#b8860b"/>` +
      `<ellipse cx="105" cy="135" rx="27" ry="72" fill="${tint}"/>` + gear(105, 128, 17, "#8a5a16") +
      `<path d="M92 66 Q70 30 48 34 M118 66 Q140 30 162 34" stroke="#5d3c0d" stroke-width="6" fill="none"/>` +
      eyes(94, 116, 78, 7) + close;
    case "golem": return open +
      `<path d="M62 225 L70 150 L140 150 L148 225 Z" fill="#6f7f5e"/>` +
      `<rect x="52" y="62" width="106" height="96" rx="20" fill="${tint}"/>` +
      `<path d="M158 92 L202 58 L210 74 L166 122 Z" fill="#8a9a5b"/>` +
      `<path d="M52 100 Q18 130 30 168" stroke="#6f7f5e" stroke-width="17" fill="none"/>` +
      gear(105, 112, 27) + eyes(84, 126, 84, 8) +
      `<path d="M70 62 Q105 30 140 62" stroke="#46663f" stroke-width="10" fill="none"/>` + leaf(96, 40, 24, -30) + close;
    case "serpent": return open +
      `<path d="M40 222 Q170 222 168 178 Q166 138 78 140 Q8 142 30 100 Q48 66 118 74" stroke="${tint}" stroke-width="34" fill="none" stroke-linecap="round"/>` +
      leaf(60, 205, 26, -150) + leaf(150, 150, 26, -20) + leaf(55, 120, 24, 160, "#7fae4c") +
      `<circle cx="140" cy="72" r="30" fill="#5d9c59"/>` + gear(140, 44, 15) + eyes(130, 152, 68, 7) +
      `<path d="M166 80 L192 88 M192 88 L182 78 M192 88 L184 98" stroke="#c0392b" stroke-width="5"/>` + close;
    case "knight": return open +
      `<path d="M58 228 L66 140 L144 140 L152 228 Z" fill="#7a4a34"/>` +
      `<path d="M62 142 L60 78 Q105 44 150 78 L148 142 Z" fill="${tint}"/>` +
      `<rect x="72" y="96" width="66" height="12" rx="6" fill="#241a08"/>` +
      eyes(90, 120, 102, 5) + gear(105, 58, 24, "#8a5a16") +
      `<path d="M152 110 L196 40 L208 48 L168 128 Z" fill="#d9d9d9"/>` +
      `<path d="M30 120 L62 108 L62 190 Q46 205 30 190 Z" fill="#8a5a16"/>` + leaf(88, 150, 22, -140, "#7fae4c") + close;
    case "tree": return `<svg width="300" height="300" viewBox="0 0 210 230">` +
      `<path d="M88 228 Q96 150 84 104 L126 104 Q114 150 122 228 Z" fill="#5d4126"/>` +
      `<path d="M92 150 Q40 130 26 92 M118 145 Q170 125 184 86" stroke="#5d4126" stroke-width="17" fill="none" stroke-linecap="round"/>` +
      `<circle cx="105" cy="66" r="58" fill="#46663f"/><circle cx="58" cy="88" r="36" fill="#5d9c59"/>` +
      `<circle cx="152" cy="88" r="36" fill="#5d9c59"/><circle cx="105" cy="44" r="38" fill="#7fae4c"/>` +
      gear(105, 72, 34, "#e8c877") + eyes(76, 134, 58, 8) +
      `<path d="M84 118 Q105 106 126 118" stroke="#241a08" stroke-width="6" fill="none"/>` +
      leaf(40, 60, 24, -150) + leaf(150, 46, 24, -25) + `</svg>`;
    default: return open + gear(105, 110, 60, tint) + eyes(88, 122, 104) + close;
  }
}

export function gardenerArt() {
  return `<svg width="210" height="240" viewBox="0 0 210 240">
    <path d="M62 232 L74 138 L136 138 L148 232 Z" fill="#46663f"/>
    <path d="M74 138 L60 232 L92 232 L96 150 Z" fill="#5d9c59"/>
    <rect x="70" y="158" width="70" height="14" fill="#8a5a16"/>
    ${gear(105, 165, 13, "#e8c877")}
    <circle cx="105" cy="96" r="37" fill="#f0c8a0"/>
    <path d="M40 84 Q105 30 170 84 Q105 66 40 84" fill="#d9a83f"/>
    <path d="M72 76 Q78 34 105 32 Q132 34 138 76 Q105 62 72 76" fill="#c9973f"/>
    ${leaf(128, 44, 22, -35)}
    ${eyes(91, 119, 96, 6)}
    <path d="M92 116 Q105 124 118 116" stroke="#8a4a2a" stroke-width="4" fill="none"/>
    <path d="M136 150 Q176 128 184 92" stroke="#f0c8a0" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M184 92 L196 58 M196 58 L182 66 M196 58 L204 72" stroke="#d9d9d9" stroke-width="6"/>
    <path d="M74 150 Q44 168 40 198" stroke="#f0c8a0" stroke-width="15" fill="none" stroke-linecap="round"/>
    ${gear(40, 206, 15)}
  </svg>`;
}

// ---------- shared chrome ----------
function topBar(state) {
  const relics = state.relics.map((id) =>
    `<span title="${esc(RELIC_LIBRARY[id].name)}: ${esc(RELIC_LIBRARY[id].text)}">${RELIC_LIBRARY[id].icon}</span>`).join("");
  return `<div class="topbar">
    <span class="brand">❀ Clockwork Garden</span>
    <span class="stat">❤ <b>${state.hp}/${state.maxHp}</b></span>
    <span class="stat">🪙 <b>${state.gold}</b> gold</span>
    <span class="stat">🂠 Deck <b>${state.deck.length}</b> cards</span>
    <span class="relic-row">${relics}</span>
    <span class="spacer"></span>
    <span class="stat">seed ${state.seed}</span>
    <button class="mute-btn" data-action="mute">${isMuted() ? "🔇 sound off" : "🔊 sound on"}</button>
  </div>`;
}

function miniMapStrip(state) {
  const cols = state.map.map((row) => {
    const nodes = row.map((n) => {
      const cls = n.id === state.currentNodeId ? "current" : n.visited ? "visited" : "";
      const boss = n.type === "boss" ? " boss" : "";
      return `<div class="mm-node ${cls}${boss}" title="${NODE_META[n.type].label}">${NODE_META[n.type].icon}</div>`;
    }).join("");
    return `<div class="mm-col">${nodes}</div>`;
  }).join('<div class="mm-arrow">→</div>');
  return `<div class="minimap"><span class="mm-label">Terrace map<br>to the boss</span>${cols}</div>`;
}

export function cardHtml(cardId, extra = "", keyHint = "") {
  const c = CARD_LIBRARY[cardId];
  return `<div class="card ${c.type} ${c.rarity} ${extra}" ${keyHint ? `data-key="${keyHint}"` : ""}>
    <div class="cost">${c.cost}</div>
    <div class="cname">${esc(c.name)}</div>
    <div class="cart">${c.icon}</div>
    <div class="ctype">${c.type} · ${c.rarity}</div>
    <div class="ctext">${esc(c.text)}</div>
    ${keyHint ? `<div class="key">[${keyHint}]</div>` : ""}
  </div>`;
}

function floatersHtml(state) {
  return state.floaters.map((f) => {
    const pos = {
      player: "left:170px;top:300px", energy: "left:70px;top:470px",
    }[f.where] || (() => {
      const i = Number(String(f.where).split("-")[1] || 0);
      const total = state.combat ? state.combat.enemies.length : 3;
      const x = (total === 1 ? 800 : total === 2 ? 590 + i * 330 : 500 + i * 265) + 98;
      return `left:${x}px;top:238px`;
    })();
    return `<div class="floater ${f.cls}" style="${pos}">${esc(f.text)}</div>`;
  }).join("");
}

// ---------- screens ----------
function titleScreen(state) {
  return `${topBar(state)}<div class="panel">
    <div style="font-size:44px">⚙ ❀ ⚙</div>
    <h1>Clockwork Garden</h1>
    <p class="sub">A <b>roguelike deckbuilder</b> in a mechanical greenhouse. Prune gear-weeds and
    brass beetles with seed, gear and sunlight cards, climb the terraces room by room,
    and fell <b>The Great Clock Tree</b> before it winds you down.</p>
    <button class="big-btn" data-action="start">🌱 Start the Run</button>
    <div class="howto">
      <div><b>🂠 Build your deck</b>Win fights, draft 1 of 3 cards, find relics. Poison, Thorns, Block and Energy combos carry the climb.</div>
      <div><b>⚔ Read the intent</b>Every enemy telegraphs its next move — ⚔ attack, 🛡 defend, ✦ grow thorns. Plan your Energy around it.</div>
      <div><b>🌳 Climb the map</b>Choose your path across the terraces: elites, tea rests, seed shops and mysteries — the boss waits on top.</div>
    </div>
    <div class="seed-row">Run seed <input id="seed-input" value="${state.seed}" maxlength="9">
    · keys 1–5 play cards · Enter ends turn · M mutes</div>
  </div>`;
}

function mapScreen(state) {
  const avail = new Set(availableNodes(state.map, state.currentNodeId).map((n) => n.id));
  const W = 1100, H = 680;
  const pos = (n) => ({
    x: n.type === "boss" ? W / 2 : 190 + n.col * (W - 380) / 2,
    y: H - 52 - n.row * (H - 124) / 7,
  });
  let edges = "";
  for (const row of state.map) for (const n of row) for (const nextId of n.next) {
    const target = state.map.flat().find((m) => m.id === nextId);
    if (!target) continue;
    const a = pos(n), b = pos(target);
    const live = avail.has(nextId) && (n.id === state.currentNodeId || !state.currentNodeId);
    edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${live ? "#ffd76a" : "rgba(243,233,207,.45)"}" stroke-width="${live ? 5 : 3}" stroke-dasharray="2 9" stroke-linecap="round"/>`;
  }
  const nodes = state.map.flat().map((n) => {
    const p = pos(n);
    const cls = [n.type === "boss" ? "boss" : "", avail.has(n.id) ? "available" : "",
      n.visited ? "visited" : ""].join(" ");
    return `<button class="map-node ${cls}" style="left:${p.x}px;top:${p.y}px"
      ${avail.has(n.id) ? `data-action="node" data-id="${n.id}"` : "disabled"}>
      <span class="icon">${NODE_META[n.type].icon}</span>${NODE_META[n.type].label}</button>`;
  }).join("");
  return `${topBar(state)}
    <div class="map-title">❀ The Greenhouse Terraces — choose your next room ❀</div>
    <div class="map-board">
      <svg class="map-edges" width="${W}" height="${H}">${edges}</svg>${nodes}
    </div>
    <div class="deck-strip">Your deck: ${state.deck.length} cards · ❤ ${state.hp}/${state.maxHp} ·
    🪙 ${state.gold} · relics: ${state.relics.length ? state.relics.map((id) => RELIC_LIBRARY[id].icon + " " + RELIC_LIBRARY[id].name).join(", ") : "none yet"}</div>`;
}

function combatScreen(state) {
  const c = state.combat;
  const selected = state.selectedCard >= 0 ? c.hand[state.selectedCard] : null;
  const needsTarget = selected && cardNeedsTarget(selected);
  const enemyX = (i) => c.enemies.length === 1 ? 800
    : c.enemies.length === 2 ? 590 + i * 330 : 500 + i * 265;
  const enemies = c.enemies.map((e, i) => {
    const intent = currentIntent(e);
    const badges = [
      e.block ? `<span class="badge">🛡 ${e.block}</span>` : "",
      e.poison ? `<span class="badge poison">☠ poison ${e.poison}</span>` : "",
      e.thorns ? `<span class="badge">✦ thorns ${e.thorns}</span>` : "",
      e.strength ? `<span class="badge">⬆ str ${e.strength}</span>` : "",
    ].join("");
    const shaking = Date.now() - (e.shake || 0) < 360 ? " shake" : "";
    return `<div class="fighter ${e.dead ? "dead" : ""} ${needsTarget && !e.dead ? "targetable" : ""}${shaking}"
        style="left:${enemyX(i)}px" data-action="enemy" data-id="${i}">
      <div class="intent ${intent.kind}" title="Next move">${e.dead ? "✂ pruned" : intent.label}</div>
      <div class="art">${enemyArt(e.art, e.tint)}</div>
      <div class="nameplate">${esc(e.name)}</div>
      <div class="hpbar enemy"><div class="fill" style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></div>
        <span>❤ ${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
      <div class="badges">${badges}</div>
    </div>`;
  }).join("");
  const playerBadges = [
    c.block ? `<span class="badge">🛡 block ${c.block}</span>` : "",
    c.thorns ? `<span class="badge">✦ thorns ${c.thorns}</span>` : "",
    c.strength ? `<span class="badge">⬆ str ${c.strength}</span>` : "",
  ].join("");
  const hand = c.hand.map((id, i) => {
    const card = CARD_LIBRARY[id];
    const rot = (i - (c.hand.length - 1) / 2) * 4;
    const lift = Math.abs(i - (c.hand.length - 1) / 2) * 7;
    const cls = [i === state.selectedCard ? "selected" : "",
      card.cost > c.energy ? "unaffordable" : ""].join(" ");
    return `<div data-action="card" data-id="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px)">
      ${cardHtml(id, cls, String(i + 1))}</div>`;
  }).join("");
  const prompt = state.message
    ? `<div class="prompt">⚠ ${esc(state.message)}</div>`
    : needsTarget
      ? `<div class="prompt">🎯 ${esc(CARD_LIBRARY[selected].name)} — click an enemy target (Esc to cancel)</div>`
      : "";
  return `${topBar(state)}${miniMapStrip(state)}
    <div class="turn-banner">— Turn ${c.turn} · ${c.nodeType === "boss" ? "🌳 BOSS" : c.nodeType === "elite" ? "♞ ELITE" : "⚔ combat"} —</div>
    <div class="combat-log">${state.log.slice(0, 3).map((l) => `<div>${esc(l)}</div>`).join("")}</div>
    <div class="arena">
      <div class="fighter" style="left:56px">
        <div class="intent" style="visibility:hidden">·</div>
        <div class="art">${gardenerArt()}</div>
        <div class="nameplate">The Gardener</div>
        <div class="hpbar"><div class="fill" style="width:${state.hp / state.maxHp * 100}%"></div>
          <span>❤ ${state.hp} / ${state.maxHp}</span></div>
        <div class="badges">${playerBadges}</div>
      </div>
      ${enemies}
    </div>
    ${prompt}
    <div class="hand-zone">
      <div class="energy-orb"><div><div class="num">${c.energy}/${c.maxEnergy + c.bonusEnergyPerTurn}</div>
        <div class="lbl">⚡ Energy</div></div></div>
      <div class="hand">${hand}</div>
      <div class="piles">
        <div class="pile-row">
          <div class="pile"><div class="n">${c.drawPile.length}</div><div class="l">🂠 Draw pile</div></div>
          <div class="pile"><div class="n">${c.discardPile.length}</div><div class="l">♻ Discard</div></div>
        </div>
        <button class="end-turn" data-action="endturn">End Turn ⏭</button>
      </div>
    </div>${floatersHtml(state)}`;
}

function rewardScreen(state) {
  const r = state.reward;
  const cards = r.cards.map((id, i) =>
    `<div data-action="reward" data-id="${i}">${cardHtml(id)}</div>`).join("");
  const relic = r.relics.length
    ? `<p class="sub">♞ Elite relic: <b>${RELIC_LIBRARY[r.relics[0]].icon} ${esc(RELIC_LIBRARY[r.relics[0]].name)}</b>
       — ${esc(RELIC_LIBRARY[r.relics[0]].text)} (claimed)</p>` : "";
  return `${topBar(state)}${miniMapStrip(state)}<div class="panel">
    <h2>✂ Terrace Cleared!</h2>
    <p class="sub">You gain <b>🪙 ${r.gold} gold</b>. Draft <b>one card</b> into your deck
    (now ${state.deck.length} cards) — or skip to keep it lean.</p>${relic}
    <div class="reward-cards">${cards}</div>
    <button class="ghost-btn" data-action="reward-skip">Skip — take no card</button>
  </div>`;
}

function restScreen(state) {
  return `${topBar(state)}${miniMapStrip(state)}<div class="panel">
    <h2>☕ Tea Rest</h2>
    <p class="sub">A brass kettle sings on a mossy bench. The terraces above can wait a moment.
    ❤ ${state.hp}/${state.maxHp}</p>
    <div class="choice-row">
      <button class="choice" data-action="rest-heal"><span class="icon">🍵</span>
        <b>Drink &amp; rest</b><br>Heal ${Math.round(state.maxHp * 0.3)} HP</button>
      <button class="choice" data-action="rest-max"><span class="icon">🌱</span>
        <b>Tend your roots</b><br>+8 Max HP and heal 8</button>
    </div></div>`;
}

function shopScreen(state) {
  const s = state.shop;
  const cards = s.cards.map((item, i) => item.sold
    ? `<button class="choice" disabled><span class="icon">✔</span>Sold</button>`
    : `<button class="choice" data-action="shop-card" data-id="${i}" ${state.gold < item.price ? "disabled" : ""}>
        <span class="icon">${CARD_LIBRARY[item.id].icon}</span><b>${esc(CARD_LIBRARY[item.id].name)}</b>
        (${CARD_LIBRARY[item.id].cost}⚡)<br>${esc(CARD_LIBRARY[item.id].text)}<br><b>🪙 ${item.price}</b></button>`
  ).join("");
  const relic = s.relic && !s.relic.sold
    ? `<button class="choice" data-action="shop-relic" ${state.gold < s.relic.price ? "disabled" : ""}>
        <span class="icon">${RELIC_LIBRARY[s.relic.id].icon}</span><b>${esc(RELIC_LIBRARY[s.relic.id].name)}</b>
        <br>${esc(RELIC_LIBRARY[s.relic.id].text)}<br><b>🪙 ${s.relic.price}</b></button>` : "";
  return `${topBar(state)}${miniMapStrip(state)}<div class="panel">
    <h2>⚖ The Seed Shop</h2>
    <p class="sub">“Fine seeds, honest gears!” You have <b>🪙 ${state.gold} gold</b>.</p>
    <div class="choice-row">${cards}${relic}
      <button class="choice" data-action="shop-heal" ${s.healed || state.gold < s.healPrice ? "disabled" : ""}>
        <span class="icon">💧</span><b>Spring water</b><br>Heal 18 HP<br><b>🪙 ${s.healPrice}</b></button>
    </div>
    <button class="big-btn" data-action="leave">Climb on →</button>
  </div>`;
}

function eventScreen(state) {
  const ev = state.event;
  const choices = ev.choices.map((ch, i) =>
    `<button class="choice" data-action="event" data-id="${i}">${esc(ch.label)}</button>`).join("");
  return `${topBar(state)}${miniMapStrip(state)}<div class="panel">
    <div style="font-size:56px">✦</div><h2>${esc(ev.title)}</h2>
    <p class="sub">${esc(ev.text)}</p>
    <div class="choice-row">${choices}</div>
  </div>`;
}

function endScreen(state) {
  return `${topBar(state)}<div class="panel">
    <div style="font-size:64px">${state.won ? "🌳⚙🌻" : "🥀⚙"}</div>
    <h1 style="font-size:64px">${state.won ? "The Garden Blooms!" : "Wound Down…"}</h1>
    <p class="sub">${state.won
      ? "The Great Clock Tree sighs, sheds its gears, and blossoms. The greenhouse ticks in time again — thanks to your deck."
      : "The weeds close over the path. But every gardener replants: a new seed, a new deck, a new climb."}</p>
    <p class="sub">Seed ${state.seed} · enemies pruned ${state.kills} · deck ${state.deck.length} cards ·
    relics ${state.relics.length} · ❤ ${state.hp}/${state.maxHp} · 🪙 ${state.gold}</p>
    <button class="big-btn" data-action="restart">🌱 New Run (R)</button>
    <button class="ghost-btn" data-action="same-seed">Replay seed ${state.seed}</button>
  </div>`;
}

export function renderGame(state) {
  const screens = {
    title: titleScreen, map: mapScreen, combat: combatScreen, reward: rewardScreen,
    rest: restScreen, shop: shopScreen, event: eventScreen, end: endScreen,
  };
  return `<div class="arches"></div><div class="ground"></div>
    ${(screens[state.screen] || titleScreen)(state)}<div class="frame"></div>`;
}
