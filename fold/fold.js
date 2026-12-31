"use strict";
const $ = (s) => document.querySelector(s);
const inks = [
  ["Midnight", "#182353", "#fff3d9", "#fc6431"],
  ["Apricot", "#ff6936", "#202046", "#fff4dc"],
  ["Parchment", "#f9edda", "#1c2342", "#e54a22"],
  ["Pistachio", "#e5ef95", "#113d36", "#42866b"],
  ["Iris", "#b8afff", "#241a41", "#f34325"],
  ["Charcoal", "#232220", "#f7ecd8", "#c6c2ad"],
];
const fields = [
  "headline",
  "copy",
  "layout",
  "font",
  "motif",
  "zoom",
  "x",
  "y",
];
function page(
  headline = "",
  copy = "",
  color = 2,
  motif = "None",
  layout = "Journal",
  font = "Editorial",
) {
  return {
    headline,
    copy,
    color,
    motif,
    layout,
    font,
    x: 50,
    y: 50,
    zoom: 100,
    photo: "",
  };
}
const sample = () => [
  page("Night Tide", "Field notes from the coast", 0, "Horizon", "Cover"),
  page(
    "Six o’clock",
    "The sun disappears behind the ferry. A breeze picks up. The flags outside the fish market all point home.",
    2,
    "Moon",
  ),
  page("Breakwater", "The last boat out", 1, "Orbit", "Print"),
  page(
    "Between waves",
    "A gull hangs in the one spot where the wind runs backwards.",
    3,
    "None",
    "Type",
    "Italic",
  ),
  page("Sea asters", "Salt in the leaves", 2, "Bloom", "Cover", "Grotesk"),
  page(
    "Offshore",
    "An hour later the harbour is a handful of dots. Each one a window with a light on.",
    4,
    "Horizon",
  ),
  page("High water", "A full moon at the pier", 5, "Moon", "Print"),
  page("Low light", "A pocket edition  /  No. 01", 1, "Orbit", "Print"),
];
// Follow the perimeter clockwise from the lower right after the slit is cut.
const sheet = [4, 3, 2, 1, 5, 6, 7, 0];
const spreads = [
  [7, 0],
  [1, 2],
  [3, 4],
  [5, 6],
];
const names = [
  "Front cover",
  "Page 2",
  "Page 3",
  "Page 4",
  "Page 5",
  "Page 6",
  "Page 7",
  "Back cover",
];
let pages = sample(),
  index = 0,
  flat = false,
  history = [],
  cache = new Map(),
  busy = false;
let dirty = false;
const imageOf = (p) => p.photo && cache.get(p.photo);
function draw(p, n, width = 810) {
  const canvas = document.createElement("canvas"),
    W = 540,
    H = $("#paper").value === "A4" ? 764 : 835;
  canvas.width = width;
  canvas.height = Math.round((H * width) / W);
  const g = canvas.getContext("2d");
  g.scale(width / W, width / W);
  const [_, base, ink, accent] = inks[p.color];
  const font = { Editorial: "Book", Grotesk: "Tight", Italic: "Slant" }[p.font];
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  const circle = (x, y, r, color) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  };
  const art = (y, h) => {
    g.save();
    g.beginPath();
    g.rect(0, y, W, h);
    g.clip();
    g.translate(0, y);
    const image = imageOf(p);
    if (image) {
      const scale =
        (Math.max(W / image.width, h / image.height) * p.zoom) / 100;
      const w = image.width * scale,
        k = image.height * scale;
      g.drawImage(image, ((W - w) * p.x) / 100, ((h - k) * p.y) / 100, w, k);
    } else {
      g.scale(1, h / 490);
      if (p.motif === "Horizon") {
        circle(343, 167, 139, accent);
        for (let row = 0; row < 54; row++) {
          g.beginPath();
          for (let x = -5; x < 551; x += 4) {
            const a = row * 0.09,
              v =
                197 +
                row * 7 +
                Math.sin(x / 71 + a) * 25 +
                Math.sin(x / 37 - a) * 11 +
                Math.cos(x / 136 + a) * 44;
            g.lineTo(x, v);
          }
          g.lineTo(550, 610);
          g.lineTo(-5, 610);
          g.closePath();
          g.fillStyle = base;
          g.fill();
          g.strokeStyle = ink;
          g.lineWidth = 2.4;
          g.stroke();
        }
        for (const [x, y] of [
          [72, 95],
          [177, 39],
          [143, 166],
          [503, 50],
        ]) {
          g.beginPath();
          g.moveTo(x - 9, y);
          g.lineTo(x + 9, y);
          g.moveTo(x, y - 9);
          g.lineTo(x, y + 9);
          g.lineWidth = 2;
          g.stroke();
        }
      }
      if (p.motif === "Moon") {
        circle(270, 245, 198, ink);
        circle(338, 211, 150, base);
        circle(375, 160, 76, accent);
        for (let x = 60; x <= 480; x += 11) {
          g.fillStyle = base;
          g.fillRect(x, 240, 3, 250);
        }
      }
      if (p.motif === "Orbit" || p.motif === "Bloom") {
        g.translate(270, 245);
        g.strokeStyle = ink;
        g.lineWidth = 2.6;
        for (let i = 0; i < 52; i++) {
          const bloom = p.motif === "Bloom";
          g.rotate((Math.PI * 2) / 52);
          g.beginPath();
          g.ellipse(
            70 + Math.sin((i * Math.PI) / 13) * 20,
            bloom ? 0 : 36,
            bloom ? 136 : 156,
            bloom ? 61 : 95,
            (i * Math.PI) / (bloom ? 13 : 26),
            0,
            2 * Math.PI,
          );
          g.stroke();
        }
        circle(0, 0, 38, accent);
      }
    }
    g.restore();
  };
  const label = (text, x, y, align = "left") => {
    g.fillStyle = ink;
    g.font = "630 16px Tight";
    g.textAlign = align;
    g.fillText(text, x, y, 392);
  };
  function textBox(str, face, size, y, h, align = "left", weight = 400) {
    if (!str) return;
    let lines;
    if (str.split("\n").length * 10 > h) str = str.replace(/\s+/g, " ").trim();
    for (; size >= 5; size--) {
      g.font = weight + " " + size + "px " + face;
      lines = [];
      for (let line of str.split("\n")) {
        let current = "";
        for (const word of line.split(/\s+/)) {
          const next = current ? current + " " + word : word;
          if (current && g.measureText(next).width > 450) {
            lines.push(current);
            current = word;
          } else current = next;
          if (g.measureText(current).width > 450) {
            let piece = "";
            for (const ch of current) {
              if (g.measureText(piece + ch).width > 450) {
                lines.push(piece);
                piece = "";
              }
              piece += ch;
            }
            current = piece;
          }
        }
        lines.push(current);
      }
      if (lines.length * size * 1.12 <= h) break;
    }
    const lineH = Math.max(5, size) * 1.12;
    g.textAlign = align;
    g.fillStyle = ink;
    g.textBaseline = "middle";
    lines.forEach((line, j) =>
      g.fillText(
        line,
        align === "center" ? W / 2 : 42,
        y +
          h / 2 +
          (j - (lines.length - 1) / 2) * Math.min(lineH, h / lines.length),
        450,
      ),
    );
    g.textBaseline = "alphabetic";
  }
  if (p.layout === "Cover") {
    textBox(p.copy, "Tight", 21, 28, 57, "center", 540);
    textBox(p.headline, font, 142, 85, 171, "center");
    art(265, H - 265);
  } else if (p.layout === "Print") {
    art(26, H - 173);
    textBox(p.headline, font, 59, H - 137, 72, "center");
    textBox(p.copy, "Tight", 18, H - 65, 48, "center");
  } else if (p.layout === "Type") {
    textBox(p.headline, font, 142, 32, H * 0.58);
    g.fillStyle = accent;
    g.fillRect(42, H * 0.65, 456, 4);
    textBox(p.copy, "Tight", 32, H * 0.68, H * 0.26);
  } else {
    label(String(n + 1).padStart(2, "0"), 42, 51);
    const artwork = p.photo || p.motif !== "None";
    if (artwork) art(68, H * 0.36);
    const start = artwork ? H * 0.46 : 78;
    textBox(p.headline, font, 77, start, 120);
    textBox(p.copy, "Tight", 32, start + 120, H - start - 166);
  }
  return canvas;
}
function current() {
  return pages[index];
}
function announce(msg) {
  $("#status").textContent = msg;
}
function remember() {
  history.push({ pages: pages.map((p) => ({ ...p })), index });
  if (history.length > 20) history.shift();
  $("#undo").disabled = false;
  dirty = true;
  announce("Unsaved changes");
}
function change(fn) {
  remember();
  fn();
  render();
}
function choose(n) {
  index = (n + 8) % 8;
  render();
  $("#pages button[aria-pressed=true]").scrollIntoView({
    block: "nearest",
    inline: "nearest",
  });
}
function control(text, run) {
  const b = document.createElement("button");
  b.onclick = run;
  b.textContent = text;
  return b;
}
function preview() {
  const row = spreads.find((s) => s.includes(index)),
    set = flat ? sheet : row;
  const book = $("#book");
  book.className = flat ? "flat" : "";
  book.style.setProperty("--ratio", $("#paper").value === "A4" ? 1.414 : 1.294);
  book.replaceChildren(
    ...set.map((n) => {
      const b = control("", () => {
        if (flat) flat = false;
        choose(n);
      });
      b.setAttribute("aria-label", "Edit " + names[n]);
      b.append(draw(pages[n], n));
      return b;
    }),
  );
  $("#caption").textContent = flat
    ? "Cut the dashed line"
    : row[1] === 0
      ? "Back / Front"
      : row[0] + 1 + " — " + (row[1] + 1);
  $("#spreads").setAttribute("aria-pressed", !flat);
  $("#flat").setAttribute("aria-pressed", flat);
  $("#prev").disabled = $("#next").disabled = flat;
}
function syncArt() {
  $("#crop").hidden = $("#remove").hidden = !current().photo;
  $("#art-label").hidden = !!current().photo;
  $("#add").textContent = current().photo ? "Replace image" : "Add image";
  $("#hint").textContent =
    current().layout === "Type"
      ? "Type uses text only. Choose another layout for artwork."
      : "Drop a photo on the book or choose a JPEG, PNG or WebP. Images stay on this device.";
}
function render() {
  const active = document.activeElement.closest("#pages, #palette");

  const referenced = new Set(
    [...pages, ...history.flatMap((state) => state.pages)].map((p) => p.photo),
  );
  for (const key of cache.keys()) if (!referenced.has(key)) cache.delete(key);
  const p = current();
  $("#pages").replaceChildren(
    ...pages.map((p, n) => {
      const b = control(
        n === 0 ? "Front" : n === 7 ? "Back" : String(n + 1),
        () => choose(n),
      );
      b.setAttribute("aria-pressed", n === index);
      b.prepend(draw(p, n, 156));
      return b;
    }),
  );
  $("#page-title").textContent = names[index];
  $("#earlier").disabled = index === 0;
  $("#later").disabled = index === 7;
  fields.forEach((k) => ($("#" + k).value = p[k]));
  $("#palette").replaceChildren(
    ...inks.map(([title, a, b, c], i) => {
      const swatch = control("", () => change(() => (p.color = i)));
      swatch.type = "button";
      swatch.style.background =
        "linear-gradient(135deg," + a + " 58%," + c + " 58% 79%," + b + " 79%)";
      swatch.title = title;
      swatch.setAttribute("aria-label", title);
      swatch.setAttribute("aria-pressed", i === p.color);
      return swatch;
    }),
  );
  syncArt();
  preview();
  active?.querySelector("[aria-pressed=true]")?.focus({ preventScroll: true });
}
function shift(step) {
  const next = index + step;
  if (!pages[next]) return;
  change(() => {
    const p = current();
    pages[index] = pages[next];
    pages[next] = p;
    index = next;
  });
}
$("#earlier").onclick = () => shift(-1);
$("#later").onclick = () => shift(1);
function turn(step) {
  const i = spreads.findIndex((s) => s.includes(index));
  flat = false;
  choose(spreads[(i + 4 + step) % 4][step < 0 ? 1 : 0]);
}
$("#prev").onclick = () => turn(-1);
$("#next").onclick = () => turn(1);
$("#flat").onclick = () => {
  flat = true;
  preview();
};
$("#spreads").onclick = () => {
  flat = false;
  preview();
};
$("#undo").onclick = () => {
  if (!history.length) return;
  ({ pages, index } = history.pop());
  $("#undo").disabled = !history.length;
  dirty = true;
  announce("Unsaved changes");
  render();
};
document.onkeydown = (e) => {
  if ($("dialog").open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))
    return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $("#undo").click();
  }
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    turn(e.key === "ArrowRight" ? 1 : -1);
  }
};
for (const key of fields) {
  const field = $("#" + key);
  let editing = false;
  field.oninput = () => {
    if (!editing) remember();
    editing = true;
    current()[key] = field.type === "range" ? field.valueAsNumber : field.value;
    syncArt();
    preview();
    $("#pages button[aria-pressed=true] canvas").replaceWith(
      draw(current(), index, 156),
    );
  };
  field.onchange = field.onblur = () => (editing = false);
}
$("#clear").onclick = () => change(() => (pages[index] = page()));
$("#remove").onclick = () => change(() => (current().photo = ""));
$("#add").onclick = () => $("#photo").click();
function loading(state) {
  busy = state;
  for (const id of [
    "#save",
    "#print",
    "#go",
    "#open",
    "#add",
    "#remove",
    "#clear",
  ])
    $(id).disabled = state;
  if (state) announce("Loading…");
}
// Fold writes JPEGs from canvas. Read the frame size before allocating decoded pixels.
function checkJPEG(url) {
  const bytes = atob(url.slice(url.indexOf(",") + 1));
  const word = (i) => bytes.charCodeAt(i) * 256 + bytes.charCodeAt(i + 1);
  if (word(0) !== 0xffd8) throw Error();
  for (let i = 2; i + 8 < bytes.length; ) {
    if (bytes.charCodeAt(i) !== 255) throw Error();
    const marker = bytes.charCodeAt(i + 1),
      length = word(i + 2);
    if (length < 2 || i + length + 2 > bytes.length || marker === 0xda)
      throw Error();
    if ([192, 193, 194].includes(marker)) {
      const width = word(i + 7),
        height = word(i + 5);
      if (!width || !height || Math.max(width, height) > 1900) throw Error();
      return;
    }
    i += 2 + length;
  }
  throw Error();
}
async function decode(url) {
  const im = new Image();
  im.src = url;
  await im.decode();
  return im;
}
async function addPhoto(file) {
  if (busy || !file) return;
  const target = current();
  loading(true);
  try {
    if (
      !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
      file.size > 15000000
    )
      throw Error();
    const im = await createImageBitmap(file);
    const c = document.createElement("canvas"),
      r = Math.min(1, 1900 / Math.max(im.width, im.height));
    c.width = Math.max(1, im.width * r);
    c.height = Math.max(1, im.height * r);
    const g = c.getContext("2d");
    g.fillStyle = "white";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, 0, 0, c.width, c.height);
    im.close();
    const photo = c.toDataURL("image/jpeg", 0.87);
    cache.set(photo, await decode(photo));
    if (pages.includes(target))
      change(() => {
        Object.assign(target, { photo, x: 50, y: 50, zoom: 100 });
        if (target.layout === "Type") target.layout = "Print";
      });
  } catch {
    console.error(
      JSON.stringify({
        version: "1.0",
        operation: "image",
        code: "INVALID_IMAGE",
      }),
    );
    announce("Choose an image under 15 MB");
  } finally {
    loading(false);
  }
}
$("#photo").onchange = (e) => {
  addPhoto(e.target.files[0]);
  e.target.value = "";
};
$(".surface").ondragover = (e) => e.preventDefault();
$(".surface").ondrop = (e) => {
  e.preventDefault();
  addPhoto(e.dataTransfer.files[0]);
};
$("#save").onclick = () => {
  const a = document.createElement("a");
  a.download =
    (pages[0].headline.replace(/[^\p{L}\p{N}]+/gu, "-") || "Zine") +
    ".fold.json";
  a.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ version: 1, paper: $("#paper").value, pages })],
      { type: "application/json" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  dirty = false;
  announce("Project downloaded");
};
$("#open").onclick = () => $("#project").click();
$("#project").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file || busy) return;
  loading(true);
  try {
    if (file.size > 48000000) throw Error();
    const data = JSON.parse(await file.text());
    if (
      data.version !== 1 ||
      !["A4", "US Letter"].includes(data.paper) ||
      !Array.isArray(data.pages) ||
      data.pages.length !== 8
    )
      throw Error();
    const loaded = new Map();
    const next = [];
    for (const p of data.pages) {
      if (
        !Number.isInteger(p.color) ||
        !inks[p.color] ||
        typeof p.photo !== "string"
      )
        throw Error();
      const valid = page();
      valid.color = p.color;
      for (const k of fields) {
        const control = $("#" + k),
          v = p[k];
        if (
          control.type === "range"
            ? !Number.isInteger(v) || v < +control.min || v > +control.max
            : typeof v !== "string" ||
              (control.options
                ? !Array.from(control.options).some((o) => o.value === v)
                : v.length > control.maxLength)
        )
          throw Error();
        valid[k] = v;
      }
      if (p.photo) {
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo))
          throw Error();
        checkJPEG(p.photo);
        const im = await decode(p.photo);
        if (Math.max(im.width, im.height) > 1900) throw Error();
        loaded.set(p.photo, im);
        valid.photo = p.photo;
      }
      next.push(valid);
    }
    if (dirty && !confirm("Replace your unsaved work with this zine?")) return announce("Unsaved changes");
    pages = next;
    cache = loaded;
    history = [];
    $("#undo").disabled = true;
    flat = false;
    index = 0;
    dirty = false;
    $("#paper").value = data.paper;
    paperSize();
    render();
    announce("Opened project");
  } catch {
    console.error(
      JSON.stringify({
        version: "1.0",
        operation: "open",
        code: "INVALID_FILE",
      }),
    );
    announce("Choose a valid Fold file");
  } finally {
    loading(false);
  }
};
function paperSize() {
  const a4 = $("#paper").value === "A4";
  $("#paperSize").textContent =
    "@page {size:" + (a4 ? "A4" : "letter") + " landscape;margin:0}";
  $("#output").style.cssText = a4
    ? "width:296.8mm;height:209.8mm"
    : "width:10.99in;height:8.49in";
}
$("#paper").onchange = () => {
  paperSize();
  render();
  dirty = true;
  announce("Unsaved changes");
};
$("#guide").onclick = $("#print").onclick = () => $("dialog").showModal();
$("#close").onclick = () => $("dialog").close();
$("#go").onclick = () => {
  $("dialog").close();
  window.print();
};
window.onbeforeprint = () =>
  $("#output").replaceChildren(
    ...sheet.map((n) => {
      // A raster copy prevents per-panel scaling differences in Chromium’s PDF path.
      const image = new Image();
      image.src = draw(pages[n], n, 960).toDataURL("image/png");
      return image;
    }),
  );
window.onafterprint = () => $("#output").replaceChildren();
window.onbeforeunload = (e) => {
  if (dirty || busy) {
    e.preventDefault();
    e.returnValue = true;
  }
};
paperSize();
render();
Promise.all(
  ["Book", "Slant", "Tight"].map((f) => document.fonts.load("20px " + f)),
).then(render);
