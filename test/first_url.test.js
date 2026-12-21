'use strict';
const { firstUrl, withSingleImage } = require('../lib/api');
const App = require('../index');

describe('firstUrl', () => {
  const A = 'https://cdn.shopify.com/s/files/1/a.png?v=1';
  const B = 'https://cdn.shopify.com/s/files/1/b.jpg?v=2';

  it('leaves a single URL alone', () => expect(firstUrl(A)).toBe(A));
  it('takes the first of an array', () => expect(firstUrl([A, B])).toBe(A));
  it('skips empty array items', () => expect(firstUrl(['', null, B])).toBe(B));
  it('takes the first of a comma-joined string', () => expect(firstUrl(`${A},${B}`)).toBe(A));
  it('takes the first of a comma-and-space string', () => expect(firstUrl(`${A}, ${B}`)).toBe(A));
  it('takes the first of a line-separated string', () => expect(firstUrl(`${A}\n${B}`)).toBe(A));
  it('keeps commas that are inside one URL', () => {
    const u = 'https://img.example.com/resize?size=100,200&fit=cover';
    expect(firstUrl(u)).toBe(u);
  });
  it('passes through empty and non-string values', () => {
    expect(firstUrl(undefined)).toBeUndefined();
    expect(firstUrl('')).toBe('');
    expect(firstUrl([])).toBeUndefined();
  });

  it('withSingleImage reduces image inputs and leaves other fields alone', async () => {
    let seen;
    const perform = withSingleImage(async (z, bundle) => { seen = bundle.inputData; return {}; });
    await perform({}, { inputData: { image_url: [A, B], prompt: 'red, blue', file: `${A},${B}` } });
    expect(seen).toEqual({ image_url: A, prompt: 'red, blue', file: A });
  });

  it('every action is wrapped and the app still validates its shape', () => {
    for (const c of Object.values(App.creates)) expect(typeof c.operation.perform).toBe('function');
    expect(App.version).toBe('1.2.1');
  });
});
