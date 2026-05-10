import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage/index.jsx';
import Navbar from './components/Navbar/index.jsx';
import ProtectedRoute from './components/ProtectedRoute/index.jsx';
import HomePage from './pages/HomePage/index.jsx';
import InterviewSetupPage from './pages/InterviewSetupPage/index.jsx';
import InterviewPage from './pages/InterviewPage/index.jsx';
import FeedbackPage from './pages/FeedbackPage/index.jsx';
import HistoryPage from './pages/HistoryPage/index.jsx';
import { useAuth } from './context/AuthContext.jsx';

function App() {
  const { user } = useAuth();

  return (
    <div className="app-shell">
      {user && <Navbar />}
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <LoginPage />} />
        <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
        <Route path="/setup" element={<ProtectedRoute><InterviewSetupPage /></ProtectedRoute>} />
        <Route path="/interview/:id" element={<ProtectedRoute><InterviewPage /></ProtectedRoute>} />
        <Route path="/feedback/:id" element={<ProtectedRoute><FeedbackPage /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default App;
