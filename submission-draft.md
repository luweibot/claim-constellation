# Claim draft — POIDH Bureau

## Claim title

POIDH Bureau — L1 Jury, Bounty Forge, and Field Test

## Claim description

Live app: https://claimconst-xfstcajv.manus.space

GitHub source: https://github.com/luweibot/claim-constellation

POIDH Bureau combines three experiments around live poidh bounty #1601:

1. **L1 Jury:** choose up to three public claims and run them through real ChatEVM Ethereum mainnet calls. Each receipt shows the raw model reply, deterministic seed, block snapshot, and a transparent advisory FAVOR / HOLD / PASS signal. The signal is not an official poidh vote or payout decision.
2. **Bounty Forge:** turn a selected claim plus its ChatEVM response into a copyable JSON bounty blueprint containing source provenance, a premise, proof guidance, prompt, block, and seed. It is an autonomous draft only; no transaction is sent and no bounty is created.
3. **Field Test:** ask ChatEVM for a real-world challenge prompt tied to a public claim. A human must do the work and capture legitimate photo/video proof; the app never fabricates evidence or submits a claim.

The app fetches live public data from `https://poidh.xyz/base/bounty/1601/data` and queries the actual ChatEVM model at `0x3165ad535cFde975687fcB1999a7b6F8E9b1C6D0` on Ethereum mainnet with browser-side `eth_call`. Compact prompts (`j<claimId>`, `f<claimId>`, `d<claimId>`) respect ChatEVM's strict input window. There is no wallet, gas, backend, private key, or external AI API.

Credits and links: [poidh](https://poidh.xyz), [ChatEVM](https://chatevm.abxfs.app), and [bounty #1601](https://poidh.xyz/base/bounty/1601). Custom social image: `https://claimconst-xfstcajv.manus.space/og.png`.

No additional smart contracts were deployed; the integration is deliberately read-only, permissionless, and maintenance-light.

## Evidence to attach manually

Completed Jury evidence is available at [poidh-bureau-jury-evidence.webp](/home/ubuntu/claimconst/poidh-bureau-jury-evidence.webp). It shows the published app after three read-only ChatEVM calls, with the completed HOLD / PASS / PASS ranking, prompts `j11010`, `j10961`, and `j10906`, and block `26,665,929`. Attach this image to the poidh claim, or capture a cleaner equivalent from the public URL if the claim form requires a different image format.

## Before submitting

1. **Complete:** confirm the public GitHub repository contains the source and README: https://github.com/luweibot/claim-constellation.
2. **Complete:** run a mode on the published app and attach the completed Jury evidence or an equivalent Forge/Field Test receipt.
3. **Still manual:** submit the poidh claim yourself. Do not connect a wallet, sign a message, or submit a claim through an agent.
