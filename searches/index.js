'use strict';
const api = require('../lib/api');

const listProducts = {
  key: 'list_products',
  noun: 'Product',
  display: { label: 'Find Product', description: 'Find a saved product by name (also powers the Product dropdown).' },
  operation: {
    inputFields: [{ key: 'name', label: 'Name Contains', type: 'string', required: false }],
    perform: async (z, bundle) => {
      const items = await api.get(z, bundle, '/products', { limit: 100 });
      const q = (bundle.inputData.name || '').toLowerCase();
      return items.filter((p) => !q || (p.name || '').toLowerCase().includes(q));
    },
    sample: { uuid: 'b1f6c2e4-3d7a-4c1e-9a2b-5e8f0d1c2a3b', name: 'Ceramic Mug', image_url: 'https://cdn.pixelpanda.ai/products/2026/08/23/mug.png', category: 'other', description: null, total_images_generated: 4, created_at: '2026-08-23T14:00:00Z' },
    outputFields: [
      { key: 'uuid', label: 'Product UUID', type: 'string' },
      { key: 'name', label: 'Name', type: 'string' },
      { key: 'image_url', label: 'Image URL', type: 'string' },
      { key: 'category', label: 'Category', type: 'string' },
    ],
  },
};

const listAvatars = {
  key: 'list_avatars',
  noun: 'Avatar',
  display: { label: 'Find Avatar', description: 'Find a saved avatar by name (also powers the Avatar dropdown).' },
  operation: {
    inputFields: [{ key: 'name', label: 'Name Contains', type: 'string', required: false }],
    perform: async (z, bundle) => {
      const items = await api.get(z, bundle, '/avatars', { limit: 100 });
      const q = (bundle.inputData.name || '').toLowerCase();
      return items.filter((a) => !q || (a.name || '').toLowerCase().includes(q));
    },
    sample: { uuid: '7a2c4e6f-1b3d-4f5a-8c9e-0d1f2a3b4c5d', name: 'Maya', image_url: 'https://cdn.pixelpanda.ai/avatars/2026/08/23/maya.png', style: 'ugc', created_at: '2026-08-23T14:00:00Z' },
    outputFields: [
      { key: 'uuid', label: 'Avatar UUID', type: 'string' },
      { key: 'name', label: 'Name', type: 'string' },
      { key: 'image_url', label: 'Image URL', type: 'string' },
    ],
  },
};

const findJob = {
  key: 'find_job',
  noun: 'Job',
  display: { label: 'Find Generation Job', description: 'Look up a scenes / product-photo / try-on job by Job ID to collect its result images.' },
  operation: {
    inputFields: [{ key: 'job_id', label: 'Job ID', type: 'string', required: true }],
    perform: async (z, bundle) => [await api.get(z, bundle, `/jobs/${bundle.inputData.job_id}`)],
    sample: api.SAMPLE_JOB,
    outputFields: api.JOB_OUTPUT_FIELDS,
  },
};

const findVideoJob = {
  key: 'find_video_job',
  noun: 'Video Job',
  display: { label: 'Find Video Job', description: 'Look up a UGC video job by Job ID to get the finished video URL.' },
  operation: {
    inputFields: [{ key: 'job_id', label: 'Job ID', type: 'integer', required: true }],
    perform: async (z, bundle) => [await api.get(z, bundle, `/jobs/video/${bundle.inputData.job_id}`)],
    sample: { job_id: 48211, status: 'completed', video_url: 'https://cdn.pixelpanda.ai/videos/2026/08/23/48211.mp4', thumbnail_url: 'https://cdn.pixelpanda.ai/videos/2026/08/23/48211.jpg', duration_seconds: 5, error_message: null, created_at: '2026-08-23T14:00:00Z', completed_at: '2026-08-23T14:03:10Z' },
    outputFields: [
      { key: 'job_id', label: 'Job ID', type: 'integer' },
      { key: 'status', label: 'Status', type: 'string' },
      { key: 'video_url', label: 'Video URL', type: 'string' },
      { key: 'thumbnail_url', label: 'Thumbnail URL', type: 'string' },
    ],
  },
};

const findAvatarJob = {
  key: 'find_avatar_job',
  noun: 'Avatar Job',
  display: { label: 'Find Avatar Job', description: 'Look up an avatar generation job by Job ID to get the finished image URLs.' },
  operation: {
    inputFields: [{ key: 'job_id', label: 'Job ID', type: 'string', required: true }],
    perform: async (z, bundle) => {
      const job = await api.get(z, bundle, `/jobs/avatar/${bundle.inputData.job_id}`);
      return [{ ...job, image_urls: (job.results || []).map((r) => r.image_url || r.url || r).filter(Boolean) }];
    },
    sample: { job_id: 'av_9c1e2d3f', status: 'completed', count: 2, results: [{ image_url: 'https://cdn.pixelpanda.ai/avatars/2026/08/23/av1.png' }], image_urls: ['https://cdn.pixelpanda.ai/avatars/2026/08/23/av1.png'], error_message: null, created_at: '2026-08-23T14:00:00Z', completed_at: '2026-08-23T14:00:41Z' },
    outputFields: [
      { key: 'job_id', label: 'Job ID', type: 'string' },
      { key: 'status', label: 'Status', type: 'string' },
      { key: 'image_urls[]', label: 'Avatar Image URLs', type: 'string' },
    ],
  },
};

module.exports = [listProducts, listAvatars, findJob, findVideoJob, findAvatarJob];
