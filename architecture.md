# POIDH Bureau — architecture & design

## Product architecture
- Static Vite + React frontend; no backend, database, wallet, or private credentials.
- Browser fetches live data from `https://poidh.xyz/base/bounty/1601/data`.
- Browser performs read-only JSON-RPC calls to ChatEVM's Ethereum mainnet model at `0x3165ad535cFde975687fcB1999a7b6F8E9b1C6D0` using the published `IChatModel.chat(bytes)` selector and explicit gas.
- Compact mode prompts stay within ChatEVM's strict input window: `j<claimId>` for jury, `f<claimId>` for forge, and `d<claimId>` for field test.
- Jury interpretation is transparent and deterministic: the model's returned seed maps to FAVOR / HOLD / PASS for an advisory score. The raw reply, seed, block, prompt, and replay calldata remain visible.
- Forge produces a client-side JSON blueprint only. No poidh contract write is attempted.
- Build output is static and publishable indefinitely with no maintenance burden.
- `public/manus-routes.json` is the route manifest.

## Design movement
Retro-futurist public-service bureau: part arcade control room, part civic records terminal, part bounty poster wall.

## Core principles
1. Make the pipeline legible: public claim in, onchain signal through, human action out.
2. Keep the AI weird but the provenance precise.
3. Treat “winner” as an inspectable advisory output, never hidden automation.
4. Make the next action obvious without asking for a wallet.

## Color philosophy
Deep violet is the bureau archive. Signal lime marks ChatEVM-derived state and “ready” actions. Warm orange marks the human field test; electric cyan marks source provenance. Rose is reserved for caveats and unresolved signals.

## Layout paradigm
A command-desk layout: a fixed bureau header, a left rail for mode selection and live bounty telemetry, a large active workbench, and a bottom provenance band. Use offset panels, ruled dividers, and asymmetric columns instead of a centered generic dashboard.

## Signature elements
- A bureau stamp showing `POIDH / 1601 / ETH L1`.
- Three mode tabs styled like instrument switches: JURY, FORGE, FIELD TEST.
- “Signal receipts” that show prompt, raw reply, block, seed, and a plain-language disclaimer.

## Interaction philosophy
Every mode begins from a live poidh claim. The visitor can inspect the source, trigger an explicit read-only ChatEVM action, and copy a human-editable result. No action silently creates a bounty or decides a payout.

## Animation
Use short mechanical panel transitions, a slow scanning line in the bureau stamp, and a restrained pulse on live ChatEVM signals. Respect reduced motion and keep all data readable without animation.

## Typography system
Use Chakra Petch for bureau titles, buttons, and verdict labels. Use IBM Plex Mono for addresses, prompts, JSON, blocks, and supporting copy.

## Brand essence
A public onchain bureau for turning strange bounty claims into stranger challenges. Personality: procedural, mischievous, transparent.

## Brand voice
Headlines sound like notices from a benevolent machine. CTAs explain exactly what happens.
Examples: “Run the L1 jury.” “Forge a bounty brief, not a transaction.”

## Wordmark & logo
A stamped four-point star inside a square bureau seal, paired with the wordmark POIDH BUREAU.

## Signature brand color
Signal lime `#B8FF3D`.
