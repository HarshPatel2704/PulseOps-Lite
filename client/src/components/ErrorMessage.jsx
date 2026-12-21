import { AlertCircle } from 'lucide-react';

const ErrorMessage = ({ message, onRetry }) => {
  if (!message) return null;
  return (
    <div className="error-banner" role="alert">
      <div className="error-banner-left">
        <AlertCircle size={18} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button className="btn btn-sm btn-outline-light" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
