import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

const generateContent = async (prompt) => {
  try {
    const response = await axios.post(`${OLLAMA_BASE_URL}/api/generate`, {
      model: OLLAMA_MODEL,
      prompt: prompt,
      stream: false,
    });
    return response.data.response;
  } catch (error) {
    console.error("Ollama API Error:", error.message);
    throw new Error(`AI service failed: ${error.message}`);
  }
};

export { generateContent };
