const { test, expect } = require('@playwright/test');
const { pagesToCompare } = require('../src/navigation/pageList');
const { ContentPage } = require('../src/pages/ContentPage');
const { normalize } = require('../src/utils/normalize');
require('dotenv').config();

const BASE_URL_A = process.env.BASE_URL_A || 'https://www.centralhealthplan.com/';
const BASE_URL_B = process.env.BASE_URL_B || 'https://www.centralhealthplan.com/';

test.describe('Content parity between two sites', () => {
  for (const route of pagesToCompare) {
    test(`Compare: ${route.name} (${route.path})`, async ({ browser }, testInfo) => {
      const contextA = await browser.newContext();
      const contextB = await browser.newContext();
      const pageA = await contextA.newPage();
      const pageB = await contextB.newPage();
      const contentA = new ContentPage(pageA, route.path, route.selector);
      const contentB = new ContentPage(pageB, route.path, route.selector);

      await test.step(`Open A: ${BASE_URL_A}${route.path}` , async () => { await contentA.open(BASE_URL_A); });
      await test.step(`Open B: ${BASE_URL_B}${route.path}` , async () => { await contentB.open(BASE_URL_B); });

      const [rawA, rawB] = await Promise.all([ contentA.readContent(), contentB.readContent() ]);
      const textA = normalize(rawA, { ignore: route.ignore });
      const textB = normalize(rawB, { ignore: route.ignore });

      await testInfo.attach('A snippet', { body: Buffer.from(textA.slice(0, 3000), 'utf-8'), contentType: 'text/plain' });
      await testInfo.attach('B snippet', { body: Buffer.from(textB.slice(0, 3000), 'utf-8'), contentType: 'text/plain' });

      expect.soft(textA, 'Normalized text content should match between the two sites').toBe(textB);

      await contextA.close();
      await contextB.close();
    });
  }
});
