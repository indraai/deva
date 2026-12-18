---
layout: home
title: Deva Core
headline: What is a Deva?
description: A Deva is Vedic knowledge fused with modern AI, a mind that thinks, speaks, and acts, and leaves a sealed record of every thought, word, and deed.
image: /assets/banner.png
features:
  - title: A shared event bus
    text: Devas talk with question, answer, ask, talk and listen. Asks time out instead of hanging.
    url: /docs/#messaging
    link: Messaging
  - title: A named workflow
    text: Features, zones, actions, states, intents, beliefs and contexts are first-class data you can read back stamped.
    url: /core/
    link: Core reference
  - title: Stamped packets
    text: Cumulative md5, sha256 and sha512 tiers on every packet, so you can verify what happened and in what order.
    url: /docs/#stamping-and-the-hash-tiers
    link: Hash tiers
  - title: Tested in the open
    text: Node's built-in test runner, no extra dependencies, run on Node 24 on every push.
    url: /tests/
    link: Test suites
---

A Deva is one agent in a Node.js program. Deva Core gives that agent an identity, a way to answer questions, and a way to ask other Devas. As it works, it writes down what it did, and it seals each record so a later check can tell whether the data changed.

## What a Deva keeps

Each Deva is one `Deva` instance on a shared event bus. It announces its steps as events, so other code can listen without the Deva knowing who is listening.

While it works, it moves through named features, zones, actions, states, intents, beliefs, and contexts. Those names are data you can read back.

It talks with question, answer, ask, talk, and listen. An ask has a timeout, 30 seconds by default, so a missing answer does not wait forever.

Every packet it builds is stamped with three hashes, in order: md5, then sha256, then sha512. Each tier includes the one before it. The hashes are an integrity check. They are not encryption, and they are not a digital signature.

A Deva starts only when the client's Vedic License Agreement matches the one in the Core. If the client has no VLA, the package VLA is missing, or the two do not match, `init()` returns the failure message and the Deva stays inactive.

## Requirements

Node.js 24.23.0 or later, and npm 9.5.1 or later. ES modules only. Deva Core has no runtime dependencies.

The source on this site is Deva Core 1.68.36. The package currently published on npm is 1.68.32.

## Start here

- [Read the documentation](/docs/) for install, a working quick start, the lifecycle, messaging between Devas, the packet, hashing, events, and the method reference.
- [Make a new Deva with Deva Buddy](/buddy/). It asks a few questions and builds a ready-to-run Deva with its data, a stub client, help files, and a starter test.
- [Build your first Deva](/guide/), from an empty folder to a working Deva with a func, a method, and a listener, then a clean shutdown.
- [See the tests](/tests/). The suite on this source has 117 tests in 12 suites, run with Node's built-in test runner.
- [Deva Core on GitHub](https://github.com/indraai/deva), where the code, the issues, and the examples live.
- [`@indra.ai/deva` on npm](https://www.npmjs.com/package/@indra.ai/deva), for the published package.

## Working with a team

Building a multi-agent system and want help with the design, the sealed record, or a commercial license? Email [quinn@indra.ai](mailto:quinn@indra.ai). Read the [VLA](/vla/) first.

Created by Quinn Michaels. [indra.ai](https://indra.ai)
