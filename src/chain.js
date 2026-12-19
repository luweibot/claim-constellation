export const CHAT_EVM = {
  contract: '0x3165ad535cfde975687fcb1999a7b6f8e9b1c6d0',
  chain: 'Ethereum mainnet',
  rpc: 'https://ethereum-rpc.publicnode.com',
  selector: '0x5277e753',
  replaySelector: '0xdc39e370',
  callGas: '0x1000000'
};

const RPC_FALLBACKS = [
  CHAT_EVM.rpc,
  'https://eth.drpc.org',
  'https://rpc.mevblocker.io'
];

const BOUNTY_URL = 'https://poidh.xyz/base/bounty/1601/data';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchBounty(signal) {
  const response = await fetch(BOUNTY_URL, { signal, headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`poidh data returned ${response.status}`);
  return response.json();
}

export function buildModePrompt(mode, claimId) {
  const prefix = mode === 'jury' ? 'j' : mode === 'forge' ? 'f' : 'd';
  return `${prefix}${claimId || '0'}`;
}

function bytesToHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const clean = hex.replace(/^0x/, '');
  return Uint8Array.from(clean.match(/.{1,2}/g) || [], (byte) => parseInt(byte, 16));
}

function word(data, index) {
  return data.slice(2 + index * 64, 2 + (index + 1) * 64);
}

function uint(data, index = 0) {
  return BigInt(`0x${word(data, index) || '0'}`);
}

function padHex(bytes) {
  return bytesToHex(bytes) + '00'.repeat((32 - (bytes.length % 32)) % 32);
}

export function buildChatCalldata(prompt) {
  const bytes = new TextEncoder().encode(prompt);
  return `${CHAT_EVM.selector}${(32).toString(16).padStart(64, '0')}${bytes.length.toString(16).padStart(64, '0')}${padHex(bytes)}`;
}

export function buildReplayCalldata(prompt, seed) {
  const bytes = new TextEncoder().encode(prompt);
  const cleanSeed = (seed || '').replace(/^0x/, '').padStart(64, '0').slice(0, 64);
  return `${CHAT_EVM.replaySelector}${(64).toString(16).padStart(64, '0')}${cleanSeed}${bytes.length.toString(16).padStart(64, '0')}${padHex(bytes)}`;
}

function decodeBytes(data, byteOffset) {
  const start = 2 + byteOffset * 2;
  const length = Number(BigInt(`0x${data.slice(start, start + 64) || '0'}`));
  return hexToBytes(data.slice(start + 64, start + 64 + length * 2));
}

export function decodeChatAnswer(data) {
  const base = Number(uint(data, 0));
  const pointer = (index) => Number(BigInt(`0x${data.slice(2 + (base + index * 32) * 2, 2 + (base + index * 32 + 32) * 2) || '0'}`));
  const decoder = new TextDecoder('utf-8', { fatal: false });
  return {
    read: decoder.decode(decodeBytes(data, base + pointer(0))),
    reply: decoder.decode(decodeBytes(data, base + pointer(1))),
    seed: `0x${data.slice(2 + (base + 64) * 2, 2 + (base + 96) * 2)}`
  };
}

async function rpc(method, params) {
  let lastError;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const endpoint = RPC_FALLBACKS[attempt % RPC_FALLBACKS.length];
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params })
      });
      if (response.status === 429 || response.status >= 500) throw new Error(`RPC ${response.status}`);
      const payload = await response.json();
      if (payload.error) throw new Error(payload.error.message || 'RPC request failed');
      return payload.result;
    } catch (error) {
      lastError = error;
      await sleep(300 * (attempt + 1));
    }
  }
  throw lastError || new Error('RPC unavailable');
}

export async function chatOnEthereum(prompt) {
  const calldata = buildChatCalldata(prompt);
  const [raw, blockHex] = await Promise.all([
    rpc('eth_call', [{ to: CHAT_EVM.contract, data: calldata, gas: CHAT_EVM.callGas }, 'latest']),
    rpc('eth_blockNumber', [])
  ]);
  if (!raw || raw === '0x') throw new Error('ChatEVM returned an empty answer');
  const answer = decodeChatAnswer(raw);
  return { ...answer, calldata, block: Number.parseInt(blockHex, 16), contract: CHAT_EVM.contract, rpc: CHAT_EVM.rpc };
}

export { BOUNTY_URL };
