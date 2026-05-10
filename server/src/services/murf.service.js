// Murf AI service - returns null when no API key is configured
// The frontend falls back to browser's Web Speech API for TTS
import axios from 'axios';

const MURF_BASE_URL = 'https://global.api.murf.ai/v1/speech/stream';
const MURF_VOICE_ID = 'en-US-natalie';
const MURF_LOCALE = 'en-US';

const hasMurfKey = () => process.env.MURF_API_KEY && process.env.MURF_API_KEY !== 'your_murf_api_key';

export const streamAudio = async (text, res) => {
  if (!hasMurfKey()) {
    return res.status(200).json({ success: true, data: { text, useWebSpeech: true } });
  }
  try {
    const payload = { text, voiceId: MURF_VOICE_ID, model: 'FALCON', multiNativeLocale: MURF_LOCALE, encodeAsBase64: false, format: 'MP3' };
    const response = await axios.post(MURF_BASE_URL, payload, {
      headers: { 'Content-Type': 'application/json', 'api-key': process.env.MURF_API_KEY },
      responseType: 'stream',
    });
    res.setHeader('Content-Type', 'audio/mpeg');
    response.data.pipe(res);
  } catch (error) {
    console.error('Murf streaming error:', error.message);
    if (!res.headersSent) {
      res.status(200).json({ success: true, data: { text, useWebSpeech: true } });
    }
  }
};

export const generateAudio = async (text) => {
  if (!hasMurfKey()) {
    return null; // Frontend will use Web Speech API
  }
  try {
    const payload = { text: `[pause 1s] ${text}`, voiceId: MURF_VOICE_ID, model: 'FALCON', multiNativeLocale: MURF_LOCALE, encodeAsBase64: true, format: 'MP3' };
    const response = await axios.post(MURF_BASE_URL, payload, {
      headers: { 'Content-Type': 'application/json', 'api-key': process.env.MURF_API_KEY },
      responseType: 'arraybuffer',
    });
    return Buffer.from(response.data).toString('base64');
  } catch (error) {
    console.error('Murf audio generation error:', error.message);
    return null;
  }
};
