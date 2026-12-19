import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, ArrowUpRight, Check, Clipboard, ExternalLink, FileJson, Flame, Gavel, LoaderCircle, MapPin, RefreshCw, Send, ShieldCheck, Sparkles, TriangleAlert, WandSparkles, X } from 'lucide-react';
import { BOUNTY_URL, CHAT_EVM, buildModePrompt, buildReplayCalldata, chatOnEthereum, fetchBounty } from './chain.js';
import './styles.css';

const APP_NAME = 'POIDH Bureau';
const REPO_URL = 'https://github.com/luweibot/claim-constellation';
const POIDH_URL = 'https://poidh.xyz/base/bounty/1601';
const CHATEVM_URL = 'https://chatevm.abxfs.app';

const MODES = {
  jury: { label: 'Jury', eyebrow: '01 / L1 JURY', icon: Gavel, color: 'lime', title: 'Select a signal.', subtitle: 'Three public claims. One tiny model. Zero creator finality.' },
  forge: { label: 'Forge', eyebrow: '02 / BOUNTY FORGE', icon: WandSparkles, color: 'cyan', title: 'Make the next brief.', subtitle: 'Turn a live claim into a ready-to-edit bounty blueprint.' },
  field: { label: 'Field Test', eyebrow: '03 / FIELD TEST', icon: MapPin, color: 'orange', title: 'Send it outside.', subtitle: 'Let ChatEVM propose a human challenge. You do the real-world work.' }
};

function compactAddress(address) {
  if (!address) return 'not available';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function formatEth(amount) {
  if (!amount) return '—';
  return `${(Number(amount) / 1e18).toFixed(5)} ETH`;
}

function promptFor(mode, claim) {
  return buildModePrompt(mode, claim?.claimId);
}

function verdictFromSeed(seed) {
  const value = Number.parseInt(String(seed || '0').slice(-2), 16) % 3;
  return value === 0 ? { label: 'FAVOR', score: 3, tone: 'lime', note: 'strongest signal' } : value === 1 ? { label: 'HOLD', score: 1, tone: 'orange', note: 'keep in the room' } : { label: 'PASS', score: 0, tone: 'rose', note: 'not this round' };
}

function claimWords(claim, length = 72) {
  const title = String(claim?.title || 'untitled claim').replace(/\s+/g, ' ').trim();
  return title.length > length ? `${title.slice(0, length)}…` : title;
}

function copyText(value, setCopied) {
  if (!navigator?.clipboard) return;
  navigator.clipboard.writeText(value).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }).catch(() => {});
}

function Pill({ children, tone = 'lime' }) {
  return <span className={`pill pill-${tone}`}><span className="pill-dot" />{children}</span>;
}

function BureauSeal() {
  return <span className="bureau-seal" aria-hidden="true"><span /><b>1601</b></span>;
}

function External({ href, children, className = '' }) {
  return <a className={`external ${className}`} href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={13} /></a>;
}

function Receipt({ result, prompt, compact = false }) {
  if (!result) return null;
  const replay = buildReplayCalldata(prompt, result.seed);
  return <div className={`receipt ${compact ? 'receipt-compact' : ''}`}>
    <div className="receipt-head"><span className="eyebrow">ONCHAIN RECEIPT</span><Pill tone="lime">read-only</Pill></div>
    <blockquote>“{result.reply || 'the model returned silence.'}”</blockquote>
    <div className="receipt-grid"><div><span>MODEL READ</span><strong>{result.read || '—'}</strong></div><div><span>ETH BLOCK</span><strong>#{result.block?.toLocaleString() || '—'}</strong></div><div><span>SEED</span><strong className="mono">{result.seed?.slice(0, 16)}…</strong></div><div><span>GAS / WALLET</span><strong>none / none</strong></div></div>
    {!compact && <details className="receipt-details"><summary><ShieldCheck size={14} /> inspect replay path</summary><p>Deterministic for this prompt + seed. This is an eth_call receipt, not a transaction, vote, payout, or fabricated proof.</p><code>{replay.slice(0, 48)}…</code></details>}
  </div>;
}

function ClaimDossier({ claims, selectedClaim, onSelect, benchIds, onToggleBench, juryResults }) {
  return <aside className="dossier">
    <div className="dossier-top"><span className="eyebrow">LIVE CLAIM DOSSIER</span><span className="dossier-count">{claims.length} found</span></div>
    <p className="dossier-copy">Every row is public poidh data. Pick a claim to operate on it.</p>
    <div className="claim-list">
      {claims.map((claim) => {
        const verdict = juryResults[claim.claimId] ? verdictFromSeed(juryResults[claim.claimId].seed) : null;
        return <button type="button" key={claim.claimId} className={`claim-row ${selectedClaim?.claimId === claim.claimId ? 'selected' : ''}`} onClick={() => onSelect(claim)}>
          <span className="claim-row-id">#{claim.claimId}</span><span className="claim-row-title">{claimWords(claim, 49)}</span>
          <span className="claim-row-tools"><span className="claim-row-bench" onClick={(event) => { event.stopPropagation(); onToggleBench(claim.claimId); }} aria-label={`${benchIds.includes(claim.claimId) ? 'Remove' : 'Add'} claim ${claim.claimId} ${benchIds.length}/3 jury bench`}><span className={benchIds.includes(claim.claimId) ? 'bench-check active' : 'bench-check'}>{benchIds.includes(claim.claimId) && <Check size={10} />}</span></span>{verdict && <span className={`mini-verdict mini-${verdict.tone}`}>{verdict.label}</span>}</span>
        </button>;
      })}
    </div>
    <div className="dossier-foot"><External href={POIDH_URL}>open bounty #1601</External><span>source: poidh data endpoint</span></div>
  </aside>;
}

function ModeTabs({ mode, setMode }) {
  return <nav className="mode-tabs" aria-label="Bureau modes">
    {Object.entries(MODES).map(([key, config]) => { const Icon = config.icon; return <button key={key} type="button" className={`mode-tab ${mode === key ? 'active' : ''} mode-${config.color}`} onClick={() => setMode(key)}><Icon size={16} /><span>{config.label}</span><small>{config.eyebrow.split(' / ')[0]}</small></button>; })}
  </nav>;
}

function JuryWorkbench({ claims, benchIds, onToggleBench, juryResults, running, progress, error, onRun, onSelectClaim, selectedClaim }) {
  const bench = claims.filter((claim) => benchIds.includes(claim.claimId));
  const ranked = bench.filter((claim) => juryResults[claim.claimId]).sort((a, b) => verdictFromSeed(juryResults[b.claimId].seed).score - verdictFromSeed(juryResults[a.claimId].seed).score);
  return <div className="workbench-inner jury-workbench">
    <div className="workbench-callout"><div className="callout-icon"><Gavel size={22} /></div><div><strong>The model is the jury. The issuer is still the issuer.</strong><p>Run three compact claim-specific prompts through ChatEVM. The seed deterministically maps each receipt to an advisory signal. No one gets paid here.</p></div></div>
    <div className="bench-header"><div><span className="eyebrow">JURY BENCH / {bench.length} OF 3</span><h3>Choose the contenders.</h3></div><button type="button" className="primary-button" disabled={running || bench.length === 0} onClick={onRun}>{running ? <><LoaderCircle className="spin" size={16} /> hearing {progress}/3</> : <><Gavel size={16} /> run the L1 jury</>}</button></div>
    <div className="bench-chips">{bench.length === 0 && <span className="empty-inline">Select up to three claims from the dossier.</span>}{bench.map((claim) => <button type="button" key={claim.claimId} className="bench-chip" onClick={() => onSelectClaim(claim)}><span>#{claim.claimId}</span>{claimWords(claim, 30)}<X size={13} onClick={(event) => { event.stopPropagation(); onToggleBench(claim.claimId); }} /></button>)}</div>
    {error && <div className="error-note"><TriangleAlert size={15} />{error}</div>}
    {ranked.length > 0 && <div className="jury-results"><div className="result-title"><span className="eyebrow">CURRENT SIGNAL RANKING</span><span className="tiny-note">advisory only / derived from seed</span></div>{ranked.map((claim, index) => { const result = juryResults[claim.claimId]; const verdict = verdictFromSeed(result.seed); return <article className={`jury-card jury-${verdict.tone} ${index === 0 ? 'top-ranked' : ''}`} key={claim.claimId}><div className="jury-rank">0{index + 1}</div><div className="jury-card-main"><div className="jury-card-top"><span className="claim-id">CLAIM #{claim.claimId}</span><span className={`verdict verdict-${verdict.tone}`}>{index === 0 && <Sparkles size={13} />}{verdict.label}</span></div><h4>{claimWords(claim, 70)}</h4><p>{verdict.note} · {result.reply || 'no raw reply'}</p><div className="jury-card-meta"><span>prompt <code>{promptFor('jury', claim)}</code></span><span>block #{result.block?.toLocaleString()}</span><span>seed {result.seed?.slice(0, 12)}…</span></div></div></article>; })}</div>}
    {ranked.length === 0 && <div className="empty-workbench"><div className="empty-icon"><Gavel size={25} /></div><h3>The bench is quiet.</h3><p>Pick up to three public claims, then run the jury. The app will query Ethereum mainnet directly.</p></div>}
  </div>;
}

function ForgeWorkbench({ claim, result, loading, error, onForge }) {
  const [copied, setCopied] = useState(false);
  const prompt = promptFor('forge', claim);
  const blueprint = result ? { source: { protocol: 'poidh', bountyId: 1601, claimId: claim.claimId, url: POIDH_URL }, title: `A field test for ${claimWords(claim, 44)}`, premise: result.reply || 'ChatEVM returned no premise.', proof: 'Complete the challenge in the physical world and record legitimate photo or video proof.', onchain: { model: CHAT_EVM.contract, chain: 'Ethereum mainnet', prompt, block: result.block, seed: result.seed }, disclaimer: 'Draft only. No bounty was created and no transaction was sent.' } : null;
  return <div className="workbench-inner forge-workbench">
    <div className="forge-banner"><div className="banner-symbol"><FileJson size={24} /></div><div><strong>Autonomous does not mean invisible.</strong><p>ChatEVM supplies the strange premise; you get a transparent, editable blueprint with the poidh source attached.</p></div></div>
    <div className="workbench-action-head"><div><span className="eyebrow">SELECTED SOURCE / CLAIM #{claim?.claimId || '—'}</span><h3>{claim ? claimWords(claim, 62) : 'Select a claim first.'}</h3></div><button type="button" className="secondary-button cyan-button" disabled={!claim || loading} onClick={onForge}>{loading ? <><LoaderCircle className="spin" size={16} /> forging</> : <><WandSparkles size={16} /> forge bounty brief</>}</button></div>
    {error && <div className="error-note"><TriangleAlert size={15} />{error}</div>}
    {!result && <div className="empty-workbench forge-empty"><div className="empty-icon cyan-icon"><FileJson size={25} /></div><h3>Draft the next bounty.</h3><p>The generated brief will include the raw ChatEVM signal, public claim provenance, and proof guidance. It will not create a bounty automatically.</p></div>}
    {result && <div className="forge-output"><Receipt result={result} prompt={prompt} compact /><div className="blueprint-head"><div><span className="eyebrow">EDITABLE BOUNTY BLUEPRINT</span><h3>Ready for a human issuer.</h3></div><button type="button" className="copy-button" onClick={() => copyText(JSON.stringify(blueprint, null, 2), setCopied)}>{copied ? <><Check size={14} /> copied</> : <><Clipboard size={14} /> copy JSON</>}</button></div><pre className="blueprint-code">{JSON.stringify(blueprint, null, 2)}</pre></div>}
  </div>;
}

function FieldWorkbench({ claim, result, loading, error, onGenerate }) {
  const prompt = promptFor('field', claim);
  return <div className="workbench-inner field-workbench">
    <div className="field-banner"><div className="banner-symbol orange-symbol"><MapPin size={24} /></div><div><strong>Software can suggest. Humans must prove.</strong><p>This mode creates a challenge prompt from a real poidh context. You must perform it yourself and capture honest photo/video evidence.</p></div></div>
    <div className="workbench-action-head"><div><span className="eyebrow">FIELD SOURCE / CLAIM #{claim?.claimId || '—'}</span><h3>{claim ? claimWords(claim, 62) : 'Select a claim first.'}</h3></div><button type="button" className="secondary-button orange-button" disabled={!claim || loading} onClick={onGenerate}>{loading ? <><LoaderCircle className="spin" size={16} /> receiving</> : <><Send size={16} /> generate field test</>}</button></div>
    {error && <div className="error-note"><TriangleAlert size={15} />{error}</div>}
    {!result && <div className="empty-workbench field-empty"><div className="empty-icon orange-icon"><MapPin size={25} /></div><h3>Put the weirdness outside.</h3><p>ChatEVM will return an unedited suggestion. Treat it as inspiration, not a claim of completed work.</p></div>}
    {result && <div className="field-output"><Receipt result={result} prompt={prompt} /><div className="human-action-card"><div className="human-action-head"><Flame size={18} /><span>YOUR REAL-WORLD ACTION</span></div><h3>Do the challenge. Capture proof. Decide whether to submit.</h3><p>Use the raw signal above as a prompt. If you act on it, record your own photo or video and submit through poidh yourself. This app will not fabricate, vote, or submit evidence.</p><External href={POIDH_URL}>review poidh submission rules</External></div></div>}
  </div>;
}

function ProvenanceRail({ bounty, mode, activeResult, selectedClaim }) {
  const config = MODES[mode];
  return <aside className="provenance-rail"><div className={`mode-stamp stamp-${config.color}`}><span>{config.eyebrow}</span><strong>{config.label.toUpperCase()}</strong><small><config.icon size={14} /> {selectedClaim ? `claim #${selectedClaim.claimId}` : 'no claim selected'}</small></div><div className="provenance-card"><div className="provenance-head"><span className="eyebrow">CHAIN PROVENANCE</span><ShieldCheck size={16} /></div><div className="provenance-line"><span>POIDH SOURCE</span><strong>Base / #1601</strong></div><div className="provenance-line"><span>CHAT MODEL</span><strong>Ethereum L1</strong></div><div className="provenance-line"><span>CONTRACT</span><strong className="mono">{compactAddress(CHAT_EVM.contract)}</strong></div><div className="provenance-line"><span>LAST SIGNAL</span><strong>{activeResult ? `block #${activeResult.block?.toLocaleString()}` : 'waiting'}</strong></div></div><div className="links-card"><span className="eyebrow">ORIGINAL PROJECTS</span><External href={POIDH_URL}>poidh bounty #1601</External><External href={CHATEVM_URL}>ChatEVM mainnet model</External><External href={REPO_URL}>open-source repository</External></div><div className="provenance-note"><TriangleAlert size={15} /><span><strong>Advisory system.</strong> The issuer remains the final decision-maker. No payout or bounty is created here.</span></div></aside>;
}

function App() {
  const [bounty, setBounty] = useState(null);
  const [claims, setClaims] = useState([]);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [benchIds, setBenchIds] = useState([]);
  const [mode, setMode] = useState('jury');
  const [juryResults, setJuryResults] = useState({});
  const [modeResults, setModeResults] = useState({});
  const [loadingMode, setLoadingMode] = useState('');
  const [juryProgress, setJuryProgress] = useState(0);
  const [error, setError] = useState('');
  const [dataLoading, setDataLoading] = useState(true);

  const loadData = async () => {
    setDataLoading(true); setError('');
    try { const data = await fetchBounty(); setBounty(data); setClaims(data.claims || []); setSelectedClaim((current) => current || data.claims?.[0] || null); setBenchIds((current) => current.length ? current : (data.claims || []).slice(0, 3).map((claim) => claim.claimId)); }
    catch (loadError) { setError(loadError.message || 'Unable to reach the poidh data endpoint.'); }
    finally { setDataLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  const activeResult = mode === 'jury' ? (selectedClaim ? juryResults[selectedClaim.claimId] : null) : modeResults[mode];
  const config = MODES[mode];
  const accepting = bounty?.acceptingClaims;
  const benchClaims = useMemo(() => claims.filter((claim) => benchIds.includes(claim.claimId)), [claims, benchIds]);

  const toggleBench = (claimId) => setBenchIds((current) => current.includes(claimId) ? current.filter((id) => id !== claimId) : current.length < 3 ? [...current, claimId] : current);
  const selectClaim = (claim) => { setSelectedClaim(claim); setError(''); };

  const runJury = async () => {
    if (!benchClaims.length) return;
    setLoadingMode('jury'); setJuryProgress(0); setError('');
    for (let index = 0; index < benchClaims.length; index += 1) {
      const claim = benchClaims[index];
      try { const result = await chatOnEthereum(promptFor('jury', claim)); setJuryResults((current) => ({ ...current, [claim.claimId]: result })); setJuryProgress(index + 1); }
      catch (juryError) { setError(`Jury stopped at claim #${claim.claimId}: ${juryError.message || 'RPC unavailable'}`); break; }
    }
    setLoadingMode('');
  };

  const runMode = async (nextMode) => {
    if (!selectedClaim) return;
    setLoadingMode(nextMode); setError('');
    try { const result = await chatOnEthereum(promptFor(nextMode, selectedClaim)); setModeResults((current) => ({ ...current, [nextMode]: result })); }
    catch (modeError) { setError(modeError.message || 'The public RPC could not complete this call.'); }
    finally { setLoadingMode(''); }
  };

  return <div className="bureau-shell">
    <header className="bureau-header"><a className="bureau-wordmark" href="/" aria-label="POIDH Bureau home"><BureauSeal /><span>POIDH<br /><b>BUREAU</b></span></a><div className="header-status"><Pill tone={accepting ? 'lime' : 'rose'}>{accepting ? 'claims open' : 'status unavailable'}</Pill><span className="header-divider" /><span className="header-context">CHAT EVM × POIDH / BOUNTY #1601</span></div><External href={POIDH_URL} className="header-link">open source bounty</External></header>
    <main className="bureau-main">
      <section className="bureau-hero"><div className="hero-copy"><div className="hero-kicker"><span className="rule" /> PUBLIC ONCHAIN EXPERIMENT / FIELD NOTICE 1601</div><h1>Claims in.<br /><em>Challenges out.</em></h1><p>The POIDH Bureau runs a tiny AI jury over live public claims, forges the next bounty brief, and sends the strangest prompt into the real world.</p><div className="hero-proof"><span><Check size={14} /> live poidh data</span><span><Check size={14} /> Ethereum mainnet model</span><span><Check size={14} /> no wallet required</span></div></div><div className="bureau-status-card"><div className="card-heading"><span className="eyebrow">BUREAU STATUS</span><span className="scan-mark"><span /> scanning</span></div><div className="status-number">{dataLoading ? '—' : claims.length}<small>public claims<br />in the docket</small></div><div className="status-row"><span>REWARD</span><strong>{formatEth(bounty?.amount)}</strong></div><div className="status-row"><span>NETWORK</span><strong>BASE / {bounty?.chainId || '8453'}</strong></div><div className="status-row"><span>MODEL</span><strong>ETH L1 / {compactAddress(CHAT_EVM.contract)}</strong></div></div></section>
      <section className="bureau-console" aria-label="POIDH Bureau workbench"><aside className="bureau-sidebar"><ModeTabs mode={mode} setMode={(next) => { setMode(next); setError(''); }} /><ClaimDossier claims={claims} selectedClaim={selectedClaim} onSelect={selectClaim} benchIds={benchIds} onToggleBench={toggleBench} juryResults={juryResults} /></aside><section className="bureau-workspace"><div className={`workspace-heading heading-${config.color}`}><div><span className="eyebrow">{config.eyebrow}</span><h2>{config.title}</h2><p>{config.subtitle}</p></div><div className="workspace-badge"><config.icon size={17} /><span>{mode === 'jury' ? '3 prompts' : `prompt ${selectedClaim ? promptFor(mode, selectedClaim) : '—'}`}</span></div></div>{dataLoading && <div className="loading-state"><LoaderCircle className="spin" size={23} /><p>Loading the live poidh docket…</p></div>}{!dataLoading && error && mode !== 'jury' && <div className="error-note global-error"><TriangleAlert size={15} />{error}<button type="button" className="retry-button" onClick={loadData}><RefreshCw size={13} /> retry</button></div>}{!dataLoading && mode === 'jury' && <JuryWorkbench claims={claims} benchIds={benchIds} onToggleBench={toggleBench} juryResults={juryResults} running={loadingMode === 'jury'} progress={juryProgress} error={error} onRun={runJury} onSelectClaim={selectClaim} selectedClaim={selectedClaim} />}{!dataLoading && mode === 'forge' && <ForgeWorkbench claim={selectedClaim} result={modeResults.forge} loading={loadingMode === 'forge'} error={error} onForge={() => runMode('forge')} />}{!dataLoading && mode === 'field' && <FieldWorkbench claim={selectedClaim} result={modeResults.field} loading={loadingMode === 'field'} error={error} onGenerate={() => runMode('field')} />}</section><ProvenanceRail bounty={bounty} mode={mode} activeResult={activeResult} selectedClaim={selectedClaim} /></section>
      <section className="method-strip"><div><span className="eyebrow">THE BUREAU METHOD</span><h2>One public claim.<br /><span>Three human decisions.</span></h2></div><div className="method-steps"><div><b>01</b><strong>Observe</strong><p>poidh supplies public bounties, claims, proof links, and issuer context.</p></div><div><b>02</b><strong>Interrogate</strong><p>ChatEVM answers from inside Ethereum L1 through a free read-only call.</p></div><div><b>03</b><strong>Act</strong><p>A human edits the blueprint, performs the challenge, and decides what to submit.</p></div></div></section>
    </main>
    <footer className="bureau-footer"><span><BureauSeal /> <b>POIDH BUREAU</b> / AN OPEN EXPERIMENT FOR <External href={BOUNTY_URL}>BOUNTY #1601</External></span><span className="footer-links"><External href={POIDH_URL}>poidh</External><External href={CHATEVM_URL}>ChatEVM</External><External href={REPO_URL}>source</External></span></footer>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
