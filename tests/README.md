# Interaction checks

The Node.js test suite runs directly from this checkout.

```sh
node tools/sync-assets.mjs --check
node --test tests/*.test.mjs
python3 -B -m unittest discover -s tests -p 'test_*.py'
```

The suite executes the shipped browser script in a small isolated DOM fixture. It
checks navigation, accessible current-section state, header condensation, locale
formatting, scroll bounds, missing elements, responsive rail updates, CSS anchor offsets and shared
animation-frame scheduling. The navigation fixture covers separate chapter and topic markers, a shared row of cards, local contact links, language changes and missing fragments. Section marks follow layout and disclosure size changes and preserve the authored numbers on a page that cannot scroll.

The Python tests start an ephemeral loopback server with temporary fixtures. They check GET and HEAD, gzip negotiation, same-second edits, binary assets, redirects and missing files.

The well suites cover the finite 1150ms staggered animation, interrupted reversal,
reduced motion, model initialization and resource cleanup, context loss and
recovery, optional layer annotations, and zero-sized layouts. Control tests use
the actual vendored Three.js camera and OrbitControls to verify mouse capture,
persistent rotation, a full keyboard orbit, Home reset, bounded vertical angles,
finite damping, and native touch/wheel scrolling. The lifecycle fixture replaces
the GPU renderer to exercise failures; these tests do not verify rendered pixels.

Hoist tests exercise vertical movement, reverse direction at the limits, external
height synchronization, raycast picking, keyboard slider semantics and pointer
cancellation. Input integration uses actual OrbitControls to check event ownership.
Water tests cover initially empty, timed filling, retained water, top-only pouring,
reduced motion, the bucket pivot, the visible stream and rope attachment. Lifecycle
checks run the complete lower/fill/raise/pour cycle and verify that animation stops.
Bucket click tests distinguish taps from drags and avoid duplicate native clicks. The lifecycle test also asserts that the bucket button carries no `aria-expanded`, because it moves the bucket and is not a disclosure.

Stage tests cover continuous staggered reveal, reversed movement, projection onto
all five real course gaps, angled connector endpoints, minimum spacing, reduced
motion, and keyboard focus handoff. Course geometry tests verify stone clearance
throughout opening and reversal while preserving the original camera envelope.
Pour effects tests check the curved stream's endpoints and opening clearance,
moving droplets, settling ripples, valid normals, and reuse of geometry buffers.
Delivery checks cover staggered SVG assembly, the verification sweep, accessibility
after completion, shared projection and width, reset on descent, and cleanup if
transformation or projection fails. Timing checks separate the physical pour's
2016ms endpoint from the 3600ms transformation. Instanced-particle checks cover
spiral movement, convergence under camera rotation, buffer reuse and GPU disposal.

Winding checks cover progressive and fractional coil visibility, reversal,
the actual visible tube endpoint joining the hanging rope, clearances, and
reuse of the same geometry buffers. Appearance still needs a browser check.

Canopy checks cover continuous roof coverage, full crank clearance, attachment
during expansion, invalid dependencies, and integrated GPU resource disposal.
Actual visible scene vertices stay within the shared camera framing throughout
representative full orbits, elevation limits, expansion states and narrow views.

## Dependency decision

Scrollama was evaluated through Context7 on 2026-09-05. It provides narrative step
callbacks and scroll progress via IntersectionObserver. The two pages use native
anchors and a shared header, so a single
`requestAnimationFrame` callback keeps the existing static-site architecture and
does not add a dependency or build step. The section-position calculation is
specific to the fixed header and short final contact section.

The model launcher is tested for visibility thresholds, short viewports, keyboard and pointer access, unavailable observers, automatic startup after paint, duplicate events, loading and error announcements, preserved keyboard focus,
Data Saver, and navigation or bfcache transitions during loading. The static fallback (`.is-static` on the figure) is asserted for a failed model and for Data Saver, and absent after a successful start. A further test checks that starting the model adds `modulepreload` links for both Three.js modules, resolved through the import map, once; the fixture stubs `import.meta.resolve`. Asset-version
checks cover deterministic hashing, complete import maps, both locales, all four indexable URLs, the error page and the distinction between local modules and the external analytics script.

## Content and checkout

- `site-content.test.mjs` checks local links, fragment targets, accessibility references, the sitemap, robots, reciprocal language links, dates, social cards and the JSON-LD graph. The suite compares six optional modules with the five illustrative steps. It checks that any authorized agent can operate Forge and that the four bundled adapters and explicitly selected plugins are described separately as coding tools.
- `checkout-demo.test.mjs` exercises the shipped enhancement with simulated native controls. It covers first-option hints, non-default choices, new attempts, restored pickup selection, a wrong but nonempty address, an empty value and missing elements.
- The course and lifecycle suites check both shadow modes, geometry sharing, separate base and rim profiles, staggered joints, disposal, duplicate resize notifications and restoration from zero dimensions.

## Browser checks

The optional [navigation suite](browser/navigation.mjs) runs on the loopback preview with Playwright. Start `python3 tools/preview.py` in a separate terminal. In another terminal, use an existing Playwright installation or isolate it outside the repository. No packages are added to the site.

```sh
browser_tools="$(mktemp -d)"
npm install --prefix "$browser_tools" --no-save playwright@1.66.1
"$browser_tools/node_modules/.bin/playwright" install chromium webkit firefox
NODE_PATH="$browser_tools/node_modules" node --test --test-timeout=30000 tests/browser/navigation.mjs
```

The suite covers both languages, shared and local navigation, a cold deep link, sticky keyboard focus, language switching, the checkout warning and result, and a return trip without JavaScript. It also checks the position of both navigation rows without scripts and the last item in each topic list with increased text spacing on short desktop screens. It intercepts analytics and uses Data Saver to isolate these checks from 3D rendering.

Use the local preview with Cloudflare analytics blocked. Check both profiles and both walkthroughs at narrow and wide sizes. Increase text and word spacing, wrap the header, navigate through each language switch, and test the section links by keyboard.

1. Select the second address, choose pickup, then return to home delivery. Check the actual option and the live announcement. Repeat with JavaScript off and confirm the selection is preserved. No interaction should send the sample data.
2. Start on a phone-sized profile. With only the roof in view, confirm the well poster is visible and the engine is still absent. Scroll the controls into view, lower and raise the bucket, then pour. Check the five links and final six switches. Repeat with reduced motion, touch and keyboard input.
3. Disable WebGL, use Data Saver and disable scripting in separate runs. Each path must leave an accessible explanation and working module links. Inspect the error page and the social authoring surface as well.

The December review records the browser engines, external validators, automated accessibility checks and local Lighthouse results. These supplement the dependency-free regression suite.
