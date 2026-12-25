import React, { useState, useEffect } from 'react';
import { GmailStatus, Candidate } from '../types';
import { checkGoogleConfig, configureGoogleCredentials, getAuthUrl, disconnectGmail } from '../api';
import {
  Mail,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Key,
  Lock,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  Info,
} from 'lucide-react';

interface GmailConnectProps {
  candidate: Candidate;
  gmailStatus: GmailStatus | null;
  onRefreshStatus: () => Promise<void>;
}

export const GmailConnect: React.FC<GmailConnectProps> = ({
  candidate,
  gmailStatus,
  onRefreshStatus,
}) => {
  const [configState, setConfigState] = useState<{
    configured: boolean;
    client_id_set: boolean;
    client_secret_set: boolean;
    redirect_uri: string;
    required_scopes: string[];
  } | null>(null);

  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    checkGoogleConfig()
      .then((data) => setConfigState(data))
      .catch((err) => console.error(err));
  }, []);

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setMessage(null);
    try {
      await configureGoogleCredentials(clientId, clientSecret);
      const updated = await checkGoogleConfig();
      setConfigState(updated);
      setMessage({
        type: 'success',
        text: 'Google OAuth credentials saved securely to your local environment.',
      });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleConnectGoogle = async () => {
    setConnecting(true);
    setMessage(null);
    try {
      const redirectUri = `${window.location.origin}/gmail-callback`;
      const res = await getAuthUrl(candidate.id, redirectUri);
      if (res.authorization_url) {
        // Redirect to Google's official authorization page
        window.location.href = res.authorization_url;
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect Gmail and revoke local tokens?'))
      return;
    setDisconnecting(true);
    setMessage(null);
    try {
      await disconnectGmail(candidate.id);
      await onRefreshStatus();
      setMessage({ type: 'success', text: 'Gmail disconnected successfully.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <Mail className="h-6 w-6 text-indigo-400" />
          Google OAuth 2.0 & Gmail Integration
        </h1>
        <p className="text-sm text-slate-400">
          Connect your official Google account to send candidate-approved internship application emails and track replies.
        </p>
      </div>

      {message && (
        <div
          className={`rounded-xl p-4 text-xs font-semibold flex items-center gap-2 border ${
            message.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Live Status Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                gmailStatus?.is_connected
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <Mail className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Gmail API Connection</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                    gmailStatus?.is_connected
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {gmailStatus?.is_connected ? 'CONNECTED & AUTHORIZED' : 'NOT CONNECTED'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {gmailStatus?.is_connected
                  ? `Authorized for: ${gmailStatus.email_address}`
                  : `Currently disconnected. Candidate: ${candidate.email}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {gmailStatus?.is_connected ? (
              <button
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="flex items-center gap-1.5 rounded-xl border border-rose-900/40 bg-rose-950/30 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-900/40 transition-colors cursor-pointer"
              >
                <XCircle className="h-4 w-4" />
                <span>{disconnecting ? 'Revoking...' : 'Disconnect Account'}</span>
              </button>
            ) : (
              <button
                onClick={handleConnectGoogle}
                disabled={connecting || !configState?.configured}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:from-indigo-500 hover:to-indigo-600 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                <Key className="h-4 w-4" />
                <span>{connecting ? 'Redirecting...' : 'Connect with Google'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Minimal Scopes Information */}
        <div className="mt-6 pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-slate-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Minimum Least-Privilege Scopes Used:</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px]">
            <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300 border border-slate-700">
              gmail.send (Send approved emails only)
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300 border border-slate-700">
              gmail.compose (Draft creation)
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300 border border-slate-700">
              gmail.readonly (Inspect recruiter responses)
            </span>
          </div>
        </div>
      </div>

      {/* Google Cloud Configuration Guide & Key Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Step-by-Step Instructions */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-indigo-400" />
            Google Cloud Console Setup Guide
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            To connect Gmail using Google OAuth 2.0 without sharing passwords, configure an OAuth client in your Google Cloud account:
          </p>

          <ol className="space-y-3 text-xs text-slate-300 list-decimal list-inside leading-relaxed">
            <li>
              Open{' '}
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 underline inline-flex items-center gap-1 font-semibold"
              >
                Google Cloud Console Credentials <ExternalLink className="h-3 w-3" />
              </a>
            </li>
            <li>Create a new project or select an existing project (e.g., "YC-AI").</li>
            <li>
              Enable the <strong className="text-white">Gmail API</strong> under "APIs & Services &gt; Library".
            </li>
            <li>
              Configure the <strong className="text-white">OAuth Consent Screen</strong>:
              <ul className="list-disc list-inside pl-4 mt-1 text-slate-400 text-[11px] space-y-0.5">
                <li>User Type: External</li>
                <li>App Name: YC AI</li>
                <li>Add Test User: <code className="text-indigo-300">{candidate.email}</code></li>
              </ul>
            </li>
            <li>
              Go to "Credentials &gt; Create Credentials &gt; OAuth Client ID".
              <ul className="list-disc list-inside pl-4 mt-1 text-slate-400 text-[11px] space-y-0.5">
                <li>Application Type: Web application</li>
                <li>
                  Authorized redirect URIs:{' '}
                  <code className="text-emerald-400 select-all">
                    http://localhost:5173/gmail-callback
                  </code>
                </li>
              </ul>
            </li>
            <li>Copy your Client ID and Client Secret, and paste them in the form on the right.</li>
          </ol>
        </div>

        {/* Credentials Form */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Lock className="h-5 w-5 text-indigo-400" />
            OAuth 2.0 Client Credentials
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Credentials are saved securely in your backend environment variables (`.env`) and never exposed in browser code.
          </p>

          <form onSubmit={handleSaveCredentials} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Google Client ID
              </label>
              <input
                type="text"
                placeholder="xxxx.apps.googleusercontent.com"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none font-mono"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Google Client Secret
              </label>
              <input
                type="password"
                placeholder="Enter OAuth client secret"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none font-mono"
                required
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingConfig}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Key className="h-3.5 w-3.5 text-indigo-400" />
                <span>{savingConfig ? 'Saving...' : 'Save Credentials Locally'}</span>
              </button>
            </div>
          </form>

          {configState?.configured && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>Google Cloud Client credentials are set and ready to connect!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
