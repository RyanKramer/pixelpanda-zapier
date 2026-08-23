'use strict';
const api = require('../lib/api');

module.exports = {
  key: 'job_completed',
  noun: 'Job',
  display: { label: 'Generation Job Completed', description: 'Triggers when a scenes, product-photo or try-on generation job finishes, with the result image URLs.' },
  operation: {
    type: 'polling',
    perform: async (z, bundle) => {
      const jobs = await api.get(z, bundle, '/jobs', { limit: 25, status_filter: 'completed' });
      // The list omits results, so hydrate the most recent few (Zapier dedupes on `id`).
      const recent = jobs.slice(0, 10);
      const full = await Promise.all(recent.map((j) => api.get(z, bundle, `/jobs/${j.job_id}`).catch(() => j)));
      return full.map((j) => ({ id: j.job_id, ...j }));
    },
    sample: { id: api.SAMPLE_JOB.job_id, ...api.SAMPLE_JOB },
    outputFields: [{ key: 'id', label: 'ID', type: 'string' }, ...api.JOB_OUTPUT_FIELDS],
  },
};
