import { useState } from "react";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function AccountRecovery() {
  const [path] = useLocation();
  const resetMode = path.startsWith("/reset-password");
  const recoveryMode = path.startsWith("/account-recovery");
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      if (resetMode && password !== confirm) throw new Error("The new passwords do not match.");
      if (recoveryMode && recoveryMessage.trim().length < 10) throw new Error("Describe the account access issue in at least 10 characters.");
      const endpoint = recoveryMode ? "/api/auth/account-recovery/request" : resetMode ? "/api/auth/password-reset/confirm" : "/api/auth/password-reset/request";
      const payload = recoveryMode ? { email, message: recoveryMessage.trim() } : resetMode ? { token, password } : { email };
      const response = await fetch(endpoint, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "We couldn't complete that request.");
      setMessage(recoveryMode ? result.message : resetMode ? "Your password has been reset. You can now sign in." : result.message);
      if (resetMode) { setPassword(""); setConfirm(""); }
      if (recoveryMode) setRecoveryMessage("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    } finally { setBusy(false); }
  };
  return <div className="auth-shell">
    <div className="auth-editorial"><Link href="/" className="auth-brand"><span>N</span><strong>NaijaShop<small>COMMERCE OS</small></strong></Link><div className="auth-editorial-copy"><span className="eyebrow">ACCOUNT RECOVERY</span><h1>Back to<br /><em>business.</em></h1><p>Secure access to your NaijaShop account.</p></div></div>
    <div className="auth-panel"><div className="auth-panel-top"><Link href="/login" className="auth-back">← Back to login</Link><span>SECURE ACCOUNT ACCESS</span></div>
      <div className="auth-form-wrap"><span className="eyebrow">{resetMode ? "CHOOSE A NEW PASSWORD" : recoveryMode ? "ACCOUNT ACCESS REVIEW" : "PASSWORD RESET"}</span><h2>{resetMode ? "Set a new password." : recoveryMode ? "Request account recovery." : "Forgot your password?"}</h2><p>{resetMode ? "Choose a new password for your account." : recoveryMode ? "If your account has been suspended or you cannot access it, send a request to the NaijaShop team." : "Enter your account email. If it exists, we'll send a secure reset link."}</p>
        <form className="auth-form" onSubmit={submit}>
          {resetMode ? <><label>New password<input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} /></label><label>Confirm password<input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={confirm} onChange={event => setConfirm(event.target.value)} /></label></> : <><label>Email address<input type="email" required maxLength={320} value={email} onChange={event => setEmail(event.target.value)} /></label>{recoveryMode && <label>What happened?<textarea required minLength={10} maxLength={1000} rows={5} value={recoveryMessage} onChange={event => setRecoveryMessage(event.target.value)} placeholder="Tell us why you need help accessing your account." /></label>}</>}
          {error && <div className="auth-error" role="alert">{error}</div>}{message && <div className="form-hint" role="status">{message}</div>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : resetMode ? "Reset password" : recoveryMode ? "Send recovery request" : "Send reset link"} <ArrowUpRight size={16} /></button>
        </form>
        <div className="auth-security"><LockKeyhole size={14} /> {recoveryMode ? "Recovery requests are reviewed by the NaijaShop platform team." : "Reset links expire after one hour and can only be used once."}</div>
      </div>
    </div>
  </div>;
}
