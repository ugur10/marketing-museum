import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
});
try {
  for (const width of [1280, 320]) {
    const page = await browser.newPage({
      offline: true,
      viewport: { width, height: 810 },
      reducedMotion: "reduce",
    });
    const errors = [],
      logs = [];
    page.on("console", (event) => {
      if (event.type() === "error") logs.push(event.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push("network access");
    });
    page.setDefaultTimeout(5000);
    await page.goto(new URL("./index.html", import.meta.url).href);
    await page.evaluate(() => document.fonts.ready);
    const q = (s) => page.locator(s);
    assert.equal(await q("#pages button").count(), 8);
    await q("#headline").fill("Test Ω");
    await q("#next").click();
    await q("#prev").click();
    assert.equal(await q("#headline").inputValue(), "Test Ω");
    await q("#later").click();
    assert.equal(await q("#page-title").innerText(), "Page 2");
    await q("#undo").click();
    assert.equal(await q("#page-title").innerText(), "Front cover");
    await q("#flat").click();
    assert.deepEqual(
      await q("#book button").evaluateAll((bs) => bs.map((b) => b.ariaLabel)),
      [
        "Edit Page 5",
        "Edit Page 4",
        "Edit Page 3",
        "Edit Page 2",
        "Edit Page 6",
        "Edit Page 7",
        "Edit Back cover",
        "Edit Front cover",
      ],
    );
    for (const paper of ["A4", "US Letter"]) {
      await q("#paper").selectOption(paper);
      const file = await page.pdf({
        preferCSSPageSize: true,
        printBackground: true,
        path:
          process.env.FOLD_PDF && width === 1280
            ? process.env.FOLD_PDF + "/" + paper + ".pdf"
            : undefined,
      });
      assert.equal(
        (file.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length,
        1,
      );
    }
    await q("#spreads").click();
    const fixture = await q("#book canvas").first().screenshot();
    await page.evaluate(() => {
      const load = window.createImageBitmap;
      window.createImageBitmap = (file) =>
        new Promise((resolve) => {
          window.resumeLoad = () => resolve(load.call(window, file));
        });
    });
    await q("#photo").setInputFiles({
      name: "sample.png",
      mimeType: "image/png",
      buffer: fixture,
    });
    for (const control of ["#open", "#print", "#save", "#add"])
      assert(await q(control).isDisabled());
    await page.evaluate(() => window.resumeLoad());
    await q("#crop").waitFor();
    await q("#zoom").press("End");
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      q("#save").click(),
    ]);
    const raw = await readFile(await dl.path(), "utf8");
    assert.equal(JSON.parse(raw).pages[0].zoom, 300);
    await q("#project").setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"version":1}'),
    });
    await q("#status").getByText("Choose a valid Fold file").waitFor();
    assert.equal(await q("#headline").inputValue(), "Test Ω");
    await page.reload();
    await q("#project").setInputFiles({
      name: "saved.json",
      mimeType: "application/json",
      buffer: Buffer.from(raw),
    });
    await q("#crop").waitFor();
    assert.equal(await q("#zoom").inputValue(), "300");
    await q("#pages button").first().press("Enter");
    assert(
      await q("#pages button")
        .first()
        .evaluate((el) => el === document.activeElement),
    );
    await q("#print").click();
    assert(await q("dialog").isVisible());
    await page.keyboard.press("Escape");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(
      logs.map((l) => JSON.parse(l)),
      [{ version: "1.0", operation: "open", code: "INVALID_FILE" }],
    );
    assert.deepEqual(errors, []);
    console.log("Passed at", width);
    await page.close();
  }
} finally {
  await browser.close();
}
