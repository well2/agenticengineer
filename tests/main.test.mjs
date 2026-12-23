import assert from "node:assert/strict";
import test from "node:test";
import { createPage } from "./helpers/main-page.mjs";

test("initial header is expanded and the hero has no active section", () => {
  const page = createPage();
  assert.equal(page.elements.get("siteHead").classList.contains("scrolled"), false);
  assert.deepEqual(page.current(), []);
  assert.ok(page.links.every((link) => link.getAttribute("aria-current") === null));
});

test("header condenses only after the 30 pixel threshold", () => {
  const page = createPage();
  page.scrollTo(30);
  assert.equal(page.elements.get("siteHead").classList.contains("scrolled"), false);
  page.scrollTo(31);
  assert.equal(page.elements.get("siteHead").classList.contains("scrolled"), true);
});

test("header expands again during negative browser overscroll", () => {
  const page = createPage({ scrollY: 500 });
  page.scrollTo(-100);
  assert.equal(page.elements.get("siteHead").classList.contains("scrolled"), false);
});

test("a missing header does not prevent navigation and depth updates", () => {
  const page = createPage({ missing: ["siteHead"] });
  page.scrollTo(1000);
  assert.deepEqual(page.current(), ["#kovarna"]);
  assert.equal(page.elements.get("depthReadout").textContent, "−10,5 m");
});

test("halfway down the page displays Czech depth and moves the rail bucket", () => {
  const page = createPage();
  page.scrollTo(2000);
  assert.equal(page.elements.get("depthReadout").textContent, "−21,0 m");
  assert.equal(page.elements.get("railBucket").style.transform, "translate(-50%, 420px)");
});

test("English depth uses a decimal point", () => {
  const page = createPage({ lang: "en", scrollY: 1000 });
  assert.equal(page.elements.get("depthReadout").textContent, "−10.5 m");
});

test("depth clamps overscroll at both ends of the page", () => {
  const page = createPage();
  page.scrollTo(-200);
  assert.equal(page.elements.get("depthReadout").textContent, "−0,0 m");
  assert.equal(page.elements.get("railBucket").style.transform, "translate(-50%, 0px)");
  page.scrollTo(7000);
  assert.equal(page.elements.get("depthReadout").textContent, "−42,0 m");
  assert.equal(page.elements.get("railBucket").style.transform, "translate(-50%, 840px)");
});

test("a page with no scroll range has a finite zero depth", () => {
  for (const scrollHeight of [0, 800, 1000]) {
    const page = createPage({ scrollHeight });
    assert.equal(page.elements.get("depthReadout").textContent, "−0,0 m");
    assert.equal(page.elements.get("railBucket").style.transform, "translate(-50%, 0px)");
    assert.deepEqual(page.current(), []);
  }
});

test("the hidden rail skips updates and catches up when the viewport widens", () => {
  const page = createPage({ innerWidth: 1099, scrollY: 2000 });
  assert.equal(page.elements.get("depthReadout").textContent, "initial");
  assert.equal(page.elements.get("railBucket").style.transform, undefined);
  page.window.innerWidth = 1100;
  page.emit("resize");
  page.flush();
  assert.equal(page.elements.get("depthReadout").textContent, "−21,0 m");
});

test("missing optional rail elements do not break the page", () => {
  for (const missing of [["depthReadout"], ["railBucket"], ["depthReadout", "railBucket"]]) {
    const page = createPage({ missing });
    page.scrollTo(2100);
    assert.deepEqual(page.current(), ["#pribeh"]);
    assert.equal(page.elements.get("year").textContent, String(new Date().getFullYear()));
  }
});

test("navigation follows section position and maintains one accessible current link", () => {
  const page = createPage({ navigation: ["dno", "firmy", "kovarna", "pribeh"] });
  page.scrollTo(2000);
  assert.deepEqual(page.current(), ["#pribeh"]);
  assert.equal(page.elements.get("link-pribeh").getAttribute("aria-current"), "location");
  assert.equal(page.elements.get("link-kovarna").getAttribute("aria-current"), null);
  page.scrollTo(3000);
  assert.deepEqual(page.current(), ["#firmy"]);
  assert.equal(page.elements.get("link-pribeh").getAttribute("aria-current"), null);
});

test("returning to the hero clears the active link and aria-current", () => {
  const page = createPage({ navigation: ["top", "kovarna", "pribeh", "firmy", "dno"] });
  page.scrollTo(2000);
  page.scrollTo(0);
  assert.deepEqual(page.current(), []);
  assert.ok(page.links.every((link) => link.getAttribute("aria-current") === null));
});

test("the guide highlights its chapter and the step under the header independently", () => {
  const page = createPage({
    sections: { postup: 800, integrace: 2300 },
    topics: { kod: [1300, 500], overeni: [1800, 300] },
    scrollPaddingTop: "136px",
  });
  page.scrollTo(1164);
  assert.deepEqual(page.current(), ["#postup"]);
  assert.equal(page.elements.get("topic-kod").getAttribute("aria-current"), "location");
  page.scrollTo(1664);
  assert.deepEqual(page.current(), ["#postup"]);
  assert.equal(page.elements.get("topic-kod").getAttribute("aria-current"), null);
  assert.equal(page.elements.get("topic-overeni").getAttribute("aria-current"), "location");
  page.scrollTo(2300);
  assert.deepEqual(page.current(), ["#integrace"]);
  assert.ok(page.topicLinks.every(link => !link.classList.contains("active")));
});

test("topic tracking skips missing targets and clears the highlight in the space between steps", () => {
  const page = createPage({ topics: { broken: [0, null], kod: [900, 200], overeni: [1200, 300] } });
  page.scrollTo(800);
  assert.equal(page.elements.get("topic-kod").getAttribute("aria-current"), "location");
  page.scrollTo(1000);
  assert.ok(page.topicLinks.every(link => link.getAttribute("aria-current") === null));
  page.scrollTo(1100);
  assert.equal(page.elements.get("topic-overeni").getAttribute("aria-current"), "location");
});

test("switching languages preserves the visible deep link and follows a later step", () => {
  const page = createPage({
    sections: { postup: 600, integrace: 2400 }, topics: { kod: [900, 500], overeni: [1400, 500] },
    languageSwitch: true, hash: "#kod", scrollY: 800,
  });
  const language = page.elements.get("languageSwitch");
  assert.equal(language.hash, "#kod");
  page.scrollTo(1400);
  assert.equal(language.hash, "#overeni");
  page.scrollTo(2000);
  assert.equal(language.hash, "#postup");
  page.scrollTo(0);
  assert.equal(language.hash, "");
});

test("an unknown fragment is never forwarded to the translation, even after history changes", () => {
  const page = createPage({ languageSwitch: true, hash: "#unknown" });
  const language = page.elements.get("languageSwitch");
  assert.equal(language.hash, "");
  page.elements.get("kovarna").height = 900;
  page.window.scrollY = 850;
  page.window.location.hash = "#kovarna";
  page.emit("hashchange");
  page.flush();
  assert.equal(language.hash, "#kovarna");
  page.window.location.hash = "#removed";
  page.emit("pageshow");
  page.flush();
  assert.equal(language.hash, "");
});

test("the last section is current at the bottom even when it cannot reach the header", () => {
  const page = createPage();
  page.scrollTo(3998);
  assert.deepEqual(page.current(), ["#firmy"]);
  page.scrollTo(4000);
  assert.deepEqual(page.current(), ["#dno"]);
});

test("the guide contact replaces the page marker and restores it when returning to a chapter", () => {
  const page = createPage({ guide: true, sections: { postup: 860, dno: 4400 }, languageSwitch: true });
  const marker = page.elements.get("pageLink");
  assert.equal(marker.getAttribute("aria-current"), "page");
  page.scrollTo(4000);
  assert.deepEqual(page.current(), ["#dno"]);
  assert.equal(marker.getAttribute("aria-current"), null);
  assert.equal(page.elements.get("languageSwitch").hash, "#dno");
  page.scrollTo(1800);
  assert.deepEqual(page.current(), ["#postup"]);
  assert.equal(marker.getAttribute("aria-current"), "page");
});

test("a non-sticky chapter row and a resized sticky row both activate the intended chapter", () => {
  const page = createPage({
    guide: true, sections: { ukazka: 0, postup: 1000 }, margins: { postup: "46px" }, scrollPaddingTop: "120px",
  });
  page.scrollTo(830);
  assert.deepEqual(page.current(), ["#ukazka"]);
  page.scrollTo(834);
  assert.deepEqual(page.current(), ["#postup"]);
  page.elements.get("postup").margin = "-24px";
  page.emit("resize");
  page.flush();
  assert.deepEqual(page.current(), ["#ukazka"]);
  page.scrollTo(888);
  assert.deepEqual(page.current(), ["#postup"]);
});

test("the language switch follows the visible integration or module after scrolling", () => {
  const page = createPage({
    sections: { kovarna: 1000 }, languageSwitch: true,
    topics: { harness: [1500, 400], intake: [2100, 300], missing: [2700, null] },
  });
  for (const [position, target] of [[1500, "#harness"], [2100, "#intake"], [2600, "#kovarna"]]) {
    page.scrollTo(position);
    assert.equal(page.elements.get("languageSwitch").hash, target);
    assert.deepEqual(page.current(), ["#kovarna"]);
  }
});

test("a shared row highlights only the requested card, even with a scroll margin", () => {
  const page = createPage({
    sections: { kovarna: 1000 }, hash: "#cogneraspec", languageSwitch: true,
    topics: { supervisory: [2000, 400], cogneraspec: [2000, 400] },
    margins: { supervisory: "68px", cogneraspec: "68px" }, scrollPaddingTop: "110px",
  });
  page.scrollTo(1822);
  assert.equal(page.elements.get("topic-supervisory").getAttribute("aria-current"), null);
  assert.equal(page.elements.get("topic-cogneraspec").getAttribute("aria-current"), "location");
  assert.equal(page.elements.get("languageSwitch").hash, "#cogneraspec");
  page.window.location.hash = "#removed";
  page.emit("hashchange");
  page.flush();
  assert.equal(page.elements.get("languageSwitch").hash, "#supervisory");
});

test("navigation tracking includes a taller mobile header", () => {
  const page = createPage({ headerHeight: 100, innerWidth: 390 });
  page.scrollTo(850);
  assert.deepEqual(page.current(), []);
  page.scrollTo(870);
  assert.deepEqual(page.current(), ["#kovarna"]);
});

test("native anchor landing marks the section current at its CSS scroll offset", () => {
  const page = createPage({ scrollPaddingTop: "150px", headerHeight: 65 });
  page.scrollTo(850);
  assert.deepEqual(page.current(), ["#kovarna"]);
  assert.equal(page.elements.get("link-kovarna").getAttribute("aria-current"), "location");
});

test("responsive scroll padding refreshes and tolerates fractional anchor positions", () => {
  const page = createPage({ scrollPaddingTop: "110px", sections: { kovarna: 1000.5 } });
  page.scrollTo(850);
  assert.deepEqual(page.current(), []);
  page.window.scrollPaddingTop = "150px";
  page.emit("resize");
  page.flush();
  assert.deepEqual(page.current(), ["#kovarna"]);
});

test("unresolved CSS scroll padding falls back to the measured header", () => {
  for (const scrollPaddingTop of ["auto", "", "invalid"]) {
    const page = createPage({ scrollPaddingTop, headerHeight: 100 });
    page.scrollTo(850);
    assert.deepEqual(page.current(), []);
    page.scrollTo(870);
    assert.deepEqual(page.current(), ["#kovarna"]);
  }
});

test("broken or empty navigation targets are ignored without throwing", () => {
  const page = createPage({ navigation: ["", "missing", "kovarna", "pribeh"] });
  page.scrollTo(2100);
  assert.deepEqual(page.current(), ["#pribeh"]);
});

test("a document missing all optional elements still handles scroll and resize", () => {
  const page = createPage({
    sections: {}, navigation: [],
    missing: ["siteHead", "depthReadout", "railBucket", "year", "top"],
  });
  assert.doesNotThrow(() => {
    page.scrollTo(2000);
    page.emit("resize");
    page.flush();
  });
});

test("scroll and resize events share one animation frame and use the latest position", () => {
  const page = createPage();
  page.window.scrollY = 1000;
  page.emit("scroll");
  page.window.scrollY = 2000;
  page.emit("scroll");
  page.emit("resize");
  assert.equal(page.frames.length, 1);
  assert.equal(page.elements.get("depthReadout").textContent, "−0,0 m");
  page.flush();
  assert.equal(page.elements.get("depthReadout").textContent, "−21,0 m");
  page.emit("scroll");
  assert.equal(page.frames.length, 1);
});

test("page load and browser history restoration refresh layout-dependent state", () => {
  const page = createPage();
  page.document.documentElement.scrollHeight = 9000;
  page.window.scrollY = 4000;
  page.emit("load");
  page.emit("pageshow");
  assert.equal(page.frames.length, 1);
  page.flush();
  assert.equal(page.elements.get("depthReadout").textContent, "−21,0 m");
});

test("the footer year reflects the current calendar year", () => {
  const page = createPage();
  assert.equal(page.elements.get("year").textContent, String(new Date().getFullYear()));
});

test("the first layout waits for a frame and uses the latest scroll position", () => {
  const page = createPage({ beforePaint: true });
  assert.equal(page.elements.get("depthReadout").textContent, "initial");
  page.emit("load");
  assert.equal(page.frames.length, 1);
  page.scrollTo(2000);
  assert.deepEqual(page.current(), ["#pribeh"]);
});

test("opening a disclosure refreshes section marks even without a window resize", () => {
  const page = createPage({ observeSize: true, depthMarks: ["kovarna"] });
  assert.equal(page.depthMarks[0].textContent, "9");
  page.document.documentElement.scrollHeight += 4000;
  page.window.onSizeChange();
  page.window.onSizeChange();
  assert.equal(page.frames.length, 1);
  page.flush();
  assert.equal(page.depthMarks[0].textContent, "5");
});

test("a missing year element does not prevent the remaining enhancements", () => {
  const page = createPage({ missing: ["year"], scrollY: 2000 });
  assert.equal(page.elements.get("depthReadout").textContent, "−21,0 m");
  assert.deepEqual(page.current(), ["#pribeh"]);
});

test("section marks show the gauge reading at which each section reaches the header", () => {
  const page = createPage({ depthMarks: ["kovarna", "pribeh", "dno", "missing"] });
  // 4000px of scroll range and a 105px activation line: (top - 105) / 4000 * 42.
  assert.deepEqual(page.depthMarks.map((mark) => mark.textContent), ["9", "20", "42", "0"]);
});

test("section marks are measured again after layout changes but not while scrolling", () => {
  const page = createPage({ depthMarks: ["kovarna"] });
  const [mark] = page.depthMarks;
  assert.equal(mark.writes, 1);
  page.scrollTo(2000);
  assert.deepEqual([mark.textContent, mark.writes], ["9", 1]);
  page.elements.get("kovarna").top = 2105;
  page.emit("resize");
  page.flush();
  assert.deepEqual([mark.textContent, mark.writes], ["21", 2]);
});

test("a page that cannot scroll keeps the authored section marks", () => {
  const page = createPage({ depthMarks: ["kovarna"], scrollHeight: 1000 });
  assert.deepEqual([page.depthMarks[0].textContent, page.depthMarks[0].writes], ["0", 0]);
});
