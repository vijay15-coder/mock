import Interview from '../models/Interview.model.js';
import { askGemini } from './gemini.service.js';
import { generateAudio } from './murf.service.js';
import { parseGeminiJSON } from '../utils/prompts.utils.js';
import {
  GENERATE_QUESTIONS_PROMPT,
  INTERVIEW_GREETING_PROMPT,
  FOLLOW_UP_PROMPT,
  FEEDBACK_PROMPT,
  EVALUATE_CODE_PROMPT,
  buildConversationHistory,
} from '../constants/prompts.js';

export const startInterview = async (userId, role, resumeText, totalQuestions, userName) => {
  // Generate questions from resume
  const questionsPrompt = GENERATE_QUESTIONS_PROMPT(role, resumeText, totalQuestions);
  const questionsResponse = await askGemini(questionsPrompt);
  const generatedQuestions = parseGeminiJSON(questionsResponse);

  // Add intro question at the beginning
  const introQuestion = {
    question: 'Tell me about yourself.',
    type: 'behavioral',
    isCodeQuestion: false,
  };
  const allQuestions = [introQuestion, ...generatedQuestions];

  // Generate greeting
  const greetingPrompt = INTERVIEW_GREETING_PROMPT(role, userName);
  const greetingText = await askGemini(greetingPrompt);

  // Generate greeting audio (non-blocking)
  let greetingAudio = null;
  try {
    greetingAudio = await generateAudio(greetingText);
  } catch (error) {
    console.error('Greeting audio generation failed, proceeding without audio:', error.message);
  }

  // Create interview document
  const interview = await Interview.create({
    userId,
    role,
    totalQuestions: allQuestions.length,
    questions: allQuestions,
    messages: [{ role: 'interviewer', content: greetingText }],
    status: 'active',
  });

  return { interview, greetingAudio, greetingText };
};

export const submitAnswer = async (interviewId, userId, answerText) => {
  const interview = await Interview.findOne({ _id: interviewId, userId });
  if (!interview) {
    const error = new Error('Interview not found');
    error.statusCode = 404;
    throw error;
  }

  // Push candidate's answer
  interview.messages.push({ role: 'candidate', content: answerText });

  const currentIndex = interview.currentQuestionIndex;
  const isLastQuestion = currentIndex >= interview.totalQuestions - 1;

  if (isLastQuestion) {
    interview.messages.push({
      role: 'interviewer',
      content: "Thank you for your answers! That concludes our interview. Let me prepare your feedback.",
    });
    interview.currentQuestionIndex = interview.totalQuestions;
    await interview.save();

    let farewellAudio = null;
    try {
      farewellAudio = await generateAudio("Thank you for your answers! That concludes our interview. Let me prepare your feedback.");
    } catch {}

    return {
      response: "Thank you for your answers! That concludes our interview. Let me prepare your feedback.",
      audio: farewellAudio,
      isComplete: true,
      nextQuestion: null,
    };
  }

  // Build conversation history and generate follow-up
  const history = buildConversationHistory(interview.messages);
  const nextQuestion = interview.questions[currentIndex + 1];
  const remaining = interview.totalQuestions - currentIndex - 1;

  const followUpPrompt = FOLLOW_UP_PROMPT(history, answerText, interview.questions[currentIndex], remaining);
  const followUpResponse = await askGemini(followUpPrompt);

  let parsed;
  try {
    parsed = parseGeminiJSON(followUpResponse);
  } catch {
    parsed = { response: followUpResponse, isComplete: false };
  }

  const aiResponse = parsed.response || followUpResponse;
  interview.messages.push({ role: 'interviewer', content: aiResponse });
  interview.currentQuestionIndex = currentIndex + 1;
  await interview.save();

  let audio = null;
  try {
    audio = await generateAudio(aiResponse);
  } catch {}

  return {
    response: aiResponse,
    audio,
    isComplete: false,
    nextQuestion: nextQuestion,
    isCodeQuestion: nextQuestion?.isCodeQuestion || false,
  };
};

export const submitCode = async (interviewId, userId, code, language, questionIndex) => {
  const interview = await Interview.findOne({ _id: interviewId, userId });
  if (!interview) {
    const error = new Error('Interview not found');
    error.statusCode = 404;
    throw error;
  }

  const question = interview.questions[questionIndex]?.question || 'Unknown question';
  const evalPrompt = EVALUATE_CODE_PROMPT(code, language, question);
  const evalResponse = await askGemini(evalPrompt);

  let evaluation;
  try {
    evaluation = parseGeminiJSON(evalResponse);
  } catch {
    evaluation = { evaluation: evalResponse, score: 5, strengths: [], improvements: [] };
  }

  interview.codeSubmissions.push({
    code,
    language,
    questionIndex,
    evaluation: evaluation.evaluation || JSON.stringify(evaluation),
    score: evaluation.score || 5,
  });
  await interview.save();

  return evaluation;
};

export const endInterview = async (interviewId, userId) => {
  const interview = await Interview.findOne({ _id: interviewId, userId });
  if (!interview) {
    const error = new Error('Interview not found');
    error.statusCode = 404;
    throw error;
  }

  if (interview.status === 'completed' && interview.feedback) {
    return {
      interviewId: interview._id,
      feedback: interview.feedback,
      overallScore: interview.overallScore,
    };
  }

  const codeSummary = interview.codeSubmissions || [];
  const feedbackPrompt = FEEDBACK_PROMPT(interview.messages, codeSummary, interview.role);
  const feedbackResponse = await askGemini(feedbackPrompt);

  let feedback;
  try {
    feedback = parseGeminiJSON(feedbackResponse);
  } catch {
    feedback = {
      categories: {
        technicalKnowledge: { score: 5, comment: 'Unable to generate detailed feedback' },
        problemSolving: { score: 5, comment: 'Unable to generate detailed feedback' },
        communication: { score: 5, comment: 'Unable to generate detailed feedback' },
        codingSkills: { score: 5, comment: 'Unable to generate detailed feedback' },
        overallImpression: { score: 5, comment: 'Unable to generate detailed feedback' },
      },
      overallScore: 50,
      strengths: ['Completed the interview'],
      areasForImprovement: ['Review feedback when available'],
      finalAssessment: feedbackResponse,
    };
  }

  interview.feedback = feedback;
  interview.overallScore = feedback.overallScore || 50;
  interview.status = 'completed';
  await interview.save();

  return {
    interviewId: interview._id,
    feedback,
    overallScore: interview.overallScore,
  };
};

export const getInterviewById = async (interviewId, userId) => {
  const interview = await Interview.findOne({ _id: interviewId, userId }).select('-__v');
  if (!interview) {
    const error = new Error('Interview not found');
    error.statusCode = 404;
    throw error;
  }
  return interview;
};
