import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, ChevronRight, CircleHelp, ExternalLink, Flame, LoaderCircle, Radio, RefreshCw, Sparkles, Terminal, X } from 'lucide-react';
import { BOUNTY_URL, CHAT_EVM, buildReplayCalldata, chatOnEthereum, fetchBounty } from './chain.js';
import './styles.css';

const APP_NAME = 'Claim Constellation';
const REPO_URL = 'https://github.com/luwei/claim-constellation';
const POIDH_URL = 'https://poidh.xyz/base/bounty/1601';
const CHATEVM_URL = 'https://chatevm.abxfs.app';
const MAX_CLAIM_PREVIEW = 160;

function compactAddress(address) {
  if (!address) return 'not available';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function formatEth(amount) {
  if (!amount) return '—';
  return `${(Number(amount) / 1e18).toFixed(5)} ETH`;
}

function signalPrompt(claim) {
  const title = String(claim?.title || 'unknown signal')
    .toLowerCase()
    .replace(/[^a-z0-9 ?!+*=:\/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const firstWord = (title.split(' ')[0] || 'signal').slice(0, 3);
  // ChatEVM has a strict 12-token window. A compact id + three-character title
  // fragment is claim-specific, readable in the console, and stays safely under it.
  return `c${claim?.claimId || '0'} ${firstWord}`;
}

function hashNumber(input) {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
  return Math.abs(hash >>> 0);
}

function claimPosition(claim, index, total) {
  const seed = hashNumber(`${claim.claimId}-${index}`);
  const angle = (index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2 + ((seed % 23) - 11) / 170;
  const radius = 26 + (seed % 21);
  return {
    x: 50 + Math.cos(angle) * radius,
    y: 50 + Math.sin(angle) * radius * 0.7,
    size: 14 + (seed % 10),
    orbit: index % 3
  };
}

function StatusPill({ children, tone = 'lime' }) {
  return <span className={`status-pill status-${tone}`}><span className="status-dot" />{children}</span>;
}

function LinkButton({ href, children, subtle = false }) {
  return <a className={`link-button ${subtle ? 'subtle' : ''}`} href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={14} /></a>;
}

function ClaimStar({ claim, index, total, active, onSelect, signalState }) {
  const position = claimPosition(claim, index, total);
  return <button
    type="button"
    className={`claim-star ${active ? 'active' : ''} signal-${signalState || 'idle'}`}
    style={{ '--x': `${position.x}%`, '--y': `${position.y}%`, '--size': `${position.size}px`, '--delay': `${index * 0.13}s`, '--orbit': `${position.orbit}` }}
    onClick={() => onSelect(claim)}
    aria-label={`Select claim ${claim.claimId}: ${claim.title}`}
  >
    <span className="star-core" />
    <span className="star-label">#{claim.claimId}</span>
  </button>;
}

function ClaimConsole({ claim, result, loading, error, onQuery, onClose }) {
  if (!claim) return <aside className="console empty-console"><div className="empty-mark"><CircleHelp size={20} /></div><p>Select a star to open a claim.</p><span>Each signal stays tied to a public poidh claim.</span></aside>;
  const prompt = signalPrompt(claim);
  return <aside className="console" aria-live="polite">
    <div className="console-header"><div><span className="eyebrow">ACTIVE RECEIVER</span><h2>Claim #{claim.claimId}</h2></div><button className="icon-button" type="button" onClick={onClose} aria-label="Close claim console"><X size={16} /></button></div>
    <div className="claim-title">{claim.title}</div>
    <div className="claim-meta"><span><span className="meta-label">PROOF</span> <a href={claim.uri} target="_blank" rel="noreferrer">open artifact <ExternalLink size={12} /></a></span><span><span className="meta-label">ISSUER</span> {compactAddress(claim.issuerAddress)}</span></div>
    <p className="claim-description">{String(claim.description || 'No description was supplied with this claim.').slice(0, MAX_CLAIM_PREVIEW)}{String(claim.description || '').length > MAX_CLAIM_PREVIEW ? '…' : ''}</p>
    <div className="prompt-row"><span className="meta-label">COMPACT PROMPT</span><code>{prompt}</code></div>
    <button type="button" className="query-button" onClick={() => onQuery(prompt)} disabled={loading}>
      {loading ? <LoaderCircle className="spin" size={17} /> : <Radio size={17} />}
      {loading ? 'Listening to Ethereum…' : 'Query ChatEVM — free eth_call'}
    </button>
    {error && <div className="inline-error"><span>Signal lost.</span> {error}</div>}
    {result && <SignalResult result={result} prompt={prompt} />}
  </aside>;
}

function SignalResult({ result, prompt }) {
  const replayData = buildReplayCalldata(prompt, result.seed);
  return <div className="signal-result">
    <div className="result-head"><span className="eyebrow">L1 SIGNAL LOCKED</span><StatusPill tone="lime">verified read-only</StatusPill></div>
    <blockquote>“{result.reply || 'the chain returned silence.'}”</blockquote>
    <div className="result-grid"><div><span className="meta-label">READ BY MODEL</span><strong>{result.read || '—'}</strong></div><div><span className="meta-label">BLOCK SNAPSHOT</span><strong>#{result.block.toLocaleString()}</strong></div><div><span className="meta-label">SEED</span><strong className="mono">{result.seed.slice(0, 14)}…</strong></div><div><span className="meta-label">GAS</span><strong>no gas · no wallet</strong></div></div>
    <details className="verification"><summary><Sparkles size={14} /> replay-oriented verification</summary><p>This result is deterministic for the prompt + seed. The raw call is replayable against the same model contract; the app does not pretend this browser read is a transaction.</p><code>{replayData.slice(0, 42)}…</code></details>
  </div>;
}

function App() {
  const [bounty, setBounty] = useState(null);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [signals, setSignals] = useState({});
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState('');
  const [querying, setQuerying] = useState(false);
  const [queryError, setQueryError] = useState('');
  const [aboutOpen, setAboutOpen] = useState(false);

  const loadData = async () => {
    setLoadingData(true);
    setDataError('');
    try {
      const nextBounty = await fetchBounty();
      setBounty(nextBounty);
      setSelectedClaim((current) => current || nextBounty.claims?.[0] || null);
    } catch (error) {
      setDataError(error.message || 'Unable to reach poidh right now.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const claims = bounty?.claims || [];
  const activeResult = selectedClaim ? signals[selectedClaim.claimId] : null;
  const signalCount = Object.keys(signals).length;
  const accepting = bounty?.acceptingClaims;
  const staleDate = bounty?.createdAt ? new Date(Number(bounty.createdAt) * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'live';

  const handleQuery = async (prompt) => {
    if (!selectedClaim) return;
    setQuerying(true);
    setQueryError('');
    try {
      const result = await chatOnEthereum(prompt);
      setSignals((current) => ({ ...current, [selectedClaim.claimId]: result }));
    } catch (error) {
      setQueryError(error.message || 'The public RPC could not complete this call.');
    } finally {
      setQuerying(false);
    }
  };

  return <div className="app-shell">
    <header className="topbar"><a className="wordmark" href="/" aria-label="Claim Constellation home"><span className="logo-mark"><span /></span><span>CLAIM<br /><b>CONSTELLATION</b></span></a><div className="top-actions"><StatusPill tone={accepting ? 'lime' : 'pink'}>{accepting ? 'claims open' : 'status unknown'}</StatusPill><button type="button" className="text-button" onClick={() => setAboutOpen(true)}>How it works <ChevronRight size={15} /></button></div></header>
    <main>
      <section className="hero-grid">
        <div className="hero-copy"><div className="kicker"><span className="kicker-line" /> LIVE POIDH FIELD / BOUNTY 1601</div><h1>Tune the<br /><em>claim field.</em></h1><p className="hero-sub">A public constellation of proof, prompts, and strange ideas. Click a live poidh claim. Ask a model that lives inside Ethereum what signal it hears.</p><div className="hero-actions"><LinkButton href={POIDH_URL}>Open bounty #1601</LinkButton><button type="button" className="text-button" onClick={() => setSelectedClaim(claims[0])}>Jump to first signal <ChevronRight size={15} /></button></div></div>
        <div className="telemetry-panel"><div className="telemetry-top"><span className="eyebrow">FIELD TELEMETRY</span><span className="live-scan"><span className="pulse" /> LIVE</span></div><div className="telemetry-main"><span className="telemetry-big">{loadingData ? '—' : claims.length}</span><span className="telemetry-unit">public<br />signals</span></div><div className="telemetry-row"><span>BOUNTY REWARD</span><strong>{formatEth(bounty?.amount)}</strong></div><div className="telemetry-row"><span>NETWORK</span><strong>BASE / {bounty?.chainId || '8453'}</strong></div><div className="telemetry-row"><span>FIELD SEEDED</span><strong>{staleDate}</strong></div><div className="telemetry-row"><span>MODEL LINK</span><strong>ETH L1 / {compactAddress(CHAT_EVM.contract)}</strong></div></div>
      </section>

      <section className="observatory-layout" aria-label="Claim constellation and active claim">
        <div className="observatory">
          <div className="section-heading"><div><span className="eyebrow">01 / CLAIM MAP</span><h2>Every proof is a star.</h2></div><div className="map-legend"><span><i className="legend-dot idle" /> public claim</span><span><i className="legend-dot locked" /> signal locked</span></div></div>
          <div className="constellation-wrap">
            <div className="constellation-grid" /><div className="orbit orbit-a" /><div className="orbit orbit-b" /><div className="orbit orbit-c" />
            <div className="constellation-core"><span className="core-pulse" /><strong>1601</strong><small>poidh field</small></div>
            {loadingData && <div className="map-state"><LoaderCircle className="spin" size={22} /> scanning public claims…</div>}
            {!loadingData && dataError && <div className="map-state map-error"><CircleHelp size={22} /><p>{dataError}</p><button type="button" className="mini-button" onClick={loadData}><RefreshCw size={14} /> retry scan</button></div>}
            {!loadingData && !dataError && claims.map((claim, index) => <ClaimStar key={claim.claimId || index} claim={claim} index={index} total={claims.length} active={selectedClaim?.claimId === claim.claimId} onSelect={(next) => { setSelectedClaim(next); setQueryError(''); }} signalState={signals[claim.claimId] ? 'locked' : 'idle'} />)}
          </div>
          <div className="map-footer"><span><Terminal size={14} /> read-only public data · no wallet needed</span><span>{signalCount} / {claims.length || '—'} signals queried</span></div>
        </div>
        <ClaimConsole claim={selectedClaim} result={activeResult} loading={querying} error={queryError} onQuery={handleQuery} onClose={() => setSelectedClaim(null)} />
      </section>

      <section className="protocol-strip"><div><span className="eyebrow">THE INSTRUMENT</span><h2>Two protocols.<br /><span>One weird receiver.</span></h2></div><div className="protocol-explanation"><div className="protocol-step"><span className="step-num">01</span><div><strong>poidh supplies the field</strong><p>Live bounty #1601 data becomes the star map: claim titles, descriptions, proof artifacts, and issuers stay linked to the public source.</p></div></div><div className="protocol-step"><span className="step-num">02</span><div><strong>ChatEVM supplies the signal</strong><p>Each query is an actual browser-side <code>eth_call</code> to the Ethereum mainnet model. No external AI API, wallet, gas, or invented verdict.</p></div></div></div></section>
    </main>
    <footer className="footer"><div><span className="logo-mark small"><span /></span><span>CLAIM CONSTELLATION / AN OPEN EXPERIMENT FOR <a href={BOUNTY_URL} target="_blank" rel="noreferrer">POIDH BOUNTY #1601</a></span></div><div className="footer-links"><a href={POIDH_URL} target="_blank" rel="noreferrer">poidh <ExternalLink size={12} /></a><a href={CHATEVM_URL} target="_blank" rel="noreferrer">ChatEVM <ExternalLink size={12} /></a><a href={REPO_URL} target="_blank" rel="noreferrer">source <ExternalLink size={12} /></a></div></footer>
    {aboutOpen && <div className="modal-backdrop" role="presentation" onClick={() => setAboutOpen(false)}><div className="about-modal" role="dialog" aria-modal="true" aria-labelledby="about-title" onClick={(event) => event.stopPropagation()}><button className="icon-button modal-close" type="button" onClick={() => setAboutOpen(false)} aria-label="Close about dialog"><X size={17} /></button><span className="eyebrow">RECEIVER MANUAL</span><h2 id="about-title">How this strange instrument works.</h2><p>Claim Constellation is a static, permissionless explorer for the public claims attached to poidh bounty #1601. It never scores or selects a winner. Instead, it lets the tiny onchain model respond to each claim's compact signal prompt, then shows the raw answer with its Ethereum block and deterministic seed.</p><div className="manual-note"><Flame size={17} /><span><strong>Important:</strong> a read-only model answer is a provenance experiment, not a judge and not proof of a winning claim.</span></div><LinkButton href={CHATEVM_URL}>Read ChatEVM's shell</LinkButton></div></div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
