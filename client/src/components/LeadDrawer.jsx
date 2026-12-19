import { useEffect, useState } from 'react';

const STATUS_OPTIONS = ['new', 'contacted', 'converted'];

const STATUS_STYLES = {
  new: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
  contacted: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200',
  converted: 'border-neutral-500/50 bg-neutral-700/40 text-neutral-100',
};

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-KE', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-KE', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function LeadDrawer(props) {
  if (!props.lead) return null;

  const leadId = props.lead._id || props.lead.id;
  return <LeadDrawerView key={leadId} {...props} />;
}

function LeadDrawerView({
  lead,
  onClose,
  onStatusChange,
  onAddNote,
  onDeleteLead,
}) {
  const [noteText, setNoteText] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!lead) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && typeof onClose === 'function') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lead, onClose]);

  if (!lead) return null;

  const leadId = lead._id || lead.id;
  const notes = Array.isArray(lead.notes)
    ? [...lead.notes].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      )
    : [];

  async function handleStatusChange(e) {
    const nextStatus = e.target.value;
    if (typeof onStatusChange !== 'function') return;
    setError('');
    setUpdatingStatus(true);
    try {
      await onStatusChange(leadId, nextStatus);
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleNoteSubmit(e) {
    e.preventDefault();
    const text = noteText.trim();
    if (!text) {
      setError('Note text cannot be empty.');
      return;
    }
    if (typeof onAddNote !== 'function') return;

    setError('');
    setSavingNote(true);
    try {
      await onAddNote(leadId, {
        text,
        followUpDate: followUpDate || null,
      });
      setNoteText('');
      setFollowUpDate('');
    } catch (err) {
      setError(err.message || 'Failed to save note.');
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDelete() {
    if (typeof onDeleteLead !== 'function') return;
    setError('');
    setDeleting(true);
    try {
      await onDeleteLead(leadId);
      if (typeof onClose === 'function') onClose();
    } catch (err) {
      setError(err.message || 'Failed to delete lead.');
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-drawer-title"
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-neutral-800 bg-neutral-950 text-neutral-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-800 p-5">
          <div className="min-w-0">
            <h2
              id="lead-drawer-title"
              className="truncate text-xl font-semibold tracking-tight text-amber-200"
            >
              {lead.name}
            </h2>
            <a
              href={`mailto:${lead.email}`}
              className="text-sm text-neutral-400 hover:text-amber-300"
            >
              {lead.email}
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lead details"
            className="rounded-lg border border-neutral-800 px-2.5 py-1 text-sm text-neutral-300 transition hover:bg-neutral-900 hover:text-neutral-100"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-900/70 bg-red-950/60 px-3 py-2 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          {/* Meta & Status */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 text-sm">
            <div>
              <span className="block text-xs uppercase tracking-wider text-neutral-500">
                Source
              </span>
              <span className="mt-1 block font-medium text-neutral-200">
                {lead.source || 'Website'}
              </span>
            </div>

            <div>
              <span className="block text-xs uppercase tracking-wider text-neutral-500">
                Status
              </span>
              <select
                value={lead.status || 'new'}
                disabled={updatingStatus}
                onChange={handleStatusChange}
                className={`mt-1 w-full rounded-full border px-2.5 py-1 text-xs font-medium capitalize focus:outline-none disabled:opacity-60 ${
                  STATUS_STYLES[lead.status] || STATUS_STYLES.new
                }`}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option
                    key={status}
                    value={status}
                    className="bg-neutral-900 text-neutral-100"
                  >
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 border-t border-neutral-800 pt-2.5 text-xs text-neutral-400">
              Captured {formatDateTime(lead.createdAt)}
            </div>
          </div>

          {/* Initial Inquiry */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Inquiry Message
            </h3>
            <p className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5 text-sm leading-relaxed text-neutral-200 whitespace-pre-wrap">
              {lead.message || 'No inquiry message provided.'}
            </p>
          </div>

          {/* Add Note Form */}
          <form onSubmit={handleNoteSubmit} className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Add Note / Follow-Up
            </h3>
            <textarea
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Log a call summary, email sent, or next step..."
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="flex-1 space-y-1 text-xs text-neutral-400">
                <span>Follow-up Date (optional)</span>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={savingNote}
                className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-amber-200 disabled:opacity-60"
              >
                {savingNote ? 'Saving...' : 'Save Note'}
              </button>
            </div>
          </form>

          {/* Notes Timeline */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Activity & Notes ({notes.length})
            </h3>
            {notes.length === 0 ? (
              <p className="text-sm text-neutral-500">No notes yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {notes.map((note, idx) => {
                  const followUp = formatDate(note.followUpDate);
                  return (
                    <li
                      key={note._id || idx}
                      className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-3 text-sm"
                    >
                      <p className="whitespace-pre-wrap text-neutral-200">
                        {note.text}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
                        <span>{formatDateTime(note.createdAt)}</span>
                        {followUp && (
                          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-amber-200">
                            Follow-up: {followUp}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-neutral-800 p-4">
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="rounded-lg border border-red-900/70 bg-red-950/40 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-900/60 disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete Lead'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-200 transition hover:bg-neutral-900"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}