import { useState, useEffect } from 'react';

function AudioPlayer({ audioBase64, spokenText, autoPlay, onEnded }) {
  const [audioInstance, setAudioInstance] = useState(null);

  useEffect(() => {
    // If we have base64 audio, play it
    if (audioBase64) {
      if (audioInstance) { audioInstance.pause(); audioInstance.src = ''; }

      try {
        const byteCharacters = atob(audioBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'audio/mpeg' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => { URL.revokeObjectURL(url); if (onEnded) onEnded(); };
        audio.onerror = () => { URL.revokeObjectURL(url); if (onEnded) onEnded(); };
        setAudioInstance(audio);
        if (autoPlay) audio.play().catch(() => { if (onEnded) onEnded(); });
      } catch { if (onEnded) onEnded(); }

      return () => { if (audioInstance) { audioInstance.pause(); audioInstance.src = ''; } };
    }

    // Fallback: use browser's Web Speech API for TTS
    if (spokenText && autoPlay && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.rate = 1;
      utterance.pitch = 1;
      // Try to pick a female English voice
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => v.name.includes('Female') && v.lang.startsWith('en'))
        || voices.find(v => v.lang.startsWith('en-US'))
        || voices.find(v => v.lang.startsWith('en'));
      if (preferred) utterance.voice = preferred;
      utterance.onend = () => { if (onEnded) onEnded(); };
      utterance.onerror = () => { if (onEnded) onEnded(); };
      window.speechSynthesis.speak(utterance);
      return () => window.speechSynthesis.cancel();
    }

    // No audio and no text — just signal done
    if (autoPlay && !audioBase64 && !spokenText) {
      const timer = setTimeout(() => { if (onEnded) onEnded(); }, 500);
      return () => clearTimeout(timer);
    }
  }, [audioBase64, spokenText, autoPlay]);

  return null;
}

export default AudioPlayer;
