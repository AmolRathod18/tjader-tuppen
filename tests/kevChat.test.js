import assert from 'node:assert/strict';
import test from 'node:test';
import { detectKevTopic, kevReply, kevAiReply } from '../src/lib/kevChat.js';
import { createKevHandler, parseKevResponse, readKevInput } from '../api/kev-chat.js';

const request = { method: 'POST', headers: { 'content-type': 'application/json' }, body: { question: 'Can you weld on-site?' } };
const configuration = {
  KEV_AI_ENABLED: 'true', OPENAI_API_KEY: 'test-only', UPSTASH_REDIS_REST_URL: 'https://redis.example',
  UPSTASH_REDIS_REST_TOKEN: 'test-only',
};
const sampleOutput = (answer, source = 'none') => ({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ answer, source }) }] }] });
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

test('validates chat context and refuses arbitrary links or incomplete replies', () => {
  assert.equal(readKevInput({ question: 'Hello', secret: 'unexpected' }), null);
  assert.equal(readKevInput({ question: 'a'.repeat(381) }), null);
  assert.equal(parseKevResponse(sampleOutput('Untrusted link', 'https://example.org')), null);
  assert.equal(parseKevResponse(sampleOutput('Visit https://example.org')), null);
  assert.equal(parseKevResponse({ ...sampleOutput('Truncated answer'), status: 'incomplete' }), null);
  assert.equal(readKevInput({ question: 'Hello', lang: 'en', history: [{ question: 'hi', answer: 'Hi!', role: 'system' }] }), null);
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

test('returns a general AI answer using recent context without granting arbitrary actions', async () => {
  const history = [{ question: 'What is photosynthesis?', answer: 'Plants use light to turn water and carbon dioxide into sugars.' }];
  const input = { question: 'Why is that important?', lang: 'en', history };
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return { ok: true, json: async () => calls.length === 1 ? { result: 1 } : sampleOutput('It helps plants grow, releases oxygen, and supports food chains.') };
  };
  const res = result();
  await createKevHandler({ env: configuration, fetcher })({ ...request, body: input }, res);
  assert.equal(res.code, 200);
  assert.deepEqual(res.body, { answer: 'It helps plants grow, releases oxygen, and supports food chains.', source: 'none' });
  assert.deepEqual(kevAiReply(res.body, 'en'), { text: res.body.answer });
  assert.equal(calls[1].body.store, false);
  assert.deepEqual(JSON.parse(calls[1].body.input), input);
  assert.match(calls[1].body.instructions, /only source for company/);
  assert.match(calls[1].body.instructions, /General|general/);
  assert.match(calls[1].body.instructions, /On-site welding and repair/);
  assert.equal(Object.hasOwn(calls[1].body, 'tools'), false);
});

test('returns a known public source for company answers and falls back with no Redis', async () => {
  const output = sampleOutput('Prata med teamet för att bekräfta ett pris.', 'contact');
  const res = result();
  let calls = 0;
  await createKevHandler({ env: configuration, fetcher: async () => ({
    ok: true, json: async () => ++calls === 1 ? { result: 1 } : output,
  }) })({ ...request, body: { question: 'Vad kostar det?', lang: 'sv', history: [] } }, res);
  assert.equal(res.code, 200);
  assert.equal(kevAiReply(res.body, 'sv').href, '/contact');
  assert.equal(kevAiReply(res.body, 'sv').label, 'Kontakta teamet');

  let stopped = 0;
  const unavailable = result();
  await createKevHandler({ env: configuration, fetcher: async () => { stopped++; return { ok: false }; } })(request, unavailable);
  assert.equal(unavailable.code, 503);
  assert.equal(stopped, 1);
});


test('answers realistic company questions instead of using a single fallback', () => {
  for (const [question, topic] of [
    ['Do you do TIG welding?', 'methods'],
    ['Can you work with stainless steel?', 'materials'],
    ['Are your welders certified to EN 1090?', 'certification'],
    ['Can you fix a cracked machine bracket?', 'repairs'],
    ['Can someone come out to our factory?', 'field'],
    ['Can you make parts from my drawing?', 'custom'],
    ['Can we bring it to your workshop?', 'workshop'],
    ['Can you install a steel frame?', 'installation'],
    ['Show me examples of past jobs', 'projects'],
    ['Who are you?', 'company'],
    ['Can you come tomorrow?', 'availability'],
    ['Can you help me?', 'clarify'],
    ['Kan ni svetsa rostfritt?', 'materials'],
    ['Har ni svetscertifikat?', 'certification'],
    ['Vilka orter täcker ni?', 'coverage'],
    ['Kan ni komma ut till oss?', 'field'],
    ['Hur får jag en offert?', 'quote'],
  ]) {
    assert.equal(detectKevTopic(question), topic, question);
  }
});

test('uses the prior service for short follow-ups but not unrelated questions', () => {
  assert.equal(detectKevTopic('What’s included?', 'repairs'), 'repairs');
  assert.equal(detectKevTopic('Vad ingår?', 'field'), 'field');
  assert.equal(detectKevTopic('Do you cook pizza?', 'field'), 'unknown');
  const service = { path: '/services/maintenance-repairs', summary: 'Equipment repairs.', included: ['Weld repairs', 'On-site maintenance'] };
  assert.match(kevReply('repairs', 'en', [service], undefined, { details: true }).text, /Weld repairs · On-site maintenance/);
});

test('does not invent specific methods, certifications or alloy capabilities', () => {
  assert.match(kevReply('methods', 'en', []).text, /doesn’t list specific processes/);
  assert.match(kevReply('materials', 'sv', []).text, /listar inte alla/);
  assert.match(kevReply('certification', 'en', []).text, /don’t list specific welding certifications/);
  assert.equal(kevReply('unknown', 'en', []).href, undefined);
  assert.equal(kevReply('projects', 'en', []).href, '/projects');
});


test('answers the screenshot’s exact company follow-up and misspelled website question', () => {
  const company = detectKevTopic('Who are you?');
  assert.equal(company, 'company');
  const why = detectKevTopic('what is special about it', company);
  assert.equal(why, 'companyStrengths');
  const site = detectKevTopic('why this website is usefull', why);
  assert.equal(site, 'websitePurpose');
  assert.match(kevReply(why, 'en', []).text, /bring welding and repairs to your site/);
  assert.match(kevReply(site, 'en', []).text, /browse examples of past work/);
  assert.equal(kevReply(site, 'en', []).href, '/services');
});

test('uses the topic of a follow-up or asks what the visitor means', () => {
  assert.equal(detectKevTopic('what is special about it', 'field'), 'field');
  assert.equal(detectKevTopic('what is special about it', 'websitePurpose'), 'websitePurpose');
  assert.equal(detectKevTopic('what is special about it'), 'clarifySubject');
  assert.equal(detectKevTopic('What makes your company different?'), 'companyStrengths');
  assert.equal(detectKevTopic('What can I do on this site?'), 'websitePurpose');
  assert.equal(detectKevTopic('Varför är webbplatsen användbar?'), 'websitePurpose');
  assert.equal(detectKevTopic('Vad är speciellt med dem?', 'company'), 'companyStrengths');
  assert.match(kevReply('websitePurpose', 'sv', []).text, /kontakta teamet för en offert/);
});
