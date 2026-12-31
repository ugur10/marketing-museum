"use strict";
const $ = (s) => document.querySelector(s);
const historyList = historyFor(design());
let d = historyList.current;
const art = $("#art");
const inputs = ["title", "subtitle", "place", "date", "density", "turn"].map((id) => $("#" + id));
const motion = () => !matchMedia("(prefers-reduced-motion:reduce)").matches;
function feedback(code) {
  console.error(JSON.stringify({ version: "1.0.0", operation: "export", code }));
  message("Export failed. Check available memory and try again.");
}
let timer;
function message(text) {
  clearTimeout(timer);
  $("#msg").textContent = text;
  timer = setTimeout(() => ($("#msg").textContent = ""), 3800);
}
function commit() {
  historyList.add(d);
  $("#undo").disabled = !historyList.canUndo;
  $("#redo").disabled = !historyList.canRedo;
}
function set(partial, animate = false) {
  commit();
  d = design({ ...d, ...partial });
  commit();
  paint();
  if (animate && motion()) art.animate([{ opacity: 0.67 }, { opacity: 1 }], { duration: 240 });
}
function on(container, i) {
  [...$(container).children].forEach((el, k) => el.setAttribute("aria-pressed", String(i === k)));
}
function paint() {
  const [width, height] = frame(d.format);
  if (art.height !== height / 2) art.height = height / 2;
  $(".page").style.setProperty("--ratio", width / height);
  $("#size").textContent = width + " × " + height + " px";
  $("#paletteName").textContent = palettes[d.paper][0];
  for (const input of inputs) {
    if (input.value !== String(d[input.id])) input.value = d[input.id];
    if (input.type === "range") {
      const output = $('output[for="' + input.id + '"]');
      output.value = input.value + (input.id === "turn" ? "°" : "");
      input.style.setProperty(
        "--at",
        (100 * (input.value - input.min)) / (input.max - input.min) + "%",
      );
    }
  }
  on(".sizes", ["Poster", "Square", "Story"].indexOf(d.format));
  on(".looks", d.style);
  on(".inks", d.paper);
  on("#type", Number(d.serif));
  draw(art, d);
}
for (const input of inputs) {
  input.oninput = () => {
    d = design({ ...d, [input.id]: input.type === "range" ? input.valueAsNumber : input.value });
    paint();
    $("#undo").disabled = false;
    $("#redo").disabled = true;
  };
  input.onchange = commit;
}
for (const b of $(".sizes").children) b.onclick = () => set({ format: b.textContent.trim() }, true);
[...$("#type").children].forEach((b, i) => (b.onclick = () => set({ serif: !!i }, true)));
for (const [i, name] of styles.entries()) {
  const b = document.createElement("button"),
    thumb = document.createElement("canvas");
  thumb.width = thumb.height = 180;
  b.append(thumb, name);
  b.onclick = () => set({ style: i }, true);
  $(".looks").append(b);
}
function thumbnails() {
  [...$(".looks").querySelectorAll("canvas")].forEach((el, i) => {
    draw(
      el,
      design({
        style: i,
        paper: [0, 1, 3, 4][i],
        format: "Square",
        title: "",
        subtitle: "",
        date: "",
        place: "",
      }),
    );
  });
}
palettes.forEach(([name, paper, ink], i) => {
  const b = document.createElement("button");
  b.title = name;
  b.setAttribute("aria-label", name);
  b.style.setProperty("--a", paper);
  b.style.setProperty("--b", ink);
  b.onclick = () => set({ paper: i }, true);
  $(".inks").append(b);
});
$("#mix").onclick = () => {
  const other = (i, n) => (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
  set(
    {
      paper: other(d.paper, palettes.length),
      style: other(d.style, styles.length),
      turn: Math.round(Math.random() * 90) - 45,
      density: 25 + Math.floor(Math.random() * 70),
      x: 0,
      y: 0,
    },
    true,
  );
};
$("#center").onclick = () => set({ x: 0, y: 0 }, true);
$("#undo").onclick = () => {
  commit();
  historyList.undo();
  d = historyList.current;
  paint();
  commit();
};
$("#redo").onclick = () => {
  historyList.redo();
  d = historyList.current;
  paint();
  commit();
};
let drag;
art.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  commit();
  art.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, before: d };
};
art.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const factor = 108 / art.getBoundingClientRect().width;
  d = design({
    ...d,
    x: drag.before.x + (e.clientX - drag.x) * factor,
    y: drag.before.y + (e.clientY - drag.y) * factor,
  });
  draw(art, d);
};
art.onlostpointercapture = (e) => {
  if (drag && e.pointerId === drag.id) {
    drag = null;
    commit();
  }
};
function cancelDrag() {
  if (!drag) return;
  d = drag.before;
  drag = null;
  paint();
}
art.onpointercancel = cancelDrag;
document.onkeydown = (e) => {
  if (e.key === "Escape") cancelDrag();
  if (folio.open || e.target.matches("input:not([type=range])") || drag) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $(e.shiftKey ? "#redo" : "#undo").click();
    return;
  }
  if (e.target !== art || !e.key.startsWith("Arrow")) return;
  e.preventDefault();
  const step = e.shiftKey ? 5 : 1;
  set({
    x: d.x + step * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
    y: d.y + step * ((e.key === "ArrowDown") - (e.key === "ArrowUp")),
  });
};
$("#export").onclick = async () => {
  const b = $("#export");
  b.disabled = true;
  const state = d;
  try {
    await document.fonts.ready;
    const out = document.createElement("canvas");
    [out.width, out.height] = frame(state.format);
    draw(out, state);
    const blob = await new Promise((done) => out.toBlob(done, "image/png"));
    if (!blob) throw Error();
    const a = document.createElement("a");
    a.download =
      (state.title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 35) || "Poster") +
      "-" +
      styles[state.style] +
      ".png";
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    message("PNG ready · " + out.width + " × " + out.height);
  } catch {
    feedback("PNG_UNAVAILABLE");
  } finally {
    b.disabled = false;
  }
};
commit();
paint();
thumbnails();
document.fonts.ready.then(() => {
  thumbnails();
  paint();
});

const folio = $("#folio");
const fileInput = $("#design-file");
$("#files").onclick = () => {
  const proof = $("#proof-art");
  proof.width = 300;
  proof.height = Math.round(proof.width * art.height / art.width);
  proof.getContext("2d").drawImage(art, 0, 0, proof.width, proof.height);
  $("#proof-title").textContent = d.title || "Untitled";
  $("#proof-style").textContent = d.format + " / " + styles[d.style];
  $("#proof-detail").textContent = palettes[d.paper][0] + " · " + (d.serif ? "Italic" : "Sans");
  $("#file-error").textContent = "";
  folio.showModal();
};
$("#exit-files").onclick = () => folio.close();
function fileFailure(operation, code, text) {
  console.error(JSON.stringify({ version: "1.0.0", operation, code }));
  $("#file-error").textContent = text;
}
$("#save-design").onclick = () => {
  try {
    const file = new Blob([encodePoster(d)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = (d.title.replace(/[^\p{L}\p{N}]+/gu, "-") || "Poster") + ".press.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    folio.close();
    message("Editable file ready");
  } catch {
    fileFailure("save", "DOWNLOAD_FAILED", "Couldn’t save the design. Try again.");
  }
};
$("#open-design").onclick = () => fileInput.click();
let readToken = 0;
folio.onclose = () => { readToken++; };
fileInput.onchange = async () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = "";
  const token = ++readToken;
  try {
    if (file.size > 8192) throw Error("File too large");
    const next = decodePoster(await file.text());
    if (!folio.open || token !== readToken) return;
    set(next, true);
    folio.close();
    message("Design opened · Undo to go back");
  } catch {
    if (folio.open && token === readToken)
      fileFailure("open", "INVALID_DESIGN", "Choose a Poster Press design file (.press.json). Your current design is unchanged.");
  }
};
