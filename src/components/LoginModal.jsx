import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, ViewIcon, ViewOffIcon, Mail01Icon, LockPasswordIcon, SecurityCheckIcon } from '@hugeicons/core-free-icons';

import { forgotPassword } from '../api';

const SILK = 'https://t3.ftcdn.net/jpg/08/08/13/98/360_F_808139829_zyuRecbyRip3TyTfSOvofAknOiLrRHAU.jpg';

export default function LoginModal({ onLogin, onRegister, onClose, reason }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [forgot, setForgot] = useState(false); // the "forgot password" step
  const [signup, setSignup] = useState(false); // the "create account" step
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [noAccount, setNoAccount] = useState(false);
  const [sentMsg, setSentMsg] = useState('');
  const emailRef = useRef(null);

  useEffect(() => {
    const prev = document.activeElement;
    emailRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [onClose]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    if (forgot) {
      try { const r = await forgotPassword(email.trim()); setSentMsg(r.message); setNoAccount(false); }
      catch (err) { setError(err.message); setNoAccount(err.status === 404); setSentMsg(''); }
      setBusy(false);
      return;
    }
    if (signup) {
      try { await onRegister({ full_name: name.trim(), email: email.trim(), phone: phone.trim(), password }); }
      catch (err) { setError(err.message); setBusy(false); }
      return;
    }
    try { await onLogin(email.trim(), password); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="modal-wrap">
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="modal login" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <aside className="login-brand" style={{ backgroundImage: `url(${SILK})` }}>
          <div className="login-shade" />
          <div className="login-brand-text">
            <strong>ThugilCreation</strong>
            <p>Handwoven silk sarees that blend timeless tradition with modern elegance.</p>
            <span>Crafting Tradition</span>
          </div>
        </aside>

        <form className="login-form" onSubmit={submit}>
          <button type="button" className="icon-close modal-x" aria-label="Close" onClick={onClose}><HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.5} /></button>
          <h2 id="login-title">{signup ? 'Create your account' : forgot ? 'Forgot password?' : 'Welcome back'}</h2>
          <p className="modal-sub">{signup ? 'Sign up to buy designs and courses, and start using ThugilCreation.' : forgot ? 'Enter your email and we will send you a link to choose a new password.' : (reason || 'Log in to your ThugilCreation account.')}</p>

          {signup && <>
            <label className="field">
              <span>Full name</span>
              <div className="input-icon"><input style={{ paddingLeft: 14 }} type="text" placeholder="Your name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
            </label>
            <label className="field">
              <span>Mobile number</span>
              <div className="input-icon"><input style={{ paddingLeft: 14 }} type="tel" placeholder="10-digit mobile number" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            </label>
          </>}
          <label className="field">
            <span>Email</span>
            <div className="input-icon">
              <HugeiconsIcon icon={Mail01Icon} size={18} strokeWidth={1.5} />
              <input ref={emailRef} type="email" placeholder="you@example.com" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </label>
          {!forgot && <label className="field">
            <span>Password</span>
            <div className="input-icon">
              <HugeiconsIcon icon={LockPasswordIcon} size={18} strokeWidth={1.5} />
              <input type={show ? 'text' : 'password'} placeholder={signup ? 'At least 8 characters' : 'Your password'} autoComplete={signup ? 'new-password' : 'current-password'} required value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="pw-toggle" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow((s) => !s)}>
                <HugeiconsIcon icon={show ? ViewOffIcon : ViewIcon} size={18} strokeWidth={1.5} />
              </button>
            </div>
          </label>}
          {!forgot && !signup && <button type="button" className="link-btn forgot-link" onClick={() => { setForgot(true); setError(''); setNoAccount(false); }}>Forgot password?</button>}

          {error && <p className="form-error" role="alert">{error}</p>}
          {sentMsg && <p className="form-ok" role="status">{sentMsg}</p>}
          <button type="submit" className="btn-solid modal-submit" disabled={busy}>{signup ? (busy ? 'Creating…' : 'Create account') : forgot ? (busy ? 'Sending…' : sentMsg ? 'Send again' : 'Send reset link') : (busy ? 'Logging in…' : 'Log in')}</button>
          {forgot && noAccount && <button type="button" className="btn-line modal-submit" onClick={() => { setForgot(false); setSignup(true); setError(''); setNoAccount(false); }}>Create an account</button>}
          {(forgot || signup) && <button type="button" className="link-btn forgot-link" onClick={() => { setForgot(false); setSignup(false); setError(''); setSentMsg(''); setNoAccount(false); }}>Back to log in</button>}
          {!forgot && !signup && <p className="login-secure">New here? <button type="button" className="link-btn" onClick={() => { setSignup(true); setError(''); }}>Create an account</button></p>}
          <p className="login-secure"><HugeiconsIcon icon={SecurityCheckIcon} size={16} strokeWidth={1.5} /> Your details are sent securely.</p>
        </form>
      </div>
    </div>
  );
}
