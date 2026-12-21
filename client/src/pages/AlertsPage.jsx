import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Eye } from 'lucide-react';
import api from '../api/axios';
import { apiError, formatDate } from '../utils/format';
import DataTable from '../components/DataTable';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';

const emptyForm = { title: '', description: '', source: '', severity: 'medium', service: '', deduplicationKey: '' };

const AlertsPage = () => {
  const [alerts, setAlerts] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);
  const [statusBusy, setStatusBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (severity) params.severity = severity;
      if (status) params.status = status;
      if (search.trim()) params.search = search.trim();
      const [alertsRes, servicesRes] = await Promise.all([
        api.get('/alerts', { params }),
        api.get('/services'),
      ]);
      setAlerts(alertsRes.data.data.alerts || []);
      setServices(servicesRes.data.data.services || []);
    } catch (err) {
      setError(apiError(err, 'Failed to load alerts'));
    } finally {
      setLoading(false);
    }
  }, [severity, status, search]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setForm(emptyForm);
    setFormError('');
    setShowForm(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim() || form.title.trim().length < 2) { setFormError('Title must be at least 2 characters.'); return; }
    if (!form.service) { setFormError('Please select a service.'); return; }
    setSaving(true);
    try {
      const res = await api.post('/alerts', form);
      const deduped = res.data.data.deduplicated;
      setNotice(deduped ? 'Duplicate alert detected — existing active alert was returned.' : 'Alert created.');
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError(apiError(err, 'Failed to create alert'));
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (alertId, nextStatus) => {
    setStatusBusy(true);
    try {
      const res = await api.patch(`/alerts/${alertId}/status`, { status: nextStatus });
      const updated = res.data.data.alert;
      setAlerts((prev) => prev.map((a) => (a._id === alertId ? updated : a)));
      setSelected((prev) => (prev && prev._id === alertId ? updated : prev));
      setNotice(`Alert marked as ${nextStatus}.`);
    } catch (err) {
      setNotice(apiError(err, 'Failed to update alert status'));
    } finally {
      setStatusBusy(false);
    }
  };

  const columns = [
    { header: 'Alert', render: (r) => (
      <div>
        <div className="fw-600">{r.title}</div>
        <div className="text-muted-2 small">{r.source || 'system'}</div>
      </div>
    )},
    { header: 'Service', render: (r) => <span className="text-muted-2">{r.service?.name || '-'}</span> },
    { header: 'Severity', render: (r) => <SeverityBadge value={r.severity} /> },
    { header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { header: 'Created', render: (r) => <span className="text-muted-2">{formatDate(r.createdAt)}</span> },
    { header: '', width: '70px', render: (r) => (
      <button className="icon-btn" title="View details" onClick={() => setSelected(r)}><Eye size={15} /></button>
    )},
  ];

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <p className="page-kicker">Monitoring</p>
          <h2 className="page-title">Alerts</h2>
          <p className="page-sub">Track infrastructure alerts and triage issues by severity.</p>
        </div>
        <button className="btn btn-primary-brand" onClick={openCreate}><Plus size={16} />New alert</button>
      </div>

      {notice && <div className="notice-banner">{notice}<button className="notice-close" onClick={() => setNotice('')}>×</button></div>}

      <div className="panel">
        <div className="panel-body">
          <div className="filters-row">
            <div className="search-input-wrap">
              <Search size={16} className="search-icon" />
              <input className="form-control form-control-dark" placeholder="Search alerts..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="form-select form-control-dark filter-select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
              <option value="">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select className="form-select form-control-dark filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="new">New</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>
        <div className="panel-body p-0 border-top-dark">
          <DataTable
            columns={columns}
            data={alerts}
            loading={loading}
            error={error}
            onRetry={load}
            emptyTitle="No alerts found"
            emptyDescription="Alerts from monitoring sources will appear here."
            emptyAction={<button className="btn btn-primary-brand btn-sm" onClick={openCreate}><Plus size={14} />Create alert</button>}
          />
        </div>
      </div>

      {showForm && (
        <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
          <div className="modal-panel modal-panel-lg">
            <div className="modal-panel-header">
              <h5>Create alert</h5>
              <button className="icon-btn" onClick={() => setShowForm(false)}>×</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-panel-body">
                {formError && <div className="form-error-banner">{formError}</div>}
                <div className="row g-3">
                  <div className="col-md-8">
                    <label className="form-label">Title *</label>
                    <input className="form-control form-control-dark" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. High CPU usage" />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Severity</label>
                    <select className="form-select form-control-dark" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Service *</label>
                    <select className="form-select form-control-dark" value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })}>
                      <option value="">Select a service</option>
                      {services.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.environment})</option>)}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Source</label>
                    <input className="form-control form-control-dark" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="e.g. cloudwatch, prometheus" />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Deduplication key (optional)</label>
                    <input className="form-control form-control-dark" value={form.deduplicationKey} onChange={(e) => setForm({ ...form, deduplicationKey: e.target.value })} placeholder="Stable key to prevent duplicate active alerts" />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea className="form-control form-control-dark" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Alert details / context" />
                  </div>
                </div>
              </div>
              <div className="modal-panel-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary-brand" disabled={saving}>{saving ? 'Creating...' : 'Create alert'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selected && (
        <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
          <div className="modal-panel modal-panel-lg">
            <div className="modal-panel-header">
              <div>
                <p className="page-kicker mb-1">Alert detail</p>
                <h5 className="mb-0">{selected.title}</h5>
              </div>
              <button className="icon-btn" onClick={() => setSelected(null)}>×</button>
            </div>
            <div className="modal-panel-body">
              <div className="detail-grid">
                <div className="detail-item"><span className="detail-label">Status</span><StatusBadge value={selected.status} /></div>
                <div className="detail-item"><span className="detail-label">Severity</span><SeverityBadge value={selected.severity} /></div>
                <div className="detail-item"><span className="detail-label">Service</span><span>{selected.service?.name || '-'}</span></div>
                <div className="detail-item"><span className="detail-label">Source</span><span>{selected.source || '-'}</span></div>
                <div className="detail-item"><span className="detail-label">Created</span><span>{formatDate(selected.createdAt)}</span></div>
                <div className="detail-item"><span className="detail-label">Dedup key</span><span className="mono">{selected.deduplicationKey || '-'}</span></div>
              </div>
              <div className="detail-block">
                <span className="detail-label">Description</span>
                <p className="detail-text">{selected.description || 'No description provided.'}</p>
              </div>
            </div>
            <div className="modal-panel-footer">
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
              {selected.status === 'new' && (
                <button className="btn btn-warn" disabled={statusBusy} onClick={() => updateStatus(selected._id, 'acknowledged')}>
                  {statusBusy ? 'Updating...' : 'Acknowledge'}
                </button>
              )}
              {selected.status !== 'resolved' && (
                <button className="btn btn-success-soft" disabled={statusBusy} onClick={() => updateStatus(selected._id, 'resolved')}>
                  {statusBusy ? 'Updating...' : 'Resolve alert'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertsPage;
