import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { preview } from 'astro';
import { chromium } from 'playwright';

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
const server = await preview({ server: { host: '127.0.0.1', port: 0 } });
try {
  const page = await browser.newPage({ colorScheme: 'dark', locale: 'ru-RU' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto('http://127.0.0.1:' + server.port + '/');
  const theme = () => page.locator('html').getAttribute('data-theme');
  assert.equal(await theme(), 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForSelector('html[data-theme="light"]');
  const scene = page.locator('figure img');
  await scene.evaluate((img) => img.decode());
  assert((await scene.evaluate((img) => img.currentSrc)).endsWith('/junction.avif'));
  assert.equal(await scene.getAttribute('src'), './junction.gif');
  assert(await page.locator('.identity img').evaluate((img) => img.naturalWidth > 0));
  assert.equal(await page.locator('figure figcaption span').count(), 3);
  const firstFrame = await scene.screenshot();
  await page.waitForTimeout(300);
  assert(!firstFrame.equals(await scene.screenshot()), 'LiDAR scene must animate');
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.waitForFunction(() =>
    document.querySelector('figure img').currentSrc.endsWith('/junction.png'),
  );
  await scene.evaluate((img) => img.decode());
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  for (const lang of ['en', 'ru']) {
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      lang === 'en' ? 'light' : 'dark',
    );
    await page.locator('#theme').click();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      lang === 'en' ? 'dark' : 'light',
    );
    assert(await page.locator('.portrait img').evaluate((img) => img.naturalWidth > 0));
    assert.equal(await page.locator('.affiliations').textContent(), 'MIRAI · MIPT');
    assert.equal(await page.locator('#remove-cars').count(), 0);
    await checkLinkIcons('.contacts a, #research .heading a, #research .links a, footer a, .pdf');
    for (const row of await page.locator('summary').all()) await row.click();
    assert.equal(await page.locator('details[open]').count(), 3);
    await checkLayout();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('.pdf').click()]);
    assert.equal(download.suggestedFilename(), 'Vladislav-Diuzhev-' + lang + '.pdf');
    const pdf = await readFile(await download.path());
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    if (lang === 'ru') assert(pdf.equals(await readFile('dist/assets/pdf/VladislavDiuzhev_resume.pdf')));
    await page.locator('#research .links a').first().click();
    await page.waitForSelector('.study');
    await checkLinkIcons('.study a');
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    await page.locator('#language').click();
    await page.waitForSelector('html[lang="' + (lang === 'ru' ? 'en' : 'ru') + '"] .study');
    await page.locator('#language').click();
    await page.waitForSelector('html[lang="' + lang + '"] .study');
    await checkLayout();
    await page.locator('.study > a').first().click();
    await page.waitForSelector('#research');
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    await page.locator('#language').click();
    await page.waitForURL(/#research$/);
    await page.waitForSelector('html[lang="' + (lang === 'ru' ? 'en' : 'ru') + '"]');
  }
  assert.deepEqual(errors, []);
  console.log('Both languages, themes, layouts, links and downloads passed.');
  async function checkLinkIcons(selector) {
    const links = page.locator(selector);
    assert((await links.count()) > 0);
    for (const link of await links.all()) {
      assert((await link.innerText()).trim(), 'Icon links need a text label');
      assert(await link.locator('svg[aria-hidden="true"]').isVisible(), await link.getAttribute('href'));
    }
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('a svg:visible').count(), 0);
    await page.emulateMedia({ media: 'screen' });
  }
  async function checkLayout() {
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 375, 390, 768, 845, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        page.url() + ' at ' + width,
      );
    }
    assert(
      await page.evaluate(() =>
        Array.from(document.links).every(
          (a) => !a.hash || a.pathname !== location.pathname || document.getElementById(a.hash.slice(1)),
        ),
      ),
    );
  }
} finally {
  await browser.close();
  await server.stop();
}
