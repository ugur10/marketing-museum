const palettes = [
  ["Ember", "#191718", "#ff572e", "#ffbd56", "#fcf2d7"],
  ["Iris", "#c1b7ff", "#2d23a7", "#fc573b", "#251a60"],
  ["Citrus", "#eef476", "#123f31", "#48a886", "#11291f"],
  ["Lake", "#14416a", "#91e1f2", "#f6d379", "#fff6db"],
  ["Poppy", "#ffe6ce", "#d62a24", "#ff9022", "#31171d"],
  ["Ink", "#ebe8dc", "#1a1a19", "#747875", "#1a1a19"],
];
const styles = ["Orbit", "Bloom", "Dune", "Echo"];
function frame(format) {
  return [2160, { Square: 2160, Story: 3840 }[format] || 2700];
}
function design(state = {}) {
  const d = {
    title: "Offbeat",
    subtitle: "Independent sound series",
    place: "Studio 08, Berlin",
    date: "21 June   /   20:00",
    format: "Poster",
    style: 0,
    paper: 0,
    serif: false,
    density: 62,
    turn: 0,
    x: 0,
    y: 0,
    ...state,
  };
  const limit = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
  return {
    ...d,
    x: limit(d.x, -45, 45),
    y: limit(d.y, -45, 45),
    density: limit(d.density, 12, 104),
    turn: limit(d.turn, -180, 180),
  };
}
function historyFor(initial) {
  const states = [initial];
  let i = 0;
  return {
    get current() {
      return states[i];
    },
    get canUndo() {
      return i > 0;
    },
    get canRedo() {
      return i + 1 < states.length;
    },
    add(d) {
      if (JSON.stringify(d) === JSON.stringify(states[i])) return;
      states.splice(i + 1, states.length, d);
      i++;
      if (i > 99) {
        states.shift();
        i--;
      }
    },
    undo() {
      if (i) i--;
    },
    redo() {
      if (i + 1 < states.length) i++;
    },
  };
}
if (typeof module !== "undefined") module.exports = { frame, design, historyFor };
