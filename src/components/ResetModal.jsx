import { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, ViewIcon, ViewOffIcon, LockPasswordIcon } from '@hugeicons/core-free-icons';

// opened from the link in the reset email (address ends with #Reset/<token>)
export default function ResetModal({ onReset, onClose }) {
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [onClose]);

  async function submit(e) {
    e.preventDefault();
    if (password.length < 8) return setError('Use at least 8 characters for the password');
    if (password !== again) return setError('The two passwords are not the same');
    setBusy(true);
    setError('');
    try { await onReset(password); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="modal-wrap">
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="reset-title">
        <form className="login-form" onSubmit={submit}>
          <button type="button" className="icon-close modal-x" aria-label="Close" onClick={onClose}><HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.5} /></button>
          <h2 id="reset-title">New password</h2>
          <p className="modal-sub">Choose a new password for your ThugilCreation account.</p>
          <label className="field">
            <span>New password</span>
            <div className="input-icon">
              <HugeiconsIcon icon={LockPasswordIcon} size={18} strokeWidth={1.5} />
              <input type={show ? 'text' : 'password'} placeholder="At least 8 characters" autoComplete="current-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="pw-toggle" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow((s) => !s)}>
                <HugeiconsIcon icon={show ? ViewOffIcon : ViewIcon} size={18} strokeWidth={1.5} />
              </button>
            </div>
          </label>
          <label className="field">
            <span>Type it again</span>
            <div className="input-icon">
              <HugeiconsIcon icon={LockPasswordIcon} size={18} strokeWidth={1.5} />
              <input type={show ? 'text' : 'password'} placeholder="Same password" autoComplete="current-password" required value={again} onChange={(e) => setAgain(e.target.value)} />
            </div>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn-solid modal-submit" disabled={busy}>{busy ? 'Saving…' : 'Save and log in'}</button>
        </form>
      </div>
    </div>
  );
}
