# Implementation Plan: AI Mock Interview Platform

## Overview

Implement the AI-powered mock interview platform across three functionalities: Resume Upload & Interview Setup, AI Interview Loop, and Feedback & History. Each task builds incrementally, wiring backend services first, then controllers/routes, then frontend logic. All code uses JavaScript (ES modules on server, React on client).

## Tasks

- [x] 1. Gemini AI service and prompt templates (Step 1)
  - [x] 1.1 Create Gemini config and service
    - Create `server/config/geminiConfig.js` with Google Generative AI initialization using `GEMINI_API_KEY`
    - Create `server/services/geminiService.js` exporting `askGemini(prompt)` that calls the Gemini model and returns the text response
    - Create `server/utils/jsonParser.js` utility to safely parse JSON from Gemini responses (strip markdown fences, handle malformed JSON)
    - _Requirements: 2.4, 2.5, 4.4, 5.3, 6.3_

  - [x] 1.2 Create all prompt templates
    - Create `server/prompts/interviewPrompts.js` with all prompt builder functions:
      - `GENERATE_QUESTIONS_PROMPT(role, difficulty, resumeText, totalQuestions)` — returns prompt for generating personalized interview questions as JSON array
      - `INTERVIEW_GREETING_PROMPT(role, userName)` — returns prompt for generating a natural greeting
      - `FOLLOW_UP_PROMPT(conversationHistory, transcribedText, currentQuestion, remainingQuestions)` — returns prompt for contextual follow-up with JSON response format
      - `FEEDBACK_PROMPT(messages, codeSubmissions, role)` — returns prompt for generating structured feedback with 5 categories, strengths, improvements
      - `EVALUATE_CODE_PROMPT(code, language, question)` — returns prompt for evaluating submitted code with JSON response format
      - `buildConversationHistory(messages, limit)` — formats message array into conversation string, capped at `limit` (default 20) messages
    - _Requirements: 2.4, 2.5, 4.3, 4.4, 5.3, 6.3_

  - [ ]* 1.3 Write property tests for prompt construction and conversation history
    - **Property 3: Prompt construction completeness** — verify all input parameters appear in every constructed prompt
    - **Property 6: Conversation history limit** — verify buildConversationHistory never returns more than 20 messages
    - **Validates: Requirements 2.4, 2.5, 4.3, 4.4, 5.3, 6.3**

- [x] 2. Resume upload backend (Step 2)
  - [x] 2.1 Create Resume Mongoose model
    - Create `server/models/Resume.js` with schema: `userId` (ObjectId, ref User, indexed), `fileName` (String), `extractedText` (String), timestamps enabled
    - _Requirements: 1.3_

  - [x] 2.2 Create resume service
    - Create `server/services/resumeService.js` with:
      - `parseResumePDF(buffer)` — use pdfjs-dist to extract text from PDF buffer, concatenate all pages
      - `saveResume(userId, fileName, extractedText)` — upsert resume document by userId
      - `getResume(userId)` — find resume by userId
    - _Requirements: 1.2, 1.3, 1.5, 1.6_

  - [x] 2.3 Create resume controller and routes
    - Create `server/controllers/resumeController.js` with `uploadResume` (parse PDF, save, return resume) and `getResume` (return user's resume)
    - Create `server/routes/resumeRoutes.js` with POST `/upload` (multer memory storage) and GET `/`
    - _Requirements: 1.1, 1.4, 1.5, 1.6_

  - [ ]* 2.4 Write property tests for resume persistence
    - **Property 1: Resume persistence round-trip** — uploading a PDF and retrieving it returns equivalent extracted text
    - **Property 2: Invalid file rejection** — non-PDF files are rejected without persisting data
    - **Validates: Requirements 1.2, 1.3, 1.5**

- [x] 3. Interview model and start interview backend (Step 3)
  - [x] 3.1 Create Interview Mongoose model
    - Create `server/models/Interview.js` with schema: `userId` (ObjectId, ref User), `role` (String), `totalQuestions` (Number), `currentQuestionIndex` (Number, default 0), `questions` (Array), `messages` (Array of {role, content, timestamp}), `codeSubmissions` (Array of {code, language, questionIndex, evaluation, score}), `feedback` (Mixed), `overallScore` (Number), `status` (String, enum: active/completed, default: active), timestamps enabled
    - _Requirements: 2.7_

  - [x] 3.2 Implement startInterview in interview service
    - Create `server/services/interviewService.js` with `startInterview(userId, role, difficulty, totalQuestions)`:
      - Retrieve user resume via resumeService.getResume
      - Generate questions via askGemini with GENERATE_QUESTIONS_PROMPT, parse JSON response
      - Generate greeting via askGemini with INTERVIEW_GREETING_PROMPT
      - Generate greeting audio via murfService.generateAudio (wrapped in try-catch, proceed without audio on failure)
      - Create Interview document in MongoDB with questions, greeting message, initial state
      - Return interview data and greeting audio
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 8.1_

  - [x] 3.3 Create interview controller and routes for start
    - Create `server/controllers/interviewController.js` with `startInterview` handler
    - Create `server/routes/interviewRoutes.js` with POST `/start`
    - Register resume and interview routes in `server/index.js` (or main app file) under `/api/resume` and `/api/interview`
    - _Requirements: 2.2, 2.8_

  - [ ]* 3.4 Write property test for interview document integrity
    - **Property 4: Interview document integrity** — created interview contains all generated questions, greeting, and valid initial state
    - **Validates: Requirement 2.7**

- [x] 4. Checkpoint - Backend foundation
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Frontend interview setup (Step 4)
  - [x] 5.1 Create frontend interview service
    - Create `client/src/services/interviewService.js` with API functions: `uploadResume(formData)`, `getResume()`, `startInterview({ role, difficulty, totalQuestions })`
    - _Requirements: 1.1, 2.2_

  - [x] 5.2 Implement HomePage welcome and start button
    - Implement logic in the existing HomePage component shell: welcome message, "Start Interview" button that navigates to setup page
    - _Requirements: 2.1_

  - [x] 5.3 Implement InterviewSetupPage wizard logic
    - Implement the 3-step wizard logic in the existing InterviewSetupPage shell:
      - Step 1: Role selection from predefined list
      - Step 2: Difficulty level and question count selection
      - Step 3: Resume upload with PDF validation on frontend
    - Wire up API calls: upload resume, then start interview on completion
    - Navigate to InterviewPage on successful interview start
    - _Requirements: 1.1, 2.1, 2.2_

  - [x] 5.4 Add Home and Setup routes in App.jsx
    - Add routes for `/` (HomePage) and `/setup` (InterviewSetupPage) in App.jsx using react-router-dom
    - _Requirements: 2.1_

- [x] 6. AssemblyAI and Murf AI services (Steps 5-6)
  - [x] 6.1 Create AssemblyAI service
    - Create `server/services/assemblyAIService.js` with `transcribeAudio(audioBuffer)`:
      - Save buffer to temp file, call AssemblyAI transcription API, cleanup temp file, return transcribed text
    - _Requirements: 4.2, 8.2_

  - [x] 6.2 Create Murf AI service
    - Create `server/services/murfService.js` with:
      - `streamAudio(text)` — for real-time audio streaming
      - `generateAudio(text)` — returns base64 audio, prepends `[pause 1s]` to text for natural pacing
    - _Requirements: 2.6, 4.5, 8.1_

- [x] 7. Complete interview backend (Step 7)
  - [x] 7.1 Implement remaining interview service functions
    - Add to `server/services/interviewService.js`:
      - `submitAnswer(interviewId, transcribedText)` — build conversation history, call Gemini with FOLLOW_UP_PROMPT, generate audio response, update interview document (push messages, advance questionIndex), return response with audio
      - `submitCode(interviewId, code, language, questionIndex)` — call Gemini with EVALUATE_CODE_PROMPT, parse evaluation, push to codeSubmissions array, return evaluation and score
      - `endInterview(interviewId)` — retrieve full interview data, call Gemini with FEEDBACK_PROMPT, parse feedback (5 categories, strengths, improvements, overallScore), update interview status to completed, store feedback and overallScore
      - `getInterviewById(interviewId)` — retrieve interview document by ID
    - _Requirements: 4.3, 4.4, 4.5, 4.6, 4.7, 5.2, 5.3, 5.4, 5.5, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x] 7.2 Complete interview controller with all handlers
    - Add to `server/controllers/interviewController.js`:
      - `submitTextAnswer` — accept text answer, call submitAnswer
      - `submitVoiceAnswer` — accept audio buffer, transcribe via AssemblyAI, call submitAnswer
      - `submitCode` — accept code submission, call submitCode service
      - `endInterview` — call endInterview service
      - `getInterview` — call getInterviewById service
      - `transcribeOnly` — transcribe audio without submitting answer
      - `speakText` — convert text to audio via Murf
    - _Requirements: 4.1, 4.7, 4.8, 5.2, 5.5, 6.1, 6.6_

  - [x] 7.3 Complete interview routes with all endpoints
    - Add to `server/routes/interviewRoutes.js`:
      - POST `/:id/text-answer`
      - POST `/:id/voice-answer` (with multer)
      - POST `/:id/code`
      - POST `/:id/end`
      - GET `/:id`
      - POST `/transcribe`
      - POST `/speak`
    - _Requirements: 4.1, 5.2, 6.1_

  - [ ]* 7.4 Write property tests for interview answer processing
    - **Property 7: Voice answer updates messages and advances question index** — verify two messages appended and questionIndex incremented
    - **Property 8: Code submission persistence** — verify codeSubmissions grows by one with all required fields
    - **Validates: Requirements 4.6, 5.4**

  - [ ]* 7.5 Write property tests for interview completion
    - **Property 9: Feedback report structure** — verify 5 category scores, overall score, strengths, improvements
    - **Property 10: Interview completion status** — verify status set to completed and overallScore is numeric
    - **Validates: Requirements 6.4, 6.5**

- [x] 8. Checkpoint - Complete backend
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Frontend interview page (Step 8)
  - [x] 9.1 Complete frontend interview service with all API functions
    - Add to `client/src/services/interviewService.js`:
      - `submitTextAnswer(interviewId, text)`
      - `transcribeAudio(interviewId, audioBlob)`
      - `submitCode(interviewId, code, language, questionIndex)`
      - `endInterview(interviewId)`
      - `getInterview(interviewId)`
    - _Requirements: 4.1, 5.2, 6.1_

  - [x] 9.2 Implement AudioPlayer component
    - Implement logic in existing AudioPlayer shell: headless component that converts base64 audio to Blob URL, auto-plays on mount/update, fires `onEnded` callback when playback completes
    - _Requirements: 3.1, 3.4_

  - [x] 9.3 Implement VoiceRecorder component
    - Implement logic in existing VoiceRecorder shell: uses MediaRecorder API with three states (idle, recording, preview), 5-minute recording cap with auto-stop, returns audio blob on submit
    - _Requirements: 3.2, 4.1_

  - [x] 9.4 Implement ConversationalMic component (optional voice mode)
    - Implement logic in existing ConversationalMic shell: uses Web Speech API for real-time speech recognition, auto-submits transcript after 3 seconds of silence
    - _Requirements: 3.2, 4.1_

  - [x] 9.5 Implement InterviewPage state machine and logic
    - Implement the interview flow logic in existing InterviewPage shell:
      - State machine with states: speaking, thinking, listening, farewell
      - Speaking state: play AI audio via AudioPlayer, transition to listening on end
      - Listening state: show VoiceRecorder (or ConversationalMic), on submit transition to thinking
      - Thinking state: send answer to backend, on response transition to speaking
      - Farewell state: call endInterview, navigate to FeedbackPage
      - Handle code questions: show CodeEditor when `isCodeQuestion` is true, submit code via API
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 5.1_

  - [ ]* 9.6 Write property test for state machine transitions
    - **Property 5: State machine valid transitions** — verify only permitted transitions occur and farewell is terminal
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**

  - [x] 9.7 Add interview route in App.jsx
    - Add route for `/interview/:id` (InterviewPage) in App.jsx
    - _Requirements: 3.1_

- [x] 10. Checkpoint - Interview flow complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. History backend (Step 10)
  - [x] 11.1 Create history service
    - Create `server/services/historyService.js` with:
      - `getUserHistory(userId, page, limit)` — query completed interviews for user, sorted by `createdAt` descending, with pagination (skip/limit)
      - `getHistoryItem(interviewId)` — retrieve single interview by ID
      - `deleteHistoryItem(interviewId)` — delete single interview by ID
      - `clearHistory(userId)` — delete all interviews for user
    - _Requirements: 7.1, 7.2, 7.3_

  - [x] 11.2 Create history controller and routes
    - Create `server/controllers/historyController.js` with handlers for getUserHistory, getHistoryItem, deleteHistoryItem, clearHistory
    - Create `server/routes/historyRoutes.js` with GET `/`, DELETE `/clear` (before `/:id`), GET `/:id`, DELETE `/:id`
    - Register history routes in `server/index.js` under `/api/history`
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ]* 11.3 Write property test for history sorting
    - **Property 11: History sorted by date descending** — verify interviews returned in strictly descending date order
    - **Validates: Requirement 7.2**

- [x] 12. Frontend feedback, history, and homepage completion (Step 11)
  - [x] 12.1 Create frontend history service
    - Create `client/src/services/historyService.js` with: `getHistory(page)`, `deleteHistoryItem(interviewId)`, `clearHistory()`
    - _Requirements: 7.1_

  - [x] 12.2 Implement FeedbackPage logic
    - Implement logic in existing FeedbackPage shell:
      - Load interview data by ID from URL params
      - Display 5 ScoreCard components with category scores
      - Display strengths list and areas for improvement list
      - Display overall score
    - _Requirements: 6.7_

  - [x] 12.3 Implement HistoryPage logic
    - Implement logic in existing HistoryPage shell:
      - Load paginated interview history on mount
      - Display InterviewCard components for each interview
      - Implement delete single interview and clear all history
      - Implement pagination controls
      - Smart navigation: clicking an interview navigates to its FeedbackPage
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 12.4 Complete HomePage with stats and recent interviews
    - Enhance HomePage logic:
      - Fetch and display stats: total interviews, completed count, average score
      - Display recent interviews list (last 3-5)
      - "Start Interview" button navigates to setup
    - _Requirements: 7.4_

  - [x] 12.5 Complete App.jsx with all routes
    - Ensure all routes are registered: `/` (Home), `/setup` (Setup), `/interview/:id` (Interview), `/feedback/:id` (Feedback), `/history` (History)
    - Wrap protected routes with ProtectedRoute component
    - _Requirements: 2.1, 3.1, 6.7, 7.1_

- [x] 13. Error handling and normalization
  - [x] 13.1 Add error handling across all backend services
    - Ensure all external AI service calls (Gemini, AssemblyAI, Murf) have try-catch blocks
    - Return normalized error responses without exposing raw service error details
    - Log errors server-side for debugging
    - Handle Murf audio failure gracefully in startInterview (proceed without audio)
    - Handle AssemblyAI transcription failure with descriptive error for re-recording
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [ ]* 13.2 Write property test for malformed AI response handling
    - **Property 12: Malformed AI response normalization** — verify unexpected AI responses produce normalized errors without exposing raw details
    - **Validates: Requirement 8.4**

- [x] 14. Final checkpoint - All features complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- The existing codebase includes auth system, CSS styling, component shells/JSX, Navbar, ProtectedRoute, constants, config, CodeEditor, ScoreCard, and InterviewCard — tasks focus on implementing logic only
