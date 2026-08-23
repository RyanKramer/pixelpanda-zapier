'use strict';
// Live tests against pixelpanda.ai. Needs API_KEY in .env (a pk_live_ key on a
// tester account). Each processing test costs ≤2 credits; video is skipped by
// default (50 credits) — set RUN_VIDEO=1 to include it.
const zapier = require('zapier-platform-core');
const App = require('../index');
const appTester = zapier.createAppTester(App);
zapier.tools.env.inject();

const authData = { api_key: process.env.API_KEY };
const IMG = 'https://pixelpanda.ai/static/images/ai-photo-studio-gallery-01-before.webp';
const live = process.env.API_KEY ? describe : describe.skip;

live('PixelPanda Zapier (live)', () => {
  jest.setTimeout(60000);

  it('auth test returns the account', async () => {
    const r = await appTester(App.authentication.test, { authData });
    expect(r.email).toBeTruthy();
  });

  it('upscale_image (legacy `file` key) returns a result URL + scale', async () => {
    const r = await appTester(App.creates.upscale_image.operation.perform, { authData, inputData: { file: IMG, scale: '2', quality: 'fast' } });
    expect(r.result_url).toMatch(/^https?:\/\//);
    expect(r.scale).toBe(2);
  });

  it('remove_background returns a result URL', async () => {
    const r = await appTester(App.creates.remove_background.operation.perform, { authData, inputData: { image_url: IMG } });
    expect(r.result_url).toMatch(/^https?:\/\//);
  });

  it('image_to_prompt flattens prompts', async () => {
    const r = await appTester(App.creates.image_to_prompt.operation.perform, { authData, inputData: { image_url: IMG } });
    expect(typeof r.prompt_general).toBe('string');
  });

  it('create_product + list_products dropdown + generate_scenes', async () => {
    const p = await appTester(App.creates.create_product.operation.perform, { authData, inputData: { image_url: IMG, name: 'Zapier test shoe' } });
    expect(p.uuid).toBeTruthy();
    const list = await appTester(App.triggers.list_products.operation.perform, { authData });
    expect(list.some((x) => x.id === p.uuid)).toBe(true);
    const job = await appTester(App.creates.generate_scenes.operation.perform, { authData, inputData: { product_uuid: p.uuid, num_scenes: '1' } });
    expect(job.job_id).toBeTruthy();
    expect(['processing', 'pending', 'queued', 'completed', 'partial']).toContain(job.status);
  });

  it('job_completed trigger returns ids', async () => {
    const r = await appTester(App.triggers.job_completed.operation.perform, { authData });
    expect(Array.isArray(r)).toBe(true);
    if (r.length) expect(r[0].id).toBeTruthy();
  });

  it('bad key raises RefreshAuthError', async () => {
    await expect(appTester(App.creates.remove_background.operation.perform, { authData: { api_key: 'pk_live_bad' }, inputData: { image_url: IMG } }))
      .rejects.toThrow(/credentials|Invalid|401|auth/i);
  });
});
