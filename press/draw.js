// All measurements use a 1080-unit artboard. The master uses the same drawing at 2×.
const tau = Math.PI * 2;
const texture = document.createElement("canvas");
texture.width = texture.height = 256;
{
  const g = texture.getContext("2d");
  const data = g.createImageData(256, 256);
  let r = 583;
  for (let i = 0; i < data.data.length; i += 4) {
    r = (Math.imul(1664525, r) + 1013904223) >>> 0;
    const k = r >>> 24;
    data.data[i] = data.data[i + 1] = data.data[i + 2] = k;
    data.data[i + 3] = k > 128 ? 18 : 28;
  }
  g.putImageData(data, 0, 0);
}
function draw(canvas, d) {
  const c = canvas.getContext("2d", { alpha: false });
  const scale = canvas.width / 1080,
    h = frame(d.format)[1] / 2;
  const [, base, ink, accent, letter] = palettes[d.paper];
  const { sin, cos, PI } = Math;
  const n = d.density;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.fillStyle = base;
  c.fillRect(0, 0, 1080, h);
  const line = (x, y, u, v) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  const oval = (x, y, rx, ry, theta = 0) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, theta, 0, tau);
  };
  const colors = c.createLinearGradient(-370, -310, 365, 396);
  colors.addColorStop(0, accent);
  colors.addColorStop(0.36, ink);
  colors.addColorStop(0.73, ink);
  colors.addColorStop(1, accent);
  c.save();
  c.beginPath();
  c.rect(0, 94, 1080, h - 222);
  c.clip();
  c.translate(540 + d.x * 10, (h + (d.style === 0 ? 275 : 212)) / 2 + d.y * 10);
  const size = (h === 1080 ? 0.65 : h === 1920 ? 1.37 : 0.9) * (d.style === 2 ? 1.055 : 1);
  c.scale(size, size);
  c.rotate((d.turn * PI) / 180);
  c.fillStyle = c.strokeStyle = colors;
  if (d.style === 0) {
    // A twisted torus made of individual elliptical sheets.
    c.rotate(-0.52);
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n;
      oval(262 * cos(a), 216 * sin(a), 253, 98 + 39 * cos(a), a * 1.5 + 0.48);
      c.fillStyle = base;
      c.fill();
      c.lineWidth = 3.2 + 70 / n;
      c.stroke();
    }
  } else if (d.style === 1) {
    for (let i = 0; i < Math.ceil(n / 4); i++) {
      const a = (i * tau) / Math.ceil(n / 4);
      oval(260 * cos(a), 260 * sin(a), 211, 75 + 15 * sin(3 * a), a + 0.35);
      c.fill();
    }
    c.fillStyle = base;
    oval(0, 0, 147, 147);
    c.fill();
    c.fillStyle = letter;
    oval(0, 0, 93, 93);
    c.fill();
    c.fillStyle = base;
    oval(0, 0, 30, 30);
    c.fill();
  } else if (d.style === 2) {
    c.fillStyle = accent;
    oval(62, -141, 268, 268);
    c.fill();
    c.lineWidth = Math.min(13, 448 / n);
    c.strokeStyle = ink;
    for (let i = 0; i < n; i++) {
      c.beginPath();
      for (let x = -960; x <= 960; x += 8) {
        let t = i / n,
          y =
            t * 642 -
            195 +
            89 * sin(x * 0.005 + 4 * t) +
            53 * cos(x * 0.009 - 4 * t) +
            87 * sin(x * 0.0037 + t * 7);
        c.lineTo(x, y);
      }
      c.lineTo(960, 980);
      c.lineTo(-960, 980);
      c.closePath();
      c.fillStyle = base;
      c.fill();
      c.stroke();
    }
  } else {
    c.lineWidth = 4 + 100 / n;
    for (let i = 0; i < n; i++) {
      c.save();
      const t = i / n;
      c.translate(75 * sin(t * 5), 60 * cos(t * 6));
      c.rotate(t * PI * 0.86);
      const side = 682 * (1 - 0.89 * t);
      c.beginPath();
      c.roundRect(-side / 2, -side / 2, side, side, side * 0.19);
      c.stroke();
      c.restore();
    }
  }
  c.restore();
  c.fillStyle = c.strokeStyle = letter;
  function type(str, x, y, width, size, font, track = 0, align = "left") {
    if (!str.trim()) return;
    c.save();
    c.font = font.replace("SIZE", size + "px");
    c.letterSpacing = track + "px";
    c.textAlign = align;
    c.textBaseline = "alphabetic";
    const m = c.measureText(str);
    let k = Math.min(1, width / (m.width + Math.max(0, -track)));
    const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    if (height > size) k = Math.min(k, size / height);
    c.translate(x, y);
    c.scale(k, k);
    c.fillText(str, 0, 0);
    c.restore();
  }
  const sans = "650 SIZE Archivo,Arial,sans-serif";
  const headline = d.serif
    ? 'italic 400 SIZE "Instrument Serif",serif'
    : "880 SIZE Archivo,Arial,sans-serif";
  // Fit the ink bounds rather than the number of letters.
  if (d.title.trim()) {
    c.save();
    c.font = headline.replace("SIZE", "275px");
    c.letterSpacing = d.serif ? "-9px" : "-17px";
    const m = c.measureText(d.title.trim());
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const ht = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = Math.min(970 / Math.max(1, w), 216 / Math.max(1, ht));
    c.translate(
      54 + m.actualBoundingBoxLeft * k,
      100 + (216 - ht * k) / 2 + m.actualBoundingBoxAscent * k,
    );
    c.scale(k, k);
    c.strokeStyle = base;
    c.lineJoin = "round";
    c.lineWidth = 6;
    c.strokeText(d.title.trim(), 0, 0);
    c.fillText(d.title.trim(), 0, 0);
    c.restore();
  }
  type(d.subtitle.toUpperCase(), 55, 68, 871, 25, sans, 2);
  c.save();
  c.translate(998, 57);
  c.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    c.rotate(PI / 8);
    line(0, -26, 0, 26);
  }
  c.restore();
  c.lineWidth = 2;
  c.strokeStyle = letter;
  line(54, h - 110, 1026, h - 110);
  type(d.place, 54, h - 48, 472, 34, sans, -0.8);
  type(d.date, 1026, h - 48, 472, 34, sans, -0.8, "right");
  c.fillStyle = c.createPattern(texture, "repeat");
  c.fillRect(0, 0, 1080, h);
}
