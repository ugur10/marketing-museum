# <img src="docs/mark.svg" width="34" height="34" align="center" alt="">  Marketing Museum

Explore 25 campaigns. Design a poster, a square post and a story in one sitting.

**[Open Poster Press →](https://ugur10.github.io/marketing-museum/press/)** · [Explore the collection](https://ugur10.github.io/marketing-museum/)

**[Fold](https://ugur10.github.io/marketing-museum/fold/)** · Turn your prints into an eight-page zine. [Source](fold/)

[![Turning an orbital print into a seascape, changing the type and trying a new palette in Poster Press](docs/demo.gif)](https://ugur10.github.io/marketing-museum/press/)

<details>
<summary>Usage and local setup</summary>

Use the arrow keys on the featured poster to flip through the archive, or browse by era and theme. Each campaign includes sources, an original illustration and the customer insight behind it. In the [print room](docs/print-room.gif), separate the type from the art. Your notes stay in this browser.

In Poster Press, drag the art or use the arrow keys. Open **Design files** for six creative briefs and a shelf of your own prints. The shelf stays in this browser. Choose **Campaign kit** for a ZIP with three 2160 px wide PNGs and an editable design file.

[Poster examples](docs/editions.jpg) · [Poster index](docs/home-1440.png) · [Mobile](docs/home-390.png)

Open `index.html` in a browser. No installation required.

Run `node --test` with Node.js 22+. To refresh the screenshots, install Playwright with `npm install --no-save --package-lock=false playwright@1.56.1`, then run `npx playwright install chromium` followed by `node capture.mjs` and `node press-check.mjs`.

</details>

The [MIT License](LICENSE) covers the museum and Poster Press code. Ugur Yavas retains rights to the original editorial text and illustrations. Campaign material and trademarks belong to their respective owners. [Font notices](type.css)
