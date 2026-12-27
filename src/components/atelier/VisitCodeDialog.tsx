import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { StepButton } from './Step';
import type { BrandVariant } from '@/src/lib/schema';
import { defaultDemoCopy } from '@/tools/demo-copy.mjs';

export default function VisitCodeDialog({ onClose, variant }: { onClose: () => void; variant: BrandVariant }) {
  const [copy, setCopy] = useState(() => defaultDemoCopy(variant));
  useEffect(() => {
    let cancelled = false;
    fetch('/api/demo-copy', { cache: 'no-store' }).then(async response => {
      if (response.ok) { const result = await response.json(); if (!cancelled) setCopy(result.copy); }
    }).catch(() => { /* Existing wording remains available if storage is offline. */ });
    return () => { cancelled = true; };
  }, [variant]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [code, setCode] = useState('');
  const [mobile, setMobile] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const element = dialog.current;
    const viewport = window.matchMedia('(max-width: 800px)');
    const update = () => setMobile(viewport.matches);
    update();
    viewport.addEventListener('change', update);
    element?.showModal();
    return () => { viewport.removeEventListener('change', update); element?.close(); };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/visits/resolve', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }), credentials: 'omit', cache: 'no-store',
      });
      if (!response.ok) throw new Error(copy.visitError);
      window.location.assign(`/visit/${code}`);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Please try again.');
      setBusy(false);
    }
  }

  return <dialog ref={dialog} className="atelier-code-dialog" aria-labelledby="visit-code-title"
    onCancel={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className="atelier-code-panel">
      <button className="atelier-code-close" type="button" onClick={onClose} aria-label="Close visit code dialog"><X size={20} /></button>
      <span className="atelier-overview-label">{copy.visitEyebrow}</span>
      <h2 id="visit-code-title">{copy.visitTitle}</h2>
      {mobile && <p className="atelier-code-device-note">{copy.mobileNote}</p>}
      <form onSubmit={submit}>
        <p>{copy.visitIntro}</p>
        <label htmlFor="visit-code">Visit code</label>
        <input id="visit-code" autoFocus inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6}
          required value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ''))}
          placeholder="000000" aria-describedby={error ? 'visit-code-error' : undefined} />
        {error && <p id="visit-code-error" className="atelier-code-error" role="alert">{error}</p>}
        <StepButton type="submit" disabled={busy || code.length !== 6}>{busy ? 'Finding your preview…' : copy.visitButton}</StepButton>
      </form>
    </div>
  </dialog>;
}
