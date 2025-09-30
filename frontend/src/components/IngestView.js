import React, { useState, useEffect, useCallback, useRef } from 'react';
import './ingestView.css';

// Helper for debouncing
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(()=>{ const id=setTimeout(()=>setDebounced(value), delay); return ()=> clearTimeout(id); },[value,delay]);
  return debounced;
}

const IngestView = ({ goTo, patient, onAddMapping, onRemoveMapping, addedDiagnoses = [] }) => {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 220);
  const [rawResults, setRawResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fallbackData, setFallbackData] = useState(null);
  const abortRef = useRef();

  const performFetch = useCallback(async(q)=>{
    if(!q){ setRawResults([]); return; }
    if(abortRef.current) abortRef.current.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true); setError(null);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ac.signal });
      if(!res.ok) throw new Error(`Search failed: ${res.status}`);
      const data = await res.json();
      setRawResults(data.results || []);
    } catch(err){
      if(err.name !== 'AbortError'){
        setError(err.message);
        if(!fallbackData){
          try { const fullRes = await fetch('/api/conceptmap'); if(fullRes.ok){ const cm = await fullRes.json(); setFallbackData(cm); } } catch(_e){}
        }
      }
    } finally { setLoading(false); }
  },[fallbackData]);

  useEffect(()=>{ performFetch(debouncedQuery); },[debouncedQuery, performFetch]);

  const derivedResults = (()=>{
    if(!query) return [];
    let base = rawResults;
    if((!base.length) && fallbackData){
      const elements = fallbackData.group?.[0]?.element || [];
      const q = query.toLowerCase();
      base = elements.filter(el=>
        el.display?.toLowerCase().includes(q) ||
        el.code?.toLowerCase().includes(q) ||
        (el.target||[]).some(t=> t.display?.toLowerCase().includes(q) || t.code?.toLowerCase().includes(q))
      );
    }
    const qLower = query.toLowerCase();
    const score = (el)=>{
      const d = el.display?.toLowerCase() || '';
      if(d.startsWith(qLower)) return 0;
      if(el.code?.toLowerCase().startsWith(qLower)) return 1;
      if(d.includes(qLower)) return 2;
      return 3;
    };
    return [...base].sort((a,b)=> score(a)-score(b)).slice(0,50);
  })();

  const onSubmit = (e)=>{
    e.preventDefault();
    performFetch(query, true); // force immediate fetch (non-debounced)
  };

  const onClear = ()=>{
    setQuery('');
    setRawResults([]);
    setError(null);
  };

  // Helpers for categorizing targets
  const categorizeTargets = (targets=[]) => {
    const bio = [];
    const tm2 = [];
    targets.forEach(t=>{
      if(/^TM2/i.test(t.code)) tm2.push(t); else bio.push(t);
    });
    return { bio, tm2 };
  };

  return (
    <div className="ingest-page">
      <div className="ingest-shell">
        <header className="ingest-page-header">
          <div>
            <h1>FHIR Terminology Service</h1>
            <p className="subtitle">NAMASTE to ICD-11 Dual Coding System</p>
          </div>
        </header>
        <div className="search-card">
          <form className="search-bar-row" onSubmit={onSubmit}>
            <input
              autoFocus
              className="search-input-large"
              placeholder="Search for medical terms (e.g., diabetes, fever, asthma)..."
              value={query}
              onChange={e=> setQuery(e.target.value)}
            />
            <div className="search-buttons">
              <button type="submit" disabled={!query.trim() || loading}>Search</button>
              <button type="button" onClick={onClear} disabled={!query}>Clear</button>
            </div>
          </form>
          <div className={`slim-status ${loading? 'loading':''} ${error? 'error':''}`}/>
        </div>
        <section className="results-wrapper alt">
          {query && !loading && (
            <h2 className="results-summary with-divider">{derivedResults.length ? `Found ${derivedResults.length} result${derivedResults.length!==1?'s':''} for "${query}"` : `No matches for "${query}"`}</h2>
          )}
          <div className="results-list">
            {(!loading && query && derivedResults.length===0) && <div className="empty">No matches.</div>}
            {derivedResults.map(el=>{
              const badgeType = (el.target?.length || 0) > 1 ? 'DUAL CODED':'SINGLE CODE';
              const { bio, tm2 } = categorizeTargets(el.target||[]);
              const isAdded = addedDiagnoses.some(d=> d.code===el.code);
              const onAdd = ()=>{ if(!isAdded && onAddMapping) onAddMapping(el); };
              const onRemove = ()=>{ if(isAdded && onRemoveMapping) onRemoveMapping(el.code); };
              return (
                <article key={el.code} className="mapping-card mapping-section">
                  <div className="mapping-header">
                    <div className="mapping-header-left">
                      <span className="code-badge">{el.code}</span>
                      <span className="term">{el.display}</span>
                      <span className={`map-badge ${badgeType==='DUAL CODED'? 'dual':'single'}`}>{badgeType}</span>
                    </div>
                    <div className="mapping-header-actions">
                      {!isAdded && <button type="button" className="add-map-btn" onClick={onAdd}>Add</button>}
                      {isAdded && <>
                        <button type="button" className="add-map-btn added" disabled>Added</button>
                        <button type="button" className="remove-map-btn" onClick={onRemove}>Remove</button>
                      </>}
                    </div>
                  </div>
                  <div className="targets-grid">
                    {bio.length>0 && (
                      <div className="target-block">
                        <div className="target-head">BIOMEDICINE</div>
                        {bio.map(t=> (
                          <div key={t.code} className="code-box">
                            <span className="icd-code">{t.code}</span>
                            <div className="icd-display">{t.display}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    {tm2.length>0 && (
                      <div className="target-block">
                        <div className="target-head">TRADITIONAL MEDICINE (TM2)</div>
                        {tm2.map(t=> (
                          <div key={t.code} className="code-box">
                            <span className="icd-code">{t.code}</span>
                            <div className="icd-display">{t.display}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
      <div className="confirm-diagnosis-bar">
        <button type="button" className="confirm-dx-btn" onClick={()=> goTo && goTo('patientChart')}>Confirm Diagnosis</button>
      </div>
    </div>
  );
};

export default IngestView;
