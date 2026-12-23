import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const origin = 'https://agenticengineer.cz';
const person = origin + '/#jiri-studnicka';
const website = origin + '/#website';
const read = path => readFileSync(new URL('..' + path, import.meta.url), 'utf8');
const routes = ['/', '/en/', '/forge/', '/en/forge/'];
const pages = new Map(routes.map(path => [path, read(path + 'index.html')]));
const sitemap = read('/sitemap.xml');
const summary = read('/llms.txt');
const modules = ['intake', 'bellows', 'anvil', 'temper', 'rivet', 'marketing'];
const runners = ['Claude Code', 'Codex', 'OpenCode', 'Google Antigravity'];
const clients = ['T3 Code', 'Codex', 'Claude Code', 'Grok Bot', 'ChatGPT Dots', 'Muse'];

// The site uses quoted attributes and controlled HTML templates. These checks cover
// relationships between pages. The Nu checker handles HTML syntax and validity.
const values = (source, pattern) => [...source.matchAll(pattern)].map(match => match[1]);
const ids = source => values(source, /\sid="([^"]+)"/g);
const meta = (html, name) => html.match(new RegExp('<meta (?:name|property)="' + name + '" content="([^"]+)"'))?.[1];
const normalize = html => html.replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();

function graph(html) {
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(data['@context'], 'https://schema.org');
    return data['@graph'];
}

function alternates(html) {
    return [...html.matchAll(/<[^>]*rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
        .map(([, lang, url]) => [lang, url]).sort();
}

function checkTarget(reference, from) {
    const url = new URL(reference, origin + from);
    if (url.origin !== origin) return;
    if (pages.has(url.pathname)) {
        if (url.hash) assert.ok(ids(pages.get(url.pathname)).includes(decodeURIComponent(url.hash.slice(1))),
            'Unknown fragment ' + url.href + ' from ' + from);
        return;
    }
    assert.ok(!url.pathname.endsWith('/') && existsSync(new URL('..' + url.pathname, import.meta.url)),
        'Missing local file ' + url.pathname + ' from ' + from);
}

test('every page and the AI overview lead to real pages, files and fragments', () => {
    for (const [path, html] of [...pages, ['/404.html', read('/404.html')]]) {
        const anchors = ids(html);
        assert.equal(new Set(anchors).size, anchors.length, 'Duplicate ID at ' + path);
        for (const href of values(html, /\s(?:href|src)="([^"]+)"/g)) checkTarget(href, path);
        for (const refs of values(html, /\s(?:aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g)) {
            for (const id of refs.split(/\s+/)) assert.ok(anchors.includes(id), 'Missing accessible reference ' + id);
        }
    }
    for (const href of values(summary, /\]\(([^)]+)\)/g)) checkTarget(href, '/llms.txt');
    assert.ok(existsSync(new URL('../assets/well.webp', import.meta.url)));
});

test('URL checks handle cross-language targets, versions, broken fragments and missing assets', () => {
    assert.doesNotThrow(() => checkTarget('/en/forge/?example=1#harness', '/'));
    assert.doesNotThrow(() => checkTarget('../assets/forge-cs.jpg?v=1', '/forge/'));
    assert.throws(() => checkTarget('#prototyp', '/'), /Unknown fragment/);
    assert.throws(() => checkTarget('/en/broken/', '/'), /Missing local file/);
    assert.throws(() => checkTarget('/assets/missing.webp', '/'), /Missing local file/);
});

test('indexable URLs, both directions of hreflang, language switch and review dates agree', () => {
    const records = values(sitemap, /<url>([\s\S]*?)<\/url>/g);
    assert.deepEqual(records.map(item => item.match(/<loc>(.*?)<\/loc>/)[1]).sort(),
        routes.map(path => origin + path).sort());
    for (const [path, html] of pages) {
        const lang = path.startsWith('/en/') ? 'en' : 'cs';
        const cs = path.includes('forge') ? '/forge/' : '/';
        const en = '/en' + cs;
        const expected = [['cs', origin + cs], ['en', origin + en], ['x-default', origin + cs]];
        assert.ok(html.includes('<html lang="' + lang + '">'));
        assert.deepEqual(values(html, /<link rel="canonical" href="([^"]+)"/g), [origin + path]);
        assert.deepEqual(alternates(html), expected);
        assert.ok(html.includes('href="' + (lang === 'cs' ? en : cs) + '" class="lang-switch"'));
        const record = records.find(item => item.includes('<loc>' + origin + path + '</loc>'));
        assert.deepEqual(alternates(record), expected);
        const date = record.match(/<lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/)[1];
        assert.ok(html.includes('<time datetime="' + date + '">'));
        for (const node of graph(html).filter(node => ['WebPage', 'ProfilePage', 'Article'].includes(node['@type']))) {
            assert.equal(node.dateModified, date);
            assert.equal(node.inLanguage, lang);
        }
        assert.ok(summary.includes('](' + origin + path + ')'));
    }
});

test('robots allow retrieval while utility pages opt out of indexing', () => {
    assert.equal(read('/CNAME').trim(), new URL(origin).hostname);
    const robots = read('/robots.txt').split('\n').filter(line => !line.startsWith('#')).join('\n');
    assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap.xml'));
    assert.doesNotMatch(robots, /^Disallow:\s*\//im);
    for (const agent of ['*', 'Googlebot', 'Bingbot', 'SeznamBot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot']) {
        assert.ok(robots.split(/\n\s*\n/).some(group => group.includes('User-agent: ' + agent) && group.includes('Allow: /')), agent);
    }
    for (const html of pages.values()) {
        assert.match(meta(html, 'robots'), /max-image-preview:large/);
        assert.doesNotMatch(meta(html, 'robots'), /noindex|nosnippet|nofollow/i);
        assert.ok(html.includes('href="/llms.txt"'));
    }
    for (const path of ['/tools/social-preview.html', '/404.html']) assert.equal(meta(read(path), 'robots'), 'noindex');
});

test('social cards and the page graph describe each unique public document', () => {
    const titles = new Set();
    const descriptions = new Set();
    for (const [path, html] of pages) {
        const title = html.match(/<title>(.+?)<\/title>/)[1];
        const description = meta(html, 'description');
        const nodes = graph(html);
        const page = nodes.find(node => ['ProfilePage', 'WebPage'].includes(node['@type']));
        assert.equal(page.url, origin + path);
        assert.equal(page.name, title);
        assert.equal(page.description, description);
        assert.equal(page.isPartOf['@id'], website);
        assert.equal(nodes.find(node => node['@id'] === website).publisher['@id'], person);
        const author = nodes.find(node => node['@id'] === person);
        assert.equal(author.name, 'Jiří Studnička');
        assert.equal(author.url, origin + '/');
        assert.equal(meta(html, 'og:url'), page.url);
        assert.equal(meta(html, 'og:locale'), page.inLanguage === 'cs' ? 'cs_CZ' : 'en_US');
        assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
        for (const channel of ['og', 'twitter']) {
            assert.equal(meta(html, channel + ':title'), title);
            assert.equal(meta(html, channel + ':description'), description);
            assert.equal(meta(html, channel + ':image'), meta(html, 'og:image'));
            assert.ok(meta(html, channel + ':image:alt'));
        }
        checkTarget(meta(html, 'og:image'), path);
        assert.equal(meta(html, 'og:image:width'), '1200');
        assert.equal(meta(html, 'og:image:height'), '630');
        titles.add(title);
        descriptions.add(description);
    }
    assert.equal(titles.size, pages.size);
    assert.equal(descriptions.size, pages.size);
});

test('profiles connect the same person to three visible services and the corresponding guide', () => {
    for (const path of ['/', '/en/']) {
        const html = pages.get(path);
        const nodes = graph(html);
        const profile = nodes.find(node => node['@type'] === 'ProfilePage');
        assert.equal(profile.mainEntity['@id'], person);
        const services = nodes.filter(node => node['@type'] === 'Service');
        assert.equal(services.length, 3);
        for (const service of services) {
            assert.ok(profile.mentions.some(topic => topic['@id'] === service['@id']));
            assert.equal(service.provider['@id'], person);
            assert.deepEqual(service.availableChannel.availableLanguage, ['cs', 'en']);
            assert.equal(service.availableChannel.serviceUrl, origin + path + '#dno');
            assert.ok(normalize(html.split('<body')[1]).includes(service.description));
            checkTarget(service.url, path);
        }
        const guide = profile.mentions.find(topic => topic['@type'] === 'Article');
        const article = graph(pages.get(path + 'forge/')).find(node => node['@type'] === 'Article');
        assert.equal(guide['@id'], article['@id']);
        assert.equal(guide.name, article.headline);
    }
});

test('the article is attributable and matches the headline, image and visible breadcrumb', () => {
    for (const path of ['/forge/', '/en/forge/']) {
        const html = pages.get(path);
        const data = graph(html);
        const article = data.find(node => node['@type'] === 'Article');
        const page = data.find(node => node['@type'] === 'WebPage');
        const trail = data.find(node => node['@id'] === page.breadcrumb['@id']);
        assert.equal(article.author['@id'], person);
        assert.equal(article.datePublished, '2026-12-23');
        assert.ok(article.dateCreated <= article.datePublished);
        assert.ok(article.datePublished <= article.dateModified);
        assert.equal(article.headline, normalize(html.match(/<h1[^>]*>(.*?)<\/h1>/)[1]));
        assert.equal(article.description, page.description);
        assert.equal(article.mainEntityOfPage['@id'], page['@id']);
        assert.equal(page.mainEntity['@id'], article['@id']);
        assert.equal(article.image['@id'], page.primaryImageOfPage['@id']);
        assert.equal(data.find(node => node['@id'] === article.image['@id']).url,
            origin + '/assets/forge-' + page.inLanguage + '.jpg');
        assert.deepEqual(trail.itemListElement.map(item => [item.position, item.item]),
            [[1, origin + path.replace('forge/', '')], [2, origin + path]]);
        const crumb = html.match(/<nav class="crumbs mono"[\s\S]*?<\/nav>/)[0];
        assert.deepEqual(values(crumb, /<(?:a|span) (?:href="[^"]+"|aria-current="page")>([^<]+)</g),
            trail.itemListElement.map(item => item.name));
        assert.ok(html.includes('rel="author"'));
        assert.doesNotMatch(html, /well-start\.js|type="importmap"/);
    }
});

function mainNavigation(path) {
    const nav = pages.get(path).match(/<nav class="nav site-nav mono"[^>]*>([\s\S]*?)<\/nav>/)[1];
    return [...nav.matchAll(/<a href="([^"]+)"([^>]*)>([^<]+)<\/a>/g)].map(([, href, attributes, label]) => {
        const url = new URL(href, origin + path);
        assert.equal(url.origin, origin);
        return { label: normalize(label), target: url.pathname + url.hash, current: attributes.includes('aria-current="page"') };
    });
}

test('the profile and walkthrough share navigation with contact on the current page', () => {
    for (const root of ['/', '/en/']) {
        const guide = root + 'forge/';
        const profileLinks = mainNavigation(root);
        const guideLinks = mainNavigation(guide);
        const expected = ['#spoluprace', '#kovarna', 'forge/', '#pribeh', '#dno'].map(part => root + part);
        assert.deepEqual(profileLinks.map(link => link.target), expected);
        assert.deepEqual(guideLinks, profileLinks.map(link => ({
            ...link, current: link.target === guide, target: link.target.endsWith('#dno') ? guide + '#dno' : link.target,
        })));
        assert.ok(profileLinks.every(link => !link.current));
        assert.deepEqual(profileLinks.slice(1, 3).map(link => link.label), root === '/'
            ? ['Přehled Forge', 'Forge v praxi'] : ['Forge overview', 'Forge in practice']);
    }
});

test('translated pages share every fragment the language switch can forward', () => {
    for (const path of ['/', '/forge/']) {
        assert.deepEqual(ids(pages.get(path)).sort(), ids(pages.get('/en' + path)).sort());
    }
});

test('native lists keep their semantics without duplicate roles or hidden marker types', () => {
    for (const html of pages.values()) assert.doesNotMatch(html, /<(?:ol|ul)\b[^>]*role="list"/);
    assert.match(read('/css/tokens.css'), /li::marker/);
    assert.doesNotMatch(read('/css/well-3d.css'), /\.well-layers\s*\{[^}]*list-style:\s*none/);
});

test('the fixed prototype links forward to its test and names its destination in the overview', () => {
    for (const root of ['/', '/en/']) {
        const guide = pages.get(root + 'forge/');
        const checkout = guide.split('id="prototyp"')[1].split('</section>')[0];
        const heading = guide.split('id="kod"')[1].match(/<h3>([^<]+)<\/h3>/)[1];
        assert.match(checkout, /Prototyp po opravě|Fixed prototype/);
        assert.ok(checkout.includes('href="#kod">' + heading));
        assert.ok(checkout.indexOf('href="#kod"') < checkout.indexOf('class="overview-return"'));
        const returns = values(guide, /class="overview-return"[^>]*><span[^>]*>←<\/span> ([^<]+)<\/a>/g);
        assert.equal(returns.length, 6);
        for (const label of returns) assert.match(label, /v přehledu Forge|in the Forge overview/);
    }
});

test('guide and profile share the visible contact options and keep module links with the article', () => {
    for (const root of ['/', '/en/']) {
        const guide = pages.get(root + 'forge/');
        const profile = pages.get(root);
        const contacts = html => html.match(/<div class="contact-links">[\s\S]*?<\/div>/)[0];
        assert.equal(contacts(guide), contacts(profile));
        assert.deepEqual(values(contacts(guide), /href="([^"]+)"/g), [
            'mailto:info@cognera.cz', 'https://www.linkedin.com/in/jiristudnicka/', 'https://github.com/well2',
        ]);
        assert.ok(contacts(guide).includes('>info@cognera.cz</a>'));
        const outside = guide.split('id="dalsi-moduly"')[1].split('</section>')[0];
        assert.ok(outside.includes('href="' + root + '#moduly"'));
        const profileLinks = profile.match(/<nav class="nav profile-links[^>]*>([\s\S]*?)<\/nav>/)[1];
        assert.deepEqual(values(profileLinks, /href="#([^"]+)"/g), ['firmy', 'otazky']);
    }
});

test('deep links from the overview have a direct local return, including a visit with no history', () => {
    const pairs = { prototyp: 'forge', kod: 'cogneraspec', operator: 'operator', harness: 'harness', 'dalsi-harness': 'harness' };
    for (const root of ['/', '/en/']) {
        const profile = pages.get(root);
        const guide = pages.get(root + 'forge/');
        const fragments = values(profile, /href="\/(?:en\/)?forge\/#([^"]+)"/g);
        assert.deepEqual([...new Set(fragments)].sort(), Object.keys(pairs).sort());
        for (const [fragment, back] of Object.entries(pairs)) {
            const end = fragment === 'kod' ? '</li>' : '</section>';
            const section = guide.split('id="' + fragment + '"')[1].split(end)[0];
            assert.ok(section.includes('class="overview-return" href="' + root + '#' + back + '"'), fragment);
        }
        const heading = guide.split('id="kod"')[1].match(/<h3>([^<]+)<\/h3>/)[1];
        assert.ok(profile.includes('href="' + root + 'forge/#kod">' + heading));
    }
});

test('guide chapters and the overview shortcuts keep page navigation separate from local topics', () => {
    for (const root of ['/', '/en/']) {
        const guide = pages.get(root + 'forge/');
        const shortcuts = pages.get(root).match(/<nav class="overview-links[^>]*>([\s\S]*?)<\/nav>/)[1];
        const chapters = guide.match(/<nav class="nav guide-chapters mono"[^>]*>([\s\S]*?)<\/nav>/)[1];
        const index = values(guide, /<ul class="topic-index"[^>]*>([\s\S]*?)<\/ul>/g);
        const targets = block => values(block, /href="#([^"]+)"/g);
        assert.deepEqual(targets(shortcuts), ['operator', 'harness', 'moduly', 'supervisory', 'cogneraspec']);
        assert.deepEqual(targets(chapters), ['ukazka', 'postup', 'integrace', 'dalsi-moduly']);
        assert.deepEqual(index.map(targets), [
            ['prijem', 'navrh', 'kod', 'overeni', 'nasazeni'],
            ['operator', 'harness', 'dalsi-harness', 'dohled', 'aplikace'],
        ]);
    }
});

test('both profiles preserve the five-step example while showing six optional modules', () => {
    for (const path of ['/', '/en/']) {
        const html = pages.get(path);
        assert.deepEqual(values(html, /<article id="([^"]+)" class="stage-row">/g), modules);
        const switches = values(html, /<g class="creation-module"[^>]*><text[^>]+>([^<]+)<\/text>/g);
        assert.deepEqual(switches.map(name => name.toLowerCase()), modules);
        const links = content => values(content, /href="#([^"]+)"/g);
        const workflow = html.match(/<ol class="well-layers"[\s\S]*?<\/ol>/)[0];
        assert.deepEqual(links(workflow), ['bellows', 'anvil', 'forge', 'temper', 'rivet']);
        assert.deepEqual(links(html.match(/<ul class="well-branches"[\s\S]*?<\/ul>/)[0]), ['intake', 'marketing']);
        assert.deepEqual(links(html.match(/<nav class="module-links[\s\S]*?<\/nav>/)[0]), modules);
        assert.ok(html.includes('href="' + path + 'forge/#prototyp"'));
        for (const id of ['forge', 'harness', 'supervisory', 'cogneraspec', 'pribeh', 'dno']) assert.ok(ids(html).includes(id));
    }
    for (const name of modules) assert.ok(summary.includes('/en/#' + name + ')'));
    for (const text of [...pages.values(), summary]) assert.doesNotMatch(text, /\bmissions?\b|čtyři volitelné moduly|four optional modules/i);
});

test('all pages explain how any authorized agent can operate Forge without a coding plugin', () => {
    for (const [path, html] of pages) {
        const operator = normalize(html.match(/id="operator"[^>]*>([\s\S]*?)<\/(?:article|section)>/)[1]);
        for (const client of clients) assert.ok(operator.includes(client), path + ' operator missing ' + client);
        assert.match(operator, /libovoln(?:ý|ého) harness|any harness/i);
        assert.match(operator, /příkazov|command line|CLI/);
        assert.match(operator, /(?:soukrom\S*|private) (?:HTTP )?API/);
        assert.match(operator, /plugin [^.]*nepotřeb|no custom plugin|don’t need a plugin/i);
        const guide = path.includes('forge/');
        const entry = guide ? '#operator' : path + 'forge/#operator';
        assert.ok(html.includes('href="' + entry + '"'));
        if (guide) {
            assert.ok(operator.includes('forge-operator'));
            assert.match(html, /id="t3-code">[^<]*(?:profily účtů|account profiles)/);
        }
    }
});

test('accounts and operator clients are distinct from automatic selection of coding tools', () => {
    for (const [path, html] of pages) {
        const nodes = graph(html);
        const forge = nodes.find(node => node['@type'] === 'Article')?.about ??
            nodes.find(node => node['@type'] === 'ProfilePage').mentions.find(item => item.name === 'Forge');
        assert.equal(forge['@id'], origin + '/#forge');
        assert.match(forge.description, /libovolný harness|any harness/i);
        assert.match(forge.description, /API/);
        if (!path.includes('forge/')) {
            const stats = html.match(/<ul class="hero-stats"[\s\S]*?<\/ul>/)[0];
            assert.match(stats, /<strong>4<\/strong>.*#harness">[^<]*automat/i);
            const tree = html.match(/<ul class="harness-tree"[\s\S]*?<\/ul>/)[0];
            for (const client of clients.filter(name => !runners.includes(name))) assert.ok(!tree.includes(client));
        }
    }
    const operator = summary.split('\n').find(line => line.includes('/en/forge/#operator)'));
    for (const name of [...clients, 'forge-operator', 'CLI', 'private HTTP API']) assert.ok(operator.includes(name), name);
});

test('the public profiles, guides and AI overview omit the unrelated infrastructure topic', () => {
    for (const [path, text] of [...pages, ['/llms.txt', summary]]) {
        assert.doesNotMatch(text, /Kubernetes|Kustomize|\bHelm\b|\bk8s\b|Chart\.yaml|kustomization\.yaml/i, path);
    }
});

test('the modular Harness connects four built-in tools and describes the plugin boundary', () => {
    for (const [path, html] of pages) {
        const guide = path.includes('forge/');
        const section = html.match(/id="harness"[\s\S]*?<\/(?:article|section)>/)[0];
        for (const runner of runners) assert.ok(section.includes(runner));
        const entity = graph(html).find(node => node.mentions).mentions.find(node => node.name === 'Cognera Harness');
        assert.equal(entity['@id'], origin + '/#harness');
        assert.match(entity.description, /modul[áa]/i);
        checkTarget(entity.url, path);
        if (guide) {
            const extension = html.match(/<section id="dalsi-harness">[\s\S]*?<\/section>/)[0];
            assert.match(extension, /adapt[eé]r/i);
            assert.match(extension, /plugin/i);
            assert.match(extension, /ručně|explicitly/);
            assert.match(extension, /pouze pro čtení|read-only/);
        } else {
            assert.deepEqual(values(section, /<code>([^<]+)<\/code>/g), ['claude', 'codex', 'opencode', 'agy']);
            assert.match(section, /plugin · (?:ruční volba|manual selection)/);
            assert.ok(section.includes('href="' + path + 'forge/#dalsi-harness"'));
            assert.ok(html.match(/id="cogneraspec"[\s\S]*?<\/article>/)[0].includes(path + 'forge/#kod'));
        }
    }
    assert.ok(summary.includes('/en/forge/#dalsi-harness)'));
});

test('the checkout example and its acceptance criterion use a real non-default option', () => {
    for (const path of ['/forge/', '/en/forge/']) {
        const html = pages.get(path);
        const sample = values(html, /<option value="sample-\d+">([^<]+)<\/option>/g);
        const steps = values(html, /<dd>([^<]+)<\/dd>/g);
        assert.equal(new Set(sample).size, 3);
        assert.equal(steps.length, 3);
        assert.ok(steps[0].includes(sample[1]) && steps[2].includes(sample[1]));
        assert.ok(!steps[2].includes(sample[0]));
        assert.match(html, /id="deliveryStatus" role="status" data-return="[^"]+" data-pass="[^"]+" data-fail="[^"]+"/);
        assert.equal((html.match(/<input type="radio" name="delivery"/g) ?? []).length, 2);
        assert.doesNotMatch(html, /<form\b|type="submit"/);
        assert.ok(html.includes('/js/checkout-demo.js?v='));
    }
});
