import { Router } from 'express';
import {
  startInterview,
  submitTextAnswer,
  submitVoiceAnswer,
  submitCode,
  endInterview,
  getInterview,
  transcribeOnly,
  speakText,
} from '../controllers/interview.controller.js';
import authenticate from '../middleware/auth.middleware.js';
import { uploadAudio } from '../middleware/upload.middleware.js';

const router = Router();

router.use(authenticate);

// Static routes first
router.post('/start', startInterview);
router.post('/transcribe', uploadAudio, transcribeOnly);
router.post('/speak', speakText);

// Dynamic routes
router.get('/:id', getInterview);
router.post('/:id/text-answer', submitTextAnswer);
router.post('/:id/voice-answer', uploadAudio, submitVoiceAnswer);
router.post('/:id/code', submitCode);
router.post('/:id/end', endInterview);

export default router;
