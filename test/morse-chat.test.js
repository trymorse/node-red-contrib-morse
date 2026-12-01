// Minimal harness: a fake RED runtime loads both nodes, then one message is sent
// through morse-chat with fetch stubbed. No Node-RED install needed.
const assert = require('node:assert');
const { EventEmitter } = require('node:events');

const types = {};
const nodesById = {};
const RED = {
  nodes: {
    createNode(node, config) {
      Object.setPrototypeOf(node, EventEmitter.prototype);
      EventEmitter.call(node);
      node.id = config.id;
      node.status = (s) => { node._status = s; };
      node.error = (e) => { node._error = e; };
      node.send = (m) => { node._sent = m; };
      nodesById[config.id] = node;
    },
    registerType(name, ctor, opts) { types[name] = { ctor, opts }; },
    getNode(id) { return nodesById[id]; },
  },
  httpAdmin: { get(path, perm, handler) { RED._route = { path, handler }; } },
  auth: { needsPermission: () => (req, res, next) => next && next() },
  validators: { number: () => () => true },
};

require('../nodes/morse-config.js')(RED);
require('../nodes/morse-chat.js')(RED);
assert.ok(types['morse-config'].opts.credentials.apiKey);
assert.strictEqual(RED._route.path, '/morse/models');

const cfg = new types['morse-config'].ctor({ id: 'c1', name: 'Morse' });
cfg.credentials = { apiKey: 'sk_morse_test' };
const chat = new types['morse-chat'].ctor({ id: 'n1', morse: 'c1', model: 'deepseek/deepseek-v4.1-flash', systemPrompt: 'Be brief.', temperature: '0.2', maxTokens: '' });

const realFetch = global.fetch;
let sent;
global.fetch = async (url, init) => {
  sent = { url, init };
  return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'pong' } }], usage: { total_tokens: 3 } }), { status: 200 });
};

(async () => {
  const out = await new Promise((resolve, reject) => {
    chat.emit('input', { payload: 'ping' }, resolve, (err) => err && reject(err));
  });
  assert.strictEqual(out.payload, 'pong');
  assert.strictEqual(out.morse.usage.total_tokens, 3);
  assert.strictEqual(sent.url, 'https://inference.trymorse.ai/v1/chat/completions');
  assert.strictEqual(sent.init.headers.Authorization, 'Bearer sk_morse_test');
  const body = JSON.parse(sent.init.body);
  assert.deepStrictEqual(body.messages[0], { role: 'system', content: 'Be brief.' });
  assert.strictEqual(body.temperature, 0.2);
  assert.ok(!('max_tokens' in body));

  global.fetch = async () => new Response('{"error":"bad key"}', { status: 401 });
  const err = await new Promise((resolve) => {
    chat.emit('input', { payload: 'ping' }, () => resolve(null), (e) => resolve(e));
  });
  assert.ok(err && /401/.test(err.message));

  // Editor model list: the admin route hits the live public /v1/models.
  global.fetch = realFetch;
  const models = await new Promise((resolve, reject) => {
    const res = { json: resolve, status() { return { json: (e) => reject(new Error(JSON.stringify(e))) }; } };
    RED._route.handler({}, res);
  });
  assert.ok(models.some((m) => m.id === 'deepseek/deepseek-v4.1-flash'));
  console.log('live models for the editor:', models.length);
  console.log('morse-chat tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
