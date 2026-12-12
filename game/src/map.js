// map.js — the greenhouse terraces: a branching node map that ends a run.
// 7 terrace rows of choices (combat / elite / rest / shop / event), then the
// Great Clock Tree alone on the top terrace. Edges only climb one row.

export const NODE_META = {
  combat: { icon: "⚔", label: "Weeds" },
  elite:  { icon: "♞", label: "Elite" },
  rest:   { icon: "☕", label: "Tea Rest" },
  shop:   { icon: "⚖", label: "Seed Shop" },
  event:  { icon: "?", label: "Mystery" },
  boss:   { icon: "🌳", label: "Clock Tree" },
  start:  { icon: "⌂", label: "Gate" },
};

export function generateTerraceMap(rng) {
  const rows = [];
  const typeBag = [
    ["combat", "combat", "combat"],
    ["combat", "event", "combat"],
    ["combat", "elite", "shop"],
    ["rest", "combat", "event"],
    ["elite", "combat", "shop"],
    ["combat", "rest", "combat"],
    ["rest", "elite", "rest"],
  ];
  typeBag.forEach((types, row) => {
    // shuffle each terrace so runs differ, keep the mix guaranteed
    const shuffled = [...types].sort(() => rng() - 0.5);
    rows.push(shuffled.map((type, col) => ({
      id: `r${row}c${col}`, row, col, type, next: [], visited: false,
    })));
  });
  rows.push([{ id: "boss", row: 7, col: 1, type: "boss", next: [], visited: false }]);

  for (let row = 0; row < rows.length - 1; row++) {
    for (const node of rows[row]) {
      const above = rows[row + 1];
      const near = above.filter((n) => Math.abs(n.col - node.col) <= 1);
      const first = near[Math.floor(rng() * near.length)];
      node.next.push(first.id);
      if (near.length > 1 && rng() < 0.55) {
        const second = near[Math.floor(rng() * near.length)];
        if (second.id !== first.id) node.next.push(second.id);
      }
    }
    // guarantee every node above is reachable from somewhere below
    for (const target of rows[row + 1]) {
      if (!rows[row].some((n) => n.next.includes(target.id))) {
        const donor = rows[row].reduce((a, b) =>
          Math.abs(b.col - target.col) < Math.abs(a.col - target.col) ? b : a);
        donor.next.push(target.id);
      }
    }
  }
  return rows;
}

export function findNode(rows, id) {
  for (const row of rows) for (const node of row) if (node.id === id) return node;
  return null;
}

export function availableNodes(rows, currentId) {
  if (!currentId) return rows[0];
  const current = findNode(rows, currentId);
  return current ? current.next.map((id) => findNode(rows, id)).filter(Boolean) : [];
}
