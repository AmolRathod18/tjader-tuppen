import assert from 'node:assert/strict';
import test from 'node:test';
import { detectKevTopic, kevReply } from '../src/lib/kevChat.js';
import { createKevHandler, parseKevTopic, readKevInput } from '../api/kev-chat.js';

const request = { method: 'POST', headers: { 'content-type': 'application/json' }, body: { question: 'Can you weld on-site?' } };
const configuration = {
  KEV_AI_ENABLED: 'true', OPENAI_API_KEY: 'test-only', UPSTASH_REDIS_REST_URL: 'https://redis.example',
  UPSTASH_REDIS_REST_TOKEN: 'test-only',
};
const sampleOutput = topic => ({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ topic }) }] }] });
function result() {
  return { setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
}

test('matches welding business questions in English and Swedish without an AI key', () => {
  assert.equal(detectKevTopic('Can you weld on-site?'), 'field');
  assert.equal(detectKevTopic('Svetsar ni på plats?'), 'field');
  assert.equal(detectKevTopic('Hur får jag en offert?'), 'quote');
  assert.equal(detectKevTopic('Vilka tjänster erbjuder ni?'), 'services');
  assert.equal(detectKevTopic('Can I book a hotel?'), 'unknown');
});

test('uses approved service text and prepares a WhatsApp template without a price', () => {
  const catalogue = [{ path: '/services/field-welding', summary: 'On-site welding support.' }];
  assert.deepEqual(kevReply('field', 'en', catalogue), { text: 'On-site welding support.', href: '/services/field-welding', label: 'View service' });
  const reply = kevReply('quote', 'sv', []);
  assert.match(reply.text, /inte ge ett pris/);
  assert.match(new URL(reply.href).searchParams.get('text'), /Ort: \[din ort\]/);
});

test('only accepts one bounded question and a known topic', () => {
  assert.equal(readKevInput({ question: 'Hello', secret: 'unexpected' }), null);
  assert.equal(readKevInput({ question: 'a'.repeat(381) }), null);
  assert.equal(parseKevTopic(sampleOutput('arbitrary model content')), null);
});

test('does not call the AI provider when disabled, cross-site or quota exhausted', async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return { ok: true, json: async () => ({ result: 31 }) }; };
  let res = result();
  await createKevHandler({ env: {}, fetcher })(request, res);
  assert.equal(res.code, 503);
  res = result();
  await createKevHandler({ env: configuration, fetcher })({ ...request, headers: { ...request.headers, 'sec-fetch-site': 'cross-site' } }, res);
  assert.equal(res.code, 403);
  assert.equal(calls, 0);
  res = result();
  await createKevHandler({ env: configuration, fetcher })(request, res);
  assert.equal(res.code, 429);
  assert.equal(calls, 1);
});

test('routes a matched topic instead of returning free-form model text', async () => {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return { ok: true, json: async () => calls.length === 1 ? { result: 1 } : sampleOutput('field') };
  };
  const res = result();
  await createKevHandler({ env: configuration, fetcher })(request, res);
  assert.equal(res.code, 200);
  assert.deepEqual(res.body, { topic: 'field' });
  assert.equal(calls[1].body.store, false);
  assert.deepEqual(JSON.parse(calls[1].body.input), request.body);
});
