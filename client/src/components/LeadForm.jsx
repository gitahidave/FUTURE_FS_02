// Public Intake Form Component
import { useState } from 'react';

const LEAD_SOURCES = [
  'Portfolio Form',
  'Website',
  'LinkedIn',
  'Referral',
  'Other',
];

const INITIAL_FORM = {
  name: '',
  email: '',
  source: 'Portfolio Form',
  message: '',
};

export default function LeadForm({
  apiBaseUrl = import.meta.env.VITE_API_URL || '',
  defaultSource = 'Portfolio Form',
  onCreated,
  compact = false,
}) {
  const [form, setForm] = useState({ ...INITIAL_FORM, source: defaultSource });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (success) setSuccess('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      source: form.source,
      message: form.message.trim(),
    };

    if (!payload.name || !payload.email) {
      setError('Name and email are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${apiBaseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Failed to submit lead (${res.status})`);
      }

      setSuccess('Lead captured and saved to the CRM.');
      setForm({ ...INITIAL_FORM, source: defaultSource });
      if (typeof onCreated === 'function') {
        onCreated(data.lead || data);
      }
    } catch (err) {
      setError(err.message || 'Network error while submitting lead.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl border border-neutral-800 bg-neutral-950 text-neutral-100 ${
        compact ? 'p-4 space-y-3' : 'p-6 space-y-4'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-amber-200">
            Capture Client Lead
          </h2>
          <p className="text-xs text-neutral-400">
            Submits directly to <code className="text-neutral-300">POST /api/leads</code> with status{' '}
            <span className="text-amber-300">new</span>.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="text-neutral-300">Full Name *</span>
          <input
            type="text"
            name="name"
            required
            value={form.name}
            onChange={handleChange}
            placeholder="Jane Mwangi"
            className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="text-neutral-300">Email Address *</span>
          <input
            type="email"
            name="email"
            required
            value={form.email}
            onChange={handleChange}
            placeholder="jane@example.com"
            className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
          />
        </label>
      </div>

      <label className="block space-y-1.5 text-sm">
        <span className="text-neutral-300">Lead Source</span>
        <select
          name="source"
          value={form.source}
          onChange={handleChange}
          className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-neutral-100 focus:border-amber-400 focus:outline-none"
        >
          {LEAD_SOURCES.map((source) => (
            <option key={source} value={source}>
              {source}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="text-neutral-300">Inquiry / Project Notes</span>
        <textarea
          name="message"
          rows={compact ? 2 : 4}
          value={form.message}
          onChange={handleChange}
          placeholder="Scope, timeline, budget, or referral context..."
          className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-lg border border-red-900/70 bg-red-950/60 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="rounded-lg border border-emerald-900/70 bg-emerald-950/60 px-3 py-2 text-sm text-emerald-300">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center rounded-lg bg-amber-300 px-4 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? 'Saving Lead...' : 'Add Lead'}
      </button>
    </form>
  );
}