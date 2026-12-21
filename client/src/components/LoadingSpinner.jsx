const LoadingSpinner = ({ message = 'Loading...', size = 'md' }) => {
  const dim = size === 'sm' ? 'spinner-border-sm' : '';
  return (
    <div className="loading-state">
      <div className={`spinner-border text-info ${dim}`} role="status">
        <span className="visually-hidden">Loading</span>
      </div>
      {message && <p className="loading-message">{message}</p>}
    </div>
  );
};

export default LoadingSpinner;
