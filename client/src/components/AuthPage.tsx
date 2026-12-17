import { useEffect, useState } from "react";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function AuthPage({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  useEffect(() => setMode(initialMode), [initialMode]);
  useEffect(() => { const params = new URLSearchParams(window.location.search); const status = params.get("verification"); if (status === "success") setNotice("Your email is verified. You can now sign in."); else if (status === "invalid") setError("That verification link is invalid or has expired. Request a new one."); if (params.get("session") === "revoked") setNotice("Your password was changed and previous sessions were signed out. Log in again."); if (params.get("email-change") === "success") setNotice("Your new email address has been verified. Sign in with it now."); else if (params.get("email-change") === "invalid") setError("That email confirmation link is invalid or has expired."); }, []);
  const resendVerification = async () => {
    setResending(true); setError("");
    try { const response = await fetch("/api/auth/resend-verification", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || "Could not resend verification."); setNotice(result.message); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not resend verification."); }
    finally { setResending(false); }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/" + mode, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, mfaCode: mfaRequired ? mfaCode : undefined, inviteToken: new URLSearchParams(window.location.search).get("invite") || undefined }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "We couldn't complete that request.");
      if (mode === "register" && result.verificationRequired) { setNotice("Your account has been created. Check your email for a verification link before signing in."); return; }
      if (response.status === 202 && result.mfaRequired) { setMfaRequired(true); setNotice("Enter the six-digit code from your authenticator app, or use a one-time recovery code."); return; }
      setMfaRequired(false); setMfaCode("");
      const inviteToken = new URLSearchParams(window.location.search).get("invite");
      window.location.assign(inviteToken ? `/merchant?invite=${encodeURIComponent(inviteToken)}` : mode === "register" ? "/onboarding" : "/merchant");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-editorial">
        <Link href="/" className="auth-brand"><span>N</span><strong>NaijaShop<small>COMMERCE OS</small></strong></Link>
        <div className="auth-editorial-copy">
          <span className="eyebrow">YOUR BUSINESS, IN ONE PLACE</span>
          <h1>Make room<br />for the <em>next move.</em></h1>
          <p>Your storefront, customers, stock and orders — connected, not scattered.</p>
        </div>
        <div className="auth-editorial-foot"><i /> BUILT FOR THE WAY NIGERIAN BUSINESSES MOVE</div>
      </div>
      <div className="auth-panel">
        <div className="auth-panel-top"><Link href="/" className="auth-back">← Back to NaijaShop</Link><span>SECURE ACCOUNT ACCESS</span></div>
        <div className="auth-form-wrap">
          <span className="eyebrow">{mode === "register" ? "GET STARTED" : "WELCOME BACK"}</span>
          <h2>{mode === "register" ? "Create your account." : "Good to have you back."}</h2>
          <p>{mode === "register" ? "Start with your details. You can set up your business next." : "Sign in to continue to your business workspace."}</p>
          <form onSubmit={submit} className="auth-form">
            {mode === "register" && <label>Your name<input value={name} onChange={event => setName(event.target.value)} autoComplete="name" required minLength={2} maxLength={120} placeholder="Your full name" /></label>}
            <label>Email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required maxLength={320} placeholder="you@business.com" /></label>
            {!mfaRequired && <label>Password<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete={mode === "register" ? "new-password" : "current-password"} required minLength={mode === "register" ? 12 : 1} maxLength={128} placeholder={mode === "register" ? "At least 12 characters" : "Your password"} /></label>}{mfaRequired && <label>Authenticator or recovery code<input value={mfaCode} onChange={event => setMfaCode(event.target.value)} autoComplete="one-time-code" required maxLength={32} placeholder="6-digit code" /></label>}
            {error && <div className="auth-error" role="alert">{error}</div>}
            {notice && <div className="form-hint" role="status">{notice}</div>}
            {mode === "register" && (notice || error.includes("verification")) && <button type="button" className="text-btn" disabled={resending || !email} onClick={resendVerification}>{resending ? "Sending…" : "Resend verification email"}</button>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mfaRequired ? "Verify and log in" : mode === "register" ? "Create account" : "Log in"} <ArrowUpRight size={16} /></button>
          </form>
          {mode === "login" && <div className="auth-switch"><Link href="/forgot-password">Forgot your password?</Link><span> · </span><Link href="/account-recovery">Account suspended?</Link>{mfaRequired && <button type="button" onClick={() => { setMfaRequired(false); setMfaCode(""); setNotice(""); }}>Back to password</button>}</div>}
          <div className="auth-switch">{mode === "register" ? "Already have an account?" : "New to NaijaShop?"} <button onClick={() => { setMode(mode === "register" ? "login" : "register"); setError(""); }}>{mode === "register" ? "Log in" : "Create an account"}</button></div>
          <div className="auth-security"><LockKeyhole size={14} /> Your password is securely hashed. Never share it with anyone.</div>
        </div>
      </div>
    </div>
  );
}
