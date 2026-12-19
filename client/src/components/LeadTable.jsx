import { useMemo, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  CircleHelp,
  Mail,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';

const STATUS_OPTIONS = ['new', 'contacted', 'converted'];
const FILTER_OPTIONS = ['all', ...STATUS_OPTIONS];

const STATUS_STYLES = {
  new: 'border-amber-200 bg-amber-50 text-amber-800',
  contacted: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  converted: 'border-neutral-300 bg-neutral-100 text-neutral-800',
};

function getFollowUp(notes = []) {
  const date = notes
    .map((note) => note?.followUpDate)
    .filter(Boolean)
    .map((value) => new Date(value))
    .filter((value) => !Number.isNaN(value.getTime()))
    .sort((a, b) => a - b)[0];

  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const followUpDay = new Date(date);
  followUpDay.setHours(0, 0, 0, 0);
  return {
    date,
    overdue: followUpDay < today,
    label: date.toLocaleDateString('en-KE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
  };
}

function LeadStatus({ lead, id, updating, onStatusChange }) {
  return (
    <select
      value={lead.status || 'new'}
      disabled={updating}
      onClick={(event) => event.stopPropagation()}
      onChange={async (event) => {
        event.stopPropagation();
        await onStatusChange?.(id, event.target.value);
      }}
      aria-label={`Status for ${lead.name}`}
      className={`rounded-full border px-2.5 py-1 text-xs font-medium capitalize transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/20 disabled:opacity-60 ${
        STATUS_STYLES[lead.status] || STATUS_STYLES.new
      }`}
    >
      {STATUS_OPTIONS.map((status) => (
        <option key={status} value={status} className="bg-white text-neutral-900">
          {status}
        </option>
      ))}
    </select>
  );
}

function FollowUp({ followUp }) {
  if (!followUp) return <span className="text-neutral-600">No follow-up</span>;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs ${
        followUp.overdue ? 'text-rose-700' : 'text-amber-800'
      }`}
    >
      <CalendarClock size={14} aria-hidden="true" />
      {followUp.label}
      <span className="sr-only">{followUp.overdue ? '(overdue)' : '(upcoming)'}</span>
    </span>
  );
}

function EmptyState({ hasFilters, onAddLead, onClearFilters }) {
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center sm:py-16">
      <div className="flex size-12 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 text-neutral-500">
        {hasFilters ? <Search size={20} /> : <CircleHelp size={20} />}
      </div>
      <h3 className="mt-4 text-base font-semibold text-neutral-900">
        {hasFilters ? 'No leads match your filters' : 'Your pipeline is ready'}
      </h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-neutral-600">
        {hasFilters
          ? 'Try another search or clear the filters to see all your leads.'
          : 'Add your first client lead to start tracking conversations and follow-ups.'}
      </p>
      {hasFilters ? (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100"
        >
          Clear filters
        </button>
      ) : (
        <button
          type="button"
          onClick={onAddLead}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
        >
          <Plus size={16} />
          Add your first lead
        </button>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3 p-4 sm:p-5" aria-label="Loading leads" role="status">
      <span className="sr-only">Loading leads...</span>
      {[0, 1, 2, 3].map((row) => (
        <div
          key={row}
          className="flex animate-pulse items-center gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4"
        >
          <div className="size-10 shrink-0 rounded-full bg-neutral-200" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-neutral-200" />
            <div className="h-2.5 w-1/2 rounded bg-neutral-200/70" />
          </div>
          <div className="hidden h-6 w-20 rounded-full bg-neutral-200 sm:block" />
          <div className="hidden h-3 w-24 rounded bg-neutral-200/70 md:block" />
        </div>
      ))}
    </div>
  );
}

export default function LeadTable({
  leads = [],
  loading = false,
  selectedLeadId = null,
  onSelectLead,
  onStatusChange,
  onDeleteLead,
  onAddLead,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    const results = leads.filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      if (!query) return true;
      return [lead.name, lead.email, lead.source, lead.message]
        .some((value) => (value || '').toLowerCase().includes(query));
    });

    return results.sort((a, b) => {
      if (sortOrder === 'follow-up') {
        const aDate = getFollowUp(a.notes)?.date?.getTime() ?? Infinity;
        const bDate = getFollowUp(b.notes)?.date?.getTime() ?? Infinity;
        return aDate - bDate;
      }
      const aDate = new Date(a.createdAt || 0).getTime();
      const bDate = new Date(b.createdAt || 0).getTime();
      return sortOrder === 'oldest' ? aDate - bDate : bDate - aDate;
    });
  }, [leads, search, statusFilter, sortOrder]);

  async function handleStatusChange(id, status) {
    if (typeof onStatusChange !== 'function') return;
    setUpdatingId(id);
    try {
      await onStatusChange(id, status);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(event, lead) {
    event.stopPropagation();
    const id = lead._id || lead.id;
    if (typeof onDeleteLead !== 'function') return;
    if (!window.confirm(`Delete ${lead.name || 'this lead'}? This action cannot be undone.`)) {
      return;
    }

    setDeletingId(id);
    try {
      await onDeleteLead(id);
    } finally {
      setDeletingId(null);
    }
  }

  function clearFilters() {
    setSearch('');
    setStatusFilter('all');
  }

  const hasFilters = Boolean(search.trim()) || statusFilter !== 'all';

  return (
    <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs">
      <div className="flex flex-col gap-4 border-b border-neutral-200 p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-neutral-900">
              Client leads
              <span className="ml-2 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 align-middle text-xs font-medium text-neutral-600">
                {filteredLeads.length}
              </span>
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Select a lead to view its inquiry and activity.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <label className="relative block w-full xl:max-w-sm">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search leads..."
              aria-label="Search leads"
              className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 pl-9 pr-9 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-500 transition hover:text-neutral-900"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between xl:justify-end">
            <div className="flex w-full gap-1 overflow-x-auto rounded-xl border border-neutral-200 bg-neutral-100 p-1 sm:w-auto">
              {FILTER_OPTIONS.map((status) => (
                <button
                  type="button"
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={statusFilter === status}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                    statusFilter === status
                      ? 'bg-white text-neutral-900 shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {status === 'all' ? 'All' : status}
                </button>
              ))}
            </div>
            <label className="relative block w-full sm:w-auto">
              <span className="sr-only">Sort leads</span>
              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className="w-full appearance-none rounded-xl border border-neutral-200 bg-white py-2.5 pl-3 pr-9 text-xs text-neutral-700 outline-none transition focus:border-amber-600 sm:w-auto"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="follow-up">Next follow-up</option>
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500"
              />
            </label>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : filteredLeads.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          onAddLead={onAddLead}
          onClearFilters={clearFilters}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-[10px] uppercase tracking-[0.14em] text-neutral-500">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Lead</th>
                  <th className="px-4 py-3.5 font-medium">Source</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 font-medium">Activity</th>
                  <th className="px-4 py-3.5 font-medium">Next follow-up</th>
                  <th className="px-5 py-3.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredLeads.map((lead, index) => {
                  const id = lead._id || lead.id;
                  const noteCount = Array.isArray(lead.notes) ? lead.notes.length : 0;
                  const selected = selectedLeadId === id;
                  return (
                    <tr
                      key={id}
                      onClick={() => onSelectLead?.(lead)}
                      className={`cursor-pointer transition-colors ${
                        selected
                          ? 'bg-amber-50'
                          : index % 2
                            ? 'bg-neutral-50/60 hover:bg-neutral-100/70'
                            : 'hover:bg-neutral-50'
                      }`}
                    >
                      <td className="px-5 py-4">
                        <div className="font-medium text-neutral-900">{lead.name}</div>
                        <div className="mt-0.5 text-xs text-neutral-500">{lead.email}</div>
                      </td>
                      <td className="px-4 py-4 text-neutral-600">{lead.source || 'Website'}</td>
                      <td className="px-4 py-4">
                        <LeadStatus
                          lead={lead}
                          id={id}
                          updating={updatingId === id}
                          onStatusChange={handleStatusChange}
                        />
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs text-neutral-600">
                          {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <FollowUp followUp={getFollowUp(lead.notes)} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          disabled={deletingId === id}
                          onClick={(event) => handleDelete(event, lead)}
                          aria-label={`Delete ${lead.name}`}
                          className="rounded-lg p-2 text-neutral-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-neutral-100 md:hidden">
            {filteredLeads.map((lead) => {
              const id = lead._id || lead.id;
              const noteCount = Array.isArray(lead.notes) ? lead.notes.length : 0;
              return (
                <article
                  key={id}
                  onClick={() => onSelectLead?.(lead)}
                  className={`cursor-pointer p-4 transition ${
                    selectedLeadId === id ? 'bg-amber-50' : 'hover:bg-neutral-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-100 text-neutral-500">
                      <UserRound size={17} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-medium text-neutral-900">{lead.name}</h3>
                          <a
                            href={`mailto:${lead.email}`}
                            onClick={(event) => event.stopPropagation()}
                            className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-xs text-neutral-500 hover:text-amber-800"
                          >
                            <Mail size={12} />
                            {lead.email}
                          </a>
                        </div>
                        <button
                          type="button"
                          disabled={deletingId === id}
                          onClick={(event) => handleDelete(event, lead)}
                          aria-label={`Delete ${lead.name}`}
                          className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <LeadStatus
                          lead={lead}
                          id={id}
                          updating={updatingId === id}
                          onStatusChange={handleStatusChange}
                        />
                        <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] text-neutral-600">
                          {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-neutral-500">{lead.source || 'Website'}</span>
                        <FollowUp followUp={getFollowUp(lead.notes)} />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
