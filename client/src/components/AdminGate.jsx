import { useState } from 'react';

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
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-2xl border border-neutral-800 bg-neutral-950 p-7 text-neutral-100 shadow-2xl"
      >
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-amber-200">
            ADMIN ACCESS
          </h1>
          <p className="text-sm text-neutral-400">
            Enter the admin secret configured on the server to open the CRM.
          </p>
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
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
            className="w-full rounded-lg border border-amber-200/90 bg-amber-100 px-3.5 py-2.5 text-neutral-950 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
          />
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-900/70 bg-red-950/60 px-3 py-2 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={verifying}
          className="w-full rounded-lg bg-amber-300 px-4 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {verifying ? 'Verifying...' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}