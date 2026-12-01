module.exports = function (RED) {
  function MorseChatNode(config) {
    RED.nodes.createNode(this, config);
    const node = this;
    node.morse = RED.nodes.getNode(config.morse);
    node.model = config.model || 'deepseek/deepseek-v4.1-flash';
    node.systemPrompt = config.systemPrompt || '';
    node.temperature = config.temperature === '' || config.temperature == null ? undefined : Number(config.temperature);
    node.maxTokens = config.maxTokens === '' || config.maxTokens == null ? undefined : Number(config.maxTokens);

    node.on('input', async function (msg, send, done) {
      send = send || function () { node.send.apply(node, arguments); };
      done = done || function (err) { if (err) node.error(err, msg); };

      const apiKey = node.morse && node.morse.credentials && node.morse.credentials.apiKey;
      if (!apiKey) {
        node.status({ fill: 'red', shape: 'ring', text: 'no API key' });
        return done(new Error('Add a Morse API key in the Morse config node.'));
      }

      let messages;
      if (Array.isArray(msg.messages)) {
        messages = msg.messages;
      } else {
        const prompt = typeof msg.payload === 'string' ? msg.payload : JSON.stringify(msg.payload);
        const system = typeof msg.system === 'string' ? msg.system : node.systemPrompt;
        messages = [];
        if (system) messages.push({ role: 'system', content: system });
        messages.push({ role: 'user', content: prompt });
      }

      const body = { model: msg.model || node.model, messages };
      const temperature = msg.temperature !== undefined ? Number(msg.temperature) : node.temperature;
      const maxTokens = msg.max_tokens !== undefined ? Number(msg.max_tokens) : node.maxTokens;
      if (temperature !== undefined && !Number.isNaN(temperature)) body.temperature = temperature;
      if (maxTokens !== undefined && !Number.isNaN(maxTokens)) body.max_tokens = maxTokens;

      node.status({ fill: 'blue', shape: 'dot', text: body.model });
      try {
        const res = await fetch(`${node.morse.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
        const text = await res.text();
        if (!res.ok) {
          throw new Error(`Morse returned ${res.status}: ${text.slice(0, 500)}`);
        }
        const completion = JSON.parse(text);
        const choice = completion.choices && completion.choices[0];
        msg.payload = choice && choice.message ? choice.message.content : null;
        msg.morse = completion;
        node.status({});
        send(msg);
        done();
      } catch (err) {
        node.status({ fill: 'red', shape: 'ring', text: 'error' });
        done(err);
      }
    });
  }

  RED.nodes.registerType('morse-chat', MorseChatNode);
};
