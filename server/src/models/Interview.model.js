import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['interviewer', 'candidate'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
}, { _id: false });

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  type: { type: String, enum: ['behavioral', 'technical', 'coding'], default: 'technical' },
  isCodeQuestion: { type: Boolean, default: false },
}, { _id: false });

const codeSubmissionSchema = new mongoose.Schema({
  code: { type: String, required: true },
  language: { type: String, default: 'javascript' },
  questionIndex: { type: Number, required: true },
  evaluation: { type: String },
  score: { type: Number },
}, { _id: false });

const interviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  role: { type: String, required: true },
  totalQuestions: { type: Number, required: true },
  currentQuestionIndex: { type: Number, default: 0 },
  questions: [questionSchema],
  messages: [messageSchema],
  codeSubmissions: [codeSubmissionSchema],
  feedback: { type: mongoose.Schema.Types.Mixed },
  overallScore: { type: Number },
  status: { type: String, enum: ['active', 'completed'], default: 'active' },
}, { timestamps: true });

const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
