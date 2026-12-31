const G = {
  wordle: ["Wordle", "Guesses (7 = failed)", "https://www.nytimes.com/games/wordle", "#6aaa64"],
  word500: ["Word500", "Guesses (9 = failed)", "https://word500.com", "#e5484d"],
  connections: ["Connections", "Points out of 100", "https://www.nytimes.com/games/connections", "#a855f7"],
  maptap: ["MapTap", "Score out of 1000", "https://maptap.gg", "#0ea5e9"],
  huedle: ["Huedle", "Score out of 1000", "https://www.huedle.uk", "#f97316"],
  farflung: ["Farflung", "Distance", "https://farflung.game", "#14b8a6"],
  krillion: ["Krillion", "Score out of 700", "https://krillion.io", "#ec4899"],
  flagfusion: ["Flag Fusion", "Lives left (0 = failed)", "https://flagfusion.io", "#1d4ed8"],
};
const $ = id => document.getElementById(id);
const say = t => $("msg").textContent = t;
const dayStr = (back = 0) => new Date(Date.now() - back * 864e5).toLocaleDateString("en-CA", { timeZone: "Africa/Tunis" });
let rows = [], view = "Today", sortCol = "total";
$("name").value = localStorage.getItem("name") || "";
$("pin").value = localStorage.getItem("pin") || "";

async function rpc(fn, body = {}) {
  if (!SUPABASE_URL) throw Error("Add your Supabase URL and key in config.js.");
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const text = await r.text(), data = text ? JSON.parse(text) : null;
  if (!r.ok) throw Error(data?.message || "Something went wrong. Try again.");
  return data;
}
function points(game, raw, all) {
  if (game == "wordle") return [100, 90, 75, 60, 45, 30, 0][raw - 1] ?? 0;
  if (game == "word500") return [100, 95, 90, 80, 70, 55, 40, 25, 0][raw - 1] ?? 0;
  if (game == "connections") return raw;
  if (game == "maptap" || game == "huedle") return raw / 10;
  if (game == "krillion") return Math.min(100, raw / 5);
  if (game == "flagfusion") return raw * 20;
  const best = Math.max(...all);
  return best ? 100 * raw / best : 0;
}
function dayScores(day) {
  const out = {};
  for (const game in G) {
    const e = rows.filter(r => r.day == day && r.game == game);
    const raws = e.map(r => +r.raw), base = raws.map(x => points(game, x, raws));
    const boost = e.length >= 3 ? 1 + (100 - base.reduce((a, b) => a + b, 0) / e.length) / 100 : 1;
    e.forEach((r, i) => (out[r.name] ??= {})[game] = base[i] * boost);
  }
  return out;
}
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
function render() {
  $("date").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Tunis" });
  let days = [dayStr()];
  if (view == "Week") days = [...Array(7)].map((_, i) => dayStr(i));
  if (view == "Month") days = [...Array(31)].map((_, i) => dayStr(i)).filter(d => d.slice(0, 7) == dayStr().slice(0, 7));
  const scored = days.map(dayScores);
  const list = [...new Set(scored.flatMap(Object.keys))].map(name => {
    const r = { name }, totals = [];
    scored.forEach(s => {
      if (!s[name]) return;
      totals.push(sum(s[name]));
      for (const g in s[name]) r[g] = (r[g] || 0) + s[name][g];
    });
    r.total = totals.sort((a, b) => b - a).slice(0, view == "Week" ? 5 : 31).reduce((a, b) => a + b, 0);
    return r;
  }).sort((a, b) => sortCol == "name" ? a.name.localeCompare(b.name) : (b[sortCol] || 0) - (a[sortCol] || 0));

  const table = $("board"), cols = ["name", ...Object.keys(G), "total"];
  table.textContent = "";
  const line = (cells, tag) => {
    const tr = table.insertRow();
    cells.forEach(c => { const el = document.createElement(tag); el.textContent = c; tr.append(el); });
    return tr;
  };
  [...line(["#", "Player", ...Object.values(G).map(g => g[0]), "Total"], "th").children].slice(1)
    .forEach((th, i) => th.onclick = () => { sortCol = cols[i]; render(); });
  list.forEach((r, i) => {
    const tr = line([i + 1, r.name, ...Object.keys(G).map(g => r[g] == null ? "" : Math.round(r[g])), Math.round(r.total)], "td");
    if (!i && sortCol == "total") tr.className = "first";
  });
    const img = new Image(32, 32);
    img.src = `https://api.dicebear.com/9.x/fun-emoji/svg?seed=${encodeURIComponent(r.name.toLowerCase())}`;
    img.alt = "";
    tr.children[1].prepend(img);
  $("note").textContent = !list.length ? "No results yet." : view == "Week" ? "Best 5 of the last 7 days count." : "";

  const top = Object.entries(dayScores(dayStr(1))).map(([n, s]) => [n, sum(s)]).sort((a, b) => b[1] - a[1])[0];
  $("winner").hidden = !top;
  if (top) $("winner").textContent = `🏆 ${top[0]} won yesterday with ${Math.round(top[1])} points`;

  const me = $("name").value.trim().toLowerCase();
  for (const card of $("games").children) {
    const done = rows.some(r => r.day == dayStr() && r.game == card.dataset.game && r.name.toLowerCase() == me);
    card.querySelector("span").textContent = done ? "✅ Done" : "Not played yet";
  }
  for (const b of $("tabs").children) b.setAttribute("aria-pressed", b.textContent == view);
}


function pick(game) {
  $("game").value = game;
  $("num").placeholder = G[game][1];
  const paste = game == "connections";
  $("num").hidden = paste;
  $("add").querySelector("button").hidden = paste;
  document.querySelector("details").open = paste;
  for (const c of $("games").children) c.classList.toggle("picked", c.dataset.game == game);
}
for (const [key, [title, , url, color]] of Object.entries(G)) {
  $("game").add(new Option(title, key));
  const card = document.createElement("div");
  card.className = "card"; card.dataset.game = key; card.style.setProperty("--c", color);
  card.innerHTML = `<b>${title}</b><span></span><br><a href="${url}" target="_blank" rel="noopener">Play</a>`;
  card.onclick = () => pick(key);
  $("games").append(card);
}
for (const v of ["Today", "Week", "Month"]) {
  const b = document.createElement("button");
  b.textContent = v; b.onclick = () => { view = v; render(); };
  $("tabs").append(b);
}
async function load() {
  try { rows = await rpc("board"); } catch (e) { say(e.message); }
  render();
}
async function save(game, raw) {
  const p_name = $("name").value.trim(), p_pin = $("pin").value;
  try {
    await rpc("submit", { p_name, p_pin, p_game: game, p_raw: raw });
    localStorage.setItem("name", p_name); localStorage.setItem("pin", p_pin);
    $("num").value = $("paste").value = "";
    say(`${G[game][0]} saved.`);
    await load();
  } catch (e) { say(e.message); }
}
$("game").onchange = () => pick($("game").value);
$("add").onsubmit = e => {
  e.preventDefault();
  const v = $("num").value;
  if (v === "") return say("Enter your score.");
  save($("game").value, +v);
};
$("addPaste").onclick = () => {
  const t = $("paste").value;
  let m;
  if ((m = t.match(/Wordle[^\n]*?\s([1-6X])\/6/i))) return save("wordle", m[1].toUpperCase() == "X" ? 7 : +m[1]);
  if (/maptap/i.test(t) && (m = t.match(/Final score:\s*(\d+)/i))) return save("maptap", +m[1]);
  if (/Connections/i.test(t)) {
    const grid = t.split("\n").map(l => [...l.trim()]).filter(c => c.length == 4 && c.every(x => "🟨🟩🟦🟪".includes(x)));
    const solved = grid.filter(c => new Set(c).size == 1).length;
    if (grid.length) return save("connections", solved == 4 ? Math.max(0, 100 - 20 * (grid.length - 4)) : solved * 10);
  }
  if (/Flag Fusion/i.test(t) && (m = t.match(/Solved with (\d)\/5/i))) return save("flagfusion", +m[1]);
  say("Couldn’t read that result. Type the score instead.");
};
pick("wordle");
render();
load();
setInterval(load, 60000);
