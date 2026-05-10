export const GENERATE_QUESTIONS_PROMPT = (role, resumeText, totalQuestions) => `You are an expert technical interviewer conducting a ${role} interview.
Analyze the candidate's resume below and generate exactly ${totalQuestions - 1} interview questions.
The FIRST question "Tell me about yourself" is already added — do NOT include it.

RULES:
1. Generate a realistic interview flow like real-world interviews:
   - 1-2 behavioral questions (based on their experience, projects, and past roles from resume)
   - 1-2 technical knowledge questions (specific to the ${role} role)
   - 1 coding question (mark as code question)
2. Questions should progress from easy to hard
3. Each question should be specific and detailed

RESUME:
${resumeText}

Return ONLY a JSON array of objects with this format:
[
  {
    "question": "Your question here",
    "type": "behavioral" | "technical" | "coding",
    "isCodeQuestion": false | true
  }
]`;

export const INTERVIEW_GREETING_PROMPT = (role, userName) => `You are Natalie, a friendly and professional AI interviewer.
Generate a brief, warm greeting for a candidate named ${userName || 'there'} who is interviewing for a ${role} position.
Keep it natural, 2-3 sentences max. Mention the role. End by saying you'll start with "Tell me about yourself."
Return ONLY the greeting text, no JSON.`;

export const FOLLOW_UP_PROMPT = (conversationHistory, currentAnswer, currentQuestion, remainingQuestions) => `You are Natalie, a professional AI interviewer conducting a technical interview.

CONVERSATION SO FAR:
${conversationHistory}

CURRENT QUESTION: ${currentQuestion.question}
CANDIDATE'S ANSWER: ${currentAnswer}
REMAINING QUESTIONS: ${remainingQuestions}

Based on the candidate's answer:
1. Give a brief, natural acknowledgment of their answer (1-2 sentences)
2. If this is the last question, wrap up warmly
3. Otherwise, transition naturally to the next question

Return JSON:
{
  "response": "Your acknowledgment and transition text",
  "isComplete": false
}`;

export const EVALUATE_CODE_PROMPT = (code, language, question) => `You are an expert code reviewer evaluating a candidate's solution.

QUESTION: ${question}
LANGUAGE: ${language}
CODE:
\`\`\`${language}
${code}
\`\`\`

Evaluate the code on:
1. Correctness - Does it solve the problem?
2. Code quality - Is it clean and readable?
3. Efficiency - Time and space complexity
4. Edge cases - Are they handled?

Return JSON:
{
  "evaluation": "Detailed evaluation text",
  "score": 0-10,
  "strengths": ["strength1", "strength2"],
  "improvements": ["improvement1", "improvement2"]
}`;

export const FEEDBACK_PROMPT = (messages, codeSubmissions, role) => {
  const codeSummary = codeSubmissions.length > 0
    ? codeSubmissions.map((s, i) => `Code ${i + 1} (Q: ${s.questionIndex}): ${s.code}\nEvaluation: ${s.evaluation || 'N/A'}`).join('\n\n')
    : 'No code submissions';

  return `You are an expert interview evaluator. Analyze this ${role} interview and provide detailed feedback.

INTERVIEW TRANSCRIPT:
${messages.map(m => `${m.role}: ${m.content}`).join('\n')}

CODE SUBMISSIONS:
${codeSummary}

Provide a comprehensive evaluation. Return JSON:
{
  "categories": {
    "technicalKnowledge": { "score": 0-10, "comment": "..." },
    "problemSolving": { "score": 0-10, "comment": "..." },
    "communication": { "score": 0-10, "comment": "..." },
    "codingSkills": { "score": 0-10, "comment": "..." },
    "overallImpression": { "score": 0-10, "comment": "..." }
  },
  "overallScore": 0-100,
  "strengths": ["strength1", "strength2", "strength3"],
  "areasForImprovement": ["area1", "area2", "area3"],
  "finalAssessment": "Overall assessment paragraph"
}`;
};

export const buildConversationHistory = (messages, limit = 20) => {
  const recentMessages = messages.slice(-limit);
  return recentMessages
    .map(m => `${m.role === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${m.content}`)
    .join('\n');
};
