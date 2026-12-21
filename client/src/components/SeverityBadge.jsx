const MAP = {
  critical: 'sev-critical',
  high: 'sev-high',
  medium: 'sev-medium',
  low: 'sev-low',
};

const SeverityBadge = ({ value }) => {
  const key = (value || '').toLowerCase();
  return <span className={`severity-badge ${MAP[key] || 'sev-default'}`}>{value || '-'}</span>;
};

export default SeverityBadge;
