import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getInterview } from '../../services/interviewService.js';
import ScoreCard from '../../components/ScoreCard/index.jsx';
import toast from 'react-hot-toast';
import './index.css';

function FeedbackPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFeedback = async () => {
      try {
        const data = await getInterview(id);
        if (!data.feedback) { toast.error('No feedback available'); navigate('/'); return; }
        setInterview(data);
      } catch (error) {
        toast.error('Failed to load feedback');
        navigate('/');
      } finally { setLoading(false); }
    };
    loadFeedback();
  }, [id, navigate]);

  if (loading) return <div className="feedback-page"><p style={{ color: '#999' }}>Loading feedback...</p></div>;
  if (!interview) return null;

  const fb = interview.feedback;
  const cats = fb?.categories || {};

  return (
    <div className="feedback-page">
      <div className="feedback-header">
        <h1>{interview.role} Interview Feedback</h1>
        <div className="overall-score"><span className="score-big">{fb?.overallScore || 0}</span><span className="score-label">/ 100</span></div>
      </div>
      <div className="score-grid">
        <ScoreCard title="Technical Knowledge" score={cats.technicalKnowledge?.score || 0} comment={cats.technicalKnowledge?.comment} />
        <ScoreCard title="Problem Solving" score={cats.problemSolving?.score || 0} comment={cats.problemSolving?.comment} />
        <ScoreCard title="Communication" score={cats.communication?.score || 0} comment={cats.communication?.comment} />
        <ScoreCard title="Coding Skills" score={cats.codingSkills?.score || 0} comment={cats.codingSkills?.comment} />
        <ScoreCard title="Overall Impression" score={cats.overallImpression?.score || 0} comment={cats.overallImpression?.comment} />
      </div>
      <div className="feedback-sections">
        {fb?.strengths?.length > 0 && (
          <div className="feedback-section">
            <h2>Strengths</h2>
            <ul>{fb.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        )}
        {fb?.areasForImprovement?.length > 0 && (
          <div className="feedback-section">
            <h2>Areas for Improvement</h2>
            <ul>{fb.areasForImprovement.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </div>
        )}
        {fb?.finalAssessment && (
          <div className="feedback-section"><h2>Final Assessment</h2><p>{fb.finalAssessment}</p></div>
        )}
      </div>
      <div className="feedback-actions">
        <button onClick={() => navigate('/')}>Back to Home</button>
        <button onClick={() => navigate('/setup')}>New Interview</button>
      </div>
    </div>
  );
}

export default FeedbackPage;
