import './index.css';

function ScoreCard({ title, score, maxScore = 10, comment }) {
  const percentage = (score / maxScore) * 100;
  const color = percentage >= 70 ? '#22c55e' : percentage >= 40 ? '#eab308' : '#ef4444';

  return (
    <div className="score-card">
      <div className="score-card-header">
        <span className="score-card-title">{title}</span>
        <span className="score-card-value">{score}/{maxScore}</span>
      </div>
      <div className="score-card-bar">
        <div className="score-card-fill" style={{ width: `${percentage}%`, background: color }} />
      </div>
      {comment && <p className="score-card-comment">{comment}</p>}
    </div>
  );
}

export default ScoreCard;
