import { useState, useRef, useEffect, useCallback } from 'react';
import { FiMic, FiSquare, FiSend } from 'react-icons/fi';
import toast from 'react-hot-toast';
import './index.css';

const MAX_RECORD_TIME = 300;

function VoiceRecorder({ onSubmit, onTranscriptSubmit, disabled }) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
    }
  }, []);

  useEffect(() => {
    let timerId = null;
    if (isRecording) {
      timerId = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev + 1 >= MAX_RECORD_TIME) {
            stopRecording();
            toast.success('Maximum recording time reached (5 minutes).');
            return MAX_RECORD_TIME;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => { if (timerId) clearInterval(timerId); };
  }, [isRecording]);

  const startRecording = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in this browser. Use Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalTranscript = '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += t + ' ';
        } else {
          interim += t;
        }
      }
      setTranscript(finalTranscript.trim());
      setInterimText(interim);
    };

    recognition.onerror = (event) => {
      if (event.error !== 'aborted') {
        console.error('Speech recognition error:', event.error);
      }
    };

    recognition.onend = () => {
      // Auto-restart if still recording (browser sometimes stops)
      if (recognitionRef.current && isRecording) {
        try { recognition.start(); } catch {}
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
    setRecordingTime(0);
    setTranscript('');
    setInterimText('');
  }, []);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null; // prevent auto-restart
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsRecording(false);
    setInterimText('');
  }, []);

  const handleSubmit = () => {
    if (transcript.trim() && onTranscriptSubmit) {
      onTranscriptSubmit(transcript.trim());
      setTranscript('');
      setRecordingTime(0);
    }
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  if (!isSupported) {
    return (
      <div className="voice-recorder">
        <p style={{ color: '#999', fontSize: '0.85rem' }}>Voice not supported in this browser. Use the text input below.</p>
      </div>
    );
  }

  return (
    <div className="voice-recorder">
      <div className="recorder-controls">
        {isRecording ? (
          <>
            <span className="recording-indicator" aria-live="polite">Listening {formatTime(recordingTime)}</span>
            <button className="recorder-btn stop" onClick={stopRecording} aria-label="Stop recording"><FiSquare /></button>
          </>
        ) : (
          <button className="recorder-btn record" onClick={startRecording} disabled={disabled} aria-label="Start recording"><FiMic /> Speak Answer</button>
        )}
      </div>

      {(transcript || interimText) && (
        <div className="transcript-preview">
          <p className="transcript-text">
            {transcript}
            {interimText && <span className="interim-text">{interimText}</span>}
          </p>
        </div>
      )}

      {!isRecording && transcript.trim() && (
        <button className="recorder-btn submit" onClick={handleSubmit} aria-label="Submit answer">
          <FiSend /> Submit Answer
        </button>
      )}
    </div>
  );
}

export default VoiceRecorder;
