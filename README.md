# First Reply

Paste what the tenant wrote. Get how urgent it is, who pays, a normal price, and the messages to send.

For landlords in Israel who rent out 1–3 apartments. Works in English and Hebrew, on a phone, without an account.

## Why this first

In the 15-incident log:

- ₪6,950 of ₪11,030 (63%) went to five incidents where the landlord or the plumber answered late (#1, 5, 7, 13, 15).
- 12.5 of 26.5 hours (47%) went to five incidents where nobody knew yet what exactly was broken (#2, 3, 6, 9, 14).
- Two repairs were paid by the landlord although the lease puts them on the tenant (#4, 11).

All of them are decided in the first reply. So the product is the first reply.

## How it works

1. `engine.js` reads the message with weighted patterns from `kb.js` (English and Hebrew) and picks the problem.
2. Signals change the plan: it happened before, night or Shabbat, the whole building, the tenant caused it, someone vulnerable at home, the neighbours are fine.
3. It writes one message to the tenant (what to do now, every question at once, a spending limit if you can't answer) and one to the professional (what to bring, the price limit).
4. The landlord can correct the problem, edit every message, paste the tenant's answer and check a quote.

If it does not recognise the problem, it says so and gives a general first reply. Requests ("can we paint?") and noise complaints are told apart from repairs.

`scene.js` draws the building and lights up where the problem is: your apartment, the one above, or the shared part.

It runs on rules, not on a live AI model: no key, no server, the same answer every time, and nothing the landlord types leaves the browser until they press WhatsApp.

## Run and test

```bash
npm start   # http://localhost:4173
npm test
```

No dependencies and no build step.

The tests cover the 15 incidents of the log and other cases. To see how it does on messages it was not built for, I had an AI agent that had not seen the rules write three sets with its own expected urgency. On the first run the urgency matched in 34 of 60, 30 of 45 and 22 of 40. I then fixed what those runs showed, so later numbers on the same sets (42, 38 and 31) are not a fair measure.

## Assumptions and limits

- Prices are daytime ranges. Plumbing and lock prices come from Israeli price lists (midrag, pro.co.il, b144, d.co.il). The others are estimates based on the log.
- "Who pays" follows the usual rules in Israel and a typical lease. The landlord's own lease can say otherwise.
- It reads words, not photos, and it can misread unusual wording. The problem can be changed in one tap.
- It helps from the moment the landlord opens it. For the hours when nobody answers there is a message to send the tenant in advance.

Built with Claude Code.

© 2026 David Daniel Shnaider. All rights reserved. Provided solely for recruitment evaluation. Commercial use, reproduction or redistribution requires prior written permission.

The Rubik font in `fonts/` is not mine and keeps its own license, see `fonts/LICENSE`.
