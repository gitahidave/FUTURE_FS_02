import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CircleDot,
  RefreshCw,
  Sparkles,
  Users,
  UserRoundCheck,
  X,
} from 'lucide-react';
import AdminGate from './components/AdminGate';
import LeadDrawer from './components/LeadDrawer';
import LeadForm from './components/LeadForm';
import LeadTable from './components/LeadTable';
import {
  addLeadNote,
  API_BASE_URL,
  clearSavedAdminSecret,
  deleteLead,
  fetchLeads,
  getSavedAdminSecret,
  setSavedAdminSecret,
  updateLeadStatus,
} from './services/api';

function getLeadId(lead) {
  return lead?._id || lead?.id;
}

export default function App() {
  const [adminSecret, setAdminSecret] = useState(() => getSavedAdminSecret());
  const [authError, setAuthError] = useState('');
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [showCaptureForm, setShowCaptureForm] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return undefined;
    const timeoutId = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  const handleAuthFailure = useCallback((message = 'Session expired. Please sign in again.') => {
    clearSavedAdminSecret();
    setAdminSecret('');
    setLeads([]);
    setSelectedLeadId(null);
    setAuthError(message);
  }, []);

  const loadLeads = useCallback(
    async (secretOverride) => {
      const activeSecret = secretOverride ?? adminSecret;
      if (!activeSecret) return;

      setLoading(true);
      setBannerError('');
      try {
        const data = await fetchLeads({ adminSecret: activeSecret });
        setLeads(data);
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          handleAuthFailure(err.message || 'Invalid admin secret.');
        } else {
          setBannerError(err.message || 'Failed to load leads from the server.');
        }
      } finally {
        setLoading(false);
      }
    },
    [adminSecret, handleAuthFailure]
  );

  useEffect(() => {
    if (!adminSecret) return;

    const timeoutId = window.setTimeout(() => {
      void loadLeads(adminSecret);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [adminSecret, loadLeads]);

  const selectedLead = useMemo(
    () => leads.find((lead) => getLeadId(lead) === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  const stats = useMemo(() => {
    const counts = { total: leads.length, new: 0, contacted: 0, converted: 0 };
    for (const lead of leads) {
      if (lead.status === 'contacted') counts.contacted += 1;
      else if (lead.status === 'converted') counts.converted += 1;
      else counts.new += 1;
    }
    return counts;
  }, [leads]);

  function handleAuthenticated(secret) {
    setSavedAdminSecret(secret);
    setAuthError('');
    setBannerError('');
    setAdminSecret(secret);
  }

  function handleSignOut() {
    clearSavedAdminSecret();
    setAdminSecret('');
    setLeads([]);
    setSelectedLeadId(null);
    setAuthError('');
  }

  function handleLeadCreated(newLead) {
    if (!newLead) return;
    setLeads((prev) => {
      const id = getLeadId(newLead);
      const exists = prev.some((item) => getLeadId(item) === id);
      return exists ? prev : [newLead, ...prev];
    });
    setToast('Lead added to your pipeline.');
    setShowCaptureForm(false);
  }

  async function handleStatusChange(leadId, nextStatus) {
    setBannerError('');
    try {
      const updated = await updateLeadStatus(leadId, nextStatus, adminSecret);
      setLeads((prev) =>
        prev.map((lead) => (getLeadId(lead) === leadId ? updated : lead))
      );
      setToast('Lead status updated.');
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleAuthFailure(err.message || 'Session expired.');
      } else {
        setBannerError(err.message || 'Could not update lead status.');
      }
      throw err;
    }
  }

  async function handleAddNote(leadId, notePayload) {
    setBannerError('');
    try {
      const updated = await addLeadNote(leadId, notePayload, adminSecret);
      setLeads((prev) =>
        prev.map((lead) => (getLeadId(lead) === leadId ? updated : lead))
      );
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleAuthFailure(err.message || 'Session expired.');
      } else {
        setBannerError(err.message || 'Could not save note.');
      }
      throw err;
    }
  }

  async function handleDeleteLead(leadId) {
    setBannerError('');
    try {
      await deleteLead(leadId, adminSecret);
      setLeads((prev) => prev.filter((lead) => getLeadId(lead) !== leadId));
      setToast('Lead deleted.');
      if (selectedLeadId === leadId) {
        setSelectedLeadId(null);
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleAuthFailure(err.message || 'Session expired.');
      } else {
        setBannerError(err.message || 'Could not delete lead.');
      }
      throw err;
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-stone-50 text-neutral-900">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 sm:text-xs">
              FUATILIA · Mini CRM
            </p>
            <h1 className="mt-1 text-lg font-semibold tracking-tight text-neutral-900 sm:text-xl">
              Client Lead Management System
            </h1>
          </div>

          {adminSecret && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCaptureForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              >
                {showCaptureForm ? <X size={16} /> : <span aria-hidden="true">+</span>}
                <span>{showCaptureForm ? 'Close' : 'NEW LEAD'}</span>
              </button>
              <button
                type="button"
                onClick={() => loadLeads()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 disabled:opacity-60"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                <span className="hidden sm:inline">{loading ? 'Syncing...' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-xl px-2.5 py-2.5 text-sm text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 sm:px-3"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {!adminSecret ? (
          <AdminGate
            apiBaseUrl={API_BASE_URL}
            onAuthenticated={handleAuthenticated}
            initialError={authError}
          />
        ) : (
          <>
            <section className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-neutral-500">
                  Overview
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
                  Your pipeline
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  A clear view of every conversation and next step.
                </p>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-neutral-500">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                {loading ? 'Syncing your leads' : 'Pipeline up to date'}
              </p>
            </section>

            {bannerError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <span>{bannerError}</span>
                <button
                  type="button"
                  onClick={() => setBannerError('')}
                  className="text-xs text-red-700 underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: 'Total Leads',
                  value: stats.total,
                  hint: 'Across all statuses',
                  icon: Users,
                  tone: 'border-l-neutral-400',
                  chip: 'bg-neutral-100 text-neutral-600',
                },
                {
                  label: 'New',
                  value: stats.new,
                  hint: 'Ready for first contact',
                  icon: Sparkles,
                  tone: 'border-l-amber-400',
                  chip: 'bg-amber-50 text-amber-800',
                },
                {
                  label: 'Contacted',
                  value: stats.contacted,
                  hint: 'In active conversation',
                  icon: CircleDot,
                  tone: 'border-l-emerald-400',
                  chip: 'bg-emerald-50 text-emerald-800',
                },
                {
                  label: 'Converted',
                  value: stats.converted,
                  hint: `${stats.total ? Math.round((stats.converted / stats.total) * 100) : 0}% conversion rate`,
                  icon: UserRoundCheck,
                  tone: 'border-l-neutral-500',
                  chip: 'bg-neutral-100 text-neutral-700',
                },
              ].map(({ label, value, hint, icon: Icon, tone, chip }) => (
                <div
                  key={label}
                  className={`rounded-2xl border border-neutral-200 border-l-2 bg-white p-4 shadow-xs transition hover:shadow-sm sm:p-5 ${tone}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-neutral-600 sm:text-sm">{label}</p>
                    <span className={`flex size-8 items-center justify-center rounded-lg ${chip}`}>
                      <Icon size={16} aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight text-neutral-900 sm:text-3xl">
                    {value}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-500 sm:text-xs">{hint}</p>
                </div>
              ))}
            </section>

            {showCaptureForm && (
              <div>
                <LeadForm
                  apiBaseUrl={API_BASE_URL}
                  defaultSource="Referral"
                  onCreated={handleLeadCreated}
                />
              </div>
            )}

            <LeadTable
              leads={leads}
              loading={loading}
              selectedLeadId={selectedLeadId}
              onSelectLead={(lead) => setSelectedLeadId(getLeadId(lead))}
              onStatusChange={handleStatusChange}
              onDeleteLead={handleDeleteLead}
              onAddLead={() => setShowCaptureForm(true)}
            />
          </>
        )}
      </main>

      {/* Slide-over Detail Drawer */}
      <LeadDrawer
        lead={selectedLead}
        onClose={() => setSelectedLeadId(null)}
        onStatusChange={handleStatusChange}
        onAddNote={handleAddNote}
        onDeleteLead={handleDeleteLead}
      />
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-60 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-800 shadow-lg"
        >
          <Check size={16} className="text-amber-700" />
          {toast}
          <button
            type="button"
            onClick={() => setToast('')}
            aria-label="Dismiss notification"
            className="ml-2 rounded-md p-1 text-neutral-500 transition hover:text-neutral-900"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}