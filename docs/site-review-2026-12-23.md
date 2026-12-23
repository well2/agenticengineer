# Agentic Engineer website review — 23 December 2026

## What changed since the November profile

The previous content revision was `e4721fc`, published in the website repository on 26 November at 12:12 CET. The subsequent ownership verification and analytics changes through `913bfe9` left that description of Forge in place.

The comparison uses the latest Forge first-parent commit at that cut-off, `621c59c7e`, through the 23 December main revision `02152a7e2`. The range contains 1,065 commits including merges, 921 non-merge commits and 838 first-parent entries. Commit history guided the review. Module manifests, source contracts, execution boundaries, tests and user documentation were checked for the public claims. These counts describe the range and do not imply a line-by-line review of every diff.

| Area | Finding and change to the website | Forge evidence |
| --- | --- | --- |
| Product structure | Four in-process modules became six. Marketing reached main on 30 November and Intake on 1 December. The profile, well, links, FAQ and AI overview distinguish optional modules from the Forge core. | `bd3ff66af`, `79e8da748`, the six `modules/*/module.json` manifests |
| Planning | Missions were removed on 8 December. The site explains jobs, parallel batches, ordered chains and a catalog of applications, repositories, dependencies and revisions. | `42a9832dc`, `docs/applications.md` |
| Customer requests | Intake connects a customer-facing GitHub issue with internal work. A separate request repository is optional. Bellows research can feed the request and a team can split the work into parts. | `b6ecced41`, `d05685420`, `docs/intake-delivery-parts.md` |
| Prototype review | Customers can try a versioned prototype offline. Forge checks the returned feedback against the specific draft. Multiple jobs in one project can share it. Approving a draft leaves the start of implementation as a separate decision. | `5a446669b`, `cee783a19`, `fab0ce42d`, `docs/design-prototypes.md` |
| Requirements and verification | CogneraSpec connects a requirement to a task and a test or manual check. Temper ties results and optional screenshots to acceptance criteria and steps. | `3eb64fa80`, `883c84fbe`, `b1e401ce1`, `406d04812`, `a1a62bfd7` |
| Repairs | Intermediate validation can focus on failed, unfinished and affected tests. The final plan remains complete. December fixes refine package selection and host capacity waits. | `439fad2b6`, `4255e9e6e`, `a3925c344`, `docs/interim-validation.md` |
| Diagnostics | Operators can investigate stalls alongside slow SQLite reads, using request IDs when present. Timing alone does not establish a cause. Forge now classifies two standalone Codex stdin notices as informational while retaining errors for mixed diagnostic output. | `02152a7e2`, `8088cfd42`, `docs/verification/sqlite-read-attribution-2026-12-23.md`, `docs/verification/codex-close-stdin-advisory-2026-12-23.md` |
| Release | Intake can connect a merged change to Temper verification and a Rivet deployment plan. Approvals belong to a specific version and environment. Automatic approval requires configuration, with separate permission for production. | `717f63dc6`, `2bcdf1fad`, `6fd6f00a6`, `docs/intake-module-deployment.md` |
| Harness and accounts | The copy covers per-step model and effort selection, task constraints, account profiles, optional T3 Code import, visual tasks, limited delegation and usage reporting. | `3f625bcd7`, `731b2d667`, `4af47aead`, `62239dcd3`, `79f929352`, `docs/native-subagents.md` |
| Operator decisions | An authorized external agent can inspect work and relay the owner's instructions through the host CLI or Supervisor's private HTTP API. Forge executes and records the operation. An owner hold permits the current step to finish and persists across restarts. | `841299c6b`, `3d373aad1`, `docs/forge-t3-code.md`, `docs/supervisor-operator.md`, `docs/owner-hold.md` |
| Learning and marketing | Teams can retain project-specific lessons. Marketing can audit a site, prepare a campaign, publish approved material with the necessary account permissions and record search, analytics and AI citation evidence. | `b145eda9a`, `ecb204bb6`, `74992ca63`, `docs/marketing-module.md` |

## Two boundaries worth preserving

**Cognera Harness coordinates existing harnesses.** The current routing vocabulary contains Claude Code, Codex, OpenCode and Google Antigravity. Eligibility varies by task and account. Antigravity is limited to eligible Forge jobs. The project can use a different harness for implementation and review.

An additional harness connects to Forge through an adapter registered as a trusted local plugin. The operator selects that plugin explicitly. Automatic routing uses the four built-in integrations. Plugin API v1 supports ordinary writable work and rejects requests that require read-only access, tool-free operation or denied GitHub credentials. This extension point predates the November profile. See `c7d10a2d7`, `docs/agent-plugins-and-models.md`, `packages/core/src/agents/plugin-adapter.ts`, `packages/core/src/harness/contracts/identifiers.ts` and `packages/core/src/harness/routing/profile.ts`.

**Any authorized agent can operate Forge.** The portable `forge-operator` instructions describe how to discover available actions and relay an owner's decision. An agent with access to the host CLI or private HTTP API can do this without a coding plugin. The checkout walkthrough illustrates how a merge approval applies to the specific revision the owner reviewed. See `docs/forge-t3-code.md`, `docs/supervisor-operator.md`, `packages/core/src/supervisor/operator-agent-skill.ts` and the T3 Code exercise in `docs/verification/forge-t3-client-exercise-2026-12-13.md`.

The public examples include T3 Code, Codex, Claude Code, [Grok Bot](https://docs.grok.com/grok-bot/how-grok-bot-works), [ChatGPT Dots](https://openai.com/index/introducing-dots/) and [Muse](https://www.meta.com/help/superintelligence/1126304576638594/). Each depends on the client being configured to reach one of the authorized interfaces. The review did not test live connections to these assistants. Importing local T3 Code account profiles is a separate, optional feature.

## Public pages and search

- The [Czech profile](../index.html) and [English profile](../en/index.html) link to a [Czech walkthrough](../forge/index.html) and its [English counterpart](../en/forge/index.html). The checkout uses fictional data. Its acceptance criterion selects the second address to catch a reset to the first option.
- Every page has a self-canonical URL, reciprocal Czech, English and x-default links, a matching entry in [the sitemap](../sitemap.xml), a visible date and consistent social metadata. This follows [Google’s localized-page guidance](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Both profiles identify the same person and services. Language information is attached to the [service channel](https://schema.org/availableLanguage). Each walkthrough has a linked page, article, author, image and breadcrumb. The article records its creation, first publication and modification dates. See [Google’s article guidance](https://developers.google.com/search/docs/appearance/structured-data/article).
- The public HTML contains the answers, links and boundaries without script execution. The optional [AI overview](../llms.txt) points to those sources. The existing [crawler policy](../robots.txt) allows search, user retrieval and training. The error page and social authoring page request no indexing. See [Google’s AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) and [OpenAI’s crawler reference](https://developers.openai.com/api/docs/bots).

## Navigation and design review

The same five destinations appear on the profile and in the guide. “Přehled Forge” opens the overview on the profile. “Forge v praxi” opens the walkthrough. The guide adds a chapter row and marks the current topic. On shorter screens the row stays in the flow to leave more room to read. A direct link from the CogneraSpec example returns to the original overview card. Local contact links preserve the checkout state. Switching language retains the current topic when scripts run.

The review of screenshots and source led to a complete chapter row on phones, explicit return destinations, consistent active links, a next step after the checkout and a warning when the default address cannot prove the fix. The browser checks below exercise the resulting pages independently.

## Verification

- All 225 Node tests, four Python preview tests and 36 [browser navigation checks](../tests/browser/navigation.mjs) passed with no skips. They cover asset hashes, internal links, fragments, translation pairs, three 1200 × 630 social images, verification files, the sitemap, HTTP responses and navigation in both directions.
- The Nu HTML checker 26.12.22 reported no errors or warnings across all six HTML files. Both XML files parsed. An offline cross-check against the [Schema.org vocabulary](https://schema.org/docs/developers.html) found no conflicting identities, unknown types, domain mismatches or incompatible object references across 22 identified nodes and 65 distinct type/property combinations.
- Playwright 1.66.1 ran Chromium 161, Firefox 162 and WebKit 27.2 against local files. Each engine covered all four pages at 26 widths from 320 to 1920 CSS pixels and eight widths with increased text spacing. All 408 checks passed for horizontal overflow, header overlap and wordmark clearance.
- Another 324 guide header checks covered 27 widths with normal and increased text spacing. The guide also passed checks for overlap with JavaScript disabled and for clipped topic lists in windows just 720 pixels tall. Navigation exercises included direct visits from a fresh tab, history, the language switch, keyboard focus on sticky links and the return from the checkout test to CogneraSpec.
- Keyboard navigation from Supervisor through the operator example and all five integration topics passed in both languages at 320, 390 and 1360 CSS pixels in all three engines. All 18 paths kept the target headings below the site header.
- Exercised language switches, FAQ disclosures, keyboard selection, non-default address retention, unchanged requests during interaction, Data Saver, JavaScript disabled and WebGL unavailable. The 3D cycle completed with all six final switches active on touch and desktop layouts in all three engines. Chromium also ran the full motion sequence. The 404 and profile card were checked separately.
- axe-core 4.14.1 reported no violations in the tested states. Native controls, visible keyboard focus and list semantics are preserved. See [MDN on list styling and accessibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/list-style#accessibility).

The model starts automatically near its controls. An early focus or press can also start it. The initial scene is a 34,194-byte WebP. The renderer reuses three stone profiles, reduces ring tessellation and skips redundant draws. It selects variance shadows when floating-point targets are available and a basic shadow map otherwise. The walkthrough loads no Three.js code. The existing static stack and native controls cover these requirements without a new runtime dependency. The relevant Three.js APIs were checked against the vendored distribution.

The final console pass covered six pages in each of the three browsers, with hardware rendering enabled and external analytics intercepted. It found no warnings, uncaught exceptions or failed site requests. Chromium with the software SwiftShader backend also logged a GPU stall during readback. The same warning appeared on a blank WebGL canvas without the site scripts. No console output is filtered in the website.

### Local Lighthouse 13.9.1

Each of the eight audits scored 100 in accessibility, best practices, SEO and agentic browsing. All measured layout shifts were zero.

| Page | Mobile performance | Desktop performance | Mobile LCP | Desktop LCP |
| --- | ---: | ---: | ---: | ---: |
| `/` | 99 | 100 | 2.0 s | 0.5 s |
| `/en/` | 99 | 100 | 1.9 s | 0.4 s |
| `/forge/` | 100 | 100 | 1.4 s | 0.4 s |
| `/en/forge/` | 100 | 100 | 1.4 s | 0.4 s |

Earlier runs sometimes timed out while Lighthouse cleared the browser cache. We repeated all eight on the loopback preview with fresh Chrome 159 incognito sessions, simulated throttling and blocked analytics. The reports had no run or individual audit warnings. Performance diagnostics still flag the stylesheet request chain and about 74 KiB of Three.js that a desktop visit without interaction leaves unused.

Lighthouse probed the optional [ARD catalog](https://github.com/ards-project/ard-spec/blob/main/spec/ard.md) paths. This static site documents Forge without exposing a callable agent. The [Lighthouse audit](https://github.com/GoogleChrome/lighthouse/blob/main/core/audits/agentic/ard-schema.js) marked the check inapplicable.

Lab measurements vary between runs. The production CDN, real devices, screen readers and field traffic were outside this check. Automated results do not establish WCAG conformance, search indexing, rankings or citations in generated answers.

These results describe the pre-release checks. After publishing, verify all four canonical URLs on the custom domain, including the guide links in both directions and the interactive checkout.
