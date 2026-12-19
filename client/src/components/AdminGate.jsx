import { useState } from 'react';
import { LoaderCircle, LockKeyhole } from 'lucide-react';

export default function AdminGate({
  apiBaseUrl = import.meta.env.VITE_API_URL || '',
  onAuthenticated,
  initialError = '',
}) {
  const [secret, setSecret] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(initialError);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = secret.trim();
    if (!trimmed) {
      setError('Enter the admin secret configured on the server.');
      return;
    }

    setError('');
    setVerifying(true);

    try {
      const res = await fetch(`${apiBaseUrl}/api/leads?limit=1`, {
        method: 'GET',
        headers: {
          'x-admin-secret': trimmed,
        },
      });

      if (res.status === 401 || res.status === 403) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Invalid admin secret.');
      }

      if (!res.ok) {
        throw new Error(`Unable to verify access (${res.status}).`);
      }

      setSecret('');
      if (typeof onAuthenticated === 'function') {
        onAuthenticated(trimmed);
      }
    } catch (err) {
      setError(err.message || 'NetworkError when attempting to fetch resource.');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="flex min-h-[65vh] items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-6 rounded-2xl border border-neutral-200 bg-white p-6 text-neutral-900 shadow-sm sm:p-8"
      >
        <div className="flex size-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-800">
          <LockKeyhole size={19} />
        </div>
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-800">
            Secure workspace
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
            Welcome back
          </h1>
          <p className="text-sm leading-6 text-neutral-600">
            Enter the admin secret configured on the server to open the CRM.
          </p>
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-medium text-neutral-700">
            Admin Secret
          </span>
          <input
            type="password"
            name="adminSecret"
            autoComplete="current-password"
            required
            value={secret}
            onChange={(e) => {
              setSecret(e.target.value);
              if (error) setError('');
            }}
            placeholder="••••••••"
            className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15"
          />
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={verifying}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {verifying && <LoaderCircle size={16} className="animate-spin" />}
          {verifying ? 'Verifying access...' : 'Sign in to CRM'}
        </button>
      </form>
    </div>
  );
}