import ReviewForm from './ReviewForm';
import './EditReviewModal.css';

const EditReviewModal = ({ review, onSave, onClose }) => {
  if (!review) return null;

  return (
    <div className="edit-modal-overlay" onClick={onClose}>
      <div className="edit-modal-panel" onClick={(e) => e.stopPropagation()}>
        <button className="edit-modal-close" onClick={onClose} aria-label="Close edit modal">×</button>
        <ReviewForm
          initialData={review}
          onSubmit={onSave}
          submitLabel="Save Changes"
        />
      </div>
    </div>
  );
};

export default EditReviewModal;
