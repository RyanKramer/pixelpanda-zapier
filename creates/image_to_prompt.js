'use strict';
const api = require('../lib/api');

module.exports = {
  key: 'image_to_prompt',
  noun: 'Prompt',
  display: {
    label: 'Image to Prompt',
    description: 'Describe an image as ready-to-use AI art prompts (general, Flux, Midjourney, Stable Diffusion). (1 credit)',
  },
  operation: {
    inputFields: [api.IMAGE_FIELD],
    perform: async (z, bundle) => {
      const data = await api.post(z, bundle, '/image-to-prompt', { image_url: bundle.inputData.image_url });
      // Flatten so each prompt is a top-level, mappable field.
      const p = data.prompts || {};
      return { ...data, prompt_general: p.general, prompt_flux: p.flux, prompt_midjourney: p.midjourney, prompt_stable_diffusion: p.stable_diffusion };
    },
    sample: {
      status: 'completed',
      prompts: {
        general: 'A minimalist ceramic mug on a wooden table, soft morning light',
        flux: 'minimalist white ceramic mug, oak table, window light, product photography, 85mm',
        midjourney: 'minimalist ceramic mug on oak table, soft window light --ar 4:5 --v 6',
        stable_diffusion: 'product photo of a white ceramic mug, oak table, soft light, sharp focus, 8k',
      },
      prompt_general: 'A minimalist ceramic mug on a wooden table, soft morning light',
      prompt_flux: 'minimalist white ceramic mug, oak table, window light, product photography, 85mm',
      prompt_midjourney: 'minimalist ceramic mug on oak table, soft window light --ar 4:5 --v 6',
      prompt_stable_diffusion: 'product photo of a white ceramic mug, oak table, soft light, sharp focus, 8k',
      credits_used: 1,
      credits_remaining: 1124,
    },
    outputFields: [
      { key: 'prompt_general', label: 'General Prompt', type: 'string' },
      { key: 'prompt_flux', label: 'Flux Prompt', type: 'string' },
      { key: 'prompt_midjourney', label: 'Midjourney Prompt', type: 'string' },
      { key: 'prompt_stable_diffusion', label: 'Stable Diffusion Prompt', type: 'string' },
      { key: 'credits_used', label: 'Credits Used', type: 'integer' },
      { key: 'credits_remaining', label: 'Credits Remaining', type: 'integer' },
    ],
  },
};
