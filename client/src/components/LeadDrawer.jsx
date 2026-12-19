import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Clipboard,
  Mail,
  X,
} from 'lucide-react';

const STATUS_OPTIONS = ['new', 'contacted', 'converted'];

const STATUS_STYLES = {
  new: 'border-amber-200 bg-amber-50 text-amber-800',
  contacted: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  converted: 'border-neutral-300 bg-neutral-100 text-neutral-800',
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
  const [copied, setCopied] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => setVisible(true));
    return () => window.cancelAnimationFrame(frameId);
  }, []);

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
    if (!window.confirm(`Delete ${lead.name || 'this lead'}? This action cannot be undone.`)) {
      return;
    }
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

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(lead.email || '');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (copyError) {
      setError(copyError.message || 'Could not copy email address.');
    }
  }

  return (
    <div className={`fixed inset-0 z-50 flex justify-end transition-colors duration-300 ${visible ? 'bg-neutral-900/30 backdrop-blur-xs' : 'bg-transparent'}`}
      onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="lead-drawer-title">
      <aside
        className={`flex h-full w-full max-w-lg flex-col border-l border-neutral-200 bg-white text-neutral-900 shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-neutral-200 p-5 sm:p-6">
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
              Lead details
            </p>
            <h2
              id="lead-drawer-title"
              className="truncate text-xl font-semibold tracking-tight text-neutral-900"
            >
              {lead.name}
            </h2>
            <p className="mt-1 truncate text-sm text-neutral-600">{lead.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lead details"
            className="rounded-lg border border-neutral-200 p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-800"
            >
              <Mail size={14} />
              Email lead
              <ArrowUpRight size={13} />
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900"
            >
              {copied ? <Check size={14} className="text-emerald-700" /> : <Clipboard size={14} />}
              {copied ? 'Copied' : 'Copy email'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm">
            <div>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-neutral-500">
                Source
              </span>
              <span className="mt-1 block font-medium text-neutral-900">
                {lead.source || 'Website'}
              </span>
            </div>

            <div>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-neutral-500">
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
                    className="bg-white text-neutral-900"
                  >
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 flex items-center gap-1.5 border-t border-neutral-200 pt-2.5 text-xs text-neutral-500">
              <CalendarDays size={13} />
              Captured {formatDateTime(lead.createdAt)}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-600">
              Initial inquiry
            </h3>
            <p className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm leading-relaxed whitespace-pre-wrap text-neutral-700">
              {lead.message || 'No inquiry message provided.'}
            </p>
          </div>

          <form onSubmit={handleNoteSubmit} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-700">
              Log an activity
            </h3>
            <textarea
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Log a call summary, email sent, or next step..."
              className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15"
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="flex-1 space-y-1 text-xs text-neutral-400">
                <span>Follow-up date</span>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15"
                />
              </label>
              <button
                type="submit"
                disabled={savingNote}
                className="rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:opacity-60"
              >
                {savingNote ? 'Saving...' : 'Save Note'}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">
              Activity timeline <span className="text-neutral-500">({notes.length})</span>
            </h3>
            {notes.length === 0 ? (
              <p className="text-sm text-neutral-500">No notes yet.</p>
            ) : (
              <ul className="relative space-y-0 pl-5 before:absolute before:bottom-4 before:left-5px before:top-2 before:w-px before:bg-neutral-200">
                {notes.map((note, idx) => {
                  const followUp = formatDate(note.followUpDate);
                  return (
                    <li
                      key={note._id || idx}
                      className="relative pb-3 last:pb-0"
                    >
                      <span className="absolute -left-5 top-1 size-11px rounded-full border-2 border-amber-600/70 bg-white" />
                      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 text-sm shadow-xs">
                        <p className="whitespace-pre-wrap text-neutral-800">{note.text}</p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
                          <span>{formatDateTime(note.createdAt)}</span>
                          {followUp && (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-800">
                              Follow-up: {followUp}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-200 p-4 sm:px-6">
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete Lead'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}