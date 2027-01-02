"use strict";
const $ = (s) => document.querySelector(s);
const currentKey = "museum.press.current.v1";
function startingDesign() {
  try {
    const from = new URLSearchParams(location.search).get("from");
    const seed = from && studySeed(from);
    if (seed) {
      history.replaceState(null, "", location.pathname);
      return seed;
    }
  } catch {}
  try {
    return recallDesign(localStorage.getItem(currentKey) || "");
  } catch {
    return design();
  }
}
const historyList = historyFor(startingDesign());
let d = historyList.current;
function rememberCurrent() {
  try {
    localStorage.setItem(currentKey, rememberDesign(d));
  } catch {}
}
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
  rememberCurrent();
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
  if (folio.open || campaign.open || e.target.matches("input:not([type=range])") || drag) return;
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
  displayPrints();
  folio.showModal();
  folio.scrollTop = 0;
  if ($("#file-error").textContent) $("#file-error").scrollIntoView({ block: "nearest" });
};
$("#exit-files").onclick = () => folio.close();
function fileFailure(operation, code, text) {
  console.error(JSON.stringify({ version: "1.0.0", operation, code }));
  const alert = $("#file-error");
  alert.textContent = text;
  if (folio.open) alert.scrollIntoView({ block: "nearest" });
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

// Independent records keep collecting in two windows from replacing a shelf.
const printPrefix = "museum.press.print.v1.";
const pageSize = 6;
function displayPrints(limit = pageSize) {
  const rack = $("#prints");
  const status = $("#shelf-status");
  const more = $("#more-prints");
  rack.replaceChildren();
  more.hidden = true;
  try {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(printPrefix)).sort().reverse();
    const items = [];
    let skipped = 0;
    for (const key of keys) {
      const text = localStorage.getItem(key);
      try {
        if (!text || text.length > 8192) throw Error();
        items.push(decodePoster(text));
      } catch {
        skipped++;
      }
      if (items.length === limit) break;
    }
    items.forEach((item, i) => {
      const tile = document.createElement("button");
      const print = document.createElement("canvas");
      print.width = 204;
      print.height = Math.round(print.width * frame(item.format)[1] / 2160);
      draw(print, item);
      const title = item.title || "Untitled";
      tile.setAttribute("aria-label", "Open print " + (i + 1) + ", " + title + ", " + styles[item.style] + ", " + palettes[item.paper][0]);
      tile.append(print, title);
      tile.onclick = () => {
        if (encodePoster(item) === encodePoster(d)) {
          folio.close();
          message("Already editing this print");
          return;
        }
        set(item, true);
        folio.close();
        message("Print opened · Undo to go back");
      };
      rack.append(tile);
    });
    more.hidden = items.length + skipped >= keys.length;
    more.onclick = () => displayPrints(limit + pageSize);
    status.textContent = items.length
      ? "Choose a print to edit it. Save a file to keep a backup."
      : "Keep an editable copy in this browser.";
    if (skipped) fileFailure("collection", "INVALID_PRINT", "Some saved prints could not be read.");
  } catch {
    status.textContent = "Use Save design to keep a copy on this device.";
    fileFailure("collection", "STORAGE_UNAVAILABLE", "Browser storage unavailable.");
  }
}
$("#collect").onclick = () => {
  const encoded = encodePoster(d);
  const status = $("#shelf-status");
  $("#file-error").textContent = "";
  try {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(printPrefix));
    if (keys.some(k => localStorage.getItem(k) === encoded)) {
      status.textContent = "Already in your collection. Change the design to keep a new edition.";
      return;
    }
    localStorage.setItem(printPrefix + Date.now() + "." + Math.random(), encoded);
    displayPrints();
    status.textContent = "Collected in this browser. Choose any print to edit it.";
  } catch {
    fileFailure("collection", "SAVE_FAILED", "Couldn’t collect this print. Use Save design to keep a copy.");
  }
};
const briefs = [
  "Sell a silent concert. Use one word and let the space around it do the talking.",
  "Announce a night train. Turn the lines in Dune into the feeling of a platform rushing past.",
  "Make a festival poster legible from across the street. Try a two-word title in Ink.",
  "Promote a midnight swim. Use the Lake palette and push the shape halfway off the page.",
  "Design a pair for the same event. Keep the words and change only the colour. Which feels more urgent?",
  "Make a square invitation for a garden opening. Crop Bloom until a petal becomes a path.",
];
let brief = 0;
function assignBrief() {
  $("#edition").textContent = "Studio exercise  /  0" + (brief + 1);
  $("#assignment").textContent = briefs[brief];
}
$("#next-task").onclick = () => {
  brief = (brief + 1) % briefs.length;
  assignBrief();
};
assignBrief();

// PNGs are already compressed. Write a small, uncompressed ZIP with fixed ASCII names.
function archive(files) {
  const local = [], directory = [];
  const table = Uint32Array.from({ length: 256 }, (_, c) => {
    for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    return c;
  });
  const u16 = n => [n & 255, (n >>> 8) & 255];
  const u32 = n => [...u16(n), ...u16(n >>> 16)];
  let offset = 0, size = 0;
  for (const [name, bytes] of files) {
    const path = new TextEncoder().encode(name);
    let crc = -1;
    for (const b of bytes) crc = (crc >>> 8) ^ table[(crc ^ b) & 255];
    const common = [20,0, 0,0, 0,0, 0,0, 33,0, ...u32(~crc), ...u32(bytes.length),
      ...u32(bytes.length), ...u16(path.length), 0,0];
    const header = new Uint8Array([80,75,3,4, ...common, ...path]);
    const entry = new Uint8Array([80,75,1,2, 20,0, ...common, 0,0, 0,0, 0,0, 0,0,0,0, ...u32(offset), ...path]);
    local.push(header, bytes);
    directory.push(entry);
    offset += header.length + bytes.length;
    size += entry.length;
  }
  const count = u16(files.length);
  const end = new Uint8Array([80,75,5,6, 0,0,0,0, ...count, ...count, ...u32(size), ...u32(offset), 0,0]);
  return new Blob([...local, ...directory, end], { type: "application/zip" });
}

const campaign = $("#campaign");
const formats = ["Poster", "Square", "Story"];
const pack = $("#pack");
const kitStatus = $("#pack-status");
let edition;
$("#exit-kit").onclick = () => campaign.close();
$("#kit").onclick = () => {
  if (pack.disabled) return;
  edition = { ...d };
  kitStatus.textContent = "";
  try {
    $("#sheets").replaceChildren(...formats.map(format => {
      const sheet = document.createElement("figure");
      const preview = document.createElement("canvas");
      const label = document.createElement("figcaption");
      const [w,h] = frame(format);
      preview.width = 360;
      preview.height = Math.round(360 * h/w);
      draw(preview, { ...edition, format });
      label.textContent = w + " × " + h;
      sheet.append(preview, format, label);
      return sheet;
    }));
  } catch {
    console.error(JSON.stringify({ version:"1.1.0", operation:"campaign", code:"PREVIEW_FAILED" }));
    message("Preview unavailable. Try again or export a single PNG.");
    return;
  }
  campaign.showModal();
};
pack.onclick = async () => {
  const files = [];
  const state = edition;
  pack.disabled = true;
  try {
    await document.fonts.ready;
    for (const format of formats) {
      if (!campaign.open) return;
      kitStatus.textContent = "Rendering " + format.toLowerCase() + "…";
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = frame(format);
      draw(canvas, { ...state, format });
      const image = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      canvas.width = canvas.height = 0;
      if (!image) throw Error();
      files.push([format + ".png", new Uint8Array(await image.arrayBuffer())]);
    }
    if (!campaign.open) return;
    files.push(["Design.press.json", new TextEncoder().encode(encodePoster(state))]);
    const link = document.createElement("a");
    link.download = (state.title.replace(/[^\p{L}\p{N}]+/gu, "-") || "Poster") + "-kit.zip";
    link.href = URL.createObjectURL(archive(files));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    kitStatus.textContent = "Your kit is ready.";
  } catch {
    console.error(JSON.stringify({ version:"1.1.0", operation:"campaign", code:"ARCHIVE_FAILED" }));
    kitStatus.textContent = "Couldn’t make the kit. Try exporting individual PNGs.";
  } finally {
    pack.disabled = false;
  }
};
