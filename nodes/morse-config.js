module.exports = function (RED) {
  function MorseConfigNode(config) {
    RED.nodes.createNode(this, config);
    this.name = config.name;
    this.baseUrl = (config.baseUrl || 'https://inference.trymorse.ai/v1').replace(/\/+$/, '');
  }

  RED.nodes.registerType('morse-config', MorseConfigNode, {
    credentials: {
      apiKey: { type: 'password' },
    },
  });

  // Model list for the editor's dropdown. /v1/models is public, so no key is needed.
  RED.httpAdmin.get('/morse/models', RED.auth.needsPermission('morse-config.read'), async (req, res) => {
    try {
      const r = await fetch('https://inference.trymorse.ai/v1/models');
      if (!r.ok) return res.status(502).json({ error: `Morse returned ${r.status}` });
      const body = await r.json();
      const models = (body.data || [])
        .filter((m) => !m.type || m.type === 'chat')
        .map((m) => ({ id: m.id, label: m.label || m.id }));
      res.json(models);
    } catch (err) {
      res.status(502).json({ error: String(err && err.message ? err.message : err) });
    }
  });
};
