# Requirements Document

## Introduction

The AI Mock Interview Platform enables users to practice job interviews with an AI interviewer. Users upload a resume (PDF), configure interview parameters (target role, difficulty level), and engage in a voice-based conversational interview. The platform provides post-interview feedback with scored performance reports and maintains interview history for progress tracking. The system is composed of a React SPA frontend, an Express.js REST API backend, MongoDB Atlas for persistence, and three external AI services (Google Gemini, AssemblyAI, Murf AI).

## Glossary

- **Platform**: The AI Mock Interview web application as a whole
- **Frontend**: The React SPA client application
- **Backend**: The Express.js REST API server
- **Resume_Parser**: The backend component that extracts text from uploaded PDF resumes using pdfjs-dist
- **Interview_Service**: The backend service that orchestrates interview lifecycle, question generation, and AI interactions
- **Gemini_Service**: The backend service that communicates with the Google Gemini API for question generation, follow-ups, code evaluation, and feedback
- **AssemblyAI_Service**: The backend service that transcribes user voice audio to text via the AssemblyAI API
- **Murf_Service**: The backend service that converts AI text responses to speech audio via the Murf AI API
- **Interview_State_Machine**: The frontend state machine governing interview phases: speaking, thinking, listening, farewell
- **Setup_Wizard**: The frontend guided flow for resume upload, role selection, and difficulty selection
- **Feedback_Engine**: The backend component that generates scored performance reports from interview data
- **History_Service**: The backend/frontend service for retrieving and displaying past interview records
- **Conversation_History**: The ordered list of user and AI messages exchanged during an interview session

## Requirements

### Requirement 1: Resume Upload and Parsing

**User Story:** As a user, I want to upload my resume as a PDF, so that the AI interviewer can generate personalized questions based on my experience.

#### Acceptance Criteria

1. WHEN a user uploads a PDF file, THE Backend SHALL accept the file via a multipart POST request to `/api/resume/upload`
2. WHEN a valid PDF is received, THE Resume_Parser SHALL extract the text content from the PDF buffer using pdfjs-dist
3. WHEN text extraction succeeds, THE Backend SHALL persist the extracted text by upserting the resume document for the authenticated user in MongoDB
4. WHEN the resume is persisted successfully, THE Backend SHALL return a success response containing the resume data to the Frontend
5. IF the uploaded file is not a valid PDF, THEN THE Backend SHALL return a descriptive error response and reject the upload
6. IF text extraction from the PDF fails, THEN THE Backend SHALL return an error response indicating the parsing failure

### Requirement 2: Interview Setup and Configuration

**User Story:** As a user, I want to select a target role and difficulty level before starting an interview, so that the questions are relevant to my goals.

#### Acceptance Criteria

1. WHEN the resume upload succeeds, THE Frontend SHALL display the Setup_Wizard with role and difficulty selection options
2. WHEN a user selects a role, difficulty, and starts the interview, THE Frontend SHALL send a POST request to `/api/interview/start` with the role, difficulty, and userId
3. WHEN an interview start request is received, THE Interview_Service SHALL retrieve the user's stored resume text from MongoDB
4. WHEN the resume text is retrieved, THE Gemini_Service SHALL generate personalized interview questions using the GENERATE_QUESTIONS_PROMPT built from the role, difficulty, and resume text
5. WHEN questions are generated, THE Gemini_Service SHALL generate an interview greeting using the INTERVIEW_GREETING_PROMPT built from the role and user name
6. WHEN the greeting text is generated, THE Murf_Service SHALL convert the greeting text to audio
7. WHEN all generation steps complete, THE Backend SHALL create an Interview document in MongoDB containing the generated questions, greeting, and initial state
8. WHEN the Interview document is created, THE Backend SHALL return the interview data and greeting audio to the Frontend
9. IF the user has no stored resume, THEN THE Backend SHALL return an error indicating a resume is required before starting an interview

### Requirement 3: Interview State Machine

**User Story:** As a user, I want a structured interview flow with clear phases, so that I know when the AI is speaking, when I should respond, and when the AI is processing.

#### Acceptance Criteria

1. WHEN an interview begins, THE Interview_State_Machine SHALL enter the speaking state and play the AI greeting audio
2. WHEN the AI finishes speaking, THE Interview_State_Machine SHALL transition to the listening state to accept user voice input
3. WHEN the user finishes recording a voice answer, THE Interview_State_Machine SHALL transition to the thinking state while the Backend processes the response
4. WHEN the Backend returns the AI response, THE Interview_State_Machine SHALL transition to the speaking state to play the AI audio response
5. WHEN all interview questions have been answered, THE Interview_State_Machine SHALL transition to the farewell state
6. THE Interview_State_Machine SHALL only permit transitions in the defined order: speaking to listening, listening to thinking, thinking to speaking, and speaking to farewell

### Requirement 4: Voice Answer Processing

**User Story:** As a user, I want to answer interview questions by speaking, so that the experience simulates a real interview conversation.

#### Acceptance Criteria

1. WHEN the user submits a voice recording, THE Frontend SHALL send the audio buffer to the Backend via POST `/api/interview/:id/voice-answer`
2. WHEN a voice answer is received, THE AssemblyAI_Service SHALL transcribe the audio buffer to text
3. WHEN transcription completes, THE Interview_Service SHALL retrieve the interview Conversation_History from MongoDB and build the conversation context with a limit of 20 messages
4. WHEN the conversation context is built, THE Gemini_Service SHALL generate a contextual follow-up response using the FOLLOW_UP_PROMPT with the Conversation_History, transcribed text, and remaining questions
5. WHEN the follow-up response is generated, THE Murf_Service SHALL convert the response text to audio
6. WHEN audio generation completes, THE Backend SHALL update the interview document in MongoDB by pushing the user and AI messages and advancing the question index
7. WHEN the update completes, THE Backend SHALL return the AI response text, audio, next question information, and whether the next question is a code question to the Frontend
8. IF audio transcription fails, THEN THE Backend SHALL return an error response indicating the transcription failure

### Requirement 5: Code Challenge Evaluation

**User Story:** As a user, I want to write and submit code during the interview when a coding question is presented, so that my technical skills can be assessed.

#### Acceptance Criteria

1. WHEN the AI presents a code question, THE Frontend SHALL display a Monaco code editor for the user to write code
2. WHEN the user submits code, THE Frontend SHALL send the code, language, and question index to the Backend via POST `/api/interview/:id/code`
3. WHEN a code submission is received, THE Gemini_Service SHALL evaluate the code using the EVALUATE_CODE_PROMPT built from the submitted code and the associated question
4. WHEN evaluation completes, THE Backend SHALL persist the code submission with its evaluation and score to the interview document's codeSubmissions array in MongoDB
5. WHEN persistence completes, THE Backend SHALL return the evaluation text and score to the Frontend

### Requirement 6: Interview Completion and Feedback Generation

**User Story:** As a user, I want to receive detailed feedback after completing an interview, so that I can understand my strengths and areas for improvement.

#### Acceptance Criteria

1. WHEN the user ends the interview, THE Frontend SHALL send a POST request to `/api/interview/:id/end`
2. WHEN an end-interview request is received, THE Interview_Service SHALL retrieve the full interview data including all messages and code submissions from MongoDB
3. WHEN the full interview data is retrieved, THE Gemini_Service SHALL generate feedback using the FEEDBACK_PROMPT built from the messages, code submissions, and target role
4. WHEN feedback generation completes, THE Feedback_Engine SHALL produce a structured report containing scores across five categories, an overall score, a list of strengths, and a list of areas for improvement
5. WHEN the feedback report is produced, THE Backend SHALL update the interview document in MongoDB with the feedback data, set the status to completed, and store the overall score
6. WHEN the update completes, THE Backend SHALL return the feedback data to the Frontend
7. WHEN feedback is received, THE Frontend SHALL navigate to the FeedbackPage and display the scored performance report

### Requirement 7: Interview History and Progress Tracking

**User Story:** As a user, I want to view my past interviews and track my progress over time, so that I can identify improvement trends.

#### Acceptance Criteria

1. WHEN a user navigates to the history page, THE Frontend SHALL request the user's interview history from the Backend via the History_Service
2. WHEN a history request is received, THE Backend SHALL retrieve all completed interviews for the authenticated user from MongoDB, sorted by date in descending order
3. WHEN interviews are retrieved, THE Backend SHALL return the interview list with pagination support to the Frontend
4. WHEN the history data is received, THE Frontend SHALL display the interview list showing the role, date, overall score, and status for each interview
5. WHEN a user selects a past interview, THE Frontend SHALL display the detailed feedback report for that interview

### Requirement 8: AI Service Error Handling

**User Story:** As a user, I want the platform to handle AI service failures gracefully, so that my interview experience is not abruptly interrupted.

#### Acceptance Criteria

1. IF the Murf_Service fails to generate audio for the greeting, THEN THE Backend SHALL proceed with the interview setup without audio and return a response indicating audio is unavailable
2. IF the AssemblyAI_Service fails to transcribe audio, THEN THE Backend SHALL return a descriptive error to the Frontend so the user can re-record the answer
3. IF the Gemini_Service fails to generate questions or follow-ups, THEN THE Backend SHALL return an error response with a meaningful message to the Frontend
4. IF any external AI service returns an unexpected response format, THEN THE Backend SHALL log the error and return a normalized error response to the Frontend
