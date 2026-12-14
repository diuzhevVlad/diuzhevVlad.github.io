import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { preview } from 'astro';
import { chromium } from 'playwright';

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
const server = await preview({ server: { host: '127.0.0.1', port: 0 } });
try {
  const page = await browser.newPage({ colorScheme: 'light' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto('http://127.0.0.1:' + server.port + '/');
  for (const lang of ['ru', 'en']) {
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      lang === 'ru' ? 'light' : 'dark',
    );
    await page.locator('#theme').click();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      lang === 'ru' ? 'dark' : 'light',
    );
    assert(await page.locator('.portrait img').evaluate((img) => img.naturalWidth > 0));
    assert.equal(await page.locator('.affiliations').textContent(), 'MIRAI · MIPT');
    const canvas = page.locator('canvas');
    const before = await canvas.screenshot();
    await page.locator('#remove-cars').check();
    assert(!before.equals(await canvas.screenshot()));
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
    await checkLayout();
    await page.locator('.study > a').first().click();
    await page.waitForSelector('#research');
    await page.locator('#language').click();
    await page.waitForURL(/#research$/);
    await page.waitForSelector('html[lang="' + (lang === 'ru' ? 'en' : 'ru') + '"]');
  }
  assert.deepEqual(errors, []);
  console.log('Both languages, themes, layouts, links and downloads passed.');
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
