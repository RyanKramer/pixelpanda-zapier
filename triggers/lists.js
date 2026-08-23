'use strict';
// Hidden polling triggers that back the Product / Avatar dropdowns in generation actions.
const api = require('../lib/api');

const hidden = (key, noun, path, sample) => ({
  key,
  noun,
  display: { label: `List ${noun}s`, description: `Lists saved ${noun.toLowerCase()}s (powers dropdowns).`, hidden: true },
  operation: {
    type: 'polling',
    perform: async (z, bundle) => (await api.get(z, bundle, path, { limit: 100 })).map((x) => ({ id: x.uuid, ...x })),
    sample,
  },
});

module.exports = [
  hidden('list_products', 'Product', '/products', { id: 'b1f6c2e4-3d7a-4c1e-9a2b-5e8f0d1c2a3b', uuid: 'b1f6c2e4-3d7a-4c1e-9a2b-5e8f0d1c2a3b', name: 'Ceramic Mug', image_url: 'https://cdn.pixelpanda.ai/products/2026/08/23/mug.png', category: 'other', created_at: '2026-08-23T14:00:00Z' }),
  hidden('list_avatars', 'Avatar', '/avatars', { id: '7a2c4e6f-1b3d-4f5a-8c9e-0d1f2a3b4c5d', uuid: '7a2c4e6f-1b3d-4f5a-8c9e-0d1f2a3b4c5d', name: 'Maya', image_url: 'https://cdn.pixelpanda.ai/avatars/2026/08/23/maya.png', created_at: '2026-08-23T14:00:00Z' }),
];
