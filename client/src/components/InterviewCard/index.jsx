import { FiTrash2 } from 'react-icons/fi';
import './index.css';

function InterviewCard({ interview, onClick, onDelete }) {
  const date = new Date(interview.createdAt).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <div className="interview-card" onClick={onClick} role="button" tabIndex={0} aria-label={`${interview.role} interview from ${date}`}>
      <div className="interview-card-info">
        <span className="interview-card-role">{interview.role}</span>
        <span className="interview-card-meta">{date} · {interview.totalQuestions} questions</span>
        <span className={`interview-card-status ${interview.status}`}>{interview.status}</span>
      </div>
      <div className="interview-card-actions">
        {interview.overallScore && <span className="interview-card-score">{interview.overallScore}%</span>}
        {onDelete && (
          <button className="interview-card-delete" onClick={(e) => { e.stopPropagation(); onDelete(interview._id); }} aria-label="Delete interview">
            <FiTrash2 />
          </button>
        )}
      </div>
    </div>
  );
}

export default InterviewCard;
