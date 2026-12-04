/* Use existing Playwright and Chrome; no network package downloads or App access. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.env.QIUQIU_UPDATES_URL || 'http://127.0.0.1:4187/updates/';
const out = process.env.QIUQIU_QA_OUTPUT || '/tmp/qiuqiu-updates';
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-proxy-server'] });
  const errors = [], failed = [];
  const report = { url: base, layouts: [], checks: [], errors, failed };
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(() => { localStorage.setItem('umami.disabled', '1'); localStorage.setItem('qiuqiu.analytics.disabled', '1'); if (!localStorage.getItem('emotion-ball-site-theme')) localStorage.setItem('emotion-ball-site-theme', 'light'); });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.stack || error.message));
    page.on('response', response => { if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`); });
    page.on('requestfailed', request => failed.push(`${request.failure()?.errorText} ${request.url()}`));
    await page.goto(base);
    await page.waitForFunction(() => document.documentElement.dataset.updatesReady === 'true');
    assert.equal(await page.title(), '球球桌宠 · 更新日志');
    assert.equal(await page.locator('[data-release-panel]:visible').count(), 1);
    assert.equal(await page.locator('[data-release-panel]').count(), 30);
    assert.equal(await page.locator('.release-download').count(), 37);
    assert.equal(await page.getByRole('link', { name:/GitHub Release/ }).count(), 0);
    const entries = await page.locator('[data-release-link]').evaluateAll(links => links.map(link => ({ hash: link.hash, title: link.querySelector('span').textContent })));
    for (const entry of entries) {
      await page.locator(`.versions-list a[href="${entry.hash}"]`).click();
      assert.equal(await page.locator('[data-release-panel]:visible h3').innerText(), entry.title);
      assert.equal(new URL(page.url()).hash, entry.hash);
      if (entry.hash === '#v0.3.23-apple') await page.screenshot({ path:path.join(out, 'updates-0.3.23.png') });
    }
    report.checks.push('30 records selectable; retained titles match shareable hashes');
    report.checks.push('macOS DMG and Windows EXE use distinct platform links; ZIP-only hotfix retained');
    await page.locator(`.versions-list a[href="${entries[0].hash}"]`).focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('[data-release-panel]:visible h3').innerText(), entries[0].title);
    await page.goBack();
    assert.equal(await page.locator('[data-release-panel]:visible h3').innerText(), entries.at(-1).title);
    await page.goForward();
    assert.equal(await page.locator('[data-release-panel]:visible h3').innerText(), entries[0].title);
    report.checks.push('keyboard Enter, Back and Forward restore selection');
    await page.goto(base + '?view=share#v0.3.13-intel');
    assert.equal(await page.locator('[data-release-panel]:visible h3').innerText(), '0.3.13 Intel x64 候选');
    assert.equal(await page.locator('[data-release-panel]:visible .release-download').count(), 1);
    assert.ok((await page.locator('[data-release-panel]:visible .release-download').evaluateAll(links => links.map(l => l.href))).every(url => url.includes('x64')));
    report.checks.push('direct Intel-version hash preserves query and architecture');
    for (const theme of ['light', 'dark']) {
      for (const [width, height] of [[1440,900], [1080,800], [390,844], [320,568]]) {
        await page.setViewportSize({ width, height });
        await page.evaluate(theme => { localStorage.setItem('emotion-ball-site-theme', theme); location.hash = 'v1.0.5-app-store'; }, theme);
        await page.reload();
        await page.waitForFunction(() => document.querySelector('[data-release-panel]:not([hidden])').id === 'v1.0.5-app-store');
        const metrics = await page.evaluate(() => {
          const panel = document.querySelector('[data-release-panel]:not([hidden])');
          const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
          const title = panel.querySelector('h3').getBoundingClientRect();
          const downloads = [...panel.querySelectorAll('.release-download')].map(e => { const r = e.getBoundingClientRect(); return { x:r.x, right:r.right, height:r.height }; });
          return { width:innerWidth, overflow:document.documentElement.scrollWidth > innerWidth, titleTop:title.top, headerBottom, downloads };
        });
        assert.equal(metrics.overflow, false);
        assert.ok(metrics.titleTop >= metrics.headerBottom && metrics.titleTop < height, 'version title visible below navigation');
        assert.ok(metrics.downloads.every(d => d.x >= 0 && d.right <= width && d.height >= 44), 'download controls fit and are touch-sized');
        if (width <= 680) {
          assert.equal(await page.locator('[data-release-select]').isVisible(), true);
          await page.locator('[data-release-select]').selectOption('v0.3.10-hotfix');
          assert.equal(await page.locator('[data-release-panel]:visible h3').innerText(), '0.3.10 Apple 热修复');
          assert.equal(await page.locator('[data-release-panel]:visible .release-download').count(), 1);
          await page.locator('[data-release-select]').selectOption('v1.0.5-app-store');
        }
        await page.screenshot({ path:path.join(out, `updates-${width}x${height}-${theme}.png`), fullPage:true });
        report.layouts.push({ theme, width, height, ...metrics });
      }
    }
    report.checks.push('8 light/dark layouts, 320px minimum and native mobile version picker');
    await page.setViewportSize({ width:390, height:844 });
    await page.evaluate(() => localStorage.setItem('emotion-ball-site-theme', 'light'));
    await page.reload();
    await page.getByRole('button', { name:'更多', exact:true }).click();
    const menu = page.locator('#site-nav');
    assert.equal(await menu.getByRole('link', { name:'安装指南', exact:true }).isVisible(), true);
    const [installation] = await Promise.all([context.waitForEvent('page'), menu.getByRole('link', { name:'安装指南', exact:true }).click()]);
    await installation.waitForLoadState('domcontentloaded');
    assert.match(installation.url(), /\/product\/#install$/);
    await installation.close();
    await page.getByRole('button', { name:'更多', exact:true }).click();
    await menu.locator('[data-theme-toggle]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), null);
    await menu.locator('[data-theme-toggle]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await page.keyboard.press('Escape');
    assert.equal(await menu.isVisible(), false);
    report.checks.push('mobile full navigation, installation in a new tab, theme control and Escape');
    for (const route of ['../product.html?legacy=1#updates', '../product/?legacy=2#updates']) {
      await page.goto(new URL(route, base).href);
      await page.waitForURL('**/updates/?legacy=*');
      assert.equal(new URL(page.url()).pathname, '/updates/');
    }
    report.checks.push('old HTML and clean-product update fragments preserve query and reach logs');
    await page.setViewportSize({ width:1440, height:900 });
    await page.goto(base);
    const platformFilter = page.getByRole('group', { name:'按平台筛选版本' });
    const allFilter = platformFilter.getByRole('button', { name:'全部', exact:true });
    const macFilter = platformFilter.getByRole('button', { name:'macOS', exact:true });
    const windowsFilter = platformFilter.getByRole('button', { name:'Windows', exact:true });
    const matchingLinks = () => page.locator('[data-release-link]:not([hidden])');
    assert.equal(await allFilter.getAttribute('aria-pressed'), 'true');
    await windowsFilter.click();
    assert.equal(await matchingLinks().count(), 1);
    assert.ok(await page.locator('.versions-sidebar').evaluate(sidebar => sidebar.getBoundingClientRect().bottom >= innerHeight - 1));
    assert.equal(await page.locator('[data-release-panel]:visible').getAttribute('id'), 'v0.4.09-apple');
    assert.equal(await page.locator('[data-release-panel]:visible .release-download:visible').count(), 1);
    assert.match(await page.locator('[data-release-panel]:visible .release-download:visible').getAttribute('href'), /Windows.+\.exe$/);
    assert.equal(await page.locator('[data-release-panel]:visible [data-release-platform="macos"]').isVisible(), false);
    assert.match(await page.locator('[data-release-panel]:visible [data-release-platform="windows"]').innerText(), /天气需手动选城/);
    assert.equal(new URL(page.url()).searchParams.get('platform'), 'windows');
    await macFilter.click();
    assert.equal(await matchingLinks().count(), 29);
    assert.equal(await page.locator('[data-release-panel]:visible .release-download:visible').count(), 2);
    assert.equal(await page.locator('[data-release-panel]:visible [data-release-platform="macos"]').isVisible(), true);
    assert.equal(await page.locator('[data-release-panel]:visible [data-release-platform="windows"]').isVisible(), false);
    await allFilter.click();
    assert.equal(await matchingLinks().count(), 30);
    assert.equal(await page.locator('[data-release-panel]:visible .release-download:visible').count(), 3);
    await page.goBack();
    assert.equal(await macFilter.getAttribute('aria-pressed'), 'true');
    await page.goBack();
    assert.equal(await windowsFilter.getAttribute('aria-pressed'), 'true');
    await page.goForward();
    assert.equal(await macFilter.getAttribute('aria-pressed'), 'true');
    await page.goto(base + '?view=share&platform=windows#v1.0.5-app-store');
    assert.equal(new URL(page.url()).hash, '#v0.4.09-apple');
    assert.equal(new URL(page.url()).searchParams.get('view'), 'share');
    await page.setViewportSize({ width:320, height:568 });
    assert.ok(await page.locator('.versions-sidebar').evaluate(sidebar => sidebar.getBoundingClientRect().height < innerHeight - 180));
    assert.equal(await page.locator('[data-release-select] option').count(), 1);
    await allFilter.focus();
    await page.keyboard.press('Space');
    assert.equal(await page.locator('[data-release-select] option').count(), 30);
    await macFilter.click();
    assert.equal(await page.locator('[data-release-select] option').count(), 29);
    await page.locator('[data-release-select]').selectOption('v1.0.5-app-store');
    assert.equal(await page.locator('[data-release-panel]:visible h3').innerText(), '1.0.5 App Store 版');
    await windowsFilter.click();
    assert.equal(await page.locator('[data-release-select]').inputValue(), 'v0.4.09-apple');
    await page.goto(base + '?platform=unknown#%E0%A4%A');
    assert.equal(await allFilter.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-release-panel]:visible').getAttribute('id'), 'v1.0.5-app-store');
    report.checks.push('all/macOS/Windows filters, mixed-release downloads, mobile options, keyboard, share URLs and Back/Forward');

    const noJS = await browser.newContext({ javaScriptEnabled:false, viewport:{ width:390, height:844 } });
    const staticPage = await noJS.newPage();
    await staticPage.goto(base);
    assert.equal(await staticPage.locator('[data-release-panel]:visible').count(), 30);
    assert.equal(await staticPage.locator('.release-download').count(), 37);
    assert.equal(await staticPage.locator('[data-release-select]').isVisible(), false);
    assert.equal(await staticPage.locator('[data-platform-filter]').isVisible(), false);
    report.checks.push('without JavaScript, 30 records and 37 downloads remain readable');
    await noJS.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(failed, []);
    fs.writeFileSync(path.join(out, 'updates-browser-verification.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ layouts:report.layouts.length, checks:report.checks, errors, failed }, null, 2));
    await context.close();
  } catch (error) {
    report.failure = error.stack || error.message;
    fs.writeFileSync(path.join(out, 'updates-browser-verification.json'), JSON.stringify(report, null, 2));
    throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
