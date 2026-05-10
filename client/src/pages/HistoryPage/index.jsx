import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistory, deleteHistoryItem, clearHistory } from '../../services/historyService.js';
import InterviewCard from '../../components/InterviewCard/index.jsx';
import toast from 'react-hot-toast';
import './index.css';

const ITEMS_PER_PAGE = 8;

function HistoryPage() {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEntries, setTotalEntries] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      setLoading(true);
      try {
        const data = await getHistory(page, ITEMS_PER_PAGE);
        setInterviews(data.entries);
        setTotalPages(data.totalPages);
        setTotalEntries(data.totalEntries);
      } catch (error) {
        toast.error('Failed to load history');
      } finally { setLoading(false); }
    };
    loadHistory();
  }, [page]);

  const handleDelete = async (id) => {
    try {
      await deleteHistoryItem(id);
      setInterviews((prev) => prev.filter((i) => i._id !== id));
      setTotalEntries((prev) => prev - 1);
      toast.success('Interview deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleClear = async () => {
    if (!window.confirm('Clear all interview history?')) return;
    try {
      await clearHistory();
      setInterviews([]);
      setTotalEntries(0);
      toast.success('History cleared');
    } catch { toast.error('Failed to clear history'); }
  };

  const handleClick = (interview) => {
    if (interview.status === 'completed') navigate(`/feedback/${interview._id}`);
    else navigate(`/interview/${interview._id}`);
  };

  return (
    <div className="history-page">
      <div className="history-header">
        <div>
          <h1>Interview History</h1>
          <span className="history-meta">{totalEntries} interviews</span>
        </div>
        {interviews.length > 0 && <button className="clear-btn" onClick={handleClear}>Clear All</button>}
      </div>
      {loading ? <p style={{ color: '#999' }}>Loading...</p> : interviews.length === 0 ? (
        <div className="history-empty"><p>No interviews yet. Start your first one!</p></div>
      ) : (
        <>
          <div className="history-list">
            {interviews.map((i) => (
              <InterviewCard key={i._id} interview={i} onClick={() => handleClick(i)} onDelete={handleDelete} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" onClick={() => setPage(page - 1)} disabled={page <= 1}>Prev</button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button key={i + 1} className={`page-btn ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
              ))}
              <button className="page-btn" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default HistoryPage;
