import { useEffect, useState } from 'react';
import { apiFetchRaw } from '../utils/api';

export default function AppFooter() {
  const [version, setVersion] = useState('');
  useEffect(() => {
    let live = true;
    apiFetchRaw('/api/version').then((r) => r.json()).then((d) => { if (live && d?.current) setVersion(d.current); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return (
    <footer style={{
      marginTop: 'auto', paddingTop: '1.5rem',
      textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)',
    }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'center',
        padding: '0.3rem 0.85rem', borderRadius: 999, background: 'var(--card-bg)', border: '1px solid var(--border)',
        backdropFilter: 'blur(12px)',
      }}>
        <span>Balaji Enterprises{version ? ` · v${version}` : ''}</span>
        <span aria-hidden="true">·</span>
        <span>Cooking Contractor &amp; Catering</span>
      </span>
    </footer>
  );
}
