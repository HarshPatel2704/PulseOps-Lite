import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, Server, CheckCircle2, Clock, Siren, Activity } from 'lucide-react';
import api from '../api/axios';
import { apiError, formatRelative } from '../utils/format';
import DashboardCard from '../components/DashboardCard';
import StatusBadge from '../components/StatusBadge';
import SeverityBadge from '../components/SeverityBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard');
      setStats(res.data.data.stats);
    } catch (err) {
      setError(apiError(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;
  if (!stats) return null;

  const health = stats.serviceHealth || {};
  const healthTotal = (health.operational || 0) + (health.degraded || 0) + (health.down || 0);
  const pct = (n) => (healthTotal ? Math.round((n / healthTotal) * 100) : 0);

  const severityCounts = (stats.recentIncidents || []).reduce((acc, i) => {
    acc[i.severity] = (acc[i.severity] || 0) + 1;
    return acc;
  }, {});

  // Simple trend from recent incidents grouped by day (last 5 entries available)
  const trendBuckets = {};
  (stats.recentIncidents || []).forEach((i) => {
    const d = new Date(i.createdAt);
    const key = `${d.getMonth() + 1}/${d.getDate()}`;
    trendBuckets[key] = (trendBuckets[key] || 0) + 1;
  });
  const trendEntries = Object.entries(trendBuckets).reverse();
  const maxTrend = Math.max(1, ...trendEntries.map(([, v]) => v));

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <p className="page-kicker">Overview</p>
          <h2 className="page-title">Operational status</h2>
          <p className="page-sub">Live snapshot of incidents, alerts, and service health.</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>Refresh</button>
      </div>

      <div className="stats-grid">
        <DashboardCard label="Total incidents" value={stats.totalIncidents} icon={Activity} tone="default" />
        <DashboardCard label="Open" value={stats.openIncidents} icon={Siren} tone="danger" sub="Needs attention" />
        <DashboardCard label="Acknowledged" value={stats.acknowledgedIncidents} icon={Clock} tone="warn" />
        <DashboardCard label="Resolved" value={stats.resolvedIncidents} icon={CheckCircle2} tone="success" />
        <DashboardCard label="Critical (active)" value={stats.criticalIncidents} icon={AlertTriangle} tone="critical" />
        <DashboardCard label="Total alerts" value={stats.totalAlerts} icon={Bell} tone="info" />
        <DashboardCard label="Total services" value={stats.totalServices} icon={Server} tone="default" />
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Service health</h3>
              <p className="panel-sub">Distribution across all registered services</p>
            </div>
          </div>
          <div className="panel-body">
            {healthTotal === 0 ? (
              <EmptyState title="No services yet" description="Add a service to see health distribution." />
            ) : (
              <div className="health-list">
                {[
                  { key: 'operational', label: 'Operational', color: 'var(--green)' },
                  { key: 'degraded', label: 'Degraded', color: 'var(--amber)' },
                  { key: 'down', label: 'Down', color: 'var(--red)' },
                ].map((item) => (
                  <div className="health-row" key={item.key}>
                    <div className="health-row-top">
                      <span className="health-label"><span className="health-dot" style={{ background: item.color }} />{item.label}</span>
                      <span className="health-count">{health[item.key] || 0} <span className="health-pct">({pct(health[item.key] || 0)}%)</span></span>
                    </div>
                    <div className="health-bar">
                      <div className="health-bar-fill" style={{ width: `${pct(health[item.key] || 0)}%`, background: item.color }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Severity snapshot</h3>
              <p className="panel-sub">From recent incidents</p>
            </div>
          </div>
          <div className="panel-body">
            {(!stats.recentIncidents || stats.recentIncidents.length === 0) ? (
              <EmptyState title="No incident data" description="Severity distribution will appear once incidents exist." />
            ) : (
              <div className="sev-dist">
                {['critical', 'high', 'medium', 'low'].map((sev) => {
                  const count = severityCounts[sev] || 0;
                  const max = Math.max(1, ...Object.values(severityCounts));
                  return (
                    <div className="sev-dist-row" key={sev}>
                      <span className="sev-dist-label">{sev}</span>
                      <div className="sev-dist-bar">
                        <div className={`sev-dist-fill sev-fill-${sev}`} style={{ width: `${(count / max) * 100}%` }} />
                      </div>
                      <span className="sev-dist-count">{count}</span>
                    </div>
                  );
                })}
                {trendEntries.length > 0 && (
                  <div className="trend-block">
                    <p className="trend-title">Recent incident activity</p>
                    <div className="trend-bars">
                      {trendEntries.map(([label, val]) => (
                        <div className="trend-col" key={label}>
                          <div className="trend-bar-wrap">
                            <div className="trend-bar" style={{ height: `${(val / maxTrend) * 100}%` }} />
                          </div>
                          <span className="trend-label">{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Recent incidents</h3>
            <p className="panel-sub">Latest incidents across all services</p>
          </div>
          <Link to="/incidents" className="btn btn-ghost btn-sm">View all</Link>
        </div>
        <div className="panel-body p-0">
          {!stats.recentIncidents || stats.recentIncidents.length === 0 ? (
            <div className="p-4"><EmptyState title="No incidents yet" description="Incidents will appear here when created." /></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-dark-custom align-middle mb-0">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Service</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Assignee</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentIncidents.map((inc) => (
                    <tr key={inc._id}>
                      <td>
                        <Link to={`/incidents/${inc._id}`} className="table-link">{inc.title}</Link>
                      </td>
                      <td className="text-muted-2">{inc.service?.name || '-'}</td>
                      <td><SeverityBadge value={inc.severity} /></td>
                      <td><StatusBadge value={inc.status} /></td>
                      <td className="text-muted-2">{inc.assignedTo?.name || 'Unassigned'}</td>
                      <td className="text-muted-2">{formatRelative(inc.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
