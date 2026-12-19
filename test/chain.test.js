import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChatCalldata, buildModePrompt, buildReplayCalldata } from '../src/chain.js';

test('buildChatCalldata encodes selector, offset, length, and padded UTF-8 bytes', () => {
  const calldata = buildChatCalldata('hello');
  assert.equal(calldata.slice(0, 10), '0x5277e753');
  assert.equal(BigInt(`0x${calldata.slice(10, 74)}`), 32n);
  assert.equal(BigInt(`0x${calldata.slice(74, 138)}`), 5n);
  assert.equal(calldata.length, 2 + 8 + 64 + 64 + 64);
});

test('buildModePrompt maps each bureau mode to a compact claim-specific prompt', () => {
  assert.equal(buildModePrompt('jury', 10961), 'j10961');
  assert.equal(buildModePrompt('forge', 10961), 'f10961');
  assert.equal(buildModePrompt('field', 10961), 'd10961');
});

test('buildReplayCalldata keeps a deterministic seed in the ABI head', () => {
  const calldata = buildReplayCalldata('hi', '0x01');
  assert.equal(calldata.slice(0, 10), '0xdc39e370');
  assert.equal(BigInt(`0x${calldata.slice(10, 74)}`), 64n);
  assert.equal(calldata.slice(74, 138).endsWith('01'), true);
});
