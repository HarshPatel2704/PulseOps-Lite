import { Inbox } from 'lucide-react';

const EmptyState = ({ title = 'Nothing here yet', description, action }) => (
  <div className="empty-state">
    <div className="empty-icon">
      <Inbox size={28} />
    </div>
    <h4>{title}</h4>
    {description && <p>{description}</p>}
    {action && <div className="mt-3">{action}</div>}
  </div>
);

export default EmptyState;
