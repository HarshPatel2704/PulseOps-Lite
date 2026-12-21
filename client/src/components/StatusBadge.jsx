const STATUS_MAP = {
  open: 'badge-status-open',
  acknowledged: 'badge-status-ack',
  resolved: 'badge-status-resolved',
  new: 'badge-status-new',
  operational: 'badge-status-operational',
  degraded: 'badge-status-degraded',
  down: 'badge-status-down',
};

const LABELS = {
  acknowledged: 'Acknowledged',
  operational: 'Operational',
  resolved: 'Resolved',
  degraded: 'Degraded',
  open: 'Open',
  down: 'Down',
  new: 'New',
};

const StatusBadge = ({ value }) => {
  const key = (value || '').toLowerCase();
  return <span className={`status-badge ${STATUS_MAP[key] || 'badge-status-default'}`}>{LABELS[key] || value || '-'}</span>;
};

export default StatusBadge;
