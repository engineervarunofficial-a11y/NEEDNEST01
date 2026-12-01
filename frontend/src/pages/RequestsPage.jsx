import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Clock, CalendarCheck, XCircle, Truck } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState, EmptyState, ErrorBanner, StatusBadge } from '../components/UIState';

const TIMELINE_STEPS = ['PENDING', 'ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED', 'COMPLETED'];

function RequestTimeline({ status }) {
  if (status === 'REJECTED' || status === 'CANCELLED') {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
        <XCircle className="h-4 w-4" />
        Request {status.toLowerCase()}
      </div>
    );
  }
  const activeIndex = TIMELINE_STEPS.indexOf(status);

  return (
    <div className="mt-4 grid grid-cols-5 gap-1.5">
      {TIMELINE_STEPS.map((step, idx) => {
        const done = idx <= activeIndex;
        return (
          <div key={step} className="text-center">
            <div
              className={`h-1.5 rounded-full ${done ? 'bg-forest' : 'bg-line'}`}
            />
            <p className={`mt-1 text-[9px] font-semibold uppercase tracking-tight ${done ? 'text-forest' : 'text-ink/40'}`}>
              {step.replace('_', ' ')}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export default function RequestsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('incoming');
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Pickup coordination form state
  const [proposedDate, setProposedDate] = useState('');
  const [proposedWindow, setProposedWindow] = useState('10:00 AM – 12:00 PM');
  const [pickupAddress, setPickupAddress] = useState('');
  const [contactNote, setContactNote] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/requests');
      setIncoming(res.incoming || []);
      setOutgoing(res.outgoing || []);

      if (id) {
        const detail = await apiFetch(`/api/requests/${id}`);
        setSelected(detail.request);
        setProposedDate(detail.request.pickup?.proposedDate || '');
        setProposedWindow(detail.request.pickup?.proposedWindow || '10:00 AM – 12:00 PM');
        setPickupAddress(
          detail.request.pickup?.pickupAddress || detail.request.listing?.locationArea || ''
        );
        setContactNote(detail.request.pickup?.contactNote || '');
        setNotes(detail.request.pickup?.notes || '');
      } else {
        setSelected(null);
      }
    } catch (err) {
      setError(err.message || 'Unable to load requests.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateStatus = async (requestId, payload) => {
    setBusy(true);
    try {
      await apiFetch(`/api/requests/${requestId}/status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      showToast(`Updated request to ${payload.status.replace('_', ' ')}.`, 'success');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <LoadingState label="Loading requests and pickup schedules..." />
      </div>
    );
  }

  const list = tab === 'incoming' ? incoming : outgoing;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[2px] text-orange">
            PICKUP WORKFLOW
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-darkgreen">
            Requests & Pickup Coordination
          </h1>
          <p className="mt-1 text-xs text-ink/70">
            Pickups are marked Scheduled only after both donor and requester confirm the time window.
          </p>
        </div>
        <Link to="/explore" className="btn-secondary text-xs">
          Explore Donations
        </Link>
      </div>

      <ErrorBanner message={error} />

      {selected && (
        <div className="mt-6 card-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Link to="/requests" className="text-xs font-semibold text-forest hover:text-orange">
                ← All Requests
              </Link>
              <h2 className="mt-2 font-serif text-2xl font-medium text-darkgreen">
                {selected.listing.title}
              </h2>
              <p className="mt-1 text-xs text-ink/70">
                Requested quantity: <strong>{selected.quantityRequested} {selected.listing.unit}</strong> ·
                Requester: <strong>{selected.ngo ? selected.ngo.name : selected.requester.name}</strong>
              </p>
            </div>
            <StatusBadge status={selected.status} />
          </div>

          <RequestTimeline status={selected.status} />

          {selected.message && (
            <div className="mt-4 rounded-xl bg-cream/70 p-3.5 text-xs text-ink/80">
              <strong>Request Note:</strong> {selected.message}
            </div>
          )}

          {/* Action Controls */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-line bg-cream/50 p-5 text-xs">
              <p className="font-bold uppercase tracking-wider text-forest">
                Confirmation Status
              </p>
              <div className="mt-3 space-y-2">
                <p className="flex items-center gap-2">
                  {selected.pickup?.confirmedByDonor ? (
                    <CheckCircle2 className="h-4 w-4 text-forest" />
                  ) : (
                    <Clock className="h-4 w-4 text-orange" />
                  )}
                  Donor confirmation: <strong>{selected.pickup?.confirmedByDonor ? 'Confirmed' : 'Pending'}</strong>
                </p>
                <p className="flex items-center gap-2">
                  {selected.pickup?.confirmedByRequester ? (
                    <CheckCircle2 className="h-4 w-4 text-forest" />
                  ) : (
                    <Clock className="h-4 w-4 text-orange" />
                  )}
                  Requester confirmation:{' '}
                  <strong>{selected.pickup?.confirmedByRequester ? 'Confirmed' : 'Pending'}</strong>
                </p>
                {selected.pickup?.scheduledAt && (
                  <p className="flex items-center gap-2 text-forest font-semibold">
                    <CalendarCheck className="h-4 w-4" />
                    Scheduled for {selected.pickup.proposedDate} ({selected.pickup.proposedWindow})
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {selected.status === 'PENDING' && selected.listing.donorId === user?.id && (
                  <>
                    <button
                      disabled={busy}
                      onClick={() => updateStatus(selected.id, { status: 'ACCEPTED' })}
                      className="btn-primary py-2 text-xs"
                    >
                      Accept Request
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        updateStatus(selected.id, {
                          status: 'REJECTED',
                          rejectionReason: 'Unable to fulfil at this time.',
                        })
                      }
                      className="btn-secondary py-2 text-xs text-red-700"
                    >
                      Decline
                    </button>
                  </>
                )}

                {['ACCEPTED', 'PICKUP_COORDINATION'].includes(selected.status) &&
                  selected.pickup?.proposedDate &&
                  selected.pickup?.proposedWindow && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        updateStatus(selected.id, {
                          status: 'SCHEDULED',
                          confirmSchedule: true,
                        })
                      }
                      className="btn-accent py-2 text-xs"
                    >
                      Confirm & Mark Scheduled
                    </button>
                  )}

                {['ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'].includes(selected.status) && (
                  <>
                    <button
                      disabled={busy}
                      onClick={() =>
                        updateStatus(selected.id, {
                          status: 'COMPLETED',
                          notes: 'Handover confirmed.',
                        })
                      }
                      className="btn-primary py-2 text-xs"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Confirm Handover Completed
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => updateStatus(selected.id, { status: 'CANCELLED' })}
                      className="btn-secondary py-2 text-xs text-red-700"
                    >
                      Cancel Request
                    </button>
                  </>
                )}
              </div>
            </div>

            {['ACCEPTED', 'PICKUP_COORDINATION'].includes(selected.status) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateStatus(selected.id, {
                    status: 'PICKUP_COORDINATION',
                    proposedDate,
                    proposedWindow,
                    pickupAddress,
                    contactNote,
                    notes,
                    confirmSchedule: true,
                  });
                }}
                className="space-y-3 rounded-2xl border border-line bg-paper p-5 text-xs"
              >
                <p className="font-bold uppercase tracking-wider text-forest">
                  Propose or Confirm Pickup Window
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold">Date</label>
                    <input
                      type="date"
                      required
                      value={proposedDate}
                      onChange={(e) => setProposedDate(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">Time Window</label>
                    <input
                      required
                      value={proposedWindow}
                      onChange={(e) => setProposedWindow(e.target.value)}
                      placeholder="e.g. 4:00 PM – 6:00 PM"
                      className="input-field"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Handover Point / Address</label>
                  <input
                    required
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Coordination Note</label>
                  <input
                    value={contactNote}
                    onChange={(e) => setContactNote(e.target.value)}
                    placeholder="Landmark or volunteer contact instructions"
                    className="input-field"
                  />
                </div>
                <button type="submit" disabled={busy} className="btn-secondary w-full py-2 text-xs">
                  Save & Confirm Proposal
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-8 flex gap-2">
        <button
          onClick={() => setTab('incoming')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'incoming' ? 'bg-forest text-white' : 'border border-line bg-paper text-ink'
          }`}
        >
          Incoming Requests ({incoming.length})
        </button>
        <button
          onClick={() => setTab('outgoing')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'outgoing' ? 'bg-forest text-white' : 'border border-line bg-paper text-ink'
          }`}
        >
          Requests I Made ({outgoing.length})
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {list.length === 0 ? (
          <EmptyState
            title={tab === 'incoming' ? 'No incoming requests yet' : 'You have not requested any items yet'}
            description="Browse available items or share a surplus item to begin coordinating pickups."
            action={
              <Link to="/explore" className="btn-primary">
                Browse Marketplace
              </Link>
            }
          />
        ) : (
          list.map((req) => (
            <div key={req.id} className="card-surface p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={req.status} />
                    <span className="text-xs text-ink/60">
                      {new Date(req.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-medium text-darkgreen">
                    {req.listing.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink/70">
                    Qty: <strong>{req.quantityRequested} {req.listing.unit}</strong> ·{' '}
                    {tab === 'incoming'
                      ? `From ${req.ngo ? req.ngo.name : req.requester.name}`
                      : `Donor: ${req.listing.donor?.name}`}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {tab === 'incoming' && req.status === 'PENDING' && (
                    <>
                      <button
                        disabled={busy}
                        onClick={() => updateStatus(req.id, { status: 'ACCEPTED' })}
                        className="btn-primary py-2 text-xs"
                      >
                        Accept
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          updateStatus(req.id, {
                            status: 'REJECTED',
                            rejectionReason: 'Declined by donor',
                          })
                        }
                        className="btn-secondary py-2 text-xs text-red-700"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  <Link to={`/requests/${req.id}`} className="btn-secondary py-2 text-xs">
                    Coordinate Pickup →
                  </Link>
                </div>
              </div>
              <RequestTimeline status={req.status} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
