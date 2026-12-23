/* agenticengineer.cz — page depth, navigation, and header state. */
(() => {
  "use strict";

  const head = document.getElementById("siteHead");
  const readout = document.getElementById("depthReadout");
  const bucket = document.getElementById("railBucket");
  const year = document.getElementById("year");
  const language = document.getElementById("languageSwitch");
  const railQuery = window.matchMedia("(min-width: 1100px)");
  const isCzech = document.documentElement.lang === "cs";
  const links = [...document.querySelectorAll(".nav a[href^='#']")];
  const pageLink = document.querySelector(".site-nav a[aria-current='page']");
  const destinations = linkedSections(links);
  const topicLinks = [...document.querySelectorAll(".topic-index a[href^='#'], .module-links a[href^='#']")];
  const topics = linkedSections(topicLinks);
  const depthMarks = [...document.querySelectorAll("[data-depth]")]
    .map((mark) => ({ mark, section: mark.closest("section") }))
    .filter(({ section }) => section);
  let framePending = false;
  let layoutChanged = true;

  function linkedSections(anchors) {
    return anchors
      .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
      .filter(({ section }) => section && section.id !== "top");
  }

  function markLocation(anchors, current) {
    for (const link of anchors) {
      const active = link === current;
      if (link.classList.contains("active") === active) continue;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  function markPage(current) {
    if (!pageLink) return;
    // The local contact section belongs to the site navigation, outside the chapter list.
    const here = current?.parentElement !== pageLink.parentElement;
    if (here === (pageLink.getAttribute("aria-current") === "page")) return;
    if (here) pageLink.setAttribute("aria-current", "page");
    else pageLink.removeAttribute("aria-current");
  }

  function updateLanguageTarget(current, line) {
    if (!language) return;
    // Both translations share their IDs. Keep a deep link while its content is visible.
    const hash = window.location.hash;
    const rect = hash && document.getElementById(hash.slice(1))?.getBoundingClientRect();
    const nearHeading = rect && rect.top >= -line && rect.top < window.innerHeight / 2 && rect.bottom >= line;
    const target = nearHeading ? hash : current?.hash || "";
    if (language.hash !== target) language.hash = target;
  }

  function updatePage() {
    framePending = false;

    const scrollY = Math.max(0, window.scrollY);
    const height = window.innerHeight;
    const maxScroll = document.documentElement.scrollHeight - height;
    const progress = maxScroll > 0 ? Math.min(scrollY / maxScroll, 1) : 0;
    const headerLine = (head?.getBoundingClientRect().height || 0) + 40;
    const scrollPadding = Number.parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    // Native anchor scrolling stops at the CSS offset, including wrapped headers.
    const activationLine = Math.max(headerLine, scrollPadding) + 1;
    if (layoutChanged) {
      for (const entry of [...destinations, ...topics]) {
        entry.margin = Math.max(0, Number.parseFloat(window.getComputedStyle(entry.section).scrollMarginTop) || 0);
      }
    }
    let currentLink = null;
    let latestTop = -Infinity;
    let lastLink = null;
    let lastTop = -Infinity;

    // Choose by section position, so navigation order does not affect tracking.
    for (const { link, section, margin } of destinations) {
      const { top } = section.getBoundingClientRect();
      if (top > lastTop) {
        lastTop = top;
        lastLink = link;
      }
      if (top <= activationLine + margin && top > latestTop) {
        latestTop = top;
        currentLink = link;
      }
    }

    // A short final section may never reach the line below the fixed header.
    if (maxScroll > 0 && scrollY >= maxScroll - 1) currentLink = lastLink;

    const visibleTopics = topics.filter(({ section, margin }) => {
      const { top, bottom } = section.getBoundingClientRect();
      return top <= activationLine + margin && bottom > activationLine;
    });
    // Two overview cards can share a row. Prefer the one the visitor actually linked to.
    const topic = visibleTopics.find(({ link }) => link.hash === window.location.hash) || visibleTopics[0];
    // Measure the whole page before any text or state changes can invalidate layout.
    const readings = layoutChanged && maxScroll > 0 ? depthMarks.map(({ section }) => {
      const offset = section.getBoundingClientRect().top + scrollY - activationLine;
      return String(Math.round(Math.min(Math.max(offset / maxScroll, 0), 1) * 42));
    }) : [];
    layoutChanged = false;

    updateLanguageTarget(topic?.link || (scrollY > 0 ? currentLink : null), activationLine);
    head?.classList.toggle("scrolled", scrollY > 30);
    markPage(currentLink);
    markLocation(links, currentLink);
    markLocation(topicLinks, topic?.link);

    if (railQuery.matches) {
      const depth = (progress * 42).toFixed(1);
      const label = `−${isCzech ? depth.replace(".", ",") : depth} m`;
      if (readout && readout.textContent !== label) readout.textContent = label;
      if (bucket) bucket.style.transform = `translate(-50%, ${progress * height * 0.84}px)`;
    }

    readings.forEach((value, index) => {
      const { mark } = depthMarks[index];
      if (mark.textContent !== value) mark.textContent = value;
    });
  }

  function scheduleUpdate() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updatePage);
  }

  function scheduleLayoutUpdate() {
    layoutChanged = true;
    scheduleUpdate();
  }

  const currentYear = String(new Date().getFullYear());
  if (year && year.textContent !== currentYear) year.textContent = currentYear;
  // Let the browser lay out the static content before measuring it for the first time.
  window.requestAnimationFrame(() => {
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("hashchange", scheduleUpdate);
    window.addEventListener("resize", scheduleLayoutUpdate, { passive: true });
    window.addEventListener("load", scheduleLayoutUpdate);
    window.addEventListener("pageshow", scheduleLayoutUpdate);
    if (window.ResizeObserver) new window.ResizeObserver(scheduleLayoutUpdate).observe(document.body);
    if (document.fonts) document.fonts.ready.then(scheduleLayoutUpdate);
    scheduleUpdate();
  });
})();
