# agenticengineer.cz

Personal website of Jiří Studnička, agentic engineer. A static, bilingual site for GitHub Pages, with no build step or backend.

## Design

The well is a reference to the surname Studnička and GitHub handle `well2`. The original dark, layered design is retained: warm blacks, amber accents, bone-colored Fraunces headings, and IBM Plex text. An architectural 3D well uses matching stone and bronze materials with turquoise water. A shallow gabled canopy shelters the opening; open rafters and translucent panels preserve the view of the working mechanism. Brushed bronze and opposing soft fill lights keep the supports and crank visible throughout an orbit.

The page introduces Jiří's work, practical services, career context, the Cognera ecosystem, companies, collaboration questions, and contact. Czech and English versions share structure and styles. Copy describes capabilities without invented performance metrics or testimonials.

Forge takes a GitHub issue through implementation, review and tests to a pull request. Six optional modules run inside Forge. Intake manages customer requests, Bellows gathers research, Anvil clarifies requirements, Temper verifies acceptance criteria, Rivet plans and verifies deployments, and Marketing manages campaigns and their measurement.

Any agent with authorized access to the Forge CLI on its host or to Supervisor’s private HTTP API can control Forge. The portable `forge-operator` instructions describe how to inspect work and relay an owner’s decision. No coding adapter is required for this. T3 Code is one possible client and separately offers local account profiles that can be imported after review.

Cognera Harness coordinates existing AI harnesses for implementation and review. Claude Code, Codex, OpenCode and Google Antigravity have built-in adapters with different capabilities. A trusted local plugin can connect an additional coding harness to Forge for explicitly selected, compatible work. Supervisor monitors work and CogneraSpec connects requirements to checks.

The well illustrates one five-step delivery path. The four modules along that path flank the Forge core. Intake and Marketing are separate entry points above the model. The final illustration switches on all six modules. Links to the three shared foundations sit below the model. The personal timeline records Jiří’s adoption of tools, independently of the current Forge integrations.

## Local preview

```sh
node tools/sync-assets.mjs
python3 tools/preview.py
```

Open `http://127.0.0.1:4173/` or `/en/` for the profiles and `/forge/` or `/en/forge/` for the checkout walkthrough. After changing JavaScript or CSS, rerun
`node tools/sync-assets.mjs` and reload. The loopback server uses `Cache-Control: no-cache` to revalidate assets and compresses text when the browser requests gzip. These settings apply only to the local preview.

## Checks

```sh
node tools/sync-assets.mjs --check
node --test tests/*.test.mjs
python3 -B -m unittest discover -s tests -p 'test_*.py'
```

See [the test guide](tests/README.md) for the optional cross-browser navigation suite, coverage and manual checks.

See [the December site review](docs/site-review-2026-12-23.md) for the Forge comparison, current verification results and remaining limits. The [November 26 review](docs/site-review-2026-11-26.md) and [November 3 review](docs/site-review-2026-11-03.md) describe earlier revisions.

## Structure

```text
index.html             Czech homepage
en/index.html          English homepage
forge/index.html       Czech Forge walkthrough and checkout example
en/forge/index.html    English Forge walkthrough and checkout example
404.html               Bilingual error page
favicon.ico            Multi-size icon (16, 32, 48 px)
robots.txt             Explicit crawl policy per bot group
sitemap.xml            Four canonical pages with reciprocal language links and lastmod
css/                   Tokens, layout, components, motion, and 3D integration
css/ecosystem.css       Services, Forge core and modules, FAQ details, questions, and accessibility refinements
css/forge.css           Walkthrough, integration topics and checkout prototype
css/motion.css          Motion rules, scroll-driven reveals and reduced motion
css/tool-history.css    Personal tool progression and current toolkit
llms.txt               Optional public text overview for AI assistants
js/main.js             Navigation, depth indicator, section depth marks, and footer year
js/checkout-demo.js     Local address comparison and accessible result announcement
js/well-start.js        Viewport-aware automatic 3D startup, fallback and Three.js preload
js/well-3d.js           WebGL initialization and on-demand rendering
js/well-scene.js        3D sculpture geometry and materials
js/well-canopy.js       Open bronze shelter with translucent continuous roof panels
js/well-layout.mjs      Tested layer positions and staged animation timing
js/well-controls.js     Mouse and keyboard OrbitControls integration
js/well-hoist.js        Vertical dragging and accessible bucket height control
js/well-winding.js      Progressive helical rope winding with reusable geometry
js/well-stages.js       Projected, progressively revealed workflow callouts
js/well-water-state.mjs  Filling, retained water, and finite pouring state
js/well-pour-effects.js  Curved stream, moving highlights, splashes, and ripples
js/well-transformation-effects.js  Instanced fragments that rise and assemble software
js/well-delivery.js     Projected SVG application assembled from individual pieces
js/well-bucket-control.js  Bucket click/tap ownership and accessible pour action
assets/                Local fonts, first well frame, icons and 1200 × 630 social images
vendor/three/          Pinned Three.js ESM distribution and license
tests/                 Node unit tests, Python preview checks and optional browser regressions
tools/social-preview.html  Authoring surface for the profile card
tools/forge-social.css  Capture styles for each guide’s localized social card
tools/sync-assets.mjs  Content hashes and import maps for coherent asset versions
tools/preview.py       Loopback HTTP preview with revalidation and gzip
```

## Rendering and privacy

All four pages work without JavaScript. The walkthrough uses native radio buttons and a select with fictional addresses. CSS switches between pickup and delivery. The optional script compares the actual addresses before and after the round trip. A return to a different address fails. An unchanged first option prompts a second try because it could hide a reset to the default. The example has no form submission, storage or analytics events.

The profile reserves space for the well and shows a WebP capture of its first frame. Once 65% of the stage is visible or a visitor focuses or presses the figure, the launcher schedules the 3D model after paint. A short landscape viewport can start it on first intersection. If observation is unavailable, the launcher uses the original after-paint startup. The launcher leaves keyboard focus alone. It preloads both local Three.js modules together when possible. Data Saver skips model execution. An unavailable model, disabled scripting or Data Saver leaves a compact mark and localized explanation.

The renderer reuses three profiles for the 60 stones, draws only on demand and ignores redundant initial size notifications. The figure keeps its caption, actions and foundation links in normal flow. Keep the WebP in sync with the initial model pose. The current frame uses a transparent 416 × 448 CSS pixel canvas at 1.5× density. Capture after the Home reset frame, before the next paint. The guide cards are screenshots of the respective guide at 1200 × 630 with `tools/forge-social.css` applied.

The well uses a 512 × 512 variance shadow map when the WebGL context supports floating-point render targets. Other contexts use a 1024 × 1024 unfiltered map. Both paths avoid filtered depth comparisons on drivers with limited support.

Fonts and the pinned Three.js distribution are served locally. The existing Cloudflare Web Analytics beacon is the only third-party runtime script on public pages. Local browser audits intercept or block it.

The decorative SVG noise texture is disabled on small screens; profiling found that its rasterization delayed the first mobile paint. The layout, typography, gradients, and optional well remain available.

The bucket starts raised and empty. Drag the height control vertically to lower it; the stone courses unfold progressively with its depth. At the waterline it fills over 700 ms. Raising it retains the water and brings the masonry back together. Clicking the full bucket starts a 3600ms transformation: the bucket pours and returns upright by 2016ms, then the emerging application finishes assembling. The bucket stays empty until lowered again. The action button provides an animated lower/raise alternative, and dragging interrupts that movement immediately. The button moves the bucket and does not open anything, so it carries no `aria-expanded` or `aria-controls`. The model code also skips writes when text or ARIA attributes are unchanged, so an animation does not rewrite them on every frame.

The height control has a stable 44px target with vertical arrows. Keyboard controls are arrow keys, Page Up/Down, Home (water), and End (raised). Pouring supports mouse, touch, and the native button keyboard action. Short clicks pour; dragging past the click threshold does not. A localized status describes empty, filling, collected, ready-to-pour, creating, and completed states.

The five callouts (Bellows, Anvil, Forge, Temper, Rivet) slide out in sequence as the bucket descends, with Forge styled as the core and the others as modules. Six stone courses provide five gaps without increasing the model’s overall closed or expanded height. Each larger callout follows a projected gap between the stone courses and retraces its movement when raised. Labels remain at least 60px apart on normal canvas sizes, with partially revealed links excluded from keyboard navigation. Reduced motion reveals each step without sliding.

Pouring sends a curved stream back into the well, with traveling highlights, splash droplets, and expanding surface ripples. Forty luminous fragments spiral upward from the water and converge into a floating application. Its frame traces into view, then the navigation, main panel, code, and result assemble separately. A single light sweep and check mark finish the sequence. The SVG window and particle destinations share a projected world anchor and width, including when the camera rotates or the viewport changes. The application is an illustration, with no interactive controls or deployment action. It stays until the next descent. Water geometry and particle buffers are reused, and the completed scene returns to idle.

The drum and its helical winding follow bucket height, including partial turns. The hanging rope remains attached as its exit moves along the shaft. During pouring the bucket pivots around that attachment; stream geometry is reused. Bucket travel stays monotonic while the surrounding masonry unfolds. The shelter follows the upper winch assembly and clears the entire crank orbit. Fixed framing includes the expanded roof, and the emerging application floats above it. Translucent panels do not cast opaque shadows onto the mechanism.

Drag outside the controls with the left mouse button to orbit the well; the angle persists after release. Focus the model itself to use arrow keys, or Home to reset the view. Touch outside the controls retains native scrolling and pinch zoom. The canvas and camera framing stay fixed. Rendering stops at rest, including after filling and transformation. Reduced motion removes orbit damping, makes bucket movement and filling immediate, suppresses particles, and presents the completed application without assembly motion.

Three.js is mature despite its pre-1.0 version numbering; see `vendor/three/README.md` for the library decision, exact version, source, and license. The crank uses its existing Raycaster and world/local projection APIs, checked through Context7. Workflow callouts use the documented Object3D/Vector3 projection pattern; the stream updates reusable BufferAttributes. InstancedMesh reuses matrices and colors for digital fragments, while the same progress drives native CSS and SVG assembly. These site-specific mappings need no additional animation library. Winding uses a preallocated TubeGeometry with an indexed draw range and an exact partial final ring; it reuses GPU geometry while reversing. A single constrained rotational joint needs no additional physics engine; its bucket travel and gesture mapping are site-specific. The two-turn lift is a visual mapping, including in the exploded view, rather than an exact rope-length simulation. No framework is needed for the remaining small DOM interactions.

## Page behaviour

Each section mark shows a depth in metres through `data-depth`. `js/main.js` computes it so it matches the gauge on the left rail when the section reaches the header. Layout reads precede DOM updates. A page resize, content height change, browser history restoration or font load refreshes the readings. A page that cannot scroll keeps the authored numbers.

Rows and cards with `.reveal` rise in through CSS scroll-driven animation (`animation-timeline: view()`). The rules sit behind `@supports` and `prefers-reduced-motion`, need no JavaScript, and leave content visible where the feature is unsupported. The old `anim` classes and `--d` inline styles were removed.

The FAQ has six questions in native `<details>` elements with a plus/cross marker. Opening and closing is animated as a progressive enhancement. All answers print.

Both languages distinguish the Forge overview (`#kovarna`) from the worked example (`/forge/` or `/en/forge/`). The same navigation appears on the profiles and guides. Contact stays on the current page. Guide topics link back to the corresponding part of the overview, including the round trip from CogneraSpec to `#kod`. Native links work without JavaScript or browser history.

The chapter row stays below the site header at viewport heights of 720 CSS pixels and above. On shorter screens it scrolls with the text. The language switch follows the visible section or step when scripting is enabled. Both locales share the same IDs. The profiles also prefetch the other locale on intent when the browser supports speculation rules.

`content-visibility: auto` was considered for below-the-fold sections and not applied. The sections are light, and deferred layout would make the computed section depths drift.

## Discoverability and content maintenance

Each page has one canonical HTTPS URL, reciprocal Czech, English and x-default links, localized social metadata and a public content date. The sitemap names the four canonical pages. Keep `lastmod`, visible review dates and `dateModified` consistent after substantive changes. Keep the Czech homepage URL for the shared Person, Forge and Cognera Harness identifiers.

The profiles describe the person and three visible services. Languages belong to the service channel. The walkthroughs connect a WebPage to an Article, author, image and breadcrumb. Keep the original `datePublished` when revising an article. The FAQ uses native disclosures. The site makes no rating or price claims.

The existing `robots.txt` permits search, assistant retrieval and training crawlers. Error and authoring pages request `noindex`. The optional [text overview](llms.txt) links to the primary sources. Maintain the two translations, metadata, guide acceptance criteria and overview together. Describe available features with their configuration and approval boundaries. Keep credentials, operational endpoints and customer data out of public examples.

Native HTML, CSS and browser APIs cover the example and the model lifecycle. The established Node checks require no package installation. Verification tools run outside the site. See [the review](docs/site-review-2026-12-23.md) for source references and test scope.

## Asset versions

`node tools/sync-assets.mjs` hashes the local JavaScript, stylesheets, and vendored
Three.js modules. It versions entry points on all four public pages, the error page and the
authoring page. Only pages with local module code need the import map. Native import maps cover the complete static and
dynamic module graph, so cached imports cannot combine an old scene with new HTML.
Entry scripts and stylesheets receive their own content hashes. The check command
fails if an asset changed without refreshing these references.

Vite asset hashing was evaluated through Context7. A bundler and new deployment
pipeline would be disproportionate for this static site. The small maintenance
script uses Node built-ins and the browser
[import-map standard](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap); it does not transform application code.

## Deployment

GitHub Pages serves the root of `main`. `CNAME` configures the custom domain, and `.nojekyll` disables Jekyll. Pushing to `main` publishes the site. Commit and push only on explicit instruction.
