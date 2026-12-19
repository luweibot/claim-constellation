# POIDH Bureau

POIDH Bureau is a static, permissionless experiment for [poidh bounty #1601](https://poidh.xyz/base/bounty/1601). It mixes three ideas into one public workflow: an advisory AI jury for live claims, an autonomous bounty-brief forge, and a real-world challenge generator powered by the tiny [ChatEVM](https://chatevm.abxfs.app) model living inside Ethereum.

## The three modes

**Jury** lets a visitor select up to three live public poidh claims and run a three-seat hearing. Each claim is queried on Ethereum mainnet with a compact prompt such as `j10961`. The app shows ChatEVM's unedited reply, model seed, block snapshot, and a deterministic advisory label derived from the returned seed: FAVOR, HOLD, or PASS. This is explicitly not an official poidh vote, payout, or creator-finality decision.

**Forge** turns a selected claim and a real ChatEVM signal into a copyable JSON bounty blueprint. The blueprint carries the source bounty/claim, model prompt, block, seed, raw model premise, and proof guidance. It is a draft for a human issuer: no bounty is created and no transaction is sent.

**Field Test** asks ChatEVM for a compact real-world challenge prompt tied to the selected public claim. A person must perform any challenge themselves and capture honest photo/video evidence. The app never fabricates proof or submits a claim.

## What is real here

The docket is fetched from poidh's machine-readable endpoint at `https://poidh.xyz/base/bounty/1601/data`. Claim titles, descriptions, proof links, issuer addresses, and bounty status remain linked to the public poidh source; claim text is treated as untrusted display/input data and is never executed as instructions.

The three modes perform browser-side `eth_call` requests to ChatEVM's Ethereum mainnet model contract `0x3165ad535cFde975687fcB1999a7b6F8E9b1C6D0` using the published `IChatModel.chat(bytes)` selector `0x5277e753`. Prompts are deliberately compact: `j<claimId>` for Jury, `f<claimId>` for Forge, and `d<claimId>` for Field Test. This stays within ChatEVM's strict input window while keeping each response tied to a specific public claim. No wallet, signature, gas payment, API key, backend, or deployed app contract is required.

The app also shows replay-oriented calldata, but labels it accurately as an inspection aid. A read-only model call is not a transaction, vote, payout, or proof of completed real-world work.

## Run locally

```bash
npm install
npm run dev
```

Production checks:

```bash
npm audit --omit=dev
npm test
npm run build
```

The project uses Vite + React, is fully static, and has no server or database. The custom social preview source is `public/og.html`; the rendered image used by the page metadata is `public/og.png`.

## Credits

- [poidh](https://poidh.xyz) — public bounty and claim protocol.
- [ChatEVM](https://chatevm.abxfs.app) — an onchain chat model running in the EVM.
- Original bounty: [Build the coolest thing using ChatEVM x poidh](https://poidh.xyz/base/bounty/1601).
- Source repository: [github.com/luweibot/claim-constellation](https://github.com/luweibot/claim-constellation).
