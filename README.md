# node-red-contrib-morse

Node-RED nodes for [Morse](https://trymorse.ai/inference?src=gh-node-red-contrib-morse), a private, OpenAI-compatible inference API whose catalog includes uncensored and abliterated open-weight models (DeepSeek V4.1 Flash, GLM 5.3, Qwen3.8 27B and Kimi K3.1 Pro uncensored variants) alongside standard ones. Prompts and responses aren't kept.

## Install

From the editor: Menu → Manage palette → Install → search `node-red-contrib-morse`.

Or in your Node-RED user directory (usually `~/.node-red`):

```bash
npm install node-red-contrib-morse
```

Requires Node-RED 3.0+ and Node.js 18+.

## Nodes

- **morse-config**: your Morse API key (from the [console](https://console.trymorse.ai)) and the base URL, `https://inference.trymorse.ai/v1`.
- **morse chat**: sends `msg.payload` (or a full `msg.messages` list) to a Morse chat model and returns the reply in `msg.payload`, with the full response in `msg.morse`. The model dropdown loads the live list from `/v1/models`; the default is `deepseek/deepseek-v4.1-flash`. `msg.model`, `msg.system`, `msg.temperature` and `msg.max_tokens` override the node's settings.

Uncensored models (ids ending in `-uncensored`) use paid credits.

## Example

Import → Examples → node-red-contrib-morse → ask-morse: an inject node, a morse chat node and a debug node.

Docs: https://trymorse.ai/inference/docs
