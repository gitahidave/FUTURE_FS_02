import { useCallback, useEffect, useMemo, useState } from 'react';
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
  }

  async function handleStatusChange(leadId, nextStatus) {
    setBannerError('');
    try {
      const updated = await updateLeadStatus(leadId, nextStatus, adminSecret);
      setLeads((prev) =>
        prev.map((lead) => (getLeadId(lead) === leadId ? updated : lead))
      );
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
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-neutral-800/90 bg-neutral-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              FUTURE_FS_02 · Mini CRM
            </p>
            <h1 className="text-xl font-bold tracking-tight text-neutral-100">
              Client Lead Management
            </h1>
          </div>

          {adminSecret && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowCaptureForm((prev) => !prev)}
                className="rounded-lg bg-amber-300 px-3.5 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-amber-200"
              >
                {showCaptureForm ? 'Hide Lead Form' : '+ New Lead'}
              </button>
              <button
                type="button"
                onClick={() => loadLeads()}
                disabled={loading}
                className="rounded-lg border border-neutral-700 px-3.5 py-2 text-sm font-medium text-neutral-200 transition hover:bg-neutral-900 disabled:opacity-60"
              >
                {loading ? 'Syncing...' : 'Refresh'}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-neutral-800 px-3 py-2 text-sm text-neutral-400 transition hover:border-neutral-700 hover:text-neutral-200"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {!adminSecret ? (
          <AdminGate
            apiBaseUrl={API_BASE_URL}
            onAuthenticated={handleAuthenticated}
            initialError={authError}
          />
        ) : (
          <>
            {bannerError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-4 rounded-xl border border-red-900/70 bg-red-950/60 px-4 py-3 text-sm text-red-300"
              >
                <span>{bannerError}</span>
                <button
                  type="button"
                  onClick={() => setBannerError('')}
                  className="text-xs text-red-200 underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Pipeline Stats */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-4">
                <p className="text-xs uppercase tracking-wider text-neutral-400">
                  Total Leads
                </p>
                <p className="mt-1 text-2xl font-bold text-neutral-100">
                  {stats.total}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4">
                <p className="text-xs uppercase tracking-wider text-amber-200/80">
                  New
                </p>
                <p className="mt-1 text-2xl font-bold text-amber-200">
                  {stats.new}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-4">
                <p className="text-xs uppercase tracking-wider text-emerald-200/80">
                  Contacted
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-200">
                  {stats.contacted}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-700 bg-neutral-900/70 p-4">
                <p className="text-xs uppercase tracking-wider text-neutral-400">
                  Converted
                </p>
                <p className="mt-1 text-2xl font-bold text-neutral-100">
                  {stats.converted}
                </p>
              </div>
            </section>

            {/* Collapsible Public/Manual Lead Intake */}
            {showCaptureForm && (
              <LeadForm
                apiBaseUrl={API_BASE_URL}
                defaultSource="Referral"
                onCreated={handleLeadCreated}
              />
            )}

            {/* Leads Table */}
            <LeadTable
              leads={leads}
              loading={loading}
              selectedLeadId={selectedLeadId}
              onSelectLead={(lead) => setSelectedLeadId(getLeadId(lead))}
              onStatusChange={handleStatusChange}
              onDeleteLead={handleDeleteLead}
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
    </div>
  );
}