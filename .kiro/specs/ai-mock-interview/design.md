# Design Document: AI Mock Interview Platform

## Overview

The AI Mock Interview Platform is a full-stack web application that enables users to practice job interviews with an AI interviewer. Users upload their resume (PDF), configure interview parameters (target role, difficulty level), and engage in a voice-based conversational interview powered by Google Gemini for question generation and contextual follow-ups, AssemblyAI for speech-to-text transcription, and Murf AI for text-to-speech audio output.

The platform follows a three-phase user journey: (1) Resume upload and interview setup via a guided wizard, (2) Real-time AI-driven interview with voice interaction and live coding challenges, and (3) Post-interview feedback with scored performance reports across five categories. All interview data is persisted in MongoDB Atlas, enabling users to review their interview history, track progress over time, and identify areas for improvement.

The architecture is a classic client-server split: a React SPA frontend communicates with an Express.js REST API backend. The backend orchestrates calls to three external AI services (Gemini, AssemblyAI, Murf AI) and manages state in MongoDB. The interview itself operates as a state machine on the frontend (speaking → thinking → listening → farewell), with the backend maintaining conversation history and question progression.

## Architecture

```mermaid
graph TD
    subgraph Frontend ["Frontend (React SPA)"]
        HP[HomePage]
        ISP[InterviewSetupPage]
        IP[InterviewPage]
        FP[FeedbackPage]
        HIP[HistoryPage]
        SVC_I[interviewService.js]
        SVC_H[historyService.js]
    end

    subgraph Backend ["Backend (Express.js)"]
        RC[ResumeController]
        IC[InterviewController]
        HC[HistoryController]
        RS[ResumeService]
        IS[InterviewService]
        AS[AssemblyAIService]
        MS[MurfService]
        GS[GeminiService]
        GC[GeminiConfig]
        PR[Prompts Constants]
    end

    subgraph External ["External Services"]
        GEMINI[Google Gemini API]
        AAI[AssemblyAI API]
        MURF[Murf AI API]
    end

    subgraph Database ["MongoDB Atlas"]
        USERS[(Users Collection)]
        INTERVIEWS[(Interviews Collection)]
        RESUMES[(Resumes Collection)]
    end

    HP & ISP & IP & FP & HIP --> SVC_I & SVC_H
    SVC_I --> RC & IC
    SVC_H --> HC

    RC --> RS
    IC --> IS
    HC --> IS

    RS --> RESUMES
    IS --> INTERVIEWS
    IS --> GS
    IS --> AS
    IS --> MS

    GS --> GC --> GEMINI
    AS --> AAI
    MS --> MURF

    IS --> PR
```

## Sequence Diagrams

### Interview Setup Flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant FE as React Frontend
    participant BE as Express Backend
    participant DB as MongoDB
    participant PDF as pdfjs-dist

    U->>FE: Upload resume PDF
    FE->>BE: POST /api/resume/upload (multipart)
    BE->>PDF: parseResumePDF(buffer)
    PDF-->>BE: extractedText
    BE->>DB: Resume.findOneAndUpdate(userId, {extractedText}, {upsert: true})
    DB-->>BE: Resume document
    BE-->>FE: { success: true, resume }
    FE-->>U: Show setup wizard (role, difficulty)

    U->>FE: Select role, difficulty, start interview
    FE->>BE: POST /api/interview/start { role, difficulty, userId }
    BE->>DB: getResume(userId)
    DB-->>BE: Resume { extractedText }
    BE->>BE: Build GENERATE_QUESTIONS_PROMPT(role, difficulty, extractedText)
    BE->>BE: askGemini(prompt)
    Note over BE: Gemini generates personalized questions
    BE->>BE: Build INTERVIEW_GREETING_PROMPT(role, userName)
    BE->>BE: askGemini(greetingPrompt)
    BE->>BE: generateAudio(greetingText) [try-catch]
    BE->>DB: Create Interview document
    DB-->>BE: Interview { _id, questions, greeting }
    BE-->>FE: { interview, greetingAudio }
    FE-->>U: Interview begins, AI speaks greeting
```

### Interview Loop Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React Frontend
    participant BE as Express Backend
    participant GEM as Gemini API
    participant AAI as AssemblyAI
    participant MURF as Murf AI
    participant DB as MongoDB

    Note over FE: State: SPEAKING (AI asks question)
    FE->>U: Play audio question

    Note over FE: State: LISTENING (User responds)
    U->>FE: Record voice answer
    FE->>BE: POST /api/interview/:id/voice-answer (audio buffer)
    Note over FE: State: THINKING

    BE->>AAI: transcribeAudio(buffer)
    AAI-->>BE: transcribedText

    BE->>DB: Get interview (conversation history)
    BE->>BE: buildConversationHistory(messages, limit=20)
    BE->>BE: Build FOLLOW_UP_PROMPT(history, transcribedText, questions)
    BE->>GEM: askGemini(followUpPrompt)
    GEM-->>BE: { response, nextQuestion, isCodeQuestion }

    BE->>MURF: generateAudio(response)
    MURF-->>BE: base64Audio

    BE->>DB: Update interview (push messages, advance question)
    BE-->>FE: { response, audio, nextQuestion, isCodeQuestion }

    Note over FE: State: SPEAKING (AI responds)
    FE->>U: Play AI response audio

    alt Code Question
        Note over FE: Show Monaco CodeEditor
        U->>FE: Write and submit code
        FE->>BE: POST /api/interview/:id/code { code, language, questionIndex }
        BE->>BE: Build EVALUATE_CODE_PROMPT(code, question)
        BE->>GEM: askGemini(evaluatePrompt)
        GEM-->>BE: { evaluation, score, feedback }
        BE->>DB: Push to codeSubmissions
        BE-->>FE: { evaluation, score }
    end

    Note over U: Loop continues until all questions answered

    U->>FE: End interview
    FE->>BE: POST /api/interview/:id/end
    BE->>DB: Get full interview data
    BE->>BE: Build FEEDBACK_PROMPT(messages, codeSubmissions, role)
    BE->>GEM: askGemini(feedbackPrompt)
    GEM-->>BE: { categories, overallScore, strengths, improvements }
    BE->>DB: Update interview (feedback, status=completed, overallScore)
    BE-->>FE: { feedback }

    Note over FE: State: FAREWELL → Navigate to FeedbackPage
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Resume persistence round-trip

*For any* valid PDF buffer containing extractable text, uploading the PDF and then retrieving the stored resume for the same user should return text equivalent to the originally extracted content.

**Validates: Requirements 1.2, 1.3**

### Property 2: Invalid file rejection

*For any* uploaded file that is not a valid PDF, the Backend should reject the upload and return an error response without persisting any data.

**Validates: Requirement 1.5**

### Property 3: Prompt construction completeness

*For any* combination of role, difficulty, resume text, user name, conversation history, transcribed text, submitted code, and question, every constructed prompt (GENERATE_QUESTIONS_PROMPT, INTERVIEW_GREETING_PROMPT, FOLLOW_UP_PROMPT, EVALUATE_CODE_PROMPT, FEEDBACK_PROMPT) should contain all of its specified input parameters in the output string.

**Validates: Requirements 2.4, 2.5, 4.4, 5.3, 6.3**

### Property 4: Interview document integrity

*For any* set of generated questions and greeting text, the Interview document created in MongoDB should contain all generated questions, the greeting text, and a valid initial state.

**Validates: Requirement 2.7**

### Property 5: State machine valid transitions

*For any* sequence of state transitions in the Interview_State_Machine, only the following transitions should be permitted: speaking → listening, listening → thinking, thinking → speaking, and speaking → farewell. The initial state should be speaking, and farewell should be a terminal state.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**

### Property 6: Conversation history limit

*For any* interview with an arbitrarily long conversation history, the built conversation context passed to the Gemini_Service should contain at most 20 messages.

**Validates: Requirement 4.3**

### Property 7: Voice answer updates messages and advances question index

*For any* voice answer submission during an active interview, the interview document should have exactly two new messages appended (one user message and one AI message) and the question index should advance by one.

**Validates: Requirement 4.6**

### Property 8: Code submission persistence

*For any* code submission during an interview, the interview document's codeSubmissions array should grow by exactly one entry containing the submitted code, language, question index, evaluation, and score.

**Validates: Requirement 5.4**

### Property 9: Feedback report structure

*For any* completed interview, the generated feedback report should contain exactly five category scores, one overall numeric score, at least one strength item, and at least one improvement item.

**Validates: Requirement 6.4**

### Property 10: Interview completion status

*For any* interview that receives an end request and successful feedback generation, the interview document should have its status set to completed and the overall score stored as a numeric value.

**Validates: Requirement 6.5**

### Property 11: History sorted by date descending

*For any* user with multiple completed interviews, the history endpoint should return interviews sorted by date in strictly descending order.

**Validates: Requirement 7.2**

### Property 12: Malformed AI response normalization

*For any* unexpected or malformed response from an external AI service (Gemini, AssemblyAI, or Murf), the Backend should return a normalized error response to the Frontend without exposing raw service error details.

**Validates: Requirement 8.4**
