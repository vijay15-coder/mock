// AssemblyAI service - gracefully handles missing API key
// When no key is configured, voice answers are rejected with a helpful message
// The frontend provides a text input fallback
import fs from 'fs';
import path from 'path';
import os from 'os';

const hasAssemblyKey = () => process.env.ASSEMBLYAI_API_KEY && process.env.ASSEMBLYAI_API_KEY !== 'your_assemblyai_api_key';

export const transcribeAudio = async (audioBuffer, originalName) => {
  if (!hasAssemblyKey()) {
    throw new Error('Voice transcription is not configured. Please use the text input to type your answer.');
  }

  const { AssemblyAI } = await import('assemblyai');
  const client = new AssemblyAI({ apiKey: process.env.ASSEMBLYAI_API_KEY });

  const extension = path.extname(originalName) || '.webm';
  const tempPath = path.join(os.tmpdir(), `audio-${Date.now()}${extension}`);

  try {
    fs.writeFileSync(tempPath, audioBuffer);
    const transcript = await client.transcripts.transcribe({ audio: tempPath });

    if (transcript.status === 'error') {
      throw new Error(`Transcription failed: ${transcript.error}`);
    }
    if (!transcript.text) {
      throw new Error('No speech detected in the audio. Please try again.');
    }
    return transcript.text;
  } catch (error) {
    console.error('AssemblyAI transcription error:', error.message);
    throw new Error(error.message.includes('text input') ? error.message : `Transcription failed: ${error.message}`);
  } finally {
    try { fs.unlinkSync(tempPath); } catch {}
  }
};
