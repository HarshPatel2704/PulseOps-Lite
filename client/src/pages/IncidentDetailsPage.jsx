import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, UserPlus, CheckCircle2, AlertTriangle } from 'lucide-react';
import api from '../api/axios';
import { apiError, formatDate } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import StatusBadge from '../components/StatusBadge';
import SeverityBadge from '../components/SeverityBadge';

const IncidentDetailsPage = () => {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [assignTo, setAssignTo] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [ackNote, setAckNote] = useState('');
  const [acking, setAcking] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolving, setResolving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incRes, usersRes] = await Promise.all([
        api.get(`/incidents/${id}`),
        api.get('/users'),
      ]);
      const inc = incRes.data.data.incident;
      setIncident(inc);
      setUsers(usersRes.data.data.users || []);
      setAssignTo(inc.assignedTo?._id || '');
    } catch (err) {
      setError(apiError(err, 'Failed to load incident'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const assign = async (e) => {
    e.preventDefault();
    if (!assignTo) { setNotice('Select a responder to assign.'); return; }
    setAssigning(true);
    setNotice('');
    try {
      const res = await api.patch(`/incidents/${id}/assign`, { assignedTo: assignTo });
      setIncident(res.data.data.incident);
      setNotice('Responder assigned.');
    } catch (err) {
      setNotice(apiError(err, 'Failed to assign incident'));
    } finally {
      setAssigning(false);
    }
  };

  const acknowledge = async () => {
    setAcking(true);
    setNotice('');
    try {
      const res = await api.patch(`/incidents/${id}/acknowledge`, { note: ackNote });
      setIncident(res.data.data.incident);
      setAckNote('');
      setNotice('Incident acknowledged.');
    } catch (err) {
      setNotice(apiError(err, 'Failed to acknowledge incident'));
    } finally {
      setAcking(false);
    }
  };

  const resolve = async (e) => {
    e.preventDefault();
    if (!resolutionNote.trim()) { setNotice('Resolution note is required to resolve the incident.'); return; }
    setResolving(true);
    setNotice('');
    try {
      const res = await api.patch(`/incidents/${id}/resolve`, { resolutionNote: resolutionNote.trim() });
      setIncident(res.data.data.incident);
      setResolutionNote('');
      setNotice('Incident resolved.');
    } catch (err) {
      setNotice(apiError(err, 'Failed to resolve incident'));
    } finally {
      setResolving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading incident..." />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;
  if (!incident) return null;

  const history = [...(incident.activityHistory || [])].reverse();

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <Link to="/incidents" className="back-link"><ArrowLeft size={15} /> Back to incidents</Link>
          <p className="page-kicker mt-2">Incident</p>
          <h2 className="page-title">{incident.title}</h2>
          <p className="page-sub">Track ownership, status, and resolution for this incident.</p>
        </div>
        <div className="header-badges">
          <SeverityBadge value={incident.severity} />
          <StatusBadge value={incident.status} />
        </div>
      </div>

      {notice && <div className="notice-banner">{notice}<button className="notice-close" onClick={() => setNotice('')}>×</button></div>}

      <div className="grid-2 detail-layout">
        <div className="page-stack">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Incident information</h3>
                <p className="panel-sub">Core details and current state</p>
              </div>
            </div>
            <div className="panel-body">
              <div className="detail-grid">
                <div className="detail-item"><span className="detail-label">Status</span><StatusBadge value={incident.status} /></div>
                <div className="detail-item"><span className="detail-label">Severity</span><SeverityBadge value={incident.severity} /></div>
                <div className="detail-item"><span className="detail-label">Service</span><span>{incident.service?.name || '-'}{incident.service?.environment ? <span className="text-muted-2"> ({incident.service.environment})</span> : ''}</span></div>
                <div className="detail-item"><span className="detail-label">Assigned responder</span><span>{incident.assignedTo?.name || 'Unassigned'}</span></div>
                <div className="detail-item"><span className="detail-label">Created by</span><span>{incident.createdBy?.name || '-'}</span></div>
                <div className="detail-item"><span className="detail-label">Created</span><span>{formatDate(incident.createdAt)}</span></div>
                <div className="detail-item"><span className="detail-label">Resolved at</span><span>{incident.resolvedAt ? formatDate(incident.resolvedAt) : '-'}</span></div>
                <div className="detail-item"><span className="detail-label">Related alert</span><span>{incident.alert?.title || '-'}</span></div>
              </div>
              <div className="detail-block">
                <span className="detail-label">Description</span>
                <p className="detail-text">{incident.description || 'No description provided.'}</p>
              </div>
              {incident.resolutionNote && (
                <div className="detail-block resolution-block">
                  <span className="detail-label">Resolution note</span>
                  <p className="detail-text mb-0">{incident.resolutionNote}</p>
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Activity history</h3>
                <p className="panel-sub">Timeline of updates and ownership changes</p>
              </div>
            </div>
            <div className="panel-body">
              {history.length === 0 ? (
                <p className="text-muted-2 mb-0">No activity recorded.</p>
              ) : (
                <ul className="timeline">
                  {history.map((h, idx) => (
                    <li className="timeline-item" key={idx}>
                      <span className="timeline-dot" />
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <span className="timeline-action">{h.action}</span>
                          <span className="timeline-time">{formatDate(h.at)}</span>
                        </div>
                        {h.note && <p className="timeline-note">{h.note}</p>}
                        <p className="timeline-meta">by {h.by?.name || 'System'}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="page-stack">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Assign responder</h3>
                <p className="panel-sub">Set or change incident ownership</p>
              </div>
            </div>
            <div className="panel-body">
              <form onSubmit={assign}>
                <label className="form-label">Responder</label>
                <select className="form-select form-control-dark mb-3" value={assignTo} onChange={(e) => setAssignTo(e.target.value)} disabled={incident.status === 'resolved'}>
                  <option value="">Select a responder</option>
                  {users.map((u) => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
                </select>
                <button type="submit" className="btn btn-primary-brand" disabled={assigning || incident.status === 'resolved'}>
                  <UserPlus size={15} /> {assigning ? 'Assigning...' : 'Assign responder'}
                </button>
                {incident.status === 'resolved' && <p className="text-muted-2 small mt-2 mb-0">Resolved incidents cannot be reassigned.</p>}
              </form>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Acknowledge</h3>
                <p className="panel-sub">Signal that the incident is being worked on</p>
              </div>
            </div>
            <div className="panel-body">
              <label className="form-label">Note (optional)</label>
              <textarea className="form-control form-control-dark mb-3" rows={3} value={ackNote} onChange={(e) => setAckNote(e.target.value)} placeholder="What are you looking into?" disabled={incident.status !== 'open'} />
              <button className="btn btn-warn" onClick={acknowledge} disabled={acking || incident.status !== 'open'}>
                <AlertTriangle size={15} /> {acking ? 'Acknowledging...' : 'Acknowledge incident'}
              </button>
              {incident.status !== 'open' && <p className="text-muted-2 small mt-2 mb-0">Only open incidents can be acknowledged.</p>}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Resolve incident</h3>
                <p className="panel-sub">Close the incident with a resolution note</p>
              </div>
            </div>
            <div className="panel-body">
              <form onSubmit={resolve}>
                <label className="form-label">Resolution note *</label>
                <textarea className="form-control form-control-dark mb-3" rows={4} value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} placeholder="What fixed the issue?" disabled={incident.status === 'resolved'} />
                <button type="submit" className="btn btn-success-soft" disabled={resolving || incident.status === 'resolved'}>
                  <CheckCircle2 size={15} /> {resolving ? 'Resolving...' : 'Resolve incident'}
                </button>
                {incident.status === 'resolved' && <p className="text-muted-2 small mt-2 mb-0">This incident is already resolved.</p>}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IncidentDetailsPage;
