'use strict';
module.exports = {
  type: 'custom',
  test: {
    url: 'https://pixelpanda.ai/api/v1/user',
    headers: { Authorization: 'Bearer {{bundle.authData.api_key}}' },
  },
  fields: [
    {
      key: 'api_key',
      label: 'API Key',
      type: 'string',
      required: true,
      helpText: 'Go to your [PixelPanda Profile](https://pixelpanda.ai/profile), open the API section and copy your key (starts with `pk_live_`).',
    },
  ],
  connectionLabel: '{{email}}',
};
