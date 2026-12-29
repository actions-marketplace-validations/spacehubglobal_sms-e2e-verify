import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run, cleanup } from '../src/commands.js';

const out = join(tmpdir(), 'nv-out');
const state = join(tmpdir(), 'nv-state');
process.env.GITHUB_OUTPUT = out;
process.env.GITHUB_STATE = state;

function setup(inputs, routes) {
  writeFileSync(out, '');
  writeFileSync(state, '');
  for (const k of Object.keys(process.env)) if (/^(INPUT|STATE)_/.test(k)) delete process.env[k];
  for (const [k, v] of Object.entries({ 'api-key': 'test', ...inputs })) process.env[`INPUT_${k.toUpperCase()}`] = v;
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    const key = `${opts.method} ${url.split('/api/v1')[1]}`;
    calls.push({ key, body: opts.body });
    return new Response(JSON.stringify({ success: true, ...routes[key] }));
  };
  return calls;
}

test('request picks the cheapest provider within max-price', async () => {
  const calls = setup({ command: 'request', 'service-id': '1', 'max-price': '5' }, {
    'GET /services/1/countries/br/prices': { prices: [
      { providerId: 1, price: 5.2, count: 9 }, { providerId: 2, price: 4.8, count: 9 }] },
    'POST /purchase': { order: { id: 7, phone: '+5511999887766', price: 4.8, currency: 'BRL' } },
  });
  await run();
  assert.equal(JSON.parse(calls[1].body).providerId, 2);
  assert.match(readFileSync(out, 'utf8'), /\+5511999887766/);
  assert.match(readFileSync(state, 'utf8'), /order_id/);
});

test('request buys nothing above max-price', async () => {
  const calls = setup({ command: 'request', 'service-id': '1', 'max-price': '1' }, {
    'GET /services/1/countries/br/prices': { prices: [{ providerId: 1, price: 5, count: 9 }] },
  });
  await assert.rejects(run(), /Nenhum número disponível/);
  assert.equal(calls.length, 1);
});

test('wait returns the code', async () => {
  setup({ command: 'wait', 'order-id': '7' }, {
    'GET /orders/7/status': { order: { status: 'received', sms_code: '482916' } },
  });
  await run();
  assert.match(readFileSync(out, 'utf8'), /482916/);
});

test('cleanup cancels a waiting order', async () => {
  const calls = setup({}, { 'GET /orders/7/status': { order: { status: 'waiting' } } });
  process.env.STATE_order_id = '7';
  await cleanup();
  assert.equal(calls[1].key, 'POST /orders/7/cancel');
});
