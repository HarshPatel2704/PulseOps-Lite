const DashboardCard = ({ label, value, icon: Icon, tone = 'default', sub }) => (
  <div className={`dash-card tone-${tone}`}>
    <div className="dash-card-top">
      <span className="dash-card-label">{label}</span>
      {Icon && (
        <span className={`dash-card-icon tone-${tone}`}>
          <Icon size={18} />
        </span>
      )}
    </div>
    <div className="dash-card-value">{value ?? '-'}</div>
    {sub && <div className="dash-card-sub">{sub}</div>}
  </div>
);

export default DashboardCard;
