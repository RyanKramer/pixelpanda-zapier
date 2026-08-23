'use strict';
// Synchronous image-processing actions: one POST, result URL back in seconds.
const api = require('../lib/api');

const make = ({ key, noun, label, description, path, fields = [], credits, build, imageKey = 'image_url', extraOutput = [] }) => ({
  key,
  noun,
  display: { label, description: `${description} (${credits})` },
  operation: {
    inputFields: [{ ...api.IMAGE_FIELD, key: imageKey }, ...fields],
    perform: async (z, bundle) => {
      const body = { image_url: bundle.inputData[imageKey], ...(build ? build(bundle.inputData) : {}) };
      const out = await api.post(z, bundle, path, body);
      return extraOutput.length ? { ...out, ...Object.fromEntries(extraOutput.map((k) => [k, body[k]])) } : out;
    },
    sample: { ...api.SAMPLE_PROCESSING, ...Object.fromEntries(extraOutput.map((k) => [k, 2])) },
    outputFields: [...api.OUTPUT_FIELDS, ...extraOutput.map((k) => ({ key: k, label: k, type: 'integer' }))],
  },
});

const promptField = (helpText, required = true, def) => ({
  key: 'prompt', label: 'Prompt', type: 'text', required, helpText, ...(def ? { default: def } : {}),
});

module.exports = [
  // Keep key `upscale_image` — it is the only action in the live 1.0.0 and renaming breaks existing Zaps.
  make({
    key: 'upscale_image', noun: 'Image', label: 'Upscale Image',
    description: 'Increase image resolution 2x, 4x or 8x with AI.', path: '/upscale', credits: '1 credit; 8x = 2 credits',
    fields: [
      { key: 'scale', label: 'Scale Factor', type: 'integer', required: true, default: '2',
        choices: { 2: '2x', 4: '4x', 8: '8x' } },
      { key: 'quality', label: 'Quality', type: 'string', required: false, default: 'balanced',
        choices: { fast: 'Fast (Real-ESRGAN, ~5s)', balanced: 'Balanced (Clarity)', high: 'High (Clarity max detail)' } },
    ],
    build: (d) => ({ scale: parseInt(d.scale, 10) || 2, quality: d.quality || 'balanced' }),
    // 1.0.0 called the input `file`; keep it so existing Zaps keep working.
    imageKey: 'file',
    extraOutput: ['scale'],
  }),
  make({
    key: 'remove_background', noun: 'Image', label: 'Remove Background',
    description: 'Cut out the subject and return a transparent PNG.', path: '/remove-background', credits: '1 credit',
  }),
  make({
    key: 'make_transparent', noun: 'Image', label: 'Make Transparent',
    description: 'Remove a solid/white background, keeping the subject on transparency.', path: '/make-transparent', credits: '1 credit',
  }),
  make({
    key: 'enhance_image', noun: 'Image', label: 'Enhance Photo',
    description: 'Sharpen, de-noise and fix lighting with AI.', path: '/enhance', credits: '1 credit',
  }),
  make({
    key: 'unblur_image', noun: 'Image', label: 'Unblur Image',
    description: 'Recover detail from blurry or low-quality photos.', path: '/unblur', credits: '1 credit',
  }),
  make({
    key: 'remove_text', noun: 'Image', label: 'Remove Text',
    description: 'Detect and erase text/watermarks with inpainting.', path: '/remove-text', credits: '1 credit',
  }),
  make({
    key: 'edit_image', noun: 'Image', label: 'Edit Image With AI',
    description: 'Change an image with a text instruction (FLUX Kontext).', path: '/edit', credits: '2 credits',
    fields: [
      promptField("What to change, e.g. 'make the car yellow' or 'change to a winter scene'."),
      { key: 'strength', label: 'Strength', type: 'number', required: false, default: '0.75',
        helpText: '0.0–0.3 subtle, 0.4–0.6 moderate, 0.7–1.0 strong.' },
    ],
    build: (d) => ({ prompt: d.prompt, strength: d.strength !== undefined && d.strength !== '' ? Number(d.strength) : 0.75 }),
  }),
  make({
    key: 'replace_background', noun: 'Image', label: 'Replace Background',
    description: 'Swap the background for an AI-generated scene.', path: '/replace-background', credits: '1 credit',
    fields: [promptField('Describe the new background.', false, 'white studio background')],
    build: (d) => ({ prompt: d.prompt || 'white studio background' }),
  }),
  make({
    key: 'style_transfer', noun: 'Image', label: 'Apply Art Style',
    description: 'Re-render the image in an artistic style.', path: '/style-transfer', credits: '1 credit',
    fields: [{ key: 'style', label: 'Style', type: 'string', required: true, default: 'cinematic',
      choices: ['cinematic', 'anime', 'oil_painting', 'watercolor', 'sketch', 'pop_art', 'cyberpunk', 'vintage'] }],
    build: (d) => ({ style: d.style }),
  }),
  make({
    key: 'colorize_image', noun: 'Image', label: 'Colorize Photo',
    description: 'Add realistic color to black-and-white photos.', path: '/colorize', credits: '1 credit',
  }),
  make({
    key: 'convert_image', noun: 'Image', label: 'Convert Image Format',
    description: 'Convert to PNG, JPG or WebP.', path: '/convert', credits: 'free',
    fields: [
      { key: 'format', label: 'Output Format', type: 'string', required: true, default: 'png', choices: ['png', 'jpg', 'webp'] },
      { key: 'quality', label: 'Quality (JPG/WebP)', type: 'integer', required: false, default: '92' },
    ],
    build: (d) => ({ format: d.format || 'png', quality: parseInt(d.quality, 10) || 92 }),
  }),
];
