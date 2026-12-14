import { chromium } from 'playwright';
import { copyFile, mkdir } from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: 'print' });
  for (const file of ['index.html', 'en.html']) {
    await page.goto(new URL(file, dist).href);
    await page.evaluate(async () => {
      for (const entry of document.querySelectorAll('details')) entry.open = true;
      await document.fonts.ready;
    });
    const name = await page.locator('.pdf').getAttribute('href');
    await page.pdf({ path: 'dist/' + name, preferCSSPageSize: true, tagged: true });
    console.log('Created ' + name);
    // Keep existing links to the Russian CV working.
    if (file === 'index.html') {
      await mkdir('dist/assets/pdf', { recursive: true });
      await copyFile('dist/' + name, 'dist/assets/pdf/VladislavDiuzhev_resume.pdf');
    }
  }
} finally {
  await browser.close();
}
