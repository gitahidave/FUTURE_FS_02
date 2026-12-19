import { useMemo,useState } from 'react';

const STATUS_OPTIONS = ['new', 'contacted', 'converted'];

const STATUS_STYLES = {
    new: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
    contacted: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200',
    converted: 'border-neutral-400/40 bg-neutral-700/40 text-neutral-200',
};

function formatDate(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

function getNextFollowUp(notes = []) {
  const upcoming = notes
    .map((n) => n?.followUpDate)
    .filter(Boolean)
    .map((d) => new Date(d))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => a - b);

  return upcoming.length ? formatDate(upcoming[0]) : '—';
}

export default function LeadTable({
  leads = [],
  loading = false,
  selectedLeadId = null,
  onSelectLead,
  onStatusChange,
  onDeleteLead,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;

      return (
        (lead.name || '').toLowerCase().includes(q) ||
        (lead.email || '').toLowerCase().includes(q) ||
        (lead.source || '').toLowerCase().includes(q) ||
        (lead.message || '').toLowerCase().includes(q)
      );
    });
  }, [leads, search, statusFilter]);

  async function handleStatusSelect(e, leadId) {
    e.stopPropagation();
    const nextStatus = e.target.value;
    if (typeof onStatusChange !== 'function') return;

    setUpdatingId(leadId);
    try {
      await onStatusChange(leadId, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(e, leadId) {
    e.stopPropagation();
    if (typeof onDeleteLead !== 'function') return;

    setDeletingId(leadId);
    try {
      await onDeleteLead(leadId);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rounded-2xl border border-neutral-800 bg-neutral-950 text-neutral-100">
      <div className="flex flex-col gap-3 border-b border-neutral-800 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-amber-200">
            Client Leads ({filteredLeads.length})
          </h2>
          <p className="text-xs text-neutral-400">
            Click a row to open notes, follow-up dates, and full inquiry details.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, source..."
            className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none sm:w-60"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter leads by status"
            className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
          >
            <option value="all">All statuses</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-neutral-400">Loading leads...</div>
      ) : filteredLeads.length === 0 ? (
        <div className="p-8 text-center text-sm text-neutral-400">
          No matching leads found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-800 bg-neutral-900/60 text-xs uppercase tracking-wider text-neutral-400">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3">Next Follow-Up</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80">
              {filteredLeads.map((lead) => {
                const id = lead._id || lead.id;
                const isSelected = selectedLeadId === id;
                const noteCount = Array.isArray(lead.notes) ? lead.notes.length : 0;

                return (
                  <tr
                    key={id}
                    onClick={() => onSelectLead && onSelectLead(lead)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-amber-400/10' : 'hover:bg-neutral-900/70'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-neutral-100">{lead.name}</div>
                      <div className="text-xs text-neutral-400">{lead.email}</div>
                    </td>

                    <td className="px-4 py-3 text-neutral-300">
                      {lead.source || 'Website'}
                    </td>

                    <td className="px-4 py-3">
                      <select
                        value={lead.status || 'new'}
                        disabled={updatingId === id}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleStatusSelect(e, id)}
                        aria-label={`Status for ${lead.name}`}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium capitalize focus:outline-none disabled:opacity-60 ${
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
                    </td>

                    <td className="px-4 py-3 text-neutral-300">
                      {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                    </td>

                    <td className="px-4 py-3 text-neutral-300">
                      {getNextFollowUp(lead.notes)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={deletingId === id}
                        onClick={(e) => handleDelete(e, id)}
                        className="rounded-lg border border-red-900/70 bg-red-950/40 px-2.5 py-1 text-xs font-medium text-red-300 transition hover:bg-red-900/60 disabled:opacity-60"
                      >
                        {deletingId === id ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}