'use strict';
const BASE = 'https://pixelpanda.ai/api/v2';

const authHeaders = (bundle) => ({
  Authorization: `Bearer ${bundle.authData.api_key}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
});

const explain = (z, response) => {
  // Surface the API's own error text instead of a generic 4xx/5xx.
  if (response.status >= 400) {
    let detail;
    try { detail = response.data && (response.data.detail || response.data.error || response.data.message); } catch (e) { /* ignore */ }
    if (Array.isArray(detail)) detail = detail.map((d) => d.msg || JSON.stringify(d)).join('; ');
    const msg = detail ? String(detail) : `PixelPanda API returned HTTP ${response.status}`;
    if (response.status === 401 || response.status === 403) throw new z.errors.RefreshAuthError(msg);
    if (response.status === 402) throw new z.errors.Error(`Not enough credits: ${msg}`, 'InsufficientCredits', 402);
    if (response.status === 429) throw new z.errors.ThrottledError(msg, 60);
    throw new z.errors.Error(msg, 'PixelPandaError', response.status);
  }
  return response.data;
};

const post = async (z, bundle, path, body) => {
  const response = await z.request({
    url: `${BASE}${path}`,
    method: 'POST',
    headers: authHeaders(bundle),
    body,
    skipThrowForStatus: true,
  });
  return explain(z, response);
};

const get = async (z, bundle, path, params) => {
  const response = await z.request({
    url: `${BASE}${path}`,
    method: 'GET',
    headers: authHeaders(bundle),
    params: params || {},
    skipThrowForStatus: true,
  });
  return explain(z, response);
};

// Zapier actions get ~30s of wall-clock. Poll an async job for up to `budgetMs`,
// then return whatever state it's in; callers document that `status` may still
// be "processing" and point users at the Job Completed trigger.
const pollJob = async (z, bundle, path, isDone, budgetMs = 24000, intervalMs = 3000) => {
  const deadline = Date.now() + budgetMs;
  let job = await get(z, bundle, path);
  while (!isDone(job) && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, intervalMs));
    job = await get(z, bundle, path);
  }
  return job;
};

const TERMINAL = new Set(['completed', 'failed', 'error', 'cancelled', 'partial']);
const isTerminal = (job) => TERMINAL.has(String(job.status || '').toLowerCase());

// Shopify, WooCommerce and other triggers hand over every image of a product at
// once. Mapped into a single-image field that arrives as an array, or as one
// string with the URLs joined by commas or new lines. Every action here works on
// one image, so take the first URL instead of failing the step.
const firstUrl = (value) => {
  if (Array.isArray(value)) return firstUrl(value.find((v) => v != null && String(v).trim() !== ''));
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  // Split only where a new URL starts, so commas inside one URL are left alone.
  const parts = trimmed.split(/[\s,]+(?=https?:\/\/)/);
  return parts[0];
};

const SINGLE_IMAGE_KEYS = ['image_url', 'file', 'reference_image_url'];

// Wrap a perform so its single-image inputs are reduced to one URL first.
const withSingleImage = (perform) => async (z, bundle) => {
  const inputData = { ...(bundle.inputData || {}) };
  for (const key of SINGLE_IMAGE_KEYS) {
    if (inputData[key] !== undefined) inputData[key] = firstUrl(inputData[key]);
  }
  return perform(z, { ...bundle, inputData });
};

const IMAGE_FIELD = {
  key: 'image_url',
  label: 'Image URL',
  type: 'string',
  required: true,
  helpText: 'Public URL of the image (JPEG/PNG/WebP). Use a file URL from an earlier step, e.g. a Dropbox or Google Drive public link.',
};

const OUTPUT_FIELDS = [
  { key: 'status', label: 'Status', type: 'string' },
  { key: 'result_url', label: 'Result Image URL', type: 'string' },
  { key: 'credits_used', label: 'Credits Used', type: 'integer' },
  { key: 'credits_remaining', label: 'Credits Remaining', type: 'integer' },
];

const SAMPLE_PROCESSING = {
  status: 'completed',
  result_url: 'https://cdn.pixelpanda.ai/processed/2026/08/23/example-result.png',
  credits_used: 1,
  credits_remaining: 1124,
  details: null,
};

const JOB_OUTPUT_FIELDS = [
  { key: 'job_id', label: 'Job ID', type: 'string' },
  { key: 'status', label: 'Status', type: 'string' },
  { key: 'credits_used', label: 'Credits Used', type: 'integer' },
  { key: 'results[]url', label: 'Result Image URLs', type: 'string' },
  { key: 'results[]scene', label: 'Result Scene Names', type: 'string' },
  { key: 'error', label: 'Error', type: 'string' },
];

const SAMPLE_JOB = {
  job_id: 'job_7f3a2c1d9e',
  status: 'completed',
  images_to_generate: 2,
  credits_used: 2,
  results: [
    { scene: 'studio_white', url: 'https://cdn.pixelpanda.ai/generated/2026/08/23/job_7f3a2c1d9e_1.png', created_at: '2026-08-23T14:02:11Z' },
    { scene: 'lifestyle_kitchen', url: 'https://cdn.pixelpanda.ai/generated/2026/08/23/job_7f3a2c1d9e_2.png', created_at: '2026-08-23T14:02:40Z' },
  ],
  error: null,
  created_at: '2026-08-23T14:01:30Z',
  started_at: '2026-08-23T14:01:31Z',
  completed_at: '2026-08-23T14:02:40Z',
};

module.exports = { firstUrl, withSingleImage, BASE, post, get, pollJob, isTerminal, IMAGE_FIELD, OUTPUT_FIELDS, SAMPLE_PROCESSING, JOB_OUTPUT_FIELDS, SAMPLE_JOB };
