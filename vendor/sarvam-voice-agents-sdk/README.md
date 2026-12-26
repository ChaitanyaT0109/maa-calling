# Sarvam Voice Agents SDK, browser files only

These are the browser files of `@sarvam/voice-agents-sdk` version 0.0.42, published by Sarvam under the MIT licence (see `LICENSE`). They are copied here unchanged, except for one function noted below.

Why a copy and not `npm install`: the package is also Sarvam's SDK for Node servers and for React Native. Installing it adds a 96 MB Node binary (`node`, a peer dependency) and two native audio modules (`speaker`, `node-record-lpcm16`) that this site never uses, and the Node binary would change which Node runs the build. The browser needs none of that.

What is here: `browser.js` (the entry), `conversation.js`, `modules/`, `interfaces/browser.js`, `utils/`, `types/`, and their `.d.ts` files. The React Native interface was left out.

The one change: `utils/socket.js` ended with a branch that loads the `ws` package under Node. A bundler would try to resolve it, so that branch now throws instead. In a browser it was never reached.

It is used in one place, `lib/operator/liveTalk.ts`, and only after her page has been told the operator is free.
