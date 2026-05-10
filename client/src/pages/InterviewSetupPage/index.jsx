import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadResume, getResume, startInterview } from '../../services/interviewService.js';
import toast from 'react-hot-toast';
import './index.css';

const ROLES = ['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Scientist', 'DevOps Engineer', 'Mobile Developer'];
const DIFFICULTIES = [
  { label: 'Easy', questions: 3 },
  { label: 'Medium', questions: 5 },
  { label: 'Hard', questions: 7 },
];

function InterviewSetupPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('');
  const [difficulty, setDifficulty] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const loadResume = async () => {
      try {
        const data = await getResume();
        if (data) {
          setResumeText(data.text);
          setResumeFileName(data.fileName);
        }
      } catch (error) {
        // No resume found - that's okay
      }
    };
    loadResume();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file.');
      return;
    }
    setUploading(true);
    try {
      const data = await uploadResume(file);
      setResumeText(data.text);
      setResumeFileName(data.fileName);
      toast.success('Resume uploaded successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally { setUploading(false); }
  };

  const handleStart = async () => {
    if (!resumeText) { toast.error('Please upload your resume first.'); return; }
    setStarting(true);
    try {
      const data = await startInterview({ role, resumeText, totalQuestions: difficulty.questions });
      navigate(`/interview/${data.interview._id}`, { state: { greetingAudio: data.greetingAudio, greetingText: data.greetingText } });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start interview');
    } finally { setStarting(false); }
  };

  return (
    <div className="setup-page">
      <h1>Interview Setup</h1>
      <div className="setup-steps">
        <span className={`step-indicator ${step === 1 ? 'active' : step > 1 ? 'done' : ''}`}>1. Role</span>
        <span className={`step-indicator ${step === 2 ? 'active' : step > 2 ? 'done' : ''}`}>2. Difficulty</span>
        <span className={`step-indicator ${step === 3 ? 'active' : ''}`}>3. Resume</span>
      </div>
      <div className="setup-card">
        {step === 1 && (
          <>
            <h2>Select Target Role</h2>
            <div className="role-grid">
              {ROLES.map((r) => (
                <div key={r} className={`role-option ${role === r ? 'selected' : ''}`} onClick={() => setRole(r)} role="button" tabIndex={0}>{r}</div>
              ))}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h2>Select Difficulty</h2>
            <div className="difficulty-grid">
              {DIFFICULTIES.map((d) => (
                <div key={d.label} className={`difficulty-option ${difficulty?.label === d.label ? 'selected' : ''}`} onClick={() => setDifficulty(d)} role="button" tabIndex={0}>
                  <div>{d.label}</div>
                  <div className="count">{d.questions}</div>
                  <div>questions</div>
                </div>
              ))}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h2>Upload Resume</h2>
            <div className={`upload-area ${resumeFileName ? 'has-file' : ''}`} onClick={() => fileInputRef.current?.click()}>
              <input ref={fileInputRef} type="file" accept=".pdf" onChange={handleFileUpload} />
              {uploading ? <p>Uploading...</p> : resumeFileName ? <p className="resume-info">{resumeFileName} ✓</p> : <p>Click to upload PDF resume</p>}
            </div>
          </>
        )}
        <div className="setup-nav">
          {step > 1 ? <button className="nav-btn back" onClick={() => setStep(step - 1)}>Back</button> : <div />}
          {step < 3 ? (
            <button className="nav-btn next" onClick={() => setStep(step + 1)} disabled={step === 1 ? !role : !difficulty}>Next</button>
          ) : (
            <button className="nav-btn next" onClick={handleStart} disabled={!resumeText || starting}>{starting ? 'Starting...' : 'Start Interview'}</button>
          )}
        </div>
      </div>
    </div>
  );
}

export default InterviewSetupPage;
