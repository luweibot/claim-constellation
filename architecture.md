# Claim Constellation — architecture & design

## Product architecture
- Static Vite + React frontend; no backend, database, wallet, or private credentials.
- Live poidh data is read from `https://poidh.xyz/base/bounty/1601/data` in the browser.
- ChatEVM is queried from the browser via a public Ethereum mainnet JSON-RPC `eth_call` to the documented model contract. The UI shows the request and raw returned bytes, and degrades gracefully if a provider or calldata format is unavailable.
- Build output is static and publishable indefinitely with no maintenance burden.
- `public/manus-routes.json` is the route manifest.

## Design movement
Deep-space arcade / retro-futurist control deck.

## Core principles
1. Make the public claims feel like discoverable artifacts, not a boring table.
2. Keep blockchain provenance visible beside playful interaction.
3. Make every generated signal inspectable and replay-oriented.
4. Prefer high-contrast, fast feedback, and graceful live-data failure states.

## Color philosophy
A near-black violet field creates an observatory atmosphere. Acid green is reserved for active onchain signal and positive affordances; hot pink and cyan mark different evidence channels. The palette should feel like a strange instrument, not generic crypto branding.

## Layout paradigm
A split observatory: a narrow telemetry rail anchors context, a large constellation canvas carries the visual story, and a bottom console exposes the selected claim and ChatEVM output. Avoid generic centered dashboard cards.

## Signature elements
- Luminous star nodes with orbital rings and faint scanlines.
- Chunky uppercase instrument labels and tiny monospace block/contract readouts.
- A “signal console” that turns an onchain response into a collectible-looking readout.

## Interaction philosophy
Clicking a star feels like tuning a receiver. Selection updates the console immediately from public poidh data; the ChatEVM action is explicit and read-only, with no wallet required.

## Animation
Use slow orbital drift, a subtle scanline shimmer, pulsing signal rings for the active star, and short “lock” transitions when a ChatEVM response arrives. Respect reduced motion.

## Typography system
Use Chakra Petch for display labels and IBM Plex Mono for telemetry and body copy. Large titles are compact and uppercase; body text is readable, with data values in monospace.

## Brand essence
The onchain signal map for weird public bounty claims. Personality: curious, technical, playful.

## Brand voice
Headlines: short, instrument-like, confident. CTAs: explicit about what is live and what costs nothing.
Examples: “Tune the claim field.” “Query the model. Burn no gas.”

## Wordmark & logo
A four-point lime star intersected by a violet orbit line, paired with the wordmark CLAIM CONSTELLATION.

## Signature brand color
Signal lime `#B8FF3D`.
