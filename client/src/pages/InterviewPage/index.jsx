import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getInterview, submitTextAnswer, endInterview } from '../../services/interviewService.js';
import AudioPlayer from '../../components/AudioPlayer/index.jsx';
import VoiceRecorder from '../../components/VoiceRecorder/index.jsx';
import CodeEditor from '../../components/CodeEditor/index.jsx';
import { submitCode as submitCodeAPI, transcribeAudio } from '../../services/interviewService.js';
import toast from 'react-hot-toast';
import './index.css';

function InterviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const chatRef = useRef(null);

  const [interview, setInterview] = useState(null);
  const [phase, setPhase] = useState('speaking'); // speaking, listening, thinking, farewell
  const [currentAudio, setCurrentAudio] = useState(null);
  const [currentSpokenText, setCurrentSpokenText] = useState(null);
  const [messages, setMessages] = useState([]);
  const [textInput, setTextInput] = useState('');
  const [ending, setEnding] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadInterview = async () => {
      try {
        const data = await getInterview(id);
        setInterview(data);
        setMessages(data.messages || []);
        if (data.status === 'completed') {
          navigate(`/feedback/${id}`);
          return;
        }
        // Set initial audio from location state or skip
        const greetingAudio = location.state?.greetingAudio;
        const greetingText = location.state?.greetingText || (data.messages?.[0]?.content);
        if (greetingAudio) {
          setCurrentAudio(greetingAudio);
          setPhase('speaking');
        } else if (greetingText) {
          setCurrentSpokenText(greetingText);
          setPhase('speaking');
        } else {
          setPhase('listening');
        }
      } catch (error) {
        toast.error('Failed to load interview');
        navigate('/');
      } finally { setLoading(false); }
    };
    loadInterview();
  }, [id]);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  const handleAudioEnded = () => {
    setPhase('listening');
    // Check if current question is a code question
    if (interview) {
      const idx = interview.currentQuestionIndex || 0;
      const q = interview.questions?.[idx];
      if (q?.isCodeQuestion) setShowCode(true);
      else setShowCode(false);
    }
  };

  const processAnswerResult = (result) => {
    setMessages((prev) => [
      ...prev,
      { role: 'interviewer', content: result.response },
    ]);
    if (result.isComplete) {
      setPhase('farewell');
      return;
    }
    if (result.audio) {
      setCurrentAudio(result.audio);
      setCurrentSpokenText(null);
      setPhase('speaking');
    } else if (result.response) {
      setCurrentAudio(null);
      setCurrentSpokenText(result.response);
      setPhase('speaking');
    } else {
      setPhase('listening');
    }
    if (result.isCodeQuestion) setShowCode(true);
    else setShowCode(false);
    // Update interview state
    setInterview((prev) => prev ? { ...prev, currentQuestionIndex: (prev.currentQuestionIndex || 0) + 1 } : prev);
  };

  const handleVoiceSubmit = async (audioBlob) => {
    setPhase('thinking');
    try {
      const transcription = await transcribeAudio(audioBlob);
      setMessages((prev) => [...prev, { role: 'candidate', content: transcription.text }]);
      const result = await submitTextAnswer(id, transcription.text);
      processAnswerResult(result);
    } catch (error) {
      const msg = error.response?.data?.message || error.message || 'Failed to process answer';
      if (msg.includes('text input')) {
        toast.error('Voice not available. Please type your answer below.');
      } else {
        toast.error(msg);
      }
      setPhase('listening');
    }
  };

  const handleTextSubmit = async () => {
    if (!textInput.trim()) return;
    const text = textInput;
    setTextInput('');
    setMessages((prev) => [...prev, { role: 'candidate', content: text }]);
    setPhase('thinking');
    try {
      const result = await submitTextAnswer(id, text);
      processAnswerResult(result);
    } catch (error) {
      toast.error('Failed to submit answer');
      setPhase('listening');
    }
  };

  const handleCodeSubmit = async (code, language) => {
    setPhase('thinking');
    try {
      const idx = interview?.currentQuestionIndex || 0;
      const result = await submitCodeAPI(id, code, language, idx);
      setMessages((prev) => [...prev, { role: 'candidate', content: `[Code submitted in ${language}]` }]);
      toast.success(`Code score: ${result.score}/10`);
      setShowCode(false);
      // Move to next question by submitting a text answer
      const answerResult = await submitTextAnswer(id, `I submitted my code solution. Here's my approach: ${code.substring(0, 200)}`);
      processAnswerResult(answerResult);
    } catch (error) {
      toast.error('Failed to evaluate code');
      setPhase('listening');
    }
  };

  const handleEndInterview = async () => {
    setEnding(true);
    try {
      await endInterview(id);
      navigate(`/feedback/${id}`);
    } catch (error) {
      toast.error('Failed to generate feedback');
    } finally { setEnding(false); }
  };

  if (loading) return <div className="interview-page"><p style={{ color: '#999' }}>Loading interview...</p></div>;

  const currentQ = interview?.questions?.[interview?.currentQuestionIndex || 0];

  return (
    <div className="interview-page">
      <div className="interview-header">
        <h1>{interview?.role} Interview</h1>
        <span className="interview-progress">Q{(interview?.currentQuestionIndex || 0) + 1} / {interview?.totalQuestions}</span>
        <div className={`interview-status ${phase}`}><span className="dot" />{phase}</div>
      </div>

      <div className="interview-chat" ref={chatRef}>
        {messages.map((m, i) => (
          <div key={i} className={`chat-message ${m.role}`}>
            <div className="role-label">{m.role === 'interviewer' ? 'Natalie (AI)' : 'You'}</div>
            {m.content}
          </div>
        ))}
        {phase === 'thinking' && <p className="thinking-indicator">Natalie is thinking...</p>}
      </div>

      <AudioPlayer audioBase64={currentAudio} spokenText={currentSpokenText} autoPlay={phase === 'speaking'} onEnded={handleAudioEnded} />

      <div className="interview-controls">
        {phase === 'listening' && !showCode && (
          <>
            <VoiceRecorder onTranscriptSubmit={async (text) => {
              setMessages((prev) => [...prev, { role: 'candidate', content: text }]);
              setPhase('thinking');
              try {
                const result = await submitTextAnswer(id, text);
                processAnswerResult(result);
              } catch (error) {
                toast.error('Failed to submit answer');
                setPhase('listening');
              }
            }} />
            <div className="text-input-area">
              <input value={textInput} onChange={(e) => setTextInput(e.target.value)} placeholder="Or type your answer..." onKeyDown={(e) => e.key === 'Enter' && handleTextSubmit()} aria-label="Type your answer" />
              <button onClick={handleTextSubmit} disabled={!textInput.trim()}>Send</button>
            </div>
          </>
        )}
        {showCode && phase === 'listening' && <CodeEditor onSubmit={handleCodeSubmit} />}
        {phase === 'farewell' && (
          <button className="end-btn" onClick={handleEndInterview} disabled={ending}>{ending ? 'Generating feedback...' : 'Get Feedback'}</button>
        )}
        {phase !== 'farewell' && (
          <button className="end-btn" onClick={handleEndInterview} disabled={ending} style={{ background: '#555' }}>{ending ? 'Ending...' : 'End Interview Early'}</button>
        )}
      </div>
    </div>
  );
}

export default InterviewPage;
