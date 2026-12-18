import { useEffect, useState } from 'react';
import { apiFetchRaw } from '../utils/api';
import { Sparkles, CalendarClock } from 'lucide-react';
import { parseChangelog, inlineParts } from '../utils/changelog';

const card = { padding: '1.25rem 1.5rem' };

function Inline({ text }) {
  return inlineParts(text).map((p, i) => {
    if (p.t === 'b') return <strong key={i}>{p.v}</strong>;
    if (p.t === 'i') return <em key={i}>{p.v}</em>;
    if (p.t === 'code') return <code key={i}>{p.v}</code>;
    return <span key={i}>{p.v}</span>;
  });
}

function Release({ entry }) {
  return (
    <>
      {entry.summary && <p style={{ margin: '0.35rem 0 0.6rem', fontWeight: 600, lineHeight: 1.5 }}><Inline text={entry.summary} /></p>}
      {entry.sections.map((s) => (
        <div key={s.title} style={{ marginBottom: '0.6rem' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', margin: '0.5rem 0 0.25rem' }}>{s.title}</div>
          <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.84rem', lineHeight: 1.55 }}>
            {s.blocks.map((b, i) => (b.kind === 'para'
              ? <li key={i} style={{ listStyle: 'none', marginLeft: '-1.1rem' }}><Inline text={b.text} /></li>
              : (
                <li key={i} style={{ marginBottom: '0.25rem' }}>
                  <Inline text={b.text} />
                  {b.children.length > 0 && (
                    <ul style={{ margin: '0.2rem 0 0', paddingLeft: '1.1rem' }}>
                      {b.children.map((c, j) => <li key={j}><Inline text={c} /></li>)}
                    </ul>
                  )}
                </li>
              )))}
          </ul>
        </div>
      ))}
    </>
  );
}

const longDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export default function WhatsNew() {
  const [entries, setEntries] = useState(null);
  useEffect(() => {
    let live = true;
    apiFetchRaw('/api/changelog')
      .then((r) => (r.ok ? r.json() : { text: '' }))
      .then(({ text }) => { if (live) setEntries(parseChangelog(text, 6)); })
      .catch(() => { if (live) setEntries([]); });
    return () => { live = false; };
  }, []);

  return (
    <>
      {entries && entries.length > 0 && (
        <div id="whats-new" className="glass-panel" style={{ ...card, marginBottom: '1.25rem', scrollMarginTop: '1rem' }} aria-labelledby="whats-new-title">
          <h3 id="whats-new-title" style={{ margin: '0 0 0.25rem', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={18} style={{ color: 'var(--primary)' }} /> What&apos;s new
          </h3>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            The latest updates and improvements.
          </p>
          {entries.map((e, i) => (
            <details key={e.version} open={i === 0} style={{ borderTop: '1px solid var(--border-color)', padding: '0.65rem 0' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                v{e.version} <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '0.85rem' }}>· {longDate(e.date)}</span>
              </summary>
              <Release entry={e} />
            </details>
          ))}
        </div>
      )}
    </>
  );
}
