import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../../js/main.js", import.meta.url), "utf8");

export function createPage(options = {}) {
  const events = new Map();
  const frames = [];
  const elements = new Map();
  const links = [];
  const topicLinks = [];
  const window = {
    location: { hash: options.hash ?? "" },
    scrollY: options.scrollY ?? 0,
    innerHeight: options.innerHeight ?? 1000,
    innerWidth: options.innerWidth ?? 1440,
    scrollPaddingTop: options.scrollPaddingTop ?? "0px",
    getComputedStyle: (el) => ({ scrollPaddingTop: window.scrollPaddingTop, scrollMarginTop: el.margin }),
    matchMedia: () => ({ get matches() { return window.innerWidth >= 1100; } }),
    addEventListener(name, handler) {
      const handlers = events.get(name) || [];
      handlers.push(handler);
      events.set(name, handlers);
    },
    requestAnimationFrame(callback) {
      frames.push(callback);
      return frames.length;
    },
  };

  function element(id, top = 0, height = 0) {
    const classes = new Set();
    const attributes = new Map();
    const item = {
      id, top, height, style: {}, textContent: "",
      classList: {
        contains: (name) => classes.has(name),
        toggle(name, enabled) {
          if (enabled) classes.add(name);
          else classes.delete(name);
        },
      },
      setAttribute: (name, value) => attributes.set(name, value),
      removeAttribute: (name) => attributes.delete(name),
      getAttribute: (name) => attributes.get(name) ?? null,
      getBoundingClientRect: () => ({
        top: item.top - window.scrollY, bottom: item.top + item.height - window.scrollY, height: item.height,
      }),
    };
    elements.set(id, item);
    return item;
  }

  element("siteHead", 0, options.headerHeight ?? 64);
  const mainNav = element("mainNav");
  const chapters = element("chapters");
  const pageLink = options.guide ? element("pageLink") : null;
  if (pageLink) {
    pageLink.parentElement = mainNav;
    pageLink.setAttribute("aria-current", "page");
  }
  element("depthReadout").textContent = "initial";
  element("railBucket");
  element("year");
  element("top");
  if (options.languageSwitch) element("languageSwitch").hash = "";
  const positions = options.sections ?? { kovarna: 1000, pribeh: 2000, firmy: 3000, dno: 4300 };
  for (const [id, top] of Object.entries(positions)) element(id, top);
  for (const id of options.navigation ?? Object.keys(positions)) {
    const link = element(`link-${id}`);
    link.parentElement = options.guide && id !== "dno" ? chapters : mainNav;
    link.hash = `#${id}`;
    links.push(link);
  }
  for (const [id, [top, height]] of Object.entries(options.topics ?? {})) {
    if (height !== null) element(id, top, height);
    const link = element(`topic-${id}`);
    link.hash = `#${id}`;
    topicLinks.push(link);
  }
  for (const id of options.missing ?? []) elements.delete(id);
  for (const [id, margin] of Object.entries(options.margins ?? {})) elements.get(id).margin = margin;
  const depthMarks = (options.depthMarks ?? []).map((id) => ({
    textContent: "0",
    writes: 0,
    closest: (selector) => (selector === "section" ? elements.get(id) ?? null : null),
  }));
  for (const mark of depthMarks) {
    let text = mark.textContent;
    Object.defineProperty(mark, "textContent", { get: () => text, set(value) { text = value; mark.writes++; } });
  }

  const document = {
    body: {},
    documentElement: { lang: options.lang ?? "cs", scrollHeight: options.scrollHeight ?? 5000 },
    getElementById: (id) => elements.get(id) ?? null,
    querySelector(selector) {
      assert.equal(selector, ".site-nav a[aria-current='page']");
      return pageLink;
    },
    querySelectorAll(selector) {
      if (selector === "[data-depth]") return depthMarks;
      if (selector === ".topic-index a[href^='#'], .module-links a[href^='#']") return topicLinks;
      assert.equal(selector, ".nav a[href^='#']");
      return links;
    },
  };
  if (options.observeSize) {
    window.ResizeObserver = class {
      constructor(callback) { window.onSizeChange = callback; }
      observe(target) { assert.equal(target, document.body); }
    };
  }
  runInNewContext(source, { window, document, Date });
  frames.shift()();
  if (!options.beforePaint) frames.shift()();

  return {
    window, document, elements, links, topicLinks, frames, depthMarks,
    emit(name) {
      for (const handler of events.get(name) || []) handler();
    },
    flush() {
      for (const callback of frames.splice(0)) callback();
    },
    scrollTo(position) {
      window.scrollY = position;
      this.emit("scroll");
      this.flush();
    },
    current() {
      return links.filter((link) => link.classList.contains("active")).map((link) => link.hash);
    },
  };
}
