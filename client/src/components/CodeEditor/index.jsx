import { useState } from 'react';
import Editor from '@monaco-editor/react';
import { FiSend } from 'react-icons/fi';
import './index.css';

const LANGUAGES = ['javascript', 'python', 'java', 'cpp', 'typescript'];

function CodeEditor({ onSubmit, disabled }) {
  const [code, setCode] = useState('// Write your solution here\n');
  const [language, setLanguage] = useState('javascript');

  const handleSubmit = () => {
    if (onSubmit && code.trim()) onSubmit(code, language);
  };

  return (
    <div className="code-editor-container">
      <div className="code-editor-header">
        <label htmlFor="language-select">Language:</label>
        <select id="language-select" value={language} onChange={(e) => setLanguage(e.target.value)}>
          {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <button className="code-submit-btn" onClick={handleSubmit} disabled={disabled || !code.trim()} aria-label="Submit code">
          <FiSend /> Submit Code
        </button>
      </div>
      <Editor
        height="350px"
        language={language}
        value={code}
        onChange={(v) => setCode(v || '')}
        theme="vs-dark"
        options={{ minimap: { enabled: false }, fontSize: 14, wordWrap: 'on' }}
      />
    </div>
  );
}

export default CodeEditor;
