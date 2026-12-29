import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { design, historyFor, frame } from "./press/model.js";

test("Make a print from the gallery without loading the editor there", () => {
  const source = readFileSync("index.html", "utf8");
  assert.match(source, /href="press\//);
  assert.doesNotMatch(source, /script src="press/);
});
test("Formats use a 2160px master and the artwork stays within reach", () => {
  assert.deepEqual(frame("Poster"), [2160, 2700]);
  assert.deepEqual(frame("Square"), [2160, 2160]);
  assert.deepEqual(frame("Story"), [2160, 3840]);
  const d = design({ x: -200, y: 200, turn: 999, density: 0 });
  assert.equal(d.x, -45);
  assert.equal(d.y, 45);
  assert.equal(d.turn, 180);
  assert.equal(d.density, 12);
});
test("Undo and redo change the whole design, and new changes discard old futures", () => {
  const h = historyFor(design());
  const start = h.current;
  const a = design({ ...start, title: "Été & <nuit>", paper: 3 });
  h.add(a);
  h.add(a);
  h.undo();
  assert.deepEqual(h.current, start);
  assert.equal(h.canUndo, false);
  h.redo();
  assert.deepEqual(h.current, a);
  h.undo();
  h.add(design({ ...start, format: "Square" }));
  assert.equal(h.canRedo, false);
});
