'use strict';
// Async generation actions. Each starts a job, polls within Zapier's time budget,
// and returns the job in whatever state it reached. Long jobs finish via the
// "Job Completed" trigger.
const api = require('../lib/api');

const productDropdown = {
  key: 'product_uuid', label: 'Product', type: 'string', required: true, dynamic: 'list_products.uuid.name',
  helpText: 'A product saved in PixelPanda. Use "Create Product" first to save one from an image URL.',
};
const avatarDropdown = {
  key: 'avatar_uuid', label: 'Avatar', type: 'string', required: true, dynamic: 'list_avatars.uuid.name',
  helpText: 'A saved avatar (AI model). Use "Generate Avatar" first or pick one from your Actors Library.',
};

const startAndPoll = async (z, bundle, path, body) => {
  const started = await api.post(z, bundle, path, body);
  const job = await api.pollJob(z, bundle, `/jobs/${started.job_id}`, api.isTerminal);
  return { ...job, credits_reserved: started.credits_reserved, poll_url: started.poll_url };
};

const jobNote = 'Returns result image URLs when the job completes within ~25 seconds; otherwise returns status "processing" and a Job ID — pair with the "Job Completed" trigger for longer jobs.';

module.exports = [
  {
    key: 'create_product',
    noun: 'Product',
    display: { label: 'Create Product', description: 'Save a product image to PixelPanda so it can be used for scenes, product photos and try-on. (free)' },
    operation: {
      inputFields: [
        { ...api.IMAGE_FIELD, helpText: 'Public URL of the product photo. A clean single-product shot works best.' },
        { key: 'name', label: 'Product Name', type: 'string', required: false, helpText: 'Auto-detected if blank.' },
        { key: 'category', label: 'Category', type: 'string', required: false,
          choices: ['clothing', 'jewelry', 'furniture', 'accessories', 'beauty', 'other'] },
      ],
      perform: async (z, bundle) => {
        // /products takes base64, so fetch the bytes first (Zapier's request supports raw streaming).
        const file = await z.request({ url: bundle.inputData.image_url, raw: true, skipThrowForStatus: true });
        if (file.status >= 400) throw new z.errors.Error(`Could not download image (HTTP ${file.status})`, 'ImageDownload', file.status);
        const buf = await file.buffer();
        if (buf.length > 10 * 1024 * 1024) throw new z.errors.Error('Image is larger than 10MB', 'ImageTooLarge', 413);
        const filename = (bundle.inputData.image_url.split('?')[0].split('/').pop() || 'product.png').slice(-80);
        return api.post(z, bundle, '/products', {
          image: buf.toString('base64'),
          filename,
          name: bundle.inputData.name || undefined,
          category: bundle.inputData.category || undefined,
        });
      },
      sample: { uuid: 'b1f6c2e4-3d7a-4c1e-9a2b-5e8f0d1c2a3b', name: 'Ceramic Mug', image_url: 'https://cdn.pixelpanda.ai/products/2026/08/23/mug.png', category: 'other', description: null, total_images_generated: 0, created_at: '2026-08-23T14:00:00Z' },
      outputFields: [
        { key: 'uuid', label: 'Product UUID', type: 'string' },
        { key: 'name', label: 'Name', type: 'string' },
        { key: 'image_url', label: 'Image URL', type: 'string' },
        { key: 'category', label: 'Category', type: 'string' },
      ],
    },
  },
  {
    key: 'generate_scenes',
    noun: 'Scene',
    display: { label: 'Generate Product Scenes', description: `Place a saved product into lifestyle/studio scenes — no model needed. (1 credit per scene) ${jobNote}` },
    operation: {
      inputFields: [
        productDropdown,
        { key: 'num_scenes', label: 'Number of Scenes', type: 'integer', required: false, default: '4', helpText: '1–12.' },
        { key: 'category', label: 'Category Override', type: 'string', required: false,
          choices: ['clothing', 'jewelry', 'furniture', 'accessories', 'beauty', 'other'] },
      ],
      perform: (z, bundle) => startAndPoll(z, bundle, '/generate/scenes', {
        product_uuid: bundle.inputData.product_uuid,
        num_scenes: Math.min(12, Math.max(1, parseInt(bundle.inputData.num_scenes, 10) || 4)),
        category: bundle.inputData.category || undefined,
      }),
      sample: api.SAMPLE_JOB,
      outputFields: api.JOB_OUTPUT_FIELDS,
    },
  },
  {
    key: 'generate_product_photo',
    noun: 'Product Photo',
    display: { label: 'Generate Product Photo With Model', description: `An AI avatar holds or uses your product in a realistic photo. (1 credit per image) ${jobNote}` },
    operation: {
      inputFields: [
        avatarDropdown, productDropdown,
        { key: 'num_outputs', label: 'Number of Images', type: 'integer', required: false, default: '2', helpText: '1–30.' },
        { key: 'prompt', label: 'Scene / Style Prompt', type: 'text', required: false },
      ],
      perform: (z, bundle) => startAndPoll(z, bundle, '/generate/product-photo', {
        avatar_uuid: bundle.inputData.avatar_uuid,
        product_uuid: bundle.inputData.product_uuid,
        num_outputs: Math.min(30, Math.max(1, parseInt(bundle.inputData.num_outputs, 10) || 2)),
        prompt: bundle.inputData.prompt || undefined,
      }),
      sample: api.SAMPLE_JOB,
      outputFields: api.JOB_OUTPUT_FIELDS,
    },
  },
  {
    key: 'generate_tryon',
    noun: 'Try-On Photo',
    display: { label: 'Generate Virtual Try-On', description: `An AI avatar wears your clothing product. (1 credit per image) ${jobNote}` },
    operation: {
      inputFields: [
        avatarDropdown, productDropdown,
        { key: 'num_outputs', label: 'Number of Images', type: 'integer', required: false, default: '2', helpText: '1–30.' },
        { key: 'prompt', label: 'Scene / Style Prompt', type: 'text', required: false },
      ],
      perform: (z, bundle) => startAndPoll(z, bundle, '/generate/tryon', {
        avatar_uuid: bundle.inputData.avatar_uuid,
        product_uuid: bundle.inputData.product_uuid,
        num_outputs: Math.min(30, Math.max(1, parseInt(bundle.inputData.num_outputs, 10) || 2)),
        prompt: bundle.inputData.prompt || undefined,
      }),
      sample: api.SAMPLE_JOB,
      outputFields: api.JOB_OUTPUT_FIELDS,
    },
  },
  {
    key: 'generate_avatar',
    noun: 'Avatar',
    display: { label: 'Generate Avatar', description: 'Create a new AI model/character from a description or a reference photo. (1 credit per image) Returns image URLs when done within ~25s; otherwise a Job ID to check with "Find Avatar Job".' },
    operation: {
      inputFields: [
        { key: 'prompt', label: 'Description', type: 'text', required: true, helpText: "e.g. 'woman in her 30s, curly hair, casual streetwear, natural light'." },
        { key: 'count', label: 'Variations', type: 'integer', required: false, default: '2', helpText: '1–8.' },
        { key: 'reference_image_url', label: 'Reference Photo URL', type: 'string', required: false, helpText: 'Optional — match the likeness of this person.' },
      ],
      perform: async (z, bundle) => {
        const d = bundle.inputData;
        const started = await api.post(z, bundle, '/generate/avatar', {
          prompt: d.prompt,
          count: Math.min(8, Math.max(1, parseInt(d.count, 10) || 2)),
          generation_type: d.reference_image_url ? 'reference' : 'guided',
          reference_image_url: d.reference_image_url || undefined,
        });
        const job = await api.pollJob(z, bundle, `/jobs/avatar/${started.job_id}`, api.isTerminal);
        return { ...job, credits_used: started.credits_used, credits_remaining: started.credits_remaining, image_urls: (job.results || []).map((r) => r.image_url || r.url || r).filter(Boolean) };
      },
      sample: { job_id: 'av_9c1e2d3f', status: 'completed', count: 2, results: [{ image_url: 'https://cdn.pixelpanda.ai/avatars/2026/08/23/av1.png' }, { image_url: 'https://cdn.pixelpanda.ai/avatars/2026/08/23/av2.png' }], image_urls: ['https://cdn.pixelpanda.ai/avatars/2026/08/23/av1.png', 'https://cdn.pixelpanda.ai/avatars/2026/08/23/av2.png'], error_message: null, credits_used: 2, credits_remaining: 1122, created_at: '2026-08-23T14:00:00Z', completed_at: '2026-08-23T14:00:41Z' },
      outputFields: [
        { key: 'job_id', label: 'Job ID', type: 'string' },
        { key: 'status', label: 'Status', type: 'string' },
        { key: 'image_urls[]', label: 'Avatar Image URLs', type: 'string' },
        { key: 'credits_used', label: 'Credits Used', type: 'integer' },
      ],
    },
  },
  {
    key: 'generate_video',
    noun: 'Video',
    display: { label: 'Generate UGC Video', description: 'Turn a still image into a talking UGC-style video with native speech and lip-sync. (50 credits) Videos take 1–4 minutes — this returns a Job ID; use "Find Video Job" in a later step or a Delay to collect the video URL.' },
    operation: {
      inputFields: [
        { ...api.IMAGE_FIELD, helpText: 'Public URL of the source image (a person/avatar works best).' },
        { key: 'script', label: 'Spoken Script', type: 'text', required: false, helpText: 'What the person says. Leave blank for a silent clip.' },
        { key: 'prompt', label: 'Motion / Scene Direction', type: 'text', required: false },
        { key: 'duration', label: 'Duration (seconds)', type: 'integer', required: false, default: '5', choices: { 5: '5s', 8: '8s', 10: '10s' } },
        { key: 'enable_subtitles', label: 'Burn-In Captions', type: 'boolean', required: false, default: 'false' },
      ],
      perform: async (z, bundle) => {
        const d = bundle.inputData;
        const started = await api.post(z, bundle, '/generate/video', {
          image_url: d.image_url,
          script: d.script || '',
          prompt: d.prompt || '',
          duration: parseInt(d.duration, 10) || 5,
          enable_subtitles: !!d.enable_subtitles,
        });
        // Quick check only — a video almost never finishes inside the action budget.
        const job = await api.pollJob(z, bundle, `/jobs/video/${started.job_id}`, api.isTerminal, 8000, 4000);
        return { ...job, credits_used: started.credits_used, credits_remaining: started.credits_remaining };
      },
      sample: { job_id: 48211, status: 'processing', video_url: null, thumbnail_url: null, duration_seconds: null, error_message: null, credits_used: 50, credits_remaining: 1074, created_at: '2026-08-23T14:00:00Z', completed_at: null },
      outputFields: [
        { key: 'job_id', label: 'Job ID', type: 'integer' },
        { key: 'status', label: 'Status', type: 'string' },
        { key: 'video_url', label: 'Video URL', type: 'string' },
        { key: 'thumbnail_url', label: 'Thumbnail URL', type: 'string' },
        { key: 'credits_used', label: 'Credits Used', type: 'integer' },
      ],
    },
  },
];
