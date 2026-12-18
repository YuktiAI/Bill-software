import { useState } from 'react';
import { Lock, KeyRound, ShieldCheck, X } from 'lucide-react';
import { verifyAndUnlockOwner, saveOwnerPin, hasOwnerPin, getOwnerPin, DEFAULT_OWNER_PIN } from '../utils/ownerLock';
import { useLang, t } from '../utils/i18n';

export function OwnerPinGate({ sectionName }) {
  const [lang] = useLang();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (verifyAndUnlockOwner(pin)) {
      setPin('');
      setError('');
    } else {
      setError(t(lang, 'wrongPinError'));
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: 440, margin: '3rem auto' }}>
      <div className="card" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
        <div style={{
          width: 54, height: 54, borderRadius: '14px', margin: '0 auto 1rem',
          background: 'rgba(245, 158, 11, 0.14)', color: '#d97706',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Lock size={26} />
        </div>
        <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.2rem' }}>{t(lang, 'ownerLockedTitle')}</h2>
        <p style={{ margin: '0 0 1.25rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          {sectionName ? `${sectionName} — ` : ''}{t(lang, 'ownerLockedDesc')}
        </p>
        {getOwnerPin() === DEFAULT_OWNER_PIN && (
          <div style={{ marginBottom: '0.85rem', fontSize: '0.8rem', color: '#d97706', background: 'rgba(245, 158, 11, 0.1)', padding: '0.35rem 0.6rem', borderRadius: '6px' }}>
            Default PIN: <strong>1234</strong> (you can change it in the top bar)
          </div>
        )}
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.75rem' }}>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            className="form-input"
            style={{ textAlign: 'center', fontSize: '1.25rem', letterSpacing: '0.35rem' }}
            placeholder="••••"
            value={pin}
            onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setError(''); }}
            autoFocus
          />
          {error && <div style={{ color: '#dc2626', fontSize: '0.84rem' }}>{error}</div>}
          <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }}>
            <KeyRound size={16} /> {t(lang, 'unlockBtn')}
          </button>
        </form>
      </div>
    </div>
  );
}

export function OwnerPinModal({ onClose }) {
  const [lang] = useLang();
  const alreadySet = hasOwnerPin();
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    if (alreadySet && currentPin !== getOwnerPin()) {
      setError(t(lang, 'wrongPinError'));
      return;
    }
    if (newPin.length < 4) {
      setError(t(lang, 'pinLengthError'));
      return;
    }
    if (newPin !== confirmPin) {
      setError(t(lang, 'pinMismatchError'));
      return;
    }
    saveOwnerPin(newPin);
    onClose?.();
  };

  const handleRemove = () => {
    if (alreadySet && currentPin !== getOwnerPin()) {
      setError(t(lang, 'wrongPinError'));
      return;
    }
    saveOwnerPin('');
    onClose?.();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(0,0,0,0.48)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
    }}>
      <div className="card" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '1.05rem' }}>
            <ShieldCheck size={18} /> {t(lang, 'ownerPinSettingsTitle')}
          </h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}><X size={14} /></button>
        </div>
        <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          {t(lang, 'ownerPinSettingsDesc')}
        </p>
        <form onSubmit={handleSave} style={{ display: 'grid', gap: '0.7rem' }}>
          {alreadySet && (
            <div>
              <label className="form-label">{t(lang, 'currentPinLabel')}</label>
              <input type="password" inputMode="numeric" maxLength={6} className="form-input"
                value={currentPin} onChange={(e) => { setCurrentPin(e.target.value.replace(/\D/g, '')); setError(''); }} required />
            </div>
          )}
          <div>
            <label className="form-label">{t(lang, 'newPinLabel')}</label>
            <input type="password" inputMode="numeric" maxLength={6} className="form-input" placeholder="4-6 digits"
              value={newPin} onChange={(e) => { setNewPin(e.target.value.replace(/\D/g, '')); setError(''); }} required />
          </div>
          <div>
            <label className="form-label">{t(lang, 'confirmPinLabel')}</label>
            <input type="password" inputMode="numeric" maxLength={6} className="form-input" placeholder="4-6 digits"
              value={confirmPin} onChange={(e) => { setConfirmPin(e.target.value.replace(/\D/g, '')); setError(''); }} required />
          </div>
          {error && <div style={{ color: '#dc2626', fontSize: '0.83rem' }}>{error}</div>}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.25rem' }}>
            {alreadySet ? (
              <button type="button" className="btn btn-secondary" onClick={handleRemove} style={{ color: '#dc2626' }}>
                {t(lang, 'disablePinBtn')}
              </button>
            ) : <span />}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>{t(lang, 'cancel')}</button>
              <button type="submit" className="btn btn-primary">{t(lang, 'savePinBtn')}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
