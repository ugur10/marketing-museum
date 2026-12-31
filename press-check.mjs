import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ offline: true, reducedMotion: "reduce" });
  const errors = [],
    logs = [];
  page.on("pageerror", (e) => errors.push(e));
  page.on("console", (m) => {
    if (m.type() === "error") logs.push(m.text());
  });
  await page.goto(new URL("index.html", import.meta.url).href);
  await page.click('a[href*="press/"]');
  await page.waitForURL("**/press/index.html", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const design = () => page.evaluate(() => ({ ...d }));
  const initial = await design();
  assert.equal(await page.locator("#kit").count(), 1);
  await page.locator("#kit").press("Enter");
  assert.equal(await page.locator("#sheets canvas").count(), 3);
  const [kit] = await Promise.all([page.waitForEvent("download"), page.click("#pack")]);
  const data = await readFile(await kit.path());
  let at = 0;
  for (const [name, height] of [["Poster.png",2700], ["Square.png",2160], ["Story.png",3840], ["Design.press.json",0]]) {
    assert.equal(data.readUInt32LE(at), 0x04034b50);
    const length = data.readUInt32LE(at+18), start = at+30+data.readUInt16LE(at+26);
    assert.equal(data.toString("utf8",at+30,start),name);
    if (height) assert.deepEqual([data.readUInt32BE(start+16),data.readUInt32BE(start+20)],[2160,height]);
    else assert.deepEqual(JSON.parse(data.toString("utf8",start,start+length)).design,initial);
    at = start + length;
  }
  assert.equal(data.readUInt32LE(at),0x02014b50);
  assert.equal(data.readUInt32LE(data.length-22),0x06054b50);
  await page.keyboard.press("Escape");
  assert.deepEqual(await design(), initial);
  await page.evaluate(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    let previews = 0;
    HTMLCanvasElement.prototype.getContext = function (...args) {
      if (this.width === 360 && ++previews === 2) {
        HTMLCanvasElement.prototype.getContext = context;
        return null;
      }
      return context.apply(this, args);
    };
  });
  await page.click("#kit");
  assert(await page.locator("#campaign").isHidden());
  assert.deepEqual(JSON.parse(logs.shift()), { version: "1.1.0", operation: "campaign", code: "PREVIEW_FAILED" });
  assert.equal(initial.title, "Offbeat");
  for (const width of [320, 390, 760, 780, 950, 1380]) {
    await page.setViewportSize({ width, height: 740 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const box = await page.locator("#art").boundingBox();
    assert(box.width >= 200 && box.y + box.height < 740);
  }
  await page.fill("#title", "Ú & Co. <studio> 1234567890123456789");
  await page.click(".looks :nth-child(2)");
  assert.equal((await design()).title.length, 32);
  await page.click('[aria-label="Lake"]');
  await page.click("#undo");
  assert.equal((await design()).paper, 0);
  await page.click("#redo");
  assert.equal((await design()).paper, 3);
  await page.focus("#art");
  await page.keyboard.press("Shift+ArrowDown");
  assert.equal((await design()).y, 5);
  const art = await page.locator("#art").boundingBox();
  await page.mouse.move(art.x + 90, art.y + 80);
  await page.mouse.down();
  await page.mouse.move(art.x + 200, art.y + 150);
  await page.mouse.up();
  assert((await design()).x > 0);
  await page.click("#center");
  assert.equal((await design()).x, 0);
  await page.click('[aria-label="Italic serif"]');
  const beforeSave = await design();
  await page.click("#files");
  assert(await page.locator("#design-file").isHidden());
  const [project] = await Promise.all([page.waitForEvent("download"), page.click("#save-design")]);
  assert(project.suggestedFilename().endsWith(".press.json"));
  await page.fill("#title", "A different poster");
  await page.click("#files");
  await page.setInputFiles("#design-file", await project.path());
  await page.waitForSelector("#folio", { state: "hidden" });
  assert.deepEqual(await design(), beforeSave);
  await page.click("#undo");
  assert.equal((await design()).title, "A different poster");
  await page.click("#redo");
  assert.deepEqual(await design(), beforeSave);
  await page.click("#files");
  await page.setInputFiles("#design-file", {
    name: "bad.json", mimeType: "application/json", buffer: Buffer.from("private-example"),
  });
  await page.waitForSelector("#file-error:not(:empty)");
  assert.deepEqual(await design(), beforeSave);
  assert.deepEqual(JSON.parse(logs.shift()), { version: "1.0.0", operation: "open", code: "INVALID_DESIGN" });
  await page.keyboard.press("Escape");
  for (const [format, height] of [
    ["Poster", 2700],
    ["Square", 2160],
    ["Story", 3840],
  ]) {
    await page.getByRole("button", { name: format, exact: true }).click();
    const [file] = await Promise.all([page.waitForEvent("download"), page.click("#export")]);
    const data = await readFile(await file.path());
    assert.equal(data.subarray(1, 4).toString(), "PNG");
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [2160, height]);
  }
  await page.setViewportSize({ width: 320, height: 655 });
  await page.fill("#title", "never_record_this");
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = (cb) => cb(null);
  });
  await page.click("#export");
  await page.waitForSelector("#msg:text('Export failed')");
  assert.deepEqual(
    logs.map((line) => JSON.parse(line)),
    [{ version: "1.0.0", operation: "export", code: "PNG_UNAVAILABLE" }],
  );
  assert.equal(await page.inputValue("#title"), "never_record_this");
  const collected = await design();
  await page.click("#files");
  await page.click("#collect");
  await page.waitForSelector("#prints button");
  await page.click("#prints button");
  assert.equal(await page.innerText("#msg"), "Already editing this print");
  await page.reload();
  await page.fill("#title", "Another study");
  await page.click("#files");
  await page.click("#prints button");
  assert.deepEqual(await design(), collected);
  await page.click("#undo");
  assert.equal((await design()).title, "Another study");
  await page.click("#files");
  const prompt = await page.innerText("#assignment");
  await page.click("#next-task");
  assert.notEqual(await page.innerText("#assignment"), prompt);
  await page.click("#exit-files");
  await page.click("header a");
  await page.waitForSelector("[data-index]");
  assert.deepEqual(errors, []);
  console.log("Press navigation, editing, three PNG sizes and failed export passed");
} finally {
  await browser.close();
}
