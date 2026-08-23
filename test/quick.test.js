'use strict';
// Live tests for the zero-setup actions. Costs: 1 scene (1 cr) + ad pack w/o video/animations (9 cr).
const zapier = require('zapier-platform-core');
const App = require('../index');
const appTester = zapier.createAppTester(App);
zapier.tools.env.inject();

const authData = { api_key: process.env.API_KEY };
const IMG = 'https://pixelpanda.ai/static/images/ai-photo-studio-gallery-01-before.webp';
const live = process.env.API_KEY ? describe : describe.skip;

live('quick actions (live)', () => {
  jest.setTimeout(90000);

  it('product_photos_from_url starts a job and returns a product uuid', async () => {
    const r = await appTester(App.creates.product_photos_from_url.operation.perform, { authData, inputData: { image_url: IMG, num_scenes: '1', name: 'Zapier quick test' } });
    expect(r.job_id).toBeTruthy();
    expect(r.product_uuid).toBeTruthy();
    expect(Array.isArray(r.image_urls)).toBe(true);
  });

  it('ad_pack_from_url (no video) starts, and find_ad_pack reads it back', async () => {
    const r = await appTester(App.creates.ad_pack_from_url.operation.perform, { authData, inputData: { url: 'https://www.allbirds.com/products/mens-tree-runners', include_video: 'false', include_animations: 'false', include_captions: 'true' } });
    expect(r.job_id).toBeTruthy();
    expect(r.product_name).toBeTruthy();
    const f = await appTester(App.searches.find_ad_pack.operation.perform, { authData, inputData: { job_id: r.job_id } });
    expect(f[0].job_id).toBe(r.job_id);
    expect(Array.isArray(f[0].static_ad_urls)).toBe(true);
  });
});
