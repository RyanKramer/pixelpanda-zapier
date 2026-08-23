'use strict';
// Zero-setup generation: image URL in, photos out. No product/avatar UUIDs needed.
const api = require('../lib/api');

const scenesFromUrl = {
  key: 'product_photos_from_url',
  noun: 'Product Photo',
  display: {
    label: 'Generate Product Photos From Image URL',
    description: 'Turn one product image into lifestyle/studio scene photos — no setup, just a URL. (1 credit per photo) Returns result URLs when done within ~25s; otherwise a Job ID for the "Find Generation Job" step or the "Generation Job Completed" trigger.',
  },
  operation: {
    inputFields: [
      { ...api.IMAGE_FIELD, helpText: 'Public URL of the product photo. A clean single-product shot works best.' },
      { key: 'num_scenes', label: 'Number of Photos', type: 'integer', required: false, default: '4', helpText: '1–12.' },
      { key: 'name', label: 'Product Name', type: 'string', required: false, helpText: 'Auto-detected if blank.' },
      { key: 'category', label: 'Category', type: 'string', required: false, choices: ['clothing', 'jewelry', 'furniture', 'accessories', 'beauty', 'other'] },
    ],
    perform: async (z, bundle) => {
      const d = bundle.inputData;
      const started = await api.post(z, bundle, '/generate/scenes-from-url', {
        image_url: d.image_url,
        num_scenes: Math.min(12, Math.max(1, parseInt(d.num_scenes, 10) || 4)),
        name: d.name || undefined,
        category: d.category || undefined,
      });
      const job = await api.pollJob(z, bundle, `/jobs/${started.job_id}`, api.isTerminal);
      return { ...job, product_uuid: started.product_uuid, credits_reserved: started.credits_reserved, image_urls: (job.results || []).map((r) => r.url).filter(Boolean) };
    },
    sample: { ...api.SAMPLE_JOB, product_uuid: 'b1f6c2e4-3d7a-4c1e-9a2b-5e8f0d1c2a3b', image_urls: api.SAMPLE_JOB.results.map((r) => r.url) },
    outputFields: [
      ...api.JOB_OUTPUT_FIELDS,
      { key: 'image_urls[]', label: 'Photo URLs', type: 'string' },
      { key: 'product_uuid', label: 'Product UUID', type: 'string' },
    ],
  },
};

const AD_PACK_SAMPLE = {
  job_id: 1842, status: 'completed', current_step: 'done', steps_completed: 4, steps_total: 4,
  product_name: 'Tree Runners', product_image_url: 'https://cdn.pixelpanda.ai/adpack/2026/08/23/product.jpg',
  product_images: ['https://cdn.pixelpanda.ai/adpack/2026/08/23/scene1.png', 'https://cdn.pixelpanda.ai/adpack/2026/08/23/scene2.png'],
  animation_urls: [],
  ugc_script: 'Okay so I finally tried these and honestly...',
  ugc_video_url: 'https://cdn.pixelpanda.ai/adpack/2026/08/23/ugc.mp4',
  static_ads: [{ platform: 'instagram', image_url: 'https://cdn.pixelpanda.ai/adpack/2026/08/23/ad_instagram.png' }, { platform: 'tiktok', image_url: 'https://cdn.pixelpanda.ai/adpack/2026/08/23/ad_tiktok.png' }],
  captions: [{ platform: 'instagram', caption: 'Meet the sneaker that does it all.' }, { platform: 'tiktok', caption: 'Comfort, sustainably made.' }, { platform: 'facebook', caption: 'Your new everyday shoe.' }],
  error_message: null, credits_used: 59,
};

const adPack = {
  key: 'ad_pack_from_url',
  noun: 'Ad Pack',
  display: {
    label: 'Create Ad Pack From Product URL',
    description: 'Paste a product page URL → 6 scene photos, a lip-synced UGC video, 8 platform-sized static ads and 3 captions. (59 credits with video, 9 without) Takes 3–8 minutes: add a Delay, then "Find Ad Pack" to collect everything.',
  },
  operation: {
    inputFields: [
      { key: 'url', label: 'Product Page URL', type: 'string', required: true, helpText: 'Shopify, WooCommerce, Amazon or any product page with images.' },
      { key: 'avatar_uuid', label: 'Avatar (AI model)', type: 'string', required: false, dynamic: 'list_avatars.uuid.name', helpText: 'Leave blank for a default model.' },
      { key: 'include_video', label: 'Include UGC Video (50 credits)', type: 'boolean', required: false, default: 'true' },
      { key: 'include_animations', label: 'Include 2 Animated Clips (60 credits)', type: 'boolean', required: false, default: 'false' },
      { key: 'include_captions', label: 'Include 3 Captions (3 credits)', type: 'boolean', required: false, default: 'true' },
    ],
    perform: async (z, bundle) => {
      const d = bundle.inputData;
      const started = await api.post(z, bundle, '/ad-pack', {
        url: d.url,
        avatar_uuid: d.avatar_uuid || undefined,
        include_images: true,
        include_ads: true,
        include_video: d.include_video !== false && d.include_video !== 'false',
        include_animations: d.include_animations === true || d.include_animations === 'true',
        include_captions: d.include_captions !== false && d.include_captions !== 'false',
      });
      const job = await api.pollJob(z, bundle, `/ad-pack/${started.job_id}`, (j) => ['completed', 'failed'].includes(j.status), 8000, 4000);
      return { ...job, credits_reserved: started.credits_reserved, credits_remaining: started.credits_remaining };
    },
    sample: { ...AD_PACK_SAMPLE, status: 'processing', current_step: 'images', steps_completed: 0, product_images: [], ugc_video_url: null, static_ads: [], captions: [] },
    outputFields: [
      { key: 'job_id', label: 'Job ID', type: 'integer' },
      { key: 'status', label: 'Status', type: 'string' },
      { key: 'product_name', label: 'Product Name', type: 'string' },
      { key: 'credits_reserved', label: 'Credits Reserved', type: 'integer' },
    ],
  },
};

const findAdPack = {
  key: 'find_ad_pack',
  noun: 'Ad Pack',
  display: { label: 'Find Ad Pack', description: 'Look up an ad pack job by Job ID to collect its photos, UGC video, static ads and captions.' },
  operation: {
    inputFields: [{ key: 'job_id', label: 'Job ID', type: 'integer', required: true }],
    perform: async (z, bundle) => {
      const j = await api.get(z, bundle, `/ad-pack/${bundle.inputData.job_id}`);
      return [{ ...j,
        static_ad_urls: (j.static_ads || []).map((a) => (a && (a.image_url || a.url)) || a).filter(Boolean),
        caption_texts: (j.captions || []).map((c) => (c && c.caption) || c).filter(Boolean) }];
    },
    sample: { ...AD_PACK_SAMPLE, static_ad_urls: AD_PACK_SAMPLE.static_ads.map((a) => a.image_url), caption_texts: AD_PACK_SAMPLE.captions.map((c) => c.caption) },
    outputFields: [
      { key: 'job_id', label: 'Job ID', type: 'integer' },
      { key: 'status', label: 'Status', type: 'string' },
      { key: 'product_name', label: 'Product Name', type: 'string' },
      { key: 'product_images[]', label: 'Scene Photo URLs', type: 'string' },
      { key: 'ugc_video_url', label: 'UGC Video URL', type: 'string' },
      { key: 'ugc_script', label: 'UGC Script', type: 'string' },
      { key: 'static_ad_urls[]', label: 'Static Ad URLs', type: 'string' },
      { key: 'caption_texts[]', label: 'Captions', type: 'string' },
      { key: 'credits_used', label: 'Credits Used', type: 'integer' },
    ],
  },
};

module.exports = { creates: [scenesFromUrl, adPack], searches: [findAdPack] };
