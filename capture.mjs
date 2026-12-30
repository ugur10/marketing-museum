import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const html = await readFile("index.html", "utf8");
const browser = await chromium.launch({ headless: true });
try {
  await mkdir("docs", { recursive: true });
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 960 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.route("https://preview.test/**", (route) =>
      route.fulfill({ contentType: "text/html; charset=utf-8", body: html }),
    );
    await page.route("**/type.css", r=>r.fulfill({path:"type.css",contentType:"text/css"}));
    await page.goto("https://preview.test/marketing-museum/");
    const capture = async (name) => {
      assert.deepEqual(errors, []);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await page.screenshot({
        path: "docs/" + name + "-" + width + ".png",
        fullPage: true,
      });
    };
    await page.locator("h1").waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await capture("home");
    if (width === 1440) {
      await page.screenshot({path:"docs/overview.png"});
      for (let i = 0; i < 25; i++) {
        await page.locator(".item").nth(i).press("Enter");
        await page.getByText("Customer insight", { exact: true }).waitFor();
        await page
          .getByText("← Back to collection", { exact: true })
          .press("Enter");
        assert.equal(await page.locator(".item").nth(i).evaluate(el => el===document.activeElement),true);
      }
    }
    await page.locator(".highlights button").last().press("Enter");
    await page.locator(".poster>button").press("Enter");
    const proof=page.locator("#printRoom");
    await proof.locator(".proofArt").press("Enter");
    assert.equal(await proof.locator(".proofArt").getAttribute("aria-pressed"),"true");
    await proof.locator(".proofArt").press("ArrowRight");
    assert.equal(await proof.locator(".proofArt").evaluate(el=>el.style.getPropertyValue("--pivot")),"75% 50%");
    await proof.locator(".proofArt").press("Enter");
    const art=proof.getByRole("button",{name:"Artwork"});
    await art.click();
    assert.equal(await proof.locator(".print>g").evaluate(el=>getComputedStyle(el).opacity),"0");
    await art.click();
    const currentTitle=await proof.locator("h2").innerText();
    await proof.getByRole("button",{name:"Next poster"}).press("Enter");
    assert.notEqual(await proof.locator("h2").innerText(),currentTitle);
    await proof.getByRole("button",{name:"Previous poster"}).press("Enter");
    assert.equal(await proof.locator("h2").innerText(),currentTitle);
    await page.keyboard.press("Escape");
    await page.locator("article>button").first().click();
    await page.locator(".eras button").last().press("Enter");
    assert.ok(await page.locator(".eras button").last().evaluate(el=>el===document.activeElement));
    await page.locator('[data-tour="Missteps"]').press("Enter");
    assert.equal(await page.locator(".item:visible").count(), 3);
    await page.keyboard.press("Enter");
    await page.locator(".room-nav button").last().click();
    assert.equal(await page.locator(".room-nav b").innerText(), "2 / 3");
    await page.getByText("Compare two", { exact: false }).click();
    await page.getByLabel("Study 1").selectOption("3");
    await page.getByText("Wrapped", { exact: true }).waitFor();
    await capture("detail");
    await page.close();
  }
} finally {
  await browser.close();
}
