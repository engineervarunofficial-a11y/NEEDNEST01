import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  Bot,
  Users,
  Building2,
  Package,
  AlertTriangle,
  FileText,
  Play,
  LayoutGrid,
  Flag,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import DashboardShell from '../components/DashboardShell';
import { SkeletonDashboard, ErrorBanner, StatusBadge, EmptyState } from '../components/UIState';

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [aiLogs, setAiLogs] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [listings, setListings] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [supportMessages, setSupportMessages] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scanBusy, setScanBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, aiStatusRes, approvalsRes, logsRes, ngoRes, listRes, userRes, repRes, auditRes] =
        await Promise.all([
          apiFetch('/api/admin/dashboard'),
          apiFetch('/api/ai/status'),
          apiFetch('/api/ai/approvals'),
          apiFetch('/api/ai/logs'),
          apiFetch('/api/admin/ngos/pending'),
          apiFetch('/api/admin/listings'),
          apiFetch('/api/admin/users'),
          apiFetch('/api/admin/reports'),
          apiFetch('/api/admin/audit-logs'),
        ]);

      setDashboard(dashRes);
      setAiStatus(aiStatusRes);
      setApprovals(approvalsRes.approvals || []);
      setAiLogs(logsRes.logs || []);
      setNgos(ngoRes.ngos || []);
      setListings(listRes.listings || []);
      setUsers(userRes.users || []);
      setReports(repRes.reports || []);
      setSupportMessages(repRes.supportMessages || []);
      setAuditLogs(auditRes.logs || []);
    } catch (err) {
      setError(err.message || 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAiDecision = async (id, decision) => {
    const notes = window.prompt(`Optional reviewer note for ${decision}:`, '') ?? '';
    try {
      await apiFetch(`/api/ai/approvals/${id}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decision, notes }),
      });
      showToast(`AI recommendation ${decision.toLowerCase()}.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRunSafetyScan = async () => {
    setScanBusy(true);
    try {
      const res = await apiFetch('/api/ai/admin-monitor', { method: 'POST' });
      showToast(
        `Safety scan complete: ${res.summary.scannedListings} listings checked, ${res.summary.newApprovalsQueued} new alerts queued.`,
        'success'
      );
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setScanBusy(false);
    }
  };

  const handleVerifyNgo = async (ngoId, decision) => {
    try {
      await apiFetch(`/api/admin/ngos/${ngoId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, notes: `Administrator marked ${decision}` }),
      });
      showToast(`NGO marked ${decision}.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleModerateListing = async (listingId, status) => {
    try {
      await apiFetch(`/api/admin/listings/${listingId}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Listing updated to ${status}.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleUser = async (userId, currentActive) => {
    try {
      await apiFetch(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !currentActive }),
      });
      showToast('User status updated.', 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResolveReport = async (reportId, status) => {
    try {
      await apiFetch(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, resolutionNotes: `Marked ${status} by admin.` }),
      });
      showToast(`Report ${status.toLowerCase()}.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <SkeletonDashboard />
      </div>
    );
  }

  const s = dashboard?.stats || {};
  const maxCatCount = Math.max(1, ...(dashboard?.charts?.byCategory?.map((c) => c.count) || [1]));
  const maxReqCount = Math.max(1, ...(dashboard?.charts?.byRequestStatus?.map((r) => r.count) || [1]));

  const sidebarItems = [
    { id: 'overview', label: 'Overview & Charts', icon: LayoutGrid },
    { id: 'ai', label: 'AI Governance', icon: Bot, badge: s.pendingAiApprovals ?? 0 },
    { id: 'ngos', label: 'NGO Verification', icon: Building2, badge: s.pendingNgos ?? 0 },
    { id: 'listings', label: 'Donations', icon: Package, badge: listings.length },
    { id: 'users', label: 'Users', icon: Users, badge: users.length },
    { id: 'reports', label: 'Reports & Support', icon: Flag, badge: s.openReports ?? 0 },
    { id: 'audit', label: 'Audit Logs', icon: FileText, badge: auditLogs.length },
  ];

  return (
    <DashboardShell
      eyebrow="Platform Oversight & Human-in-the-Loop AI"
      title="Admin & AI Governance Console"
      subtitle="All figures are queried directly from the database. AI agents escalate high-risk items for human approval."
      activeTab={tab}
      onTabChange={setTab}
      sidebarItems={sidebarItems}
      actions={
        <button onClick={handleRunSafetyScan} disabled={scanBusy} className="btn-primary py-2.5 text-xs">
          <Play className="h-3.5 w-3.5" />
          {scanBusy ? 'Running Scan...' : 'Run AI Monitoring Scan'}
        </button>
      }
      sidebarFooter={
        <div className="rounded-xl bg-cream p-3 text-[11px] text-ink/75">
          <p className="font-semibold text-darkgreen">AI Provider</p>
          <p className="mt-0.5 text-forest font-medium">{aiStatus?.provider?.label || 'Local Rules + LLM'}</p>
        </div>
      }
    >
      <ErrorBanner message={error} />

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Total Users', val: s.totalUsers ?? 0, icon: Users },
          { label: 'Total Donations', val: s.totalDonations ?? 0, icon: Package },
          { label: 'Verified NGOs', val: s.verifiedNgos ?? 0, icon: Building2 },
          { label: 'Pending NGOs', val: s.pendingNgos ?? 0, icon: ShieldCheck },
          { label: 'AI Pending', val: s.pendingAiApprovals ?? 0, icon: Bot },
        ].map((kpi) => (
          <div key={kpi.label} className="card-surface p-4">
            <kpi.icon className="h-4 w-4 text-amberink" />
            <p className="mt-2 font-serif text-2xl font-medium text-forest">{kpi.val}</p>
            <p className="text-[11px] text-ink/65">{kpi.label}</p>
          </div>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface p-6">
            <h2 className="font-serif text-xl font-medium text-darkgreen">
              Donations by Category
            </h2>
            <div className="mt-5 space-y-3">
              {(dashboard?.charts?.byCategory || []).map((c) => (
                <div key={c.category}>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="uppercase">{c.category}</span>
                    <span className="font-semibold text-forest">{c.count}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-freshgreen to-forest"
                      style={{ width: `${Math.round((c.count / maxCatCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <h3 className="mt-7 font-serif text-lg font-medium text-darkgreen">
              Requests by Status
            </h3>
            <div className="mt-3 space-y-2.5">
              {(dashboard?.charts?.byRequestStatus || []).map((r) => (
                <div key={r.status}>
                  <div className="flex justify-between text-[11px] font-medium">
                    <span>{r.status.replace(/_/g, ' ')}</span>
                    <span className="font-semibold text-darkgreen">{r.count}</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full rounded-full bg-orange"
                      style={{ width: `${Math.round((r.count / maxReqCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="font-serif text-xl font-medium text-darkgreen">
              Recent Admin Audit Activity
            </h2>
            <div className="mt-4 space-y-2.5 text-xs">
              {(dashboard?.recentAuditLogs || []).length === 0 ? (
                <p className="rounded-xl bg-cream/60 p-4 text-ink/65">No audit logs yet.</p>
              ) : (
                (dashboard?.recentAuditLogs || []).map((log) => (
                  <div key={log.id} className="rounded-xl border border-line bg-cream/50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-forest">{log.action}</span>
                      <span className="text-[10px] text-ink/55">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-ink/75">
                      {log.targetType} · By {log.admin?.name}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'ai' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="card-surface p-4">
              <p className="text-[11px] uppercase text-ink/55">Total AI Executions</p>
              <p className="mt-1 font-serif text-2xl text-forest">{aiStatus?.metrics?.totalLogs ?? 0}</p>
            </div>
            <div className="card-surface p-4">
              <p className="text-[11px] uppercase text-ink/55">Awaiting Approval</p>
              <p className="mt-1 font-serif text-2xl text-amberink">{aiStatus?.metrics?.pendingApprovals ?? 0}</p>
            </div>
            <div className="card-surface p-4">
              <p className="text-[11px] uppercase text-ink/55">Human Approved</p>
              <p className="mt-1 font-serif text-2xl text-forest">{aiStatus?.metrics?.approvedCount ?? 0}</p>
            </div>
            <div className="card-surface p-4">
              <p className="text-[11px] uppercase text-ink/55">Human Rejected</p>
              <p className="mt-1 font-serif text-2xl text-red-700">{aiStatus?.metrics?.rejectedCount ?? 0}</p>
            </div>
          </div>

          <div>
            <h2 className="font-serif text-2xl font-medium text-darkgreen">
              Multi-Agent System Status ({aiStatus?.provider?.label})
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(aiStatus?.agents || []).map((agent) => (
                <div key={agent.name} className="card-surface p-5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={agent.defaultTier} />
                    <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold text-darkgreen">
                      {agent.status}
                    </span>
                  </div>
                  <h3 className="mt-3 font-serif text-lg font-medium text-darkgreen">{agent.title}</h3>
                  <p className="mt-1 text-ink/70">{agent.purpose}</p>
                  <div className="mt-3 border-t border-line pt-2.5 text-[11px] text-ink/60">
                    <p>Recommendations logged: <strong>{agent.recommendationsGenerated}</strong></p>
                    <p>
                      Last run:{' '}
                      {agent.lastExecution ? new Date(agent.lastExecution).toLocaleString() : 'Not yet run'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-serif text-2xl font-medium text-darkgreen">
              Human-in-the-Loop AI Approval Queue
            </h2>
            <div className="mt-4 space-y-3">
              {approvals.length === 0 ? (
                <EmptyState title="Approval queue is clear" description="No flagged AI recommendations awaiting review." />
              ) : (
                approvals.map((ap) => (
                  <div key={ap.id} className="card-surface p-5 text-xs">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={ap.riskTier} />
                          <StatusBadge status={ap.status} />
                          <span className="font-semibold text-ink/60">{ap.targetType}</span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-darkgreen">{ap.summary}</p>
                        {ap.log && (
                          <div className="mt-2 rounded-xl bg-cream/70 p-3 text-[11px] text-ink/80">
                            <p><strong>Agent:</strong> {ap.log.agentName} (Confidence: {Math.round((ap.log.confidence || 0) * 100)}%)</p>
                            <p className="mt-1"><strong>Input:</strong> {ap.log.inputSummary}</p>
                            <p className="mt-1"><strong>Reasoning Summary:</strong> {ap.log.reasoningSummary}</p>
                          </div>
                        )}
                        {ap.reviewer && (
                          <p className="mt-2 text-[11px] text-ink/60">
                            Reviewed by {ap.reviewer.name} on {new Date(ap.decidedAt).toLocaleString()}
                            {ap.reviewerNotes ? ` · Note: "${ap.reviewerNotes}"` : ''}
                          </p>
                        )}
                      </div>
                      {ap.status === 'PENDING' && (
                        <div className="flex shrink-0 gap-2">
                          <button
                            onClick={() => handleAiDecision(ap.id, 'APPROVED')}
                            className="btn-primary py-2 text-xs"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleAiDecision(ap.id, 'REJECTED')}
                            className="btn-secondary py-2 text-xs text-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h2 className="font-serif text-2xl font-medium text-darkgreen">
              AI Decision Logs (Recent)
            </h2>
            <div className="mt-4 overflow-x-auto card-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-line bg-cream/70 text-[10px] uppercase text-ink/60">
                  <tr>
                    <th className="px-4 py-3">Agent</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3">Input</th>
                    <th className="px-4 py-3">Reasoning Summary</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {aiLogs.slice(0, 25).map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 font-semibold text-darkgreen">{l.agentName}</td>
                      <td className="px-4 py-3"><StatusBadge status={l.tier} /></td>
                      <td className="px-4 py-3 max-w-[200px] truncate">{l.inputSummary}</td>
                      <td className="px-4 py-3 max-w-[280px]">{l.reasoningSummary}</td>
                      <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                      <td className="px-4 py-3 whitespace-nowrap text-ink/60">
                        {new Date(l.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'ngos' && (
        <div className="space-y-4">
          {ngos.map((ngo) => (
            <div key={ngo.id} className="card-surface flex flex-col justify-between gap-4 p-5 text-xs sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={ngo.verificationStatus} />
                  {ngo.isDemo && <span className="rounded-full bg-cream px-2 py-0.5 text-[10px]">DEMO</span>}
                </div>
                <h3 className="mt-2 font-serif text-xl text-darkgreen">{ngo.name}</h3>
                <p className="mt-1 text-ink/70">
                  Reg: {ngo.registrationNumber} · City: {ngo.city} · {ngo.email}
                </p>
                {ngo.verifications?.[0] && (
                  <p className="mt-1 text-forest">
                    Document: {ngo.verifications[0].documentType} ({ngo.verifications[0].documentRef})
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {ngo.verificationStatus !== 'VERIFIED' && (
                  <button
                    onClick={() => handleVerifyNgo(ngo.id, 'VERIFIED')}
                    className="btn-primary py-2 text-xs"
                  >
                    Verify NGO
                  </button>
                )}
                {ngo.verificationStatus !== 'REJECTED' && (
                  <button
                    onClick={() => handleVerifyNgo(ngo.id, 'REJECTED')}
                    className="btn-secondary py-2 text-xs text-red-700"
                  >
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'listings' && (
        <div className="space-y-3">
          {listings.map((l) => (
            <div key={l.id} className="card-surface flex flex-col justify-between gap-4 p-4 text-xs sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={l.status} />
                  <span className="uppercase text-ink/55">{l.categorySlug}</span>
                  {l.highRiskFood && (
                    <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> High-Risk Food
                    </span>
                  )}
                </div>
                <p className="mt-1 font-serif text-lg text-darkgreen">{l.title}</p>
                <p className="text-ink/65">
                  Donor: {l.donor?.name} · {l.locationArea}, {l.locationCity} · {l.quantityAvailable}/{l.quantityTotal} {l.unit}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {l.status !== 'AVAILABLE' && (
                  <button
                    onClick={() => handleModerateListing(l.id, 'AVAILABLE')}
                    className="btn-primary py-1.5 text-xs"
                  >
                    Approve / Restore
                  </button>
                )}
                {l.status !== 'FLAGGED' && (
                  <button
                    onClick={() => handleModerateListing(l.id, 'FLAGGED')}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    Flag
                  </button>
                )}
                {l.status !== 'REMOVED' && (
                  <button
                    onClick={() => handleModerateListing(l.id, 'REMOVED')}
                    className="btn-secondary py-1.5 text-xs text-red-700"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-cream/70 text-[10px] uppercase text-ink/60">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Activity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-semibold text-darkgreen">{u.name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3"><StatusBadge status={u.role} /></td>
                  <td className="px-4 py-3">
                    {u._count?.listings || 0} listings · {u._count?.requests || 0} requests
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.isActive ? 'AVAILABLE' : 'REMOVED'} />
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== 'ADMIN' && (
                      <button
                        onClick={() => handleToggleUser(u.id, u.isActive)}
                        className="font-semibold text-forest hover:text-amberink"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reports' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="font-serif text-xl text-darkgreen">Listing &amp; Safety Reports</h2>
            {reports.length === 0 ? (
              <EmptyState title="No reports" description="Safety reports will appear here." />
            ) : (
              reports.map((r) => (
                <div key={r.id} className="card-surface p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <StatusBadge status={r.status} />
                    <span className="text-ink/50">{r.type}</span>
                  </div>
                  <p className="mt-2 font-semibold text-darkgreen">{r.reason}</p>
                  {r.details && <p className="mt-1 text-ink/75">{r.details}</p>}
                  {r.listing && <p className="mt-1 text-forest">Listing: {r.listing.title}</p>}
                  {r.status === 'OPEN' && (
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => handleResolveReport(r.id, 'RESOLVED')} className="btn-primary py-1.5 text-xs">
                        Resolve
                      </button>
                      <button onClick={() => handleResolveReport(r.id, 'DISMISSED')} className="btn-secondary py-1.5 text-xs">
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="space-y-3">
            <h2 className="font-serif text-xl text-darkgreen">Support Contact Messages</h2>
            {supportMessages.length === 0 ? (
              <EmptyState title="No support messages" description="Support inquiries appear here." />
            ) : (
              supportMessages.map((sm) => (
                <div key={sm.id} className="card-surface p-4 text-xs">
                  <p className="font-semibold text-darkgreen">{sm.subject}</p>
                  <p className="mt-1 text-ink/70">From: {sm.name} ({sm.email})</p>
                  <p className="mt-2 text-ink/80">{sm.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-2.5">
          {auditLogs.map((log) => (
            <div key={log.id} className="card-surface flex items-center justify-between gap-4 p-4 text-xs">
              <div className="flex items-start gap-3">
                <FileText className="mt-0.5 h-4 w-4 text-amberink" />
                <div>
                  <p className="font-semibold text-darkgreen">{log.action}</p>
                  <p className="text-ink/70">
                    Target: {log.targetType} ({log.targetId}) · Admin: {log.admin?.name}
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-ink/55">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
