'use strict';
const authentication = require('./authentication');
const processing = require('./creates/processing');
const imageToPrompt = require('./creates/image_to_prompt');
const generation = require('./creates/generation');
const quick = require('./creates/quick');
const searches = require('./searches');
const jobCompleted = require('./triggers/job_completed');
const lists = require('./triggers/lists');

const byKey = (list) => Object.fromEntries(list.map((x) => [x.key, x]));

module.exports = {
  version: require('./package.json').version,
  platformVersion: require('zapier-platform-core').version,
  authentication,
  // Keep the 1.0.0 behaviour of sending the key on every request.
  requestTemplate: { headers: { Authorization: 'Bearer {{bundle.authData.api_key}}' } },
  triggers: byKey([jobCompleted, ...lists]),
  flags: { cleanInputData: false },
  searches: byKey([...searches, ...quick.searches]),
  creates: byKey([...quick.creates, ...processing, imageToPrompt, ...generation]),
};
