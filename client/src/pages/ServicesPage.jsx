import { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import api from '../api/axios';
import { apiError, formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ConfirmationModal from '../components/ConfirmationModal';

const emptyForm = { name: '', description: '', environment: 'production', status: 'operational', owner: '' };

const ServicesPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [envFilter, setEnvFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState({ show: false, id: null, name: '' });
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (envFilter) params.environment = envFilter;
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/services', { params });
      setServices(res.data.data.services || []);
    } catch (err) {
      setError(apiError(err, 'Failed to load services'));
    } finally {
      setLoading(false);
    }
  }, [envFilter, statusFilter, search]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => services, [services]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setFormError(''); setShowForm(true); };
  const openEdit = (svc) => {
    setEditing(svc);
    setForm({ name: svc.name, description: svc.description || '', environment: svc.environment, status: svc.status, owner: svc.owner || '' });
    setFormError('');
    setShowForm(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || form.name.trim().length < 2) { setFormError('Service name must be at least 2 characters.'); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/services/${editing._id}`, form);
        setNotice('Service updated.');
      } else {
        await api.post('/services', form);
        setNotice('Service created.');
      }
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError(apiError(err, 'Failed to save service'));
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/services/${confirm.id}`);
      setNotice('Service deleted.');
      setConfirm({ show: false, id: null, name: '' });
      await load();
    } catch (err) {
      setError(apiError(err, 'Failed to delete service'));
      setConfirm({ show: false, id: null, name: '' });
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { header: 'Name', render: (r) => (
      <div>
        <div className="fw-600">{r.name}</div>
        {r.description && <div className="text-muted-2 small">{r.description}</div>}
      </div>
    )},
    { header: 'Environment', render: (r) => <span className="env-pill">{r.environment}</span> },
    { header: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { header: 'Owner', render: (r) => <span className="text-muted-2">{r.owner || '-'}</span> },
    { header: 'Created', render: (r) => <span className="text-muted-2">{formatDate(r.createdAt)}</span> },
    ...(isAdmin ? [{ header: 'Actions', width: '120px', render: (r) => (
      <div className="table-actions">
        <button className="icon-btn" title="Edit" onClick={() => openEdit(r)}><Pencil size={15} /></button>
        <button className="icon-btn icon-btn-danger" title="Delete" onClick={() => setConfirm({ show: true, id: r._id, name: r.name })}><Trash2 size={15} /></button>
      </div>
    )}] : []),
  ];

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <p className="page-kicker">Inventory</p>
          <h2 className="page-title">Services</h2>
          <p className="page-sub">Manage monitored services and their operational status.</p>
        </div>
        {isAdmin && <button className="btn btn-primary-brand" onClick={openCreate}><Plus size={16} />New service</button>}
      </div>

      {notice && <div className="notice-banner">{notice}<button className="notice-close" onClick={() => setNotice('')}>×</button></div>}
      {!isAdmin && <div className="info-banner">Service create/edit/delete actions are available to admin users. You can view services and use them for alerts/incidents.</div>}

      <div className="panel">
        <div className="panel-body">
          <div className="filters-row">
            <div className="search-input-wrap">
              <Search size={16} className="search-icon" />
              <input className="form-control form-control-dark" placeholder="Search services..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="form-select form-control-dark filter-select" value={envFilter} onChange={(e) => setEnvFilter(e.target.value)}>
              <option value="">All environments</option>
              <option value="production">Production</option>
              <option value="staging">Staging</option>
              <option value="development">Development</option>
            </select>
            <select className="form-select form-control-dark filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="operational">Operational</option>
              <option value="degraded">Degraded</option>
              <option value="down">Down</option>
            </select>
          </div>
        </div>
        <div className="panel-body p-0 border-top-dark">
          <DataTable
            columns={columns}
            data={filtered}
            loading={loading}
            error={error}
            onRetry={load}
            emptyTitle="No services found"
            emptyDescription={isAdmin ? 'Create your first service to start tracking alerts and incidents.' : 'No services have been created yet.'}
            emptyAction={isAdmin ? <button className="btn btn-primary-brand btn-sm" onClick={openCreate}><Plus size={14} />Create service</button> : null}
          />
        </div>
      </div>

      {showForm && (
        <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
          <div className="modal-panel modal-panel-lg">
            <div className="modal-panel-header">
              <h5>{editing ? 'Edit service' : 'Create service'}</h5>
              <button className="icon-btn" onClick={() => setShowForm(false)}>×</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-panel-body">
                {formError && <div className="form-error-banner">{formError}</div>}
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Service name *</label>
                    <input className="form-control form-control-dark" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Payments API" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Owner</label>
                    <input className="form-control form-control-dark" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} placeholder="Team or person" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Environment</label>
                    <select className="form-select form-control-dark" value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })}>
                      <option value="production">Production</option>
                      <option value="staging">Staging</option>
                      <option value="development">Development</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Status</label>
                    <select className="form-select form-control-dark" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="operational">Operational</option>
                      <option value="degraded">Degraded</option>
                      <option value="down">Down</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea className="form-control form-control-dark" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What this service does" />
                  </div>
                </div>
              </div>
              <div className="modal-panel-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary-brand" disabled={saving}>{saving ? 'Saving...' : (editing ? 'Update service' : 'Create service')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        show={confirm.show}
        title="Delete service"
        message={`Delete "${confirm.name}"? This will also remove its alerts. Services with unresolved incidents cannot be deleted.`}
        confirmLabel="Delete"
        onConfirm={doDelete}
        onCancel={() => setConfirm({ show: false, id: null, name: '' })}
        busy={deleting}
      />
    </div>
  );
};

export default ServicesPage;
