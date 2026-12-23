// Optional real-browser regressions. See tests/README.md for the isolated Playwright setup.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';

const { chromium, firefox, webkit } = createRequire(import.meta.url)('playwright');
const origin = 'http://127.0.0.1:4173';
const scriptless = new WeakSet();

async function settle(page) {
    await page.waitForLoadState('load');
    if (scriptless.has(page)) return;
    await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
}

async function openPage(t, browser, path, width, height, scripts = true) {
    const page = await browser.newPage({
        viewport: { width, height }, reducedMotion: 'reduce', javaScriptEnabled: scripts,
    });
    t.after(() => page.close());
    if (!scripts) scriptless.add(page);
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
        if (response.status() >= 400) errors.push([response.status(), response.url()]);
    });
    t.after(() => assert.deepEqual(errors, []));
    await page.route('https://static.cloudflareinsights.com/**', route =>
        route.fulfill({ contentType: 'text/javascript', body: '' }));
    // Keep these navigation tests independent of the GPU and of the 3D interaction suite.
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
    await page.goto(origin + path);
    await settle(page);
    return page;
}

async function follow(page, selector, target, keyboard = false) {
    const link = page.locator(selector);
    if (keyboard) await link.press('Enter');
    else await link.click();
    await page.waitForURL(origin + target);
    await settle(page);
}

async function assertVisibleBelowNavigation(page, selector) {
    const box = await page.locator(selector).evaluate(element => {
        const header = document.querySelector('.site-head').getBoundingClientRect();
        const bar = document.querySelector('.guide-chapters')?.getBoundingClientRect();
        const edge = bar && bar.top <= header.bottom + 1 ? Math.max(header.bottom, bar.bottom) : header.bottom;
        const rect = element.getBoundingClientRect();
        return { edge, top: rect.top, bottom: rect.bottom, height: innerHeight };
    });
    assert.ok(box.top >= box.edge - 1 && box.bottom <= box.height, selector + ' ' + JSON.stringify(box));
}

async function assertCurrent(page, selector, href) {
    const current = page.locator(selector + ' a[aria-current]');
    assert.equal(await current.count(), 1, selector + ' at ' + page.url());
    assert.equal(await current.getAttribute('href'), href);
}

async function assertChapterRow(page) {
    const header = await page.locator('#siteHead').boundingBox();
    const chapters = await page.locator('.guide-chapters').boundingBox();
    assert.ok(Math.abs(chapters.y - (header.y + header.height)) <= 1, JSON.stringify({ header, chapters }));
    assert.ok(chapters.height <= 47, JSON.stringify(chapters));
}

for (const engine of [chromium, webkit, firefox]) {
    describe(engine.name(), () => {
        let browser;
        before(async () => { browser = await engine.launch(); });
        after(async () => { await browser?.close(); });

        for (const root of ['/', '/en/']) {
            const guide = root + 'forge/';
            const other = root === '/' ? '/en/' : '/';

            test(guide + ' distinguishes the profile, overview and example in both directions', async t => {
                const page = await openPage(t, browser, guide, 1360, 900);
                await follow(page, '.crumbs a', root);
                await follow(page, '.site-nav a[href="' + guide + '"]', guide);
                await assertCurrent(page, '.site-nav', guide);
                await follow(page, '.site-nav a[href$="#kovarna"]', root + '#kovarna');
                await assertVisibleBelowNavigation(page, '#ecosystem-title');
                await assertCurrent(page, '.site-nav', '#kovarna');
                await follow(page, '.overview-links a[href="#cogneraspec"]', root + '#cogneraspec');
                await follow(page, '#cogneraspec a', guide + '#kod');
                await assertVisibleBelowNavigation(page, '#kod h3');
                await assertCurrent(page, '.site-nav', guide);
                await assertCurrent(page, '.guide-chapters', '#postup');
                await assertCurrent(page, '.topic-index', '#kod');
                await follow(page, '#kod .overview-return', root + '#cogneraspec');
                await assertVisibleBelowNavigation(page, '#cogneraspec h4');
            });

            test(guide + ' sticky keyboard focus and the translation keep the current topic', async t => {
                const page = await openPage(t, browser, guide + '#kod', 320, 840);
                await assertVisibleBelowNavigation(page, '#kod h3');
                const start = await page.evaluate(() => scrollY);
                for (const selector of ['.guide-chapters a[href="#postup"]', '#languageSwitch']) {
                    await page.locator(selector).focus();
                    await settle(page);
                    assert.ok(Math.abs(await page.evaluate(() => scrollY) - start) < 1, selector);
                    const href = await page.locator('#languageSwitch').evaluate(link => link.href);
                    assert.equal(href, origin + other + 'forge/#kod');
                }
                await follow(page, '#languageSwitch', other + 'forge/#kod', true);
                await assertCurrent(page, '.topic-index', '#kod');
                await follow(page, '#kod .overview-return', other + '#cogneraspec', true);
                await follow(page, '#languageSwitch', root + '#cogneraspec', true);
                await assertVisibleBelowNavigation(page, '#cogneraspec h4');
            });

            test(guide + ' shows the chapter row and keeps the checkout when visiting contact', async t => {
                const page = await openPage(t, browser, guide, 390, 844);
                const address = page.locator('#address');
                const status = page.locator('#deliveryStatus');
                for (const [option, state] of [['sample-1', 'default'], ['sample-2', 'pass']]) {
                    await address.selectOption(option);
                    await page.locator('#pickup').check();
                    await page.locator('#homeDelivery').check();
                    assert.equal(await status.getAttribute('data-state'), state);
                }
                await follow(page, '#prototyp .guide-next', guide + '#kod');
                await assertVisibleBelowNavigation(page, '#kod h3');
                await follow(page, '.site-nav .nav-cta', guide + '#dno');
                await assertCurrent(page, '.site-nav', '#dno');
                assert.equal(await address.inputValue(), 'sample-2');
                await follow(page, '.guide-chapters a[href="#postup"]', guide + '#postup');
                await assertCurrent(page, '.site-nav', guide);
                await assertCurrent(page, '.guide-chapters', '#postup');
                await assertVisibleBelowNavigation(page, '#process-title');
                await assertChapterRow(page);
            });

            test(guide + ' has usable return paths without scripts, history or a tall viewport', async t => {
                const page = await openPage(t, browser, guide + '#kod', 320, 568, false);
                await assertVisibleBelowNavigation(page, '#kod h3');
                await follow(page, '#kod .overview-return', root + '#cogneraspec', true);
                await assertVisibleBelowNavigation(page, '#cogneraspec h4');
                await follow(page, '#cogneraspec a', guide + '#kod', true);
                await assertVisibleBelowNavigation(page, '#kod h3');
            });

            test(guide + ' keeps the chapter row clear of the expanded header without scripts', async t => {
                const page = await openPage(t, browser, guide + '#kod', 1360, 800, false);
                await assertChapterRow(page);
                await assertVisibleBelowNavigation(page, '#kod h3');
            });

            test(guide + ' keeps both topic lists in view with increased text spacing', async t => {
                const page = await openPage(t, browser, guide, 1001, 720);
                await page.addStyleTag({ content: `
                    * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
                    p { margin-bottom: 2em !important; }
                ` });
                for (const width of [881, 1001, 1200, 1440]) {
                    await page.setViewportSize({ width, height: 720 });
                    for (const [target, section] of [['#kod', '#postup'], ['#harness', '#integrace']]) {
                        await page.locator(target).evaluate(element =>
                            element.scrollIntoView({ block: 'start', behavior: 'instant' }));
                        await settle(page);
                        await assertChapterRow(page);
                        await assertVisibleBelowNavigation(page, target + ' h3');
                        await assertVisibleBelowNavigation(page, section + ' .section-heading');
                    }
                }
            });
        }
    });
}
