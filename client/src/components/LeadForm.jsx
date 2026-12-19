// Public Intake Form Component
import { useState } from 'react';
import { LoaderCircle, UserPlus } from 'lucide-react';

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
      className={`rounded-2xl border border-neutral-200 bg-white text-neutral-900 shadow-xs ${
        compact ? 'p-4 space-y-3' : 'p-6 space-y-4'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-800">
            Add to pipeline
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-neutral-900">
            Capture Client Lead
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            Capture a new inquiry and keep every next step in one place.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="text-neutral-700">Full Name *</span>
          <input
            type="text"
            name="name"
            required
            value={form.name}
            onChange={handleChange}
            placeholder="Jane Mwangi"
            className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15"
          />
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="text-neutral-700">Email Address *</span>
          <input
            type="email"
            name="email"
            required
            value={form.email}
            onChange={handleChange}
            placeholder="jane@example.com"
            className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15"
          />
        </label>
      </div>

      <label className="block space-y-1.5 text-sm">
        <span className="text-neutral-700">Lead Source</span>
        <select
          name="source"
          value={form.source}
          onChange={handleChange}
          className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15"
        >
          {LEAD_SOURCES.map((source) => (
            <option key={source} value={source}>
              {source}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="text-neutral-700">Inquiry / Project Notes</span>
        <textarea
          name="message"
          rows={compact ? 2 : 4}
          value={form.message}
          onChange={handleChange}
          placeholder="Scope, timeline, budget, or referral context..."
          className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? (
          <>
            <LoaderCircle size={16} className="animate-spin" />
            Saving lead...
          </>
        ) : (
          <>
            <UserPlus size={16} />
            Add lead
          </>
        )}
      </button>
    </form>
  );
}