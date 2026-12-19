# Claim Constellation

Claim Constellation is a static, permissionless explorer for the public claims attached to [poidh bounty #1601](https://poidh.xyz/base/bounty/1601). It turns each live claim into a star in a navigable constellation, then lets a visitor query the actual [ChatEVM](https://chatevm.abxfs.app) model running on Ethereum mainnet.

## What is real here

The claim field is fetched from poidh's machine-readable endpoint at `https://poidh.xyz/base/bounty/1601/data`. Claim titles, descriptions, proof links, claimant addresses, and the bounty status are displayed as public data; claim text is never executed as instructions.

The signal button performs a browser-side `eth_call` to the ChatEVM model contract at `0x3165ad535cFde975687fcB1999a7b6F8E9b1C6D0` on Ethereum mainnet using the published `IChatModel.chat(bytes)` selector `0x5277e753`. The UI shows the model's decoded `read`, `reply`, deterministic `seed`, and the Ethereum block number. No wallet, signature, gas payment, API key, backend, or deployed application contract is required. The displayed replay calldata is an inspection aid; it is not presented as a transaction or fabricated proof.

ChatEVM has a strict input window, so each claim is represented by a compact prompt like `c10961 pro`: the poidh claim ID plus a short title fragment. This keeps the query within the model's documented 12-token boundary while preserving a direct, inspectable link between the public claim and the onchain read.

## Run locally

```bash
npm install
npm run dev
```

Production build and tests:

```bash
npm test
npm run build
```

The project uses Vite + React, is fully static, and has no server or database. The custom social preview source is `public/og.html`; the rendered image used by the page metadata is `public/og.png`.

## Credits

- [poidh](https://poidh.xyz) — public bounty and claim protocol.
- [ChatEVM](https://chatevm.abxfs.app) — a chat model that runs inside the EVM.
- Bounty: [Build the coolest thing using ChatEVM x poidh](https://poidh.xyz/base/bounty/1601).
