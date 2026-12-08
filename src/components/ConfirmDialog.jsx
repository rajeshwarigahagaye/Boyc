import './ConfirmDialog.css';

/**
 * A reusable confirmation dialog.
 * Props:
 *   isOpen   — boolean
 *   title    — string
 *   message  — string
 *   onConfirm — () => void
 *   onCancel  — () => void
 *   confirmLabel — string (default "Confirm")
 *   confirmDanger — boolean (red button when true)
 */
const ConfirmDialog = ({
  isOpen,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
  confirmDanger = false,
  isLoading = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="confirm-overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="confirm-box">
        <h3 id="confirm-title" className="confirm-title">{title}</h3>
        <p className="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button className="confirm-cancel-btn" onClick={onCancel} disabled={isLoading}>
            Cancel
          </button>
          <button
            className={`confirm-ok-btn ${confirmDanger ? 'danger' : ''}`}
            onClick={onConfirm}
            disabled={isLoading}
            aria-busy={isLoading}
            autoFocus
          >
            {isLoading ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
