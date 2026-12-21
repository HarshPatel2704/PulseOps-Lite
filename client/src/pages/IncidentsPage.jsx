import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import api from '../api/axios';
import { apiError, formatDate } from '../utils/format';
import DataTable from '../components/DataTable';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';

const emptyForm = { title: '', description: '', severity: 'medium', service: '', alert: '', assignedTo: '' };

const IncidentsPage = () => {
  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [users, setUsers] = useState([]);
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
  const [page, setPage] = useState(1);
  const perPage = 8;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (severity) params.severity = severity;
      if (status) params.status = status;
      if (search.trim()) params.search = search.trim();
      const [incRes, svcRes, alertRes, userRes] = await Promise.all([
        api.get('/incidents', { params }),
        api.get('/services'),
        api.get('/alerts'),
        api.get('/users'),
      ]);
      setIncidents(incRes.data.data.incidents || []);
      setServices(svcRes.data.data.services || []);
      setAlerts(alertRes.data.data.alerts || []);
      setUsers(userRes.data.data.users || []);
    } catch (err) {
      setError(apiError(err, 'Failed to load incidents'));
    } finally {
      setLoading(false);
    }
  }, [severity, status, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [severity, status, search]);

  const paged = useMemo(() => {
    const start = (page - 1) * perPage;
    return incidents.slice(start, start + perPage);
  }, [incidents, page]);
  const totalPages = Math.max(1, Math.ceil(incidents.length / perPage));

  const serviceAlerts = useMemo(() => {
    if (!form.service) return [];
    return alerts.filter((a) => (a.service?._id || a.service) === form.service && a.status !== 'resolved');
  }, [alerts, form.service]);

  const openCreate = () => { setForm(emptyForm); setFormError(''); setShowForm(true); };

  const save = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim() || form.title.trim().length < 2) { setFormError('Title must be at least 2 characters.'); return; }
    if (!form.service) { setFormError('Please select a service.'); return; }
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.alert) delete payload.alert;
      if (!payload.assignedTo) delete payload.assignedTo;
      await api.post('/incidents', payload);
      setNotice('Incident created.');
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError(apiError(err, 'Failed to create incident'));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'Incident', render: (r) => (
      <div>
        <Link to={`/incidents/${r._id}`} className="table-link fw-600">{r.title}</Link>
        <div className="text-muted-2 small">{r.service?.name || '-'}</div>
      </div>
    )},
    { header: 'Severity', render: (r) => <SeverityBadge value={r.severity} /> },
    { header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { header: 'Assigned to', render: (r) => <span className="text-muted-2">{r.assignedTo?.name || 'Unassigned'}</span> },
    { header: 'Created', render: (r) => <span className="text-muted-2">{formatDate(r.createdAt)}</span> },
    { header: '', width: '80px', render: (r) => <Link to={`/incidents/${r._id}`} className="btn btn-ghost btn-sm">Open</Link> },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <p className="page-kicker">Response</p>
          <h2 className="page-title">Incidents</h2>
          <p className="page-sub">Create, assign, and track incidents through resolution.</p>
        </div>
        <button className="btn btn-primary-brand" onClick={openCreate}><Plus size={16} />New incident</button>
      </div>

      {notice && <div className="notice-banner">{notice}<button className="notice-close" onClick={() => setNotice('')}>×</button></div>}

      <div className="panel">
        <div className="panel-body">
          <div className="filters-row">
            <div className="search-input-wrap">
              <Search size={16} className="search-icon" />
              <input className="form-control form-control-dark" placeholder="Search incidents..." value={search} onChange={(e) => setSearch(e.target.value)} />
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
              <option value="open">Open</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>
        <div className="panel-body p-0 border-top-dark">
          <DataTable
            columns={columns}
            data={paged}
            loading={loading}
            error={error}
            onRetry={load}
            emptyTitle="No incidents found"
            emptyDescription="Create an incident to start tracking response and resolution."
            emptyAction={<button className="btn btn-primary-brand btn-sm" onClick={openCreate}><Plus size={14} />Create incident</button>}
          />
        </div>
        {!loading && !error && incidents.length > perPage && (
          <div className="panel-footer pagination-row">
            <span className="text-muted-2 small">Showing {(page - 1) * perPage + 1}-{Math.min(page * perPage, incidents.length)} of {incidents.length}</span>
            <div className="pagination-controls">
              <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span className="page-indicator">Page {page} / {totalPages}</span>
              <button className="btn btn-ghost btn-sm" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
          <div className="modal-panel modal-panel-lg">
            <div className="modal-panel-header">
              <h5>Create incident</h5>
              <button className="icon-btn" onClick={() => setShowForm(false)}>×</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-panel-body">
                {formError && <div className="form-error-banner">{formError}</div>}
                <div className="row g-3">
                  <div className="col-md-8">
                    <label className="form-label">Title *</label>
                    <input className="form-control form-control-dark" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Checkout failures on production" />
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
                    <select className="form-select form-control-dark" value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value, alert: '' })}>
                      <option value="">Select a service</option>
                      {services.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.environment})</option>)}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Related alert (optional)</label>
                    <select className="form-select form-control-dark" value={form.alert} onChange={(e) => setForm({ ...form, alert: e.target.value })} disabled={!form.service}>
                      <option value="">{form.service ? 'None' : 'Select a service first'}</option>
                      {serviceAlerts.map((a) => <option key={a._id} value={a._id}>{a.title} ({a.severity})</option>)}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Assign to (optional)</label>
                    <select className="form-select form-control-dark" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
                      <option value="">Unassigned</option>
                      {users.map((u) => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea className="form-control form-control-dark" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Impact, symptoms, context..." />
                  </div>
                </div>
              </div>
              <div className="modal-panel-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary-brand" disabled={saving}>{saving ? 'Creating...' : 'Create incident'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default IncidentsPage;
