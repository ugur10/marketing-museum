import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const js = html.split("<script>")[1].split("</script>")[0];

// Each test gets a new storage partition and minimal document.
function check(name, scenario) {
  test(name, () => {
    const nodes = new Map();
    const storage = new Map();
    const document = {
      querySelector(key) {
        if (!nodes.has(key)) nodes.set(key, { querySelector: () => null });
        return nodes.get(key);
      },
      querySelectorAll: () => [],
    };
    runInNewContext(js + "\n" + scenario, {
      assert,
      document,
      window: { scrollTo() {} },
      confirm: () => true,
      localStorage: {
        getItem: (k) => storage.get(k),
        setItem: (k, v) => storage.set(k, v),
      },
    });
  });
}

check(
  "25 illustrated studies and original links",
  `
  assert.equal(exhibits.length,25);
  exhibits.forEach((e,i)=>{assert.match(e[9],/^https:/);
  assert.match(art(i),/<svg/)})
`,
);

check(
  "Identity navigation stays in the collection",
  `
  gallery('Identity');
  openCase(1);
  assert.match(root.innerHTML,/Next · Spotify/)
`,
);

check(
  "Search by title and year",
  `
  search='jacket';
  assert.ok(matches(2));
  assert.ok(!matches(0));
  search='2019';
  assert.ok(matches(5))
`,
);

check(
  "Draft persists as plain text",
  `
  openCase(2);
  document.querySelector('#draft').oninput({target:{value:'<title>'}});
  gallery('Saved');
  assert.match(root.innerHTML,/Patagonia/);
  openCase(2);
  assert.equal(document.querySelector('#draft').value,'<title>');
  assert.equal(loadData(key,{})[2].saved,true)
`,
);

check(
  "Removal clears the saved item",
  `
  openCase(3);
  saveNote();
  saveNote();
  assert.equal(notes[3],undefined)
`,
);

check(
  "Comparison avoids duplicate campaigns",
  `
  document.querySelector('#choice0').value='3'
  document.querySelector('#choice1').value='3'
  pair(0)
  assert.match(document.querySelector('#study0').innerHTML,/Wrapped/)
  assert.match(document.querySelector('#study1').innerHTML,/Shot on iPhone/)
`,
);
check(
  "timeline and lessons",
  `assert.ok(exhibits.length>=25);assert.ok(exhibits.filter(e=>e[3]==='Missteps').length>=3);assert.equal(timeline()[0],6)`,
);
check(
  "The 1980s show Nike alongside the new studies",
  `
era=1980
assert.ok(matches(0))
assert.ok(!matches(1))
assert.equal(timeline().filter(matches).length,4)
openCase(13)
assert.match(root.innerHTML,/Next · Nike/)
assert.match(root.innerHTML,/Positioning &amp; lesson/)
`,
);
check("Highlights are real exhibits, hidden in the notebook", `
 gallery("All")
 assert.match(root.innerHTML,/class="highlights"/)
 gallery("Saved")
 assert.doesNotMatch(root.innerHTML,/class="highlights"/)
`)

check("The full print is available directly from every exhibit",`
  openCase(3)
  assert.match(root.innerHTML,/id="printRoom"/)
  assert.match(root.innerHTML,/View full poster/)
`)

check("Print room steps through the filtered timeline and wraps in either direction", `
 gallery("Identity")
 const studies=timeline().filter(j=>exhibits[j][3]==="Identity")
 openCase(studies[0])
 assert.match(root.innerHTML,/aria-label="Next poster"/)
 assert.ok(root.innerHTML.includes("turnPrint("+studies.at(-1)+",-1)"))
 assert.ok(root.innerHTML.includes("turnPrint("+studies[1]+",1)"))
`)

check("Featured prints wrap through all 25 works without changing the collection", `
 const seen = new Set()
 filter = 'Restraint'
 const before = timeline()
 for(let i=0;i<25;i++) {
   seen.add(featuredAt(i))
   assert.ok(featuredPrints(i).includes(exhibits[featuredAt(i)][0]))
 }
 assert.equal(seen.size,25)
 assert.equal(featuredAt(-1),featuredAt(24))
 assert.equal(featuredAt(25),featuredAt(0))
 assert.deepEqual(timeline(),before)
 assert.equal(filter,'Restraint')
`)
