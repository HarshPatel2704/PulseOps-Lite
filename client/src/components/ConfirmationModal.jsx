const ConfirmationModal = ({ show, title, message, confirmLabel = 'Confirm', confirmTone = 'danger', onConfirm, onCancel, busy }) => {
  if (!show) return null;
  return (
    <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-panel-header">
          <h5>{title}</h5>
        </div>
        <div className="modal-panel-body">
          <p>{message}</p>
        </div>
        <div className="modal-panel-footer">
          <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={`btn btn-${confirmTone}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
