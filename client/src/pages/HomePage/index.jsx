import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getHistory } from '../../services/historyService.js';
import InterviewCard from '../../components/InterviewCard/index.jsx';
import './index.css';

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [allInterviews, setAllInterviews] = useState([]);
  const [recentInterviews, setRecentInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const allData = await getHistory(1, 100);
        setAllInterviews(allData.entries);
        setRecentInterviews(allData.entries.slice(0, 3));
      } catch (error) {
        console.error('Failed to load history:', error.message);
      } finally { setLoading(false); }
    };
    loadHistory();
  }, []);

  const completedCount = allInterviews.filter((i) => i.status === 'completed').length;
  const avgScore = allInterviews.length > 0
    ? Math.round(
        allInterviews.filter((i) => i.overallScore).reduce((sum, i) => sum + i.overallScore, 0) /
        (allInterviews.filter((i) => i.overallScore).length || 1)
      )
    : 0;

  return (
    <div className="home-page">
      <div className="home-welcome">
        <h1>Welcome back, {user?.name || 'there'}</h1>
        <p>Practice makes perfect. Start a new interview or review your progress.</p>
      </div>
      <div className="home-stats">
        <div className="stat-card"><div className="stat-value">{allInterviews.length}</div><div className="stat-label">Total Interviews</div></div>
        <div className="stat-card"><div className="stat-value">{completedCount}</div><div className="stat-label">Completed</div></div>
        <div className="stat-card"><div className="stat-value">{avgScore}%</div><div className="stat-label">Avg Score</div></div>
      </div>
      <div className="home-actions">
        <button className="start-btn" onClick={() => navigate('/setup')}>Start New Interview</button>
      </div>
      {recentInterviews.length > 0 && (
        <div className="home-recent">
          <h2>Recent Interviews</h2>
          <div className="recent-list">
            {recentInterviews.map((i) => (
              <InterviewCard key={i._id} interview={i} onClick={() => navigate(i.status === 'completed' ? `/feedback/${i._id}` : `/interview/${i._id}`)} />
            ))}
          </div>
          {allInterviews.length > 3 && <button className="view-all-btn" onClick={() => navigate('/history')}>View All</button>}
        </div>
      )}
    </div>
  );
}

export default HomePage;
