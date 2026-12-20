/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { safeStorage } from './utils/safeStorage';
import { apiUrl, getSafeHttpUrl, getSafePaystackUrl } from './utils/apiBase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  addDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  Timestamp,
  getDoc,
  getDocs,
  deleteDoc,
  serverTimestamp,
  runTransaction,
  getDocFromServer,
  limit,
  writeBatch
} from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, 
  Video, 
  MessageSquare, 
  LogOut, 
  User, 
  Plus, 
  Sparkles, 
  CheckCircle,
  ChevronRight,
  GraduationCap,
  PlusCircle,
  PlayCircle,
  LayoutDashboard,
  BrainCircuit,
  Settings,
  X,
  Download,
  CloudDownload,
  Save,
  CheckCircle2,
  Bell,
  Trash2,
  MessageCircle,
  Bot,
  ClipboardList,
  Trophy,
  History,
  ThumbsUp,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Maximize,
  Check,
  FileText,
  School,
  Search,
  VideoOff,
  UserCheck,
  Zap,
  Loader2,
  AlertCircle,
  Camera,
  MonitorStop,
  Link2,
  XCircle,
  Moon,
  Sun,
  Lock,
  Mail,
  Users,
  WifiOff,
  MinusCircle,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Wallet as WalletIcon,
  Globe,
  Share2,
  Send,
  TrendingUp,
  BarChart2,
  Image as ImageIcon,
  Upload,
  Pencil,
  Eraser,
  Undo2,
  MonitorUp,
  Film,
  Star,
  Radio,
  StopCircle,
  Eye,
  UserPlus
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import confetti from 'canvas-confetti';
import { jsPDF } from 'jspdf';
import { auth, db, OperationType, handleFirestoreError, storage } from './firebase';
import firebaseConfig from '../firebase-applet-config.json';
import { ref, uploadBytes, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { 
  generateLearningPath, 
  getLessonFeedback, 
  generateQuizFromAI, 
  generateCourseFromAI, 
  generateLessonsForExistingCourse,
  generateExamPrep,
  summarizeLesson,
  getAIResponse,
  generateQuizFromLessonContent,
  generatePersonalizedQuizFeedback,
  generateCustomCourseFromAI,
  currentModel,
  updateAIModel,
  toggleWebSearch,
  isWebSearchEnabled,
  GeneratedExamQuestion 
} from './services/aiService';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

// --- Error Boundary ---
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; errorInfo: any }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorInfo: null };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorInfo: error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-800/70 flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-[40px] shadow-xl max-w-lg w-full text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Settings className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">Something went wrong</h2>
            <p className="text-slate-600 dark:text-slate-300 mb-6">We encountered an unexpected error. This might be due to a connection issue or a configuration error.</p>
            <div className="text-left bg-slate-50 dark:bg-slate-800/70 p-4 rounded-2xl overflow-auto text-xs font-mono text-red-500 mb-6 max-h-40">
              {String(this.state.errorInfo)}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button 
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg text-sm"
              >
                Reload Application
              </button>
              <button 
                onClick={async () => {
                  try {
                    if (typeof window !== 'undefined' && 'caches' in window) {
                      const keys = await caches.keys();
                      await Promise.all(keys.map(k => caches.delete(k)));
                    }
                    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
                      const regs = await navigator.serviceWorker.getRegistrations();
                      await Promise.all(regs.map(r => r.unregister()));
                    }
                    safeStorage.clear();
                    if (typeof window !== 'undefined' && window.sessionStorage) {
                      window.sessionStorage.clear();
                    }
                  } catch (e) {}
                  window.location.href = window.location.origin + '/?v=' + Date.now();
                }}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold transition-all text-sm border border-slate-200"
              >
                🔄 Force Update & Purge Cache
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- Types ---
interface Promotion {
  id: string;
  title: string;
  description: string;
  type: 'quiz' | 'challenge';
  target: 'all' | 'premium' | 'ordinary';
  rewardAmount: number;
  timeLimit: number; // in minutes
  pointsRequired: number;
  active: boolean;
  questions?: QuizQuestion[]; // if type is quiz
  challengeData?: string; // if type is challenge
  createdAt: Timestamp;
  createdBy: string;
}

interface Wallet {
  balance: number;
  currency: string;
  lastUpdated: Timestamp;
}

interface WalletTransaction {
  id: string;
  amount: number;
  type: 'credit' | 'debit';
  reason: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt: Timestamp;
}

interface WithdrawalRequest {
  id: string;
  userId: string;
  userEmail: string;
  amount: number;
  tokensAmount?: number;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  rejectionReason?: string;
  status: 'pending' | 'completed' | 'rejected';
  voucherCode?: string;
  processedAt?: Timestamp;
  createdAt: Timestamp;
}

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'teacher' | 'student';
  studentCategory?: 'o_level' | 'a_level' | 'undergraduate' | 'professional' | 'postgraduate';
  preferredCategories?: string[];
  isPremium: boolean;
  premiumUntil?: Timestamp;
  points?: number;
  level?: number;
  badges?: { id: string; name: string; icon: string; description: string; earnedAt: Timestamp }[];
  createdAt: Timestamp;
}

interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  targetAudience: 'o_level' | 'a_level' | 'undergraduate' | 'postgraduate' | 'professional' | 'pre_higher' | 'higher_institution';
  teacherUid: string;
  teacherName?: string;
  thumbnailUrl?: string;
  isLiveNow?: boolean;
  liveUrl?: string;
  liveHostUid?: string;
  liveMode?: '' | 'link' | 'storage_video' | 'studio';
  liveVideoUrl?: string;
  liveTitle?: string;
  liveStartedAt?: number;
  liveLastHeartbeat?: number;
  blocked?: boolean;
  lessonsSeeded?: boolean;
  enrollmentCount?: number;
  subscribersCount?: number;
  isPremium?: boolean;
  priceNgn?: number;
  priceTokens?: number;
  reactionsCount?: number;
  ratingsAvg?: number;
  createdAt: Timestamp;
}

interface Lesson {
  id: string;
  title: string;
  content?: string;
  contentUrl?: string;
  thumbnailUrl?: string;
  type: 'video' | 'document' | 'live';
  courseId: string;
  order: number;
}

interface Question {
  id: string;
  text: string;
  authorUid: string;
  authorName?: string;
  courseId: string;
  lessonId?: string;
  answer?: string;
  teacherUid?: string;
  createdAt: Timestamp;
  answeredAt?: Timestamp;
}

interface Rating {
  id?: string;
  studentUid: string;
  courseId: string;
  rating: number;
  createdAt: Timestamp;
}

interface LessonProgress {
  userId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  timeSpent: number;
  lastWatched: Timestamp;
}

interface LearningPath {
  recommendations: string;
  lastUpdated: Timestamp;
}

interface TeacherApplication {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
}

interface NotificationItem {
  id: string;
  recipientUid: string;
  title: string;
  message: string;
  type: 'message' | 'course_update' | 'teacher_response' | 'system' | 'urgent' | 'path_ready';
  relatedId?: string;
  read: boolean;
  createdAt: Timestamp;
}

interface DirectMessage {
  id: string;
  senderUid: string;
  recipientUid: string;
  participants: string[];
  courseId: string;
  text: string;
  createdAt: Timestamp;
}

interface StudyBuddyMessage {
  id: string;
  userId: string;
  courseId: string;
  role: 'user' | 'model';
  text: string;
  createdAt: Timestamp;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation?: string;
}

interface Quiz {
  id: string;
  courseId: string;
  lessonId?: string;
  title: string;
  questions: QuizQuestion[];
  teacherUid: string;
  createdAt: Timestamp;
}

interface ForumPost {
  id: string;
  courseId: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  title: string;
  content: string;
  likes: string[];
  createdAt: Timestamp;
}

interface ForumComment {
  id: string;
  postId: string;
  courseId: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: Timestamp;
}

interface StudyGroup {
  id: string;
  name: string;
  description: string;
  category: string;
  createdByName: string;
  createdByUid: string;
  members: string[]; // list of user UIDs
  createdAt: Timestamp;
}

interface GroupDiscussion {
  id: string;
  groupId: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  title: string;
  content: string;
  likes: string[];
  createdAt: Timestamp;
}

interface GroupReply {
  id: string;
  discussionId: string;
  groupId: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: Timestamp;
}

interface QuizResult {
  id: string;
  quizId: string;
  studentUid: string;
  teacherUid: string;
  score: number;
  totalQuestions: number;
  aiFeedback?: string;
  completedAt: Timestamp;
}

const BADGES = [
  { id: 'welcome', name: 'New Scholar', icon: '🎓', description: 'Joined the Skolafy community' },
  { id: 'first_quiz', name: 'Quiz Starter', icon: '📝', description: 'Completed your first quiz' },
  { id: 'perfect_score', name: 'Flawless', icon: '⭐', description: 'Get 100% on a quiz' },
  { id: 'five_lessons', name: 'Knowledge Seeker', icon: '📚', description: 'Completed 5 lessons' },
  { id: 'pathfinder', name: 'Pathfinder', icon: '🧭', description: 'Generated an AI Learning Path' },
  { id: 'study_buddy', name: 'Conversationalist', icon: '🤖', description: 'Discussed with AI Study Buddy' },
  { id: 'leader', name: 'Top 10', icon: '🏆', description: 'Reached the top 10 on the leaderboard' },
];

// --- Components ---

const LoadingScreen = () => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center">
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center gap-4"
    >
      <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <h2 className="text-3xl font-black text-indigo-900 tracking-tighter italic">Skolafy</h2>
    </motion.div>
  </div>
);

const PointsAwardedToast = ({ amount, reason }: { amount: number, reason: string }) => (
  <motion.div 
    initial={{ opacity: 0, y: 50, scale: 0.8 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, scale: 0.8 }}
    className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[300] bg-indigo-600 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-indigo-500/50 backdrop-blur-md"
  >
    <div className="bg-white/20 p-2 rounded-xl">
      <Zap className="w-5 h-5 text-yellow-300 fill-yellow-300" />
    </div>
    <div className="flex flex-col">
      <span className="text-[10px] font-black uppercase tracking-widest opacity-70 leading-none mb-1">{reason}</span>
      <span className="text-lg font-black leading-none">+{amount} Points!</span>
    </div>
  </motion.div>
);

const TeacherProfileModal = ({ teacher, isFollowing, onFollow, onViewCourses, onClose }: { 
  teacher: UserProfile, 
  isFollowing: boolean, 
  onFollow: () => void, 
  onViewCourses: () => void,
  onClose: () => void 
}) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[40px] shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="h-32 bg-indigo-600 relative">
            <button onClick={onClose} className="absolute top-6 right-6 p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-all">
                <X className="w-5 h-5" />
            </button>
        </div>
        <div className="px-8 pb-8 -mt-16 flex-1 overflow-y-auto">
            <div className="flex justify-between items-end mb-6">
                            <img 
                                src={teacher.photoURL} 
                                alt={teacher.displayName} 
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-24 h-24 rounded-[32px] border-4 border-white dark:border-slate-800 shadow-xl bg-white dark:bg-slate-900"
                            />
                <div className="flex gap-2">
                    <button 
                        onClick={onFollow}
                        className={`px-6 py-2.5 rounded-2xl font-bold text-sm transition-all shadow-lg active:scale-95 ${
                            isFollowing 
                            ? 'bg-rose-50 text-rose-500 hover:bg-rose-100' 
                            : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-100 dark:shadow-none'
                        }`}
                    >
                        {isFollowing ? 'Unfollow' : 'Follow'}
                    </button>
                </div>
            </div>

            <div className="space-y-6">
                <div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 leading-tight">{teacher.displayName}</h2>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-black text-indigo-500 uppercase tracking-widest bg-indigo-50 px-3 py-1 rounded-full">Academic Expert</span>
                        {teacher.isPremium && <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg flex items-center gap-1"><Sparkles className="w-3 h-3" /> Certified</span>}
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <div className="bg-slate-50 dark:bg-slate-800/70 p-4 rounded-3xl text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Points</p>
                        <p className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">{teacher.points || 0}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/70 p-4 rounded-3xl text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Level</p>
                        <p className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">{teacher.level || 1}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/70 p-4 rounded-3xl text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Badges</p>
                        <p className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">{teacher.badges?.length || 0}</p>
                    </div>
                </div>

                <div className="space-y-3">
                    <h3 className="font-bold text-slate-800 dark:text-slate-100">About the Expert</h3>
                    <p className="text-sm text-slate-500 leading-relaxed font-medium">
                        Dedicated educator specializing in helping students master complex subjects through personalized learning and real-time interaction.
                    </p>
                </div>

                {teacher.badges && teacher.badges.length > 0 && (
                    <div className="space-y-3">
                        <h3 className="font-bold text-slate-800 dark:text-slate-100">Achievements</h3>
                        <div className="flex flex-wrap gap-2">
                            {teacher.badges.map((badge, idx) => (
                                <div 
                                key={`teacher-profile-badge-v2-${badge.id || 'unnamed'}-${idx}`}
                                className="flex items-center gap-2 bg-indigo-50/50 border border-indigo-100 rounded-xl px-3 py-2" title={badge.description}>
                                    <span className="text-lg">{badge.icon}</span>
                                    <span className="text-[10px] font-bold text-indigo-700">{badge.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <button 
                    onClick={onViewCourses}
                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm shadow-xl hover:bg-black transition-all flex items-center justify-center gap-2"
                >
                    <BookOpen className="w-4 h-4" /> Browse Expert's Courses
                </button>
            </div>
        </div>
      </motion.div>
    </div>
  );
};

// --- Constants ---
const EDUCATION_LEVEL_INFO = {
  o_level: { title: 'O-Level / Aspirant', desc: 'JAMB, WAEC, NECO, Post-UTME', icon: <School className="w-6 h-6" /> },
  a_level: { title: 'A-Level / IJMB', desc: 'JUPEB, IJMB, Direct Entry', icon: <GraduationCap className="w-6 h-6" /> },
  undergraduate: { title: 'Undergraduate', desc: 'University & Polytechnic', icon: <BookOpen className="w-6 h-6" /> },
  postgraduate: { title: 'Postgraduate', desc: 'Masters, PGD, PhD', icon: <Trophy className="w-6 h-6" /> },
  professional: { title: 'Professional / Skills', desc: 'ICAN, Coding, Tech Skills', icon: <Zap className="w-6 h-6" /> }
};

const CATEGORY_MAP: Record<string, string[]> = {
  o_level: ['jamb', 'waec', 'post_utme', 'science', 'arts', 'social_sciences', 'mass_comm'],
  a_level: ['jupeb_ijmb', 'direct_entry', 'science', 'arts', 'social_sciences', 'other'],
  undergraduate: ['undergraduate', 'medical', 'nursing', 'pharmacy', 'engineering', 'architecture', 'law', 'accounting', 'business', 'social_sciences', 'mass_comm', 'arts', 'science', 'agriculture'],
  postgraduate: ['postgraduate', 'undergraduate', 'medical', 'engineering', 'law', 'other'],
  professional: ['coding', 'tech_data', 'professional', 'languages', 'creative', 'other']
};

const ALL_CATEGORY_LABELS: Record<string, string> = {
  jamb: "JAMB / UTME",
  waec: "WAEC / WASSCE / NECO",
  post_utme: "Post-UTME",
  jupeb_ijmb: "JUPEB / IJMB",
  direct_entry: "Direct Entry (DE)",
  undergraduate: "General Degree Work",
  postgraduate: "Postgraduate Studies",
  medical: "Medicine & Surgery",
  nursing: "Nursing Science",
  pharmacy: "Pharmacy",
  engineering: "Engineering",
  architecture: "Architecture",
  law: "Law",
  accounting: "Accounting & Finance",
  business: "Business / Management",
  social_sciences: "Social Sciences",
  mass_comm: "Mass Communication",
  arts: "Arts / Humanities",
  science: "Pure & Applied Sciences",
  agriculture: "Agricultural Science",
  coding: "Software / Coding",
  tech_data: "AI & Data Science",
  languages: "Modern Languages",
  creative: "Creative Arts",
  professional: "Professional Certs",
  other: "Other Topics"
};

const COURSE_INTEREST_OPTIONS: { id: string; label: string }[] = [
  { id: 'jamb', label: 'JAMB / UTME' },
  { id: 'waec', label: 'WAEC / NECO' },
  { id: 'science', label: 'Sciences' },
  { id: 'medical', label: 'Medicine & Surgery' },
  { id: 'nursing', label: 'Nursing Science' },
  { id: 'pharmacy', label: 'Pharmacy' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'law', label: 'Law' },
  { id: 'accounting', label: 'Accounting & Finance' },
  { id: 'business', label: 'Business / Mgmt' },
  { id: 'coding', label: 'Software / Coding' },
  { id: 'tech_data', label: 'AI & Data Science' },
  { id: 'arts', label: 'Arts & Humanities' },
  { id: 'mass_comm', label: 'Mass Comm' },
  { id: 'agriculture', label: 'Agriculture' },
  { id: 'languages', label: 'Languages' }
];

const LevelSelectionModal = ({
  initialCategories = [],
  onSelect
}: {
  initialCategories?: string[];
  onSelect: (level: any, preferredCategories: string[]) => void;
}) => {
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialCategories);

  const toggleCategory = (id: string) => {
    setSelectedCategories(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-[200] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-[36px] sm:rounded-[48px] shadow-2xl p-6 sm:p-10 overflow-y-auto max-h-[90vh] relative"
      >
        <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-indigo-50 px-4 py-2 rounded-full mb-4">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-black text-indigo-600 uppercase tracking-widest">
                  {selectedLevel ? 'Step 2 of 2 • Course Interests' : 'Step 1 of 2 • Personalize'}
                </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-slate-100 mb-2">
              {selectedLevel ? 'Which courses interest you?' : "What's your academic level?"}
            </h2>
            <p className="text-slate-500 font-medium text-sm">
              {selectedLevel
                ? 'Choose the types of courses you like so we can recommend the best matches.'
                : "We'll tailor Skolafy's subjects and AI to match your path."}
            </p>
        </div>

        {!selectedLevel ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(Object.entries(EDUCATION_LEVEL_INFO) as [keyof typeof EDUCATION_LEVEL_INFO, any][]).map(([id, info]) => (
                  <button 
                      key={`level-selection-${id}`}
                      type="button"
                      onClick={() => {
                        if (initialCategories.length > 0) {
                          onSelect(id, initialCategories);
                        } else {
                          setSelectedLevel(id);
                        }
                      }}
                      className="p-6 text-left rounded-[32px] border-2 border-slate-100 dark:border-slate-800 hover:border-indigo-600 hover:bg-indigo-50/50 transition-all group flex flex-col items-start gap-4"
                  >
                      <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-600 dark:text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                          {info.icon}
                      </div>
                      <div>
                          <h3 className="font-black text-slate-900 dark:text-slate-100 group-hover:text-indigo-700">{info.title}</h3>
                          <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1">{info.desc}</p>
                      </div>
                  </button>
              ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-center gap-2.5">
              {COURSE_INTEREST_OPTIONS.map((opt) => {
                const active = selectedCategories.includes(opt.id);
                return (
                  <button
                    key={`level-interest-${opt.id}`}
                    type="button"
                    onClick={() => toggleCategory(opt.id)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    {active ? '✓ ' : ''}{opt.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
              <button
                type="button"
                onClick={() => setSelectedLevel(null)}
                className="px-6 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-2xl font-black text-xs uppercase tracking-wider transition-all"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => onSelect(selectedLevel, selectedCategories)}
                className="flex-1 px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg"
              >
                Continue to Skolafy
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

const LeaderboardView = ({ 
  leaderboard, 
  currentUserUid, 
  onClose 
}: { 
  leaderboard: UserProfile[], 
  currentUserUid?: string, 
  onClose: () => void 
}) => {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
      />
      <motion.div 
        initial={{ scale: 0.9, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, y: 20, opacity: 0 }}
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="bg-indigo-600 p-8 text-white relative h-48 flex flex-col justify-end">
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-4 mb-2">
            <div className="bg-white/20 p-3 rounded-2xl">
              <Trophy className="w-8 h-8 text-yellow-300" />
            </div>
            <div>
              <h2 className="text-3xl font-black italic tracking-tighter uppercase leading-none">Global Ranks</h2>
              <p className="text-indigo-100 font-bold text-xs uppercase tracking-widest mt-2">The Skolafy Elite 🎓</p>
            </div>
          </div>
          
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[90%] h-12 bg-white dark:bg-slate-900 shadow-xl rounded-2xl flex items-center justify-around px-6">
            <div className="flex flex-col items-center">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Students</span>
              <span className="text-sm font-black text-slate-800 dark:text-slate-100">50,230</span>
            </div>
            <div className="w-[1px] h-6 bg-slate-100 dark:bg-slate-800" />
            <div className="flex flex-col items-center">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Global Avg.</span>
              <span className="text-sm font-black text-indigo-600">Level 4</span>
            </div>
            <div className="w-[1px] h-6 bg-slate-100 dark:bg-slate-800" />
            <div className="flex flex-col items-center">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Resetting In</span>
              <span className="text-sm font-black text-slate-800 dark:text-slate-100">24d 12h</span>
            </div>
          </div>
        </div>

        <div className="pt-12 pb-6 px-4 overflow-y-auto custom-scrollbar flex-1">
          <div className="space-y-2">
            {leaderboard.map((student, idx) => (
              <div 
                key={`leaderboard-student-${student.uid}-${idx}`}
                onClick={() => {
                  // If we want to view other student profiles, we could set a state here
                }}
                className={`flex items-center justify-between p-4 rounded-3xl transition-all border cursor-pointer ${
                  student.uid === currentUserUid 
                    ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                    : 'bg-white dark:bg-slate-900 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black ${
                    idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                    idx === 1 ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200' :
                    idx === 2 ? 'bg-orange-100 text-orange-700' :
                    'text-slate-400'
                  }`}>
                    {idx + 1}
                  </div>
                  <div className="flex items-center gap-3">
                    <img 
                      src={student.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.uid}`} 
                      alt={student.displayName}
                      className="w-10 h-10 rounded-xl object-cover bg-slate-100 dark:bg-slate-800"
                    />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 leading-none mb-1 flex items-center gap-2">
                        {student.displayName}
                        {student.isPremium && <Sparkles className="w-3 h-3 text-indigo-600" />}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Level {student.level || 1} Scholar</p>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-900 dark:text-slate-100 tabular-nums">{student.points?.toLocaleString() || 0}</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Experience</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

const StudentProfileModal = ({ 
  profile, 
  wallet, 
  walletTransactions, 
  onOpenWithdrawModal, 
  onClose, 
  onLogout,
  reminderEnabled,
  setReminderEnabled,
  reminderTime,
  setReminderTime,
  reminderMessage,
  setReminderMessage,
  onTestNotification,
  isAdmin,
  onCreatePromoClick
}: { 
  profile: UserProfile, 
  wallet: Wallet | null, 
  walletTransactions: WalletTransaction[], 
  onOpenWithdrawModal?: () => void, 
  onClose: () => void, 
  onLogout?: () => void,
  reminderEnabled: boolean,
  setReminderEnabled: (val: boolean) => void,
  reminderTime: string,
  setReminderTime: (val: string) => void,
  reminderMessage: string,
  setReminderMessage: (val: string) => void,
  onTestNotification: () => void,
  isAdmin?: boolean,
  onCreatePromoClick?: () => void
}) => {
  const [showBuyTokens, setShowBuyTokens] = useState(false);
  const [isProcessingBuy, setIsProcessingBuy] = useState(false);
  const [buyTokensError, setBuyTokensError] = useState<string | null>(null);
  const [selectedTokensPackage, setSelectedTokensPackage] = useState<number | 'custom'>(500);
  const [customTokenAmount, setCustomTokenAmount] = useState<number>(500);

  const handleBuyTokensPaystack = async (tokensAmount: number) => {
    setBuyTokensError(null);
    if (!Number.isFinite(tokensAmount) || tokensAmount < 100) {
      setBuyTokensError("Minimum token purchase is 100 Tokens (₦50 NGN).");
      return;
    }
    setIsProcessingBuy(true);
    try {
      const res = await fetch(apiUrl('/api/buy-tokens'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: profile.email,
          tokens: Math.floor(tokensAmount),
          userId: profile.uid
        })
      });
      const data = await res.json();
      const safeUrl = getSafePaystackUrl(data.authorization_url);
      if (safeUrl) {
        window.location.href = safeUrl;
      } else {
        throw new Error(data.error || 'Failed to initiate payment');
      }
    } catch (err: any) {
      console.error("Token purchase failed:", err);
      setBuyTokensError(err.message || "Failed to contact payment engine.");
    } finally {
      setIsProcessingBuy(false);
    }
  };

  const activeTokens = selectedTokensPackage === 'custom' ? customTokenAmount : selectedTokensPackage;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
      />
      <motion.div 
        initial={{ scale: 0.9, y: 20, opacity: 0 }} 
        animate={{ scale: 1, y: 0, opacity: 1 }} 
        exit={{ scale: 0.9, y: 20, opacity: 0 }}
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-[48px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="h-40 bg-indigo-600 relative flex items-center justify-center">
            <button onClick={onClose} className="absolute top-8 right-8 p-3 bg-white/20 hover:bg-white/30 text-white rounded-full transition-all backdrop-blur-sm">
                <X className="w-6 h-6" />
            </button>
            <div className="mt-20 relative">
                <img 
                    src={profile.photoURL} 
                    alt={profile.displayName} 
                    className="w-32 h-32 rounded-[40px] border-8 border-white dark:border-slate-900 shadow-2xl bg-white dark:bg-slate-900 object-cover"
                    referrerPolicy="no-referrer"
                />
                {profile.isPremium && (
                    <div className="absolute -bottom-2 -right-2 bg-amber-400 p-2 rounded-2xl shadow-xl border-4 border-white dark:border-slate-900">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                )}
            </div>
        </div>
        
        <div className="pt-16 pb-10 px-10 overflow-y-auto custom-scrollbar text-center">
            <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 mb-1">{profile.displayName}</h2>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-8">{profile.role === 'teacher' ? 'Certified Expert' : `Level ${profile.level || 1} Scholar`}</p>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[32px] text-center border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Points</p>
                    <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 tracking-tighter">{profile.points?.toLocaleString() || 0}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[32px] text-center border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Scholar Level</p>
                    <p className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">{profile.level || 1}</p>
                </div>
            </div>

            {/* Skolafy Token Wallet Panel */}
            {profile.role === 'teacher' && (
              <div className="bg-gradient-to-br from-indigo-50/50 to-slate-50 dark:from-slate-800/40 dark:to-slate-900/40 border border-indigo-100/50 dark:border-indigo-950 rounded-3xl p-6 mb-8 text-left space-y-4 animate-in fade-in duration-300">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1">Skolafy Wallet Balance</p>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xl">🪙</span>
                      <p className="text-3xl font-black text-indigo-700 dark:text-indigo-400 tracking-tight">{(wallet?.balance || 0).toLocaleString()} <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Tokens</span></p>
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">≈ ₦{((wallet?.balance || 0) / 2).toLocaleString()} NGN (₦1 = 2 Tokens)</p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => { setShowBuyTokens(!showBuyTokens); setBuyTokensError(null); }}
                      className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-[10px] uppercase tracking-wider transition-all shadow-sm active:scale-95 flex items-center gap-1"
                    >
                      Buy Tokens
                    </button>
                    <button 
                      onClick={() => { onClose(); onOpenWithdrawModal?.(); }}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all active:scale-95"
                    >
                      Withdraw
                    </button>
                  </div>
                </div>

                {showBuyTokens && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl space-y-4 animate-in slide-in-from-top-2 duration-300">
                    <div>
                      <h4 className="text-xs font-black uppercase text-indigo-950 dark:text-indigo-400">Funding Center</h4>
                      <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Select a tokens package to purchase via Paystack</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { tokens: 100, price: 50 },
                        { tokens: 500, price: 250 },
                        { tokens: 1000, price: 500 },
                        { tokens: 5000, price: 2500 }
                      ].map(pkg => (
                        <button
                          key={`pkg-${pkg.tokens}`}
                          type="button"
                          onClick={() => { setSelectedTokensPackage(pkg.tokens); setBuyTokensError(null); }}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            selectedTokensPackage === pkg.tokens 
                              ? 'bg-indigo-50 border-indigo-500 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold' 
                              : 'bg-slate-50 border-slate-100 dark:bg-slate-800 hover:bg-slate-100 dark:border-transparent'
                          }`}
                        >
                          <div className="text-xs font-black">🪙 {pkg.tokens.toLocaleString()} Tokens</div>
                          <div className="text-[9px] text-slate-400 uppercase mt-0.5 font-bold">₦{pkg.price.toLocaleString()} NGN</div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => { setSelectedTokensPackage('custom'); setBuyTokensError(null); }}
                        className={`p-3 rounded-xl border text-left transition-all col-span-2 ${
                          selectedTokensPackage === 'custom' 
                            ? 'bg-indigo-50 border-indigo-500 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold' 
                            : 'bg-slate-50 border-slate-100 dark:bg-slate-800 hover:bg-slate-100 dark:border-transparent'
                        }`}
                      >
                        <div className="text-xs font-black">Custom Tokens Amount</div>
                        <div className="text-[9px] text-slate-400 uppercase mt-0.5 font-bold">Specify your own value (min 100 tokens)</div>
                      </button>
                    </div>

                    {selectedTokensPackage === 'custom' && (
                      <div className="space-y-1.5 animate-in fade-in duration-200">
                        <label className="block text-[9px] font-black text-indigo-600 uppercase tracking-widest">Amount of Tokens</label>
                        <input 
                          type="number" 
                          min={100} 
                          max={100000}
                          value={customTokenAmount}
                          onChange={(e) => setCustomTokenAmount(Number(e.target.value))}
                          className="w-full bg-slate-50 dark:bg-slate-800 rounded-xl px-4 py-2 border border-slate-100 outline-none focus:border-indigo-500 font-mono font-bold text-xs"
                        />
                        <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">Cost: ₦{Math.max(0, customTokenAmount / 2).toLocaleString()} NGN</p>
                      </div>
                    )}

                    {buyTokensError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-200 text-[11px] font-medium">
                        {buyTokensError}
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="button"
                        disabled={isProcessingBuy}
                        onClick={() => handleBuyTokensPaystack(activeTokens)}
                        className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all disabled:opacity-50"
                      >
                        {isProcessingBuy ? 'Redirecting to Paystack...' : `Pay ₦${Math.max(0, activeTokens / 2).toLocaleString()} with Paystack`}
                      </button>
                    </div>
                  </div>
                )}

                {walletTransactions && walletTransactions.length > 0 && (
                  <div className="border-t border-indigo-100/30 dark:border-slate-800 pt-4 space-y-2">
                    <p className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Recent Transactions</p>
                    <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1 text-xs">
                      {walletTransactions.slice(0, 3).map((tx, idx) => (
                        <div key={`txn-profile-item-${tx.id || idx}-${idx}`} className="flex justify-between items-center bg-white/60 dark:bg-slate-800/50 p-2 rounded-xl border border-indigo-100/30 dark:border-indigo-900/20">
                          <span className="text-slate-500 dark:text-slate-400 font-medium truncate max-w-[200px]">{tx.reason}</span>
                          <span className={`font-bold font-mono ${tx.type === 'credit' ? 'text-emerald-600' : 'text-rose-500'}`}>
                            {tx.type === 'credit' ? '+' : '-'}🪙{tx.amount.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Daily Study Session Reminders Config panel */}
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 mb-8 text-left space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded-xl">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">Study Session Reminders</h4>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Desktop Notifications</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={reminderEnabled} 
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      setReminderEnabled(enabled);
                      safeStorage.setItem('skolafy_reminder_enabled', enabled ? 'true' : 'false');
                      if (enabled && "Notification" in window && Notification.permission !== "granted") {
                        try {
                          Notification.requestPermission();
                        } catch (err) {}
                      }
                    }} 
                    className="sr-only peer" 
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {reminderEnabled && (
                <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="grid grid-cols-2 gap-4 items-center">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Reminder Daily Time</label>
                      <input 
                        type="time" 
                        value={reminderTime} 
                        onChange={(e) => {
                          setReminderTime(e.target.value);
                          safeStorage.setItem('skolafy_reminder_time', e.target.value);
                        }} 
                        className="w-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 p-3 rounded-xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Quick Verification</label>
                      <button 
                        type="button"
                        onClick={onTestNotification}
                        className="w-full py-3 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/45 text-indigo-600 dark:text-indigo-400 rounded-xl font-bold text-[10px] uppercase tracking-wide transition-all border border-indigo-100/40 dark:border-indigo-900/30 flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Send Test Notification
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Notification Message Customization</label>
                    <input 
                      type="text" 
                      value={reminderMessage} 
                      onChange={(e) => {
                        setReminderMessage(e.target.value);
                        safeStorage.setItem('skolafy_reminder_message', e.target.value);
                      }} 
                      placeholder="e.g. Back to studies, time to earn more wallet cash! 📚"
                      className="w-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 p-3 rounded-xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {profile.badges && profile.badges.length > 0 && (
                <div className="space-y-4">
                    <h3 className="font-black text-slate-900 uppercase tracking-widest text-xs">Achievement Cabinet</h3>
                    <div className="flex flex-wrap justify-center gap-3">
                        {profile.badges.map((badge, idx) => (
                            <div 
                                key={`profile-modal-badge-v2-${badge.id || 'unnamed'}-${idx}`}
                                className="group relative flex flex-col items-center gap-2 p-4 bg-indigo-50/50 rounded-3xl border border-indigo-100 transition-all hover:bg-white hover:shadow-xl hover:-translate-y-1 w-24"
                                title={badge.description}
                            >
                                <span className="text-3xl">{badge.icon}</span>
                                <span className="text-[9px] font-black text-indigo-700 uppercase tracking-wider text-center line-clamp-1">{badge.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            {isAdmin && onCreatePromoClick && (
              <div className="mt-8 bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/20 rounded-3xl p-6 text-left space-y-3">
                <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-500">
                  <Zap className="w-5 h-5 animate-pulse" />
                  <h4 className="font-extrabold text-xs uppercase tracking-wider">Admin Promotion Center</h4>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-semibold">
                  Publish a custom scholarship challenge or interactive quiz contest. This will instantly show up in the scholars' active contests list.
                </p>
                <button 
                  type="button"
                  onClick={() => {
                    onClose();
                    onCreatePromoClick();
                  }}
                  className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-md shadow-amber-500/10 flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Create New Promotion
                </button>
              </div>
            )}

            <button
              onClick={async () => {
                try {
                  if (typeof window !== 'undefined' && 'caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map(k => caches.delete(k)));
                  }
                  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
                    const regs = await navigator.serviceWorker.getRegistrations();
                    await Promise.all(regs.map(r => r.unregister()));
                  }
                  // Clean legacy storage keys
                  const legacyKeys = safeStorage.getAllKeys().filter(k => k.startsWith('refused_update_'));
                  legacyKeys.forEach(k => safeStorage.removeItem(k));
                } catch (e) {}
                window.location.href = window.location.origin + '/?v=' + Date.now();
              }}
              className="mt-6 w-full py-3.5 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-3xl font-black text-xs uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95"
            >
              🔄 Clear Cache & Update PWA App
            </button>

            {onLogout && (
              <button 
                onClick={onLogout}
                className="mt-8 w-full py-4 bg-slate-50 text-rose-500 rounded-3xl font-black text-xs uppercase tracking-[0.2em] border border-rose-100 hover:bg-rose-50 transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow active:scale-95 group"
              >
                <LogOut className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Sign Out from Skolafy
              </button>
            )}

            <div className="mt-10 pt-10 border-t border-slate-100 italic text-slate-400 text-xs font-medium">
                Scholar since {profile.createdAt?.toDate ? profile.createdAt.toDate().toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : (profile.createdAt instanceof Date ? profile.createdAt.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'N/A')}
            </div>
        </div>
      </motion.div>
    </div>
  );
};

const CreatePromotionModal = ({
  onClose,
  onSubmit
}: {
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rewardAmount, setRewardAmount] = useState(1000);
  const [pointsRequired, setPointsRequired] = useState(100);
  const [type, setType] = useState<'quiz' | 'challenge'>('quiz');
  const [target, setTarget] = useState<'all' | 'premium'>('all');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // For quiz type
  const [questions, setQuestions] = useState<any[]>([
    { question: '', options: ['', '', '', ''], correctAnswerIndex: 0, explanation: '' }
  ]);

  const handleAddQuestion = () => {
    setQuestions([...questions, { question: '', options: ['', '', '', ''], correctAnswerIndex: 0, explanation: '' }]);
  };

  const handleRemoveQuestion = (idx: number) => {
    if (questions.length === 1) return;
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const handleQuestionChange = (qIdx: number, field: string, val: any) => {
    const updated = [...questions];
    updated[qIdx] = { ...updated[qIdx], [field]: val };
    setQuestions(updated);
  };

  const handleOptionChange = (qIdx: number, oIdx: number, val: string) => {
    const updated = [...questions];
    const opts = [...updated[qIdx].options];
    opts[oIdx] = val;
    updated[qIdx] = { ...updated[qIdx], options: opts };
    setQuestions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      alert("Please fill in the title and description.");
      return;
    }

    setIsSubmitting(true);
    try {
      const data: any = {
        title,
        description,
        rewardAmount: Number(rewardAmount),
        pointsRequired: Number(pointsRequired),
        type,
        target,
        active: true
      };

      if (type === 'quiz') {
        // Validate questions
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          if (!q.question.trim()) {
            alert(`Please enter a question for question #${i + 1}.`);
            setIsSubmitting(false);
            return;
          }
          for (let j = 0; j < 4; j++) {
            if (!q.options[j].trim()) {
              alert(`Please enter Option ${String.fromCharCode(65 + j)} for question #${i + 1}.`);
              setIsSubmitting(false);
              return;
            }
          }
        }
        data.questions = questions;
      }

      await onSubmit(data);
      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed to create promotion.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={onClose} />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative w-full max-w-2xl bg-white dark:bg-slate-950 rounded-[40px] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center">
              <Zap className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">Create Promotion</h2>
              <p className="text-xs text-slate-500">Build an incentivized learning challenge for Scholars.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Challenge Title</label>
              <input 
                type="text" 
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Mechanical Physics Challenge"
                className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans text-xs font-semibold placeholder:text-slate-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Reward Amount (₦ NGN)</label>
              <input 
                type="number" 
                required
                min="0"
                value={rewardAmount}
                onChange={e => setRewardAmount(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans text-xs font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Description</label>
            <textarea 
              required
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Provide clean outlines regarding this challenge so scholars know what to explore."
              className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans text-xs font-medium placeholder:text-slate-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-300">
            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Points Required To Join</label>
              <input 
                type="number" 
                required
                min="0"
                value={pointsRequired}
                onChange={e => setPointsRequired(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Target Audience</label>
              <select 
                value={target}
                onChange={e => setTarget(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans text-xs font-semibold"
              >
                <option value="all">All Scholars</option>
                <option value="premium">Premium Scholars Only</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 font-sans">Challenge Type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setType('quiz')}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${type === 'quiz' ? 'bg-indigo-50 border-indigo-600 text-indigo-600 dark:bg-slate-800 dark:border-indigo-500 dark:text-indigo-400 font-bold' : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-500'}`}
                >
                  <Trophy className="w-5 h-5" />
                  <span className="text-xs uppercase font-black tracking-wider">Quiz Contest</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType('challenge')}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${type === 'challenge' ? 'bg-indigo-50 border-indigo-600 text-indigo-600 dark:bg-slate-800 dark:border-indigo-500 dark:text-indigo-400 font-bold' : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-500'}`}
                >
                  <Clock className="w-5 h-5" />
                  <span className="text-xs uppercase font-black tracking-wider">Open Challenge</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quiz Builder Segment */}
          {type === 'quiz' && (
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-6 animate-in slide-in-from-top-4 duration-300">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-600" /> Interactive Quiz Creator
                </h3>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Question
                </button>
              </div>

              <div className="space-y-6">
                {questions.map((q, qIdx) => (
                  <div key={`quiz-builder-q-${qIdx}`} className="p-6 bg-slate-50 dark:bg-slate-800/45 rounded-3xl border border-slate-200 dark:border-slate-800/40 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest font-mono">Question #{qIdx + 1}</span>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(qIdx)}
                          className="p-1 px-2.5 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 text-[10px] font-black rounded-lg hover:bg-rose-100 uppercase tracking-widest flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      )}
                    </div>

                    <div>
                      <input 
                        type="text" 
                        required
                        value={q.question}
                        onChange={e => handleQuestionChange(qIdx, 'question', e.target.value)}
                        placeholder={`Question #${qIdx + 1}: eg: What is the principal component of water?`}
                        className="w-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 p-3 rounded-xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-xs font-semibold placeholder:text-slate-400"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {q.options.map((opt, oIdx) => (
                        <div key={`builder-q-${qIdx}-opt-${oIdx}`} className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] font-black text-slate-400 font-mono uppercase shrink-0">{String.fromCharCode(65 + oIdx)}</span>
                          <input 
                            type="text" 
                            required
                            value={opt}
                            onChange={e => handleOptionChange(qIdx, oIdx, e.target.value)}
                            placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                            className="w-full bg-transparent text-slate-800 dark:text-slate-100 outline-none text-xs font-medium"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Correct Option Index</label>
                        <select
                          value={q.correctAnswerIndex}
                          onChange={e => handleQuestionChange(qIdx, 'correctAnswerIndex', Number(e.target.value))}
                          className="w-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 p-3 rounded-xl border border-slate-200 dark:border-slate-800 outline-none text-xs font-semibold"
                        >
                          <option value={0}>Option A</option>
                          <option value={1}>Option B</option>
                          <option value={2}>Option C</option>
                          <option value={3}>Option D</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Brief Explanation on Correct Choice</label>
                        <input 
                          type="text" 
                          required
                          value={q.explanation || ''}
                          onChange={e => handleQuestionChange(qIdx, 'explanation', e.target.value)}
                          placeholder="Why is this answer correct? Explain cleanly."
                          className="w-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 p-3 rounded-xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-xs font-medium placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action button */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-md active:scale-95 disabled:opacity-40"
            >
              {isSubmitting ? "Publishing Challenge..." : "Publish This Scholarship Challenge"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const FloatingChatbot = ({ messages, isLoading, onSend }: { messages: any[], isLoading: boolean, onSend: (t: string) => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isOpen]);

  return (
    <div className="fixed bottom-24 right-6 md:bottom-8 md:right-8 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            key="floating-chatbot-panel"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="absolute bottom-20 right-0 w-[calc(100vw-3rem)] md:w-96 h-[500px] bg-white dark:bg-slate-900 rounded-[40px] shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
          >
            <div className="bg-indigo-600 p-5 text-white flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="font-black text-xs uppercase tracking-widest leading-none mb-0.5">Skolafy AI</p>
                  <p className="text-[10px] text-indigo-200 font-bold">24/7 Global Tutor</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50 dark:bg-slate-950/60">
              {messages.length === 0 && (
                <div className="text-center py-10">
                  <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-950/60 rounded-[28px] flex items-center justify-center mx-auto mb-4 rotate-12">
                    <Sparkles className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-2">How can I help?</h4>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 max-w-[200px] mx-auto leading-relaxed italic">"I'm your global AI tutor. Ask me about your courses, exams, or anything technical!"</p>
                </div>
              )}
              {messages.map((m, idx) => (
                <div key={`global-msg-${idx}`} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-5 py-3 rounded-2xl text-sm font-medium leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-sm rounded-tl-none'}`}>
                     <div className="markdown-body text-xs font-medium">
                       <ReactMarkdown>{m.text}</ReactMarkdown>
                     </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-2xl rounded-tl-none flex gap-1.5 shadow-sm">
                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                </div>
              )}
            </div>
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (input.trim()) {
                  onSend(input);
                  setInput('');
                }
              }}
              className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex gap-2"
            >
              <input 
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Message Skolafy AI..."
                className="flex-1 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border-none rounded-2xl px-5 py-3 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <button 
                type="submit" 
                disabled={isLoading || !input.trim()} 
                className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:grayscale"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 bg-indigo-600 text-white rounded-3xl shadow-2xl flex items-center justify-center hover:scale-110 hover:shadow-indigo-200 dark:hover:shadow-indigo-950/60 active:scale-95 transition-all z-[100]"
      >
        {isOpen ? <X className="w-8 h-8" /> : (
          <div className="relative">
            <MessageCircle className="w-8 h-8" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full border-4 border-indigo-600 animate-ping" />
          </div>
        )}
      </button>
    </div>
  );
};

const LIVE_HEARTBEAT_INTERVAL_MS = 15_000;
const LIVE_TIMEOUT_MS = 60_000;

function isCourseActivelyLive(course: Course | null | undefined, nowMs: number): boolean {
  if (!course || !course.isLiveNow) return false;
  if (typeof course.liveLastHeartbeat !== 'number' || !Number.isFinite(course.liveLastHeartbeat)) {
    return false;
  }
  return nowMs - course.liveLastHeartbeat <= LIVE_TIMEOUT_MS;
}

function getYouTubeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, '');
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = u.pathname.slice(1).split('/')[0];
    } else if (host.endsWith('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) return rawUrl;
      if (u.pathname === '/watch') videoId = u.searchParams.get('v') || '';
      else if (u.pathname.startsWith('/live/')) videoId = u.pathname.split('/live/')[1]?.split('/')[0] || '';
      else if (u.pathname.startsWith('/shorts/')) videoId = u.pathname.split('/shorts/')[1]?.split('/')[0] || '';
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0` : null;
  } catch {
    return null;
  }
}

function isDirectVideoUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  const clean = rawUrl.split('?')[0].toLowerCase();
  if (/\.(mp4|webm|ogg|m4v|mov)$/.test(clean)) return true;
  if (rawUrl.includes('firebasestorage.googleapis.com') && /live_videos|videos|lessons/.test(rawUrl)) return true;
  return false;
}

const LiveCamera = ({ onEnd, compact = false }: { onEnd: () => void; compact?: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function startCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError("Camera API is not available in this browser.");
          return;
        }
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: true
        });
        if (!active) {
          mediaStream.getTracks().forEach(track => track.stop());
          return;
        }
        streamRef.current = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Camera error:", err);
        setError("Could not access camera/microphone. Please ensure permissions are granted.");
      }
    }
    startCamera();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  return (
    <div className={`relative bg-black overflow-hidden aspect-video flex items-center justify-center border-2 border-rose-500 shadow-2xl ${compact ? 'rounded-2xl' : 'rounded-[32px]'}`}>
      {error ? (
        <div className="text-white text-center p-6 bg-rose-500/20 rounded-2xl border border-rose-500/40 backdrop-blur-md">
          <VideoOff className="w-10 h-10 mx-auto mb-3 opacity-70" />
          <p className="font-bold text-sm mb-1">{error}</p>
          <p className="text-xs opacity-70">Check your browser permissions and try again.</p>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
      )}
      <div className="absolute top-3 left-3 flex items-center gap-2 bg-rose-600/90 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-lg">
        <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
        <span className="text-[10px] font-black text-white uppercase tracking-widest">Host Camera Preview</span>
      </div>
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
        <button
          type="button"
          onClick={onEnd}
          className="px-5 py-2 bg-white text-rose-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-50 transition-all shadow-xl flex items-center gap-2 active:scale-95"
        >
          <XCircle className="w-4 h-4" /> Close Camera
        </button>
      </div>
    </div>
  );
};

const LiveScreenShare = ({ onStop }: { onStop: () => void }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function startShare() {
      try {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          setError("Screen sharing is not supported on this browser or device. Use the Whiteboard or a Video Link instead.");
          return;
        }
        const mediaStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
        if (!active) {
          mediaStream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        const videoTrack = mediaStream.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.onended = () => onStop();
        }
      } catch (err: any) {
        console.error("Screen share error:", err);
        setError(err?.name === 'NotAllowedError'
          ? "Screen share permission was declined."
          : "Could not start screen sharing on this device.");
      }
    }
    startShare();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [onStop]);

  return (
    <div className="relative bg-slate-950 rounded-2xl overflow-hidden aspect-video flex items-center justify-center border-2 border-indigo-500 shadow-2xl">
      {error ? (
        <div className="text-white text-center p-6 max-w-sm">
          <MonitorUp className="w-10 h-10 mx-auto mb-3 text-indigo-300 opacity-80" />
          <p className="font-bold text-sm mb-2">{error}</p>
          <button
            type="button"
            onClick={onStop}
            className="mt-2 px-5 py-2 bg-white text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest"
          >
            Back to Whiteboard
          </button>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-contain bg-black"
        />
      )}
      {!error && (
        <>
          <div className="absolute top-3 left-3 flex items-center gap-2 bg-indigo-600/90 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-lg">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">Sharing Screen (Local Preview)</span>
          </div>
          <button
            type="button"
            onClick={onStop}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 px-5 py-2 bg-white text-rose-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center gap-2"
          >
            <MonitorStop className="w-4 h-4" /> Stop Sharing
          </button>
        </>
      )}
    </div>
  );
};

type WhiteboardStroke = {
  tool: 'pen' | 'eraser';
  color: string;
  width: number;
  points: number[];
};

const WHITEBOARD_COLORS = ['#0f172a', '#2563eb', '#dc2626', '#16a34a', '#9333ea'];
const WHITEBOARD_SIZES = [2, 4, 8];

const LiveWhiteboard = ({ courseId, isHost }: { courseId: string; isHost: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<WhiteboardStroke[]>([]);
  const drawingRef = useRef<boolean>(false);
  const activeStrokeRef = useRef<WhiteboardStroke | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [color, setColor] = useState<string>('#0f172a');
  const [brushSize, setBrushSize] = useState<number>(4);
  const [strokeCount, setStrokeCount] = useState<number>(0);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'error'>('synced');

  const drawAllStrokes = useCallback((strokes: WhiteboardStroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle dot grid so the board feels crisp
    ctx.fillStyle = '#e2e8f0';
    for (let gx = 28; gx < canvas.width; gx += 32) {
      for (let gy = 28; gy < canvas.height; gy += 32) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of strokes) {
      if (!s.points || s.points.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = s.tool === 'eraser' ? '#ffffff' : (s.color || '#0f172a');
      ctx.lineWidth = s.tool === 'eraser' ? Math.max(12, s.width * 3) : s.width;
      const x0 = s.points[0] * canvas.width;
      const y0 = s.points[1] * canvas.height;
      ctx.moveTo(x0, y0);
      if (s.points.length === 2) {
        ctx.lineTo(x0 + 0.5, y0 + 0.5);
      } else {
        for (let i = 2; i < s.points.length; i += 2) {
          ctx.lineTo(s.points[i] * canvas.width, s.points[i + 1] * canvas.height);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }, []);

  const pushStrokesToFirestore = useCallback(async (strokes: WhiteboardStroke[]) => {
    if (!isHost || !courseId) return;
    // Keep doc safely bounded inside Firestore's 1MB limit
    let trimmed = strokes.slice(-220);
    let totalCoords = trimmed.reduce((acc, s) => acc + s.points.length, 0);
    while (totalCoords > 16000 && trimmed.length > 1) {
      trimmed = trimmed.slice(1);
      totalCoords = trimmed.reduce((acc, s) => acc + s.points.length, 0);
    }
    setSyncStatus('syncing');
    try {
      await setDoc(doc(db, 'courses', courseId, 'live_state', 'whiteboard'), {
        strokes: trimmed,
        updatedAt: Date.now()
      }, { merge: true });
      setSyncStatus('synced');
    } catch (e) {
      console.error('Whiteboard sync error:', e);
      setSyncStatus('error');
    }
  }, [courseId, isHost]);

  useEffect(() => {
    drawAllStrokes(strokesRef.current);
    const unsub = onSnapshot(
      doc(db, 'courses', courseId, 'live_state', 'whiteboard'),
      (snap) => {
        if (isHost && drawingRef.current) return;
        const data = snap.data();
        const remoteStrokes = Array.isArray(data?.strokes) ? (data.strokes as WhiteboardStroke[]) : [];
        strokesRef.current = remoteStrokes;
        setStrokeCount(remoteStrokes.length);
        drawAllStrokes(remoteStrokes);
      },
      (err) => {
        console.error('Whiteboard listen error:', err);
      }
    );
    return () => {
      unsub();
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [courseId, isHost, drawAllStrokes]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / (rect.width || 1)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / (rect.height || 1)));
    return [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isHost) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = getNormalizedPoint(e);
    const stroke: WhiteboardStroke = {
      tool,
      color,
      width: brushSize,
      points: [x, y]
    };
    drawingRef.current = true;
    activeStrokeRef.current = stroke;
    strokesRef.current = [...strokesRef.current, stroke];
    setStrokeCount(strokesRef.current.length);
    drawAllStrokes(strokesRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isHost || !drawingRef.current || !activeStrokeRef.current) return;
    const [x, y] = getNormalizedPoint(e);
    const pts = activeStrokeRef.current.points;
    const lastX = pts[pts.length - 2];
    const lastY = pts[pts.length - 1];
    // Skip tiny sub-pixel movements to keep strokes compact
    if (Math.hypot(x - lastX, y - lastY) < 0.004) return;
    if (pts.length < 1800) {
      pts.push(x, y);
      drawAllStrokes(strokesRef.current);
      if (!syncTimerRef.current) {
        syncTimerRef.current = window.setTimeout(() => {
          syncTimerRef.current = null;
          pushStrokesToFirestore(strokesRef.current);
        }, 600);
      }
    }
  };

  const handlePointerUp = () => {
    if (!isHost || !drawingRef.current) return;
    drawingRef.current = false;
    activeStrokeRef.current = null;
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    pushStrokesToFirestore(strokesRef.current);
  };

  const handleUndo = () => {
    if (!isHost || strokesRef.current.length === 0) return;
    const next = strokesRef.current.slice(0, -1);
    strokesRef.current = next;
    setStrokeCount(next.length);
    drawAllStrokes(next);
    pushStrokesToFirestore(next);
  };

  const handleClear = () => {
    if (!isHost) return;
    strokesRef.current = [];
    setStrokeCount(0);
    drawAllStrokes([]);
    pushStrokesToFirestore([]);
  };

  return (
    <div className="w-full bg-white rounded-3xl overflow-hidden shadow-2xl border-2 border-white/40 text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
            <Pencil className="w-3 h-3" /> Live Whiteboard
          </span>
          {!isHost && (
            <span className="text-[10px] font-bold text-slate-500">Viewing teacher's board live</span>
          )}
          {isHost && (
            <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
              syncStatus === 'synced' ? 'bg-emerald-50 text-emerald-600' :
              syncStatus === 'syncing' ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
            }`}>
              {syncStatus === 'synced' ? 'Synced Live' : syncStatus === 'syncing' ? 'Syncing...' : 'Sync Error'}
            </span>
          )}
        </div>

        {isHost && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTool('pen')}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                tool === 'pen' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" /> Pencil
            </button>
            <button
              type="button"
              onClick={() => setTool('eraser')}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                tool === 'eraser' ? 'bg-amber-500 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" /> Eraser
            </button>
            <div className="flex items-center gap-1 px-1.5">
              {WHITEBOARD_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => { setColor(c); setTool('pen'); }}
                  aria-label={`Select color ${c}`}
                  className={`w-5 h-5 rounded-full border-2 transition-transform ${
                    tool === 'pen' && color === c ? 'border-slate-900 scale-110' : 'border-white shadow'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-1.5 py-1">
              {WHITEBOARD_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setBrushSize(sz)}
                  className={`w-6 h-5 rounded-lg flex items-center justify-center ${
                    brushSize === sz ? 'bg-indigo-100' : 'hover:bg-slate-100'
                  }`}
                  title={`Brush size ${sz}`}
                >
                  <span className="rounded-full bg-slate-800 block" style={{ width: sz + 3, height: sz + 3 }} />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleUndo}
              disabled={strokeCount === 0}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 text-[10px] font-bold flex items-center gap-1"
              title="Undo last stroke"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={strokeCount === 0}
              className="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 disabled:opacity-40 text-[10px] font-black uppercase tracking-wider"
            >
              Clear
            </button>
          </div>
        )}
      </div>
      <div className="relative w-full aspect-video bg-white select-none">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-full block touch-none ${isHost ? (tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair') : 'cursor-default'}`}
        />
        {strokeCount === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="text-xs font-bold text-slate-400 bg-white/80 px-4 py-2 rounded-full border border-slate-100">
              {isHost ? 'Draw here with your mouse, stylus, or finger — students see it live!' : 'Waiting for teacher to draw on the whiteboard...'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const StarRatingDisplay = ({
  courseRatings,
  size = 'sm'
}: {
  courseRatings: { rating: number }[];
  size?: 'xs' | 'sm';
}) => {
  const count = courseRatings.length;
  const avg = count > 0 ? courseRatings.reduce((acc, r) => acc + r.rating, 0) / count : 0;
  return (
    <div className="inline-flex items-center gap-1">
      <div className={`flex items-center gap-0.5 ${size === 'xs' ? 'text-[11px]' : 'text-sm'}`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className={star <= Math.round(avg) ? 'text-amber-400' : 'text-slate-200'}>
            ★
          </span>
        ))}
      </div>
      <span className={`font-bold text-slate-500 ${size === 'xs' ? 'text-[10px]' : 'text-xs'}`}>
        {count > 0 ? `${avg.toFixed(1)} (${count})` : 'New'}
      </span>
    </div>
  );
};

async function compressImageForUpload(file: File): Promise<Blob | File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxW = 1280;
        const maxH = 720;
        let { width, height } = img;
        if (width > maxW || height > maxH) {
          const ratio = Math.min(maxW / width, maxH / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            resolve(blob || file);
          },
          'image/jpeg',
          0.82
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

async function uploadThumbnailToStorage(file: File, folder: string): Promise<string> {
  const payload = await compressImageForUpload(file);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.[^.]+$/, '');
  const ext = payload instanceof Blob && payload.type === 'image/jpeg' ? 'jpg' : (file.name.split('.').pop() || 'jpg');
  const storageRef = ref(storage, `thumbnails/${folder}/${Date.now()}_${safeName}.${ext}`);
  await uploadBytes(storageRef, payload, {
    contentType: payload.type || file.type || 'image/jpeg'
  });
  return getDownloadURL(storageRef);
}

const LiveBadge = ({ size = 'md' }: { size?: 'sm' | 'md' }) => (
  <span
    className={`inline-flex items-center gap-1 bg-rose-600 text-white font-black uppercase tracking-widest rounded-lg shadow-md shadow-rose-500/30 shrink-0 ${
      size === 'sm' ? 'px-1.5 py-0.5 text-[8px]' : 'px-2.5 py-1 text-[9px]'
    }`}
  >
    <span className={`${size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2'} rounded-full bg-white animate-ping`} />
    LIVE
  </span>
);

const ThumbnailStager = ({
  previewUrl,
  label = 'Thumbnail Image (Optional)',
  onChange,
  disabled = false
}: {
  previewUrl: string | null;
  label?: string;
  onChange: (file: File | null, previewUrl: string | null) => void;
  disabled?: boolean;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!selected) return;
    if (!selected.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    if (selected.size > 15 * 1024 * 1024) {
      setError('Image is too large (max 15 MB).');
      return;
    }
    setError(null);
    const nextUrl = URL.createObjectURL(selected);
    onChange(selected, nextUrl);
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-slate-400 uppercase">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        disabled={disabled}
        onChange={handleFileChange}
        className="hidden"
      />
      {previewUrl ? (
        <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 group">
          <img src={previewUrl} alt="Staged thumbnail preview" className="w-full h-full object-cover" />
          <div className="absolute top-2 left-2">
            <span className="px-2 py-0.5 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-widest rounded-lg shadow">
              Staged
            </span>
          </div>
          <div className="absolute inset-0 bg-slate-900/40 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="px-3.5 py-2 bg-white text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-wider shadow hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" /> Change
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setError(null);
                onChange(null, null);
              }}
              className="px-3.5 py-2 bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow hover:bg-rose-700 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="w-full py-5 px-4 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50/40 rounded-2xl transition-all flex flex-col items-center justify-center gap-1.5 text-center disabled:opacity-50"
        >
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-center text-indigo-600">
            <ImageIcon className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Tap to stage thumbnail from phone or computer</span>
          <span className="text-[10px] text-slate-400 font-medium">JPG, PNG, or WebP (auto-optimized to 16:9 friendly size)</span>
        </button>
      )}
      {error && <p className="text-[11px] font-bold text-rose-600">{error}</p>}
    </div>
  );
};

const VideoPlayer = ({ 
  url, 
  poster,
  onComplete 
}: { 
  url?: string, 
  poster?: string,
  onComplete: () => void 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef<any>(null);

  if (!url) {
    return (
      <div className="aspect-video bg-slate-900 rounded-[32px] flex flex-col items-center justify-center text-center p-8 border border-slate-800">
        <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 border border-white/10">
          <VideoOff className="w-8 h-8 text-slate-500" />
        </div>
        <h4 className="text-white font-bold mb-2">No Video Source Available</h4>
        <p className="text-slate-500 text-sm max-w-xs mb-6">This lesson might be a live session or a text-based instruction. Check the course forum or ask the teacher for more details.</p>
        <button 
          onClick={onComplete}
          className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all"
        >
          Mark Lesson as Viewed
        </button>
      </div>
    );
  }

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const total = videoRef.current.duration;
      if (total > 0) {
        setProgress((current / total) * 100);
        // Mark as complete if watched more than 90%
        if (current / total > 0.9) {
          onComplete();
        }
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) setDuration(videoRef.current.duration);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = (parseFloat(e.target.value) / 100) * duration;
    if (videoRef.current) videoRef.current.currentTime = time;
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) videoRef.current.volume = val;
    if (val === 0) setIsMuted(true);
    else setIsMuted(false);
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) document.exitFullscreen();
      else videoRef.current.parentElement?.requestFullscreen();
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000);
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, []);

  return (
    <div 
      className="relative group bg-black rounded-3xl overflow-hidden aspect-video flex items-center justify-center cursor-pointer shadow-2xl border border-slate-200"
      onMouseMove={handleMouseMove}
      onClick={togglePlay}
    >
      <video
        ref={videoRef}
        src={url}
        poster={poster}
        className="w-full h-full object-contain"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        playsInline
      />

      <AnimatePresence>
        {(showControls || !isPlaying) && (
          <motion.div 
            key="video-controls-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Play/Pause Overlay */}
            {!isPlaying && (
                <div key="play-pause-icon-overlay" className="absolute inset-0 flex items-center justify-center">
                    <motion.div 
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className="w-20 h-20 bg-indigo-600 rounded-full flex items-center justify-center shadow-2xl"
                    >
                        <Play className="text-white w-10 h-10 ml-1" />
                    </motion.div>
                </div>
            )}

            {/* Progress Bar */}
            <div className="w-full mb-4 group/progress relative">
              <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={handleSeek}
                className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:h-2 transition-all outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <button onClick={togglePlay} className="text-white hover:text-indigo-400 transition-colors outline-none">
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                </button>
                
                <div className="flex items-center gap-2 group/volume relative">
                  <button onClick={toggleMute} className="text-white hover:text-indigo-400 transition-colors outline-none">
                    {isMuted || volume === 0 ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={volume}
                    onChange={handleVolumeChange}
                    className="hidden sm:block w-0 group-hover/volume:w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white transition-all outline-none"
                  />
                </div>

                <div className="text-white text-xs font-bold tabular-nums">
                  {formatTime(videoRef.current?.currentTime || 0)} <span className="text-white/40 mx-1">/</span> {formatTime(duration)}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button onClick={toggleFullscreen} className="text-white hover:text-indigo-400 transition-colors outline-none">
                  <Maximize className="w-6 h-6" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const InstallGuideModal = ({ 
  isOpen, 
  onClose, 
  handleInstall, 
  deferredPrompt 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  handleInstall: () => void; 
  deferredPrompt: any; 
}) => {
  if (!isOpen) return null;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
  const isIframe = window.self !== window.top;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-2xl p-6 relative overflow-hidden"
      >
        {/* Styled header card decoration banner */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600" />
        
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 transition-all font-bold cursor-pointer"
        >
          ✕
        </button>

        <div className="text-center mt-3">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-50 text-indigo-600 rounded-2xl text-2xl mb-4 leading-none select-none">
            ⬇️
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-2">Install Skolafy Academy</h3>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            Get the full-featured, lightning-fast application directly on your device with offline support.
          </p>
        </div>

        {/* Dynamic State Selection */}
        {isIframe ? (
          <div className="bg-indigo-50/50 rounded-2xl border border-indigo-100 dark:border-indigo-900/60 p-4.5 mb-6 text-center">
            <h4 className="font-extrabold text-sm text-indigo-950 uppercase tracking-wider mb-2 flex items-center justify-center gap-1.5">
              <span>🔗</span> Inside App Preview Frame
            </h4>
            <p className="text-xs text-indigo-900 dark:text-indigo-200 leading-relaxed mb-4">
              To automatically trigger standard installation, you must open the applet directly in a new dedicated tab, bypassing the preview frame.
            </p>
            <button
              onClick={() => {
                onClose();
                window.open(window.location.href, '_blank', 'noopener,noreferrer');
              }}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs uppercase tracking-widest rounded-xl shadow-md cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              Open in New Tab ↗️
            </button>
          </div>
        ) : deferredPrompt ? (
          <div className="bg-emerald-50/50 rounded-2xl border border-emerald-100 p-4.5 mb-6 text-center">
            <h4 className="font-extrabold text-sm text-emerald-950 uppercase tracking-wider mb-2 flex items-center justify-center gap-1.5">
              <span>⚡</span> Setup is Ready!
            </h4>
            <p className="text-xs text-emerald-900 leading-relaxed mb-4 font-medium">
              Your browser has verified installation criteria and is ready to store Skolafy on your device.
            </p>
            <button
              onClick={() => {
                onClose();
                handleInstall();
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs uppercase tracking-widest rounded-xl shadow-md cursor-pointer transition-all flex items-center justify-center gap-2 animate-bounce"
            >
              Start Auto Installation ⬇️
            </button>
          </div>
        ) : isIOS ? (
          <div className="space-y-4 mb-6">
            <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
              <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <span></span> iOS / Safari Guide
              </h4>
              <ol className="list-decimal list-inside text-xs text-slate-600 space-y-2 leading-relaxed">
                <li>Tap Safari’s <strong>Share button</strong> (<span className="text-indigo-600 font-bold">📤</span>) in the browser bottom bar.</li>
                <li>Scroll down and select <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-bold">Add to Home Screen</span> (➕).</li>
                <li>Tap <strong>Add</strong> in the top-right corner to complete.</li>
              </ol>
            </div>
            <p className="text-[11px] text-slate-400 text-center leading-tight">
              On Apple iOS devices, standard browsers require adding the app to your Home Screen manually through Safari.
            </p>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
              <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <span>🤖</span> Browser Install Manual Trigger
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">
                If the automated prompt did not start or was dismissed, you can initiate it directly via your browser's menu:
              </p>
              <ol className="list-decimal list-inside text-xs text-slate-600 space-y-2 leading-relaxed">
                <li>Tap the <strong>browser Menu</strong> (<span className="font-extrabold">⠇</span> or <span className="font-extrabold">⋯</span>) in the top-right corner.</li>
                <li>Select <span className="font-bold bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-indigo-700">Install app</span> or <span className="font-bold bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-indigo-700">Add to Home screen</span>.</li>
                <li>Accept the browser prompt to automatically complete installation!</li>
              </ol>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl text-xs font-black uppercase tracking-wider transition-all border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            Cool, got it!
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const LandingPage = ({ 
  onSignIn, 
  onEmailSignUp,
  onEmailSignIn,
  onResetPassword,
  authError,
  authNotice,
  onClearAuthFeedback,
  isSigningIn, 
  handleInstall, 
  isStandalone, 
  installInfo 
}: { 
  onSignIn: () => void; 
  onEmailSignUp: (name: string, email: string, pass: string, preferredCategories: string[]) => void;
  onEmailSignIn: (email: string, pass: string) => void;
  onResetPassword: (email: string) => void;
  authError: string | null;
  authNotice: string | null;
  onClearAuthFeedback: () => void;
  isSigningIn: boolean; 
  handleInstall: () => void; 
  isStandalone: boolean; 
  installInfo: string | null; 
}) => {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [signupStep, setSignupStep] = useState<1 | 2>(1);
  const [emailName, setEmailName] = useState('');
  const [emailVal, setEmailVal] = useState('');
  const [passwordVal, setPasswordVal] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const toggleInterest = (id: string) => {
    setSelectedInterests(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = emailVal.trim();
    if (!cleanedEmail || !passwordVal) {
      return;
    }
    if (authMode === 'signup') {
      if (!emailName.trim()) return;
      if (signupStep === 1) {
        onClearAuthFeedback();
        setSignupStep(2);
        return;
      }
      onEmailSignUp(emailName.trim(), cleanedEmail, passwordVal, selectedInterests);
    } else {
      onEmailSignIn(cleanedEmail, passwordVal);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans relative">
      <header className="fixed top-0 w-full z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-lg text-xl leading-none">
            💡
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 italic leading-none">Skolafy</span>
            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] leading-none">Academy 🎓</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {!isStandalone && (
            <button 
              onClick={handleInstall}
              className="flex items-center gap-2 px-4 py-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest hover:bg-indigo-50 rounded-xl transition-all"
            >
              <Download className="w-4 h-4 mr-1" /> Install App 🔘
            </button>
          )}
          <button 
            onClick={() => { setAuthMode('login'); setShowAuthModal(true); }}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full font-medium transition-all shadow-lg shadow-indigo-200"
          >
            Get Started
          </button>
        </div>
      </header>

      <main className="pt-32 pb-24 px-6">
        <div className="max-w-6xl mx-auto text-center">
          <motion.div
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ duration: 0.6 }}
          >
            <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 dark:text-slate-100 mb-6 leading-tight">
              Personalized Learning <br />
              <span className="text-indigo-600">Empowered by AI</span>
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed font-medium">
              Connect students and teachers in a seamless learning ecosystem. 
              AI-driven insights help every student find their unique path to mastery.
            </p>
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
              <button 
                onClick={() => { setAuthMode('signup'); setShowAuthModal(true); }}
                className="w-full sm:w-auto px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-lg font-extrabold shadow-xl shadow-indigo-200 transition-all flex items-center justify-center gap-2"
              >
                Start Learning Now <ChevronRight className="w-5 h-5 font-bold" />
              </button>
              {!isStandalone && (
                <button 
                  onClick={handleInstall}
                  className="w-full sm:w-auto px-8 py-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-2xl text-lg font-extrabold transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5 text-indigo-600" /> Install Skolafy 🔘
                </button>
              )}
            </div>
          </motion.div>

          <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Video, title: "Video Lessons", desc: "Teachers post high-quality content directly to their courses." },
              { icon: BrainCircuit, title: "AI Paths", desc: "Instantly generated learning recommendations based on student performance." },
              { icon: MessageSquare, title: "Direct Q&A", desc: "Instant feedback from AI and personal answers from teachers." }
            ].map((feature, i) => (
              <motion.div 
                key={`home-feature-${i}`}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-8 bg-slate-50 dark:bg-slate-800/70 rounded-3xl text-left border border-slate-100 dark:border-slate-800"
              >
                <div className="bg-indigo-100 w-12 h-12 rounded-xl flex items-center justify-center mb-6">
                  <feature.icon className="text-indigo-600 w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </main>

      {/* Elegant Global Floating PWA Install Banner inside Landing Page */}
      {!isStandalone && (
        <div className="fixed bottom-6 left-4 right-4 md:left-8 md:right-auto md:max-w-md z-[120] bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 text-white p-4.5 rounded-3xl shadow-2xl border border-indigo-500/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 rounded-2xl leading-none text-lg shrink-0">
              🔘
            </div>
            <div className="text-left">
              <h4 className="font-extrabold text-xs uppercase tracking-wider mb-0.5 whitespace-nowrap">Install Skolafy App 🔘</h4>
              <p className="text-[10.5px] text-indigo-100 font-medium leading-tight">
                {installInfo ? (
                  <span className="text-amber-400 font-bold animate-pulse">{installInfo}</span>
                ) : (
                  "Install for fast, offline-resilient access."
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleInstall}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-xl transition-all shadow-md active:scale-95 whitespace-nowrap animate-bounce"
            >
              Install 🔘
            </button>
          </div>
        </div>
      )}

      {/* Interactive Modal for Authentication Selection (Google, Email/Password) */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAuthModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            
            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-950 rounded-3xl p-6 sm:p-8 border border-slate-100 dark:border-slate-900 shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar z-10 animate-fade-in"
            >
              {/* Close Button */}
              <button 
                onClick={() => setShowAuthModal(false)}
                className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-5">
                <div className="inline-block bg-indigo-50 dark:bg-indigo-950/40 p-3.5 rounded-2xl mb-3 text-indigo-600 dark:text-indigo-400 text-2xl">
                  🎓
                </div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                  {authMode === 'login' ? 'Welcome Back!' : signupStep === 1 ? 'Create Your Account' : 'Pick Your Course Interests'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                  {authMode === 'login'
                    ? 'Access your classrooms, lessons, and personalized paths.'
                    : signupStep === 1
                    ? 'Step 1 of 2 — Enter your account details.'
                    : 'Step 2 of 2 — Choose the types of courses you like.'}
                </p>
              </div>

              {/* Mode Toggle Tabs */}
              <div className="flex bg-slate-50 dark:bg-slate-900 p-1 rounded-2xl border border-slate-100 dark:border-slate-800/60 mb-5">
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); setSignupStep(1); onClearAuthFeedback(); }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${authMode === 'login' ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('signup'); setSignupStep(1); onClearAuthFeedback(); }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${authMode === 'signup' ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                  Sign Up
                </button>
              </div>

              {authError && (
                <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200 text-xs font-medium leading-relaxed flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{authError}</span>
                </div>
              )}

              {authNotice && (
                <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-200 text-xs font-medium leading-relaxed flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  <span>{authNotice}</span>
                </div>
              )}

              {/* Email Credentials & Course Interests Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {(authMode === 'login' || signupStep === 1) ? (
                  <>
                    {authMode === 'signup' && (
                      <div className="relative">
                        <label className="block text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider mb-1.5 ml-1">Full Name</label>
                        <div className="relative">
                          <User className="absolute left-4 top-3 text-slate-400 dark:text-slate-500 w-4 h-4" />
                          <input
                            type="text"
                            placeholder="e.g. John Doe"
                            required
                            value={emailName}
                            onChange={(e) => { setEmailName(e.target.value); if (authError) onClearAuthFeedback(); }}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/60 rounded-2xl py-2.5 pl-11 pr-4 text-xs font-medium placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/30 transition-all text-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>
                    )}

                    <div className="relative">
                      <label className="block text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider mb-1.5 ml-1">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-3 text-slate-400 dark:text-slate-500 w-4 h-4" />
                        <input
                          type="email"
                          placeholder="e.g. name@example.com"
                          required
                          value={emailVal}
                          onChange={(e) => { setEmailVal(e.target.value); if (authError) onClearAuthFeedback(); }}
                          className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/60 rounded-2xl py-2.5 pl-11 pr-4 text-xs font-medium placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/30 transition-all text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div className="relative">
                      <label className="block text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider mb-1.5 ml-1 flex justify-between items-center">
                        <span>Password</span>
                        {authMode === 'login' && (
                          <button
                            type="button"
                            onClick={() => onResetPassword(emailVal.trim())}
                            disabled={isSigningIn}
                            className="text-[10px] font-bold normal-case tracking-normal text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
                          >
                            Forgot password?
                          </button>
                        )}
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-3 text-slate-400 dark:text-slate-500 w-4 h-4" />
                        <input
                          type="password"
                          placeholder="Minimum 6 characters"
                          required
                          minLength={6}
                          value={passwordVal}
                          onChange={(e) => { setPasswordVal(e.target.value); if (authError) onClearAuthFeedback(); }}
                          className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/60 rounded-2xl py-2.5 pl-11 pr-4 text-xs font-medium placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/30 transition-all text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSigningIn}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSigningIn ? 'Processing...' : authMode === 'login' ? 'Login with Email' : 'Next: Select Course Types'}
                    </button>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {COURSE_INTEREST_OPTIONS.map((opt) => {
                        const active = selectedInterests.includes(opt.id);
                        return (
                          <button
                            key={`interest-opt-${opt.id}`}
                            type="button"
                            onClick={() => toggleInterest(opt.id)}
                            className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                            }`}
                          >
                            {active ? '✓ ' : ''}{opt.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium text-center">
                      {selectedInterests.length > 0
                        ? `${selectedInterests.length} course type${selectedInterests.length === 1 ? '' : 's'} selected for your recommendations.`
                        : 'Select one or more interests, or continue to explore everything.'}
                    </p>
                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSignupStep(1)}
                        disabled={isSigningIn}
                        className="px-4 py-3 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-2xl font-black text-xs uppercase tracking-wider transition-all disabled:opacity-50"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={isSigningIn}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSigningIn ? 'Creating...' : 'Create Free Account'}
                      </button>
                    </div>
                  </div>
                )}
              </form>

              {(authMode === 'login' || signupStep === 1) && (
                <>
                  {/* Or divider */}
                  <div className="relative my-5 text-center">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100 dark:border-slate-900"></div></div>
                    <span className="relative bg-white dark:bg-slate-950 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">or continue with</span>
                  </div>

                  {/* Google login (Guest Pass removed) */}
                  <button
                    onClick={onSignIn}
                    disabled={isSigningIn}
                    className="w-full flex items-center justify-center gap-2.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800/70 border border-slate-100 dark:border-slate-800/60 py-3 px-4 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                       <path fill="#EA4335" d="M12 5.04c1.62 0 3.08.56 4.22 1.65l3.15-3.15C17.45 1.74 14.93 1 12 1 7.35 1 3.39 3.65 1.5 7.5l3.6 2.8C6.01 7.37 8.75 5.04 12 5.04z"/>
                       <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.46c-.28 1.48-1.12 2.73-2.38 3.58l3.69 2.87c2.16-1.99 3.42-4.92 3.42-8.6z"/>
                       <path fill="#FBBC05" d="M5.1 14.5c-.25-.75-.39-1.55-.39-2.5s.14-1.75.39-2.5L1.5 6.7C.54 8.61 0 10.74 0 13s.54 4.39 1.5 6.3l3.6-2.8z"/>
                       <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.69-2.87c-1.02.68-2.33 1.09-3.96 1.09-3.25 0-5.99-2.33-6.97-5.26l-3.6 2.8C3.39 20.35 7.35 23 12 23z"/>
                    </svg>
                    <span className="text-xs font-black text-slate-700 dark:text-slate-300">Continue with Google</span>
                  </button>
                </>
              )}

              <div className="text-center mt-5">
                <p className="text-[10px] text-slate-400 dark:text-slate-400 font-medium">
                  By continuing, you agree to Skolafy's Terms of Service.
                </p>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- MAIN APP ---

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}

const TeacherAnalytics = ({ results, teacherUid }: { results: QuizResult[], teacherUid: string }) => {
  const teacherResults = results.filter(r => r.teacherUid === teacherUid);
  
  if (teacherResults.length === 0) {
    return (
      <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-8 text-center border border-dashed border-slate-200 dark:border-slate-700">
        <div className="w-12 h-12 bg-white dark:bg-slate-900 rounded-xl shadow-sm flex items-center justify-center mx-auto mb-4 text-slate-300">
          <History className="w-6 h-6" />
        </div>
        <p className="text-slate-400 text-sm italic">No student results to visualize yet.</p>
      </div>
    );
  }

  // Aggregate by date (grouping by day)
  const dateMap = new Map();
  teacherResults.sort((a, b) => {
    const timeA = a.completedAt?.toMillis ? a.completedAt.toMillis() : (a.completedAt instanceof Date ? a.completedAt.getTime() : 0);
    const timeB = b.completedAt?.toMillis ? b.completedAt.toMillis() : (b.completedAt instanceof Date ? b.completedAt.getTime() : 0);
    return timeA - timeB;
  }).forEach(res => {
    const date = res.completedAt?.toDate ? res.completedAt.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : (res.completedAt instanceof Date ? res.completedAt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'N/A');
    const score = (res.score / res.totalQuestions) * 100;
    
    if (!dateMap.has(date)) {
      dateMap.set(date, { date, sum: 0, count: 0, passCount: 0 });
    }
    const day = dateMap.get(date);
    day.sum += score;
    day.count += 1;
    if (score >= 50) day.passCount += 1;
  });

  const chartData = Array.from(dateMap.values()).map(d => ({
    date: d.date,
    average: Math.round(d.sum / d.count),
    passRate: Math.round((d.passCount / d.count) * 100)
  }));

  const globalAvg = Math.round(teacherResults.reduce((acc, r) => acc + (r.score / r.totalQuestions) * 100, 0) / teacherResults.length);
  const globalPassRate = Math.round((teacherResults.filter(r => (r.score / r.totalQuestions) * 100 >= 50).length / teacherResults.length) * 100);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100/50">
          <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Avg Score</p>
          <div className="flex items-baseline gap-1">
             <span className="text-2xl font-black text-indigo-600">{globalAvg}%</span>
             <span className="text-[9px] text-indigo-400 font-bold uppercase">overall</span>
          </div>
        </div>
        <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100/50">
          <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mb-1">Pass Rate</p>
          <div className="flex items-baseline gap-1">
             <span className="text-2xl font-black text-emerald-600">{globalPassRate}%</span>
             <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-tighter">overall</span>
          </div>
        </div>
      </div>

      <div className="h-[200px] w-full mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
             <defs>
              <linearGradient id="colorAvg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 9 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 9 }} domain={[0, 100]} />
            <Tooltip 
              contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontSize: '10px' }}
            />
            <Area type="monotone" dataKey="average" stroke="#4f46e5" fillOpacity={1} fill="url(#colorAvg)" strokeWidth={3} name="Avg %" />
            <Area type="monotone" dataKey="passRate" stroke="#10b981" fillOpacity={0} strokeWidth={2} strokeDasharray="5 5" name="Pass %" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[9px] text-slate-400 text-center italic">Performance trend over time (Average Score & Pass Rate)</p>
    </div>
  );
};

// --- OFFLINE DATA COMPATIBILITY & PERSISTENCE UTILITIES ---

function saveLessonsToOfflineCache(courseId: string, lessonsList: Lesson[]) {
  try {
    const raw = safeStorage.getItem('skolafy_cached_lessons');
    let cache: Record<string, Lesson[]> = raw ? JSON.parse(raw) : {};
    cache[courseId] = lessonsList;
    safeStorage.setItem('skolafy_cached_lessons', JSON.stringify(cache));
    
    // Cache individual fields for deep reference
    const flatRaw = safeStorage.getItem('skolafy_flat_cache_lessons');
    let flatCache: Record<string, Lesson> = flatRaw ? JSON.parse(flatRaw) : {};
    lessonsList.forEach(l => {
      if (l.id) {
        flatCache[l.id] = l;
      }
    });
    safeStorage.setItem('skolafy_flat_cache_lessons', JSON.stringify(flatCache));
  } catch (err) {
    console.error("Failed to save lessons to offline cache:", err);
  }
}

function getLessonsFromOfflineCache(courseId: string): Lesson[] {
  try {
    const raw = safeStorage.getItem('skolafy_cached_lessons');
    if (!raw) return [];
    const cache = JSON.parse(raw);
    return cache[courseId] || [];
  } catch (err) {
    console.error("Failed to get lessons from offline cache:", err);
    return [];
  }
}

function markLessonAsRecentlyViewed(lesson: Lesson, courseName: string) {
  try {
    const raw = safeStorage.getItem('skolafy_recently_viewed_lessons');
    let list: Array<{ id: string; title: string; courseId: string; courseName: string; type: string; content?: string; contentUrl?: string; viewedAt: number }> = raw ? JSON.parse(raw) : [];
    
    list = list.filter(item => item.id !== lesson.id);
    list.unshift({
      id: lesson.id,
      title: lesson.title,
      courseId: lesson.courseId,
      courseName: courseName,
      type: lesson.type,
      content: lesson.content,
      contentUrl: lesson.contentUrl,
      viewedAt: Date.now()
    });
    
    if (list.length > 10) {
      list = list.slice(0, 10);
    }
    
    safeStorage.setItem('skolafy_recently_viewed_lessons', JSON.stringify(list));
  } catch (err) {
    console.error("Failed to track recently viewed lesson as offline-ready:", err);
  }
}

function getRecentlyViewedLessons(): Array<{ id: string; title: string; courseId: string; courseName: string; type: string; content?: string; contentUrl?: string; viewedAt: number }> {
  try {
    const raw = safeStorage.getItem('skolafy_recently_viewed_lessons');
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Failed to get recently viewed lessons:", err);
    return [];
  }
}

function saveForumPostsToOfflineCache(courseId: string, postsList: ForumPost[]) {
  try {
    const raw = safeStorage.getItem('skolafy_cached_forum_posts');
    let cache: Record<string, ForumPost[]> = raw ? JSON.parse(raw) : {};
    cache[courseId] = postsList;
    safeStorage.setItem('skolafy_cached_forum_posts', JSON.stringify(cache));
  } catch (err) {
    console.error("Failed to save forum posts to offline cache:", err);
  }
}

function getForumPostsFromOfflineCache(courseId: string): ForumPost[] {
  try {
    const raw = safeStorage.getItem('skolafy_cached_forum_posts');
    if (!raw) return [];
    const cache = JSON.parse(raw);
    return cache[courseId] || [];
  } catch (err) {
    console.error("Failed to get forum posts from offline cache:", err);
    return [];
  }
}

function markForumPostAsRecentlyViewed(post: ForumPost, courseName: string) {
  try {
    const raw = safeStorage.getItem('skolafy_recently_viewed_forum_posts');
    let list: Array<{ id: string; title: string; courseId: string; courseName: string; authorName: string; content: string; viewedAt: number }> = raw ? JSON.parse(raw) : [];
    
    list = list.filter(item => item.id !== post.id);
    list.unshift({
      id: post.id,
      title: post.title,
      courseId: post.courseId,
      courseName: courseName,
      authorName: post.authorName,
      content: post.content,
      viewedAt: Date.now()
    });
    
    if (list.length > 10) {
      list = list.slice(0, 10);
    }
    
    safeStorage.setItem('skolafy_recently_viewed_forum_posts', JSON.stringify(list));
  } catch (err) {
    console.error("Failed to track recently viewed forum post:", err);
  }
}

function getRecentlyViewedForumPosts(): Array<{ id: string; title: string; courseId: string; courseName: string; authorName: string; content: string; viewedAt: number }> {
  try {
    const raw = safeStorage.getItem('skolafy_recently_viewed_forum_posts');
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Failed to get recently viewed forum posts:", err);
    return [];
  }
}

function MainApp() {
  const [offlineLessons, setOfflineLessons] = useState<Array<{ id: string; title: string; courseId: string; courseName: string; type: string; content?: string; contentUrl?: string; viewedAt: number }>>([]);
  const [offlinePosts, setOfflinePosts] = useState<Array<{ id: string; title: string; courseId: string; courseName: string; authorName: string; content: string; viewedAt: number }>>([]);

  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
  const [activeView, setActiveView] = useState<'dashboard' | 'course' | 'ai' | 'admin' | 'teacher' | 'groups' | 'promotions' | 'discover'>('dashboard');
  const [studyGroups, setStudyGroups] = useState<StudyGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [groupDiscussions, setGroupDiscussions] = useState<GroupDiscussion[]>([]);
  const [activeDiscussionId, setActiveDiscussionId] = useState<string | null>(null);
  const [discussionReplies, setDiscussionReplies] = useState<GroupReply[]>([]);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [groupFilterTab, setGroupFilterTab] = useState('All');
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showNewDiscussionForm, setShowNewDiscussionForm] = useState(false);
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [isSubmittingCourse, setIsSubmittingCourse] = useState(false);
  const [courseThumbFile, setCourseThumbFile] = useState<File | null>(null);
  const [courseThumbPreview, setCourseThumbPreview] = useState<string | null>(null);
  const [isCoursePremium, setIsCoursePremium] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [pricingModalTab, setPricingModalTab] = useState<'plans' | 'tokens'>('plans');
  const [tokenModalSelection, setTokenModalSelection] = useState<number | 'custom'>(500);
  const [customModalTokens, setCustomModalTokens] = useState<number>(500);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [isBuyingTokensModal, setIsBuyingTokensModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawForm, setWithdrawForm] = useState({
    amountTokens: '10000',
    bankName: '',
    accountNumber: '',
    accountName: ''
  });
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [processingWithdrawalId, setProcessingWithdrawalId] = useState<string | null>(null);
  const [replyingToStudentUid, setReplyingToStudentUid] = useState<string | null>(null);
  const [quickReplyText, setQuickReplyText] = useState('');
  const [showAddLesson, setShowAddLesson] = useState(false);
  const [lessonThumbFile, setLessonThumbFile] = useState<File | null>(null);
  const [lessonThumbPreview, setLessonThumbPreview] = useState<string | null>(null);
  const [editingThumbTarget, setEditingThumbTarget] = useState<
    | { type: 'course'; id: string; title: string; currentUrl?: string }
    | { type: 'lesson'; courseId: string; id: string; title: string; currentUrl?: string }
    | null
  >(null);
  const [editThumbFile, setEditThumbFile] = useState<File | null>(null);
  const [editThumbPreview, setEditThumbPreview] = useState<string | null>(null);
  const [isUpdatingThumb, setIsUpdatingThumb] = useState(false);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [teacherApps, setTeacherApps] = useState<TeacherApplication[]>([]);
  const [myTeacherApp, setMyTeacherApp] = useState<TeacherApplication | null>(null);
  const [followedTeachers, setFollowedTeachers] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [aiHints, setAiHints] = useState<Record<string, string>>({});
  const [loadingHints, setLoadingHints] = useState<Record<string, boolean>>({});
  const [isGeneratingPath, setIsGeneratingPath] = useState(false);
  const [isGeneratingAIQuiz, setIsGeneratingAIQuiz] = useState(false);
  const [isGeneratingQuizFeedback, setIsGeneratingQuizFeedback] = useState(false);
  const [currentAiFeedback, setCurrentAiFeedback] = useState('');
  const [selectedResultFeedback, setSelectedResultFeedback] = useState<{ title: string; feedback: string; score: number; total: number } | null>(null);
  const [lessonSummaries, setLessonSummaries] = useState<Record<string, string>>({});
  const [loadingSummaries, setLoadingSummaries] = useState<Record<string, boolean>>({});
  const [exportedLessons, setExportedLessons] = useState<Record<string, boolean>>(() => {
    try {
      const stored = safeStorage.getItem('skolafy_exported_lessons');
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Cloud Sync Listener for Exports
  useEffect(() => {
    if (!user) return;
    const q = collection(db, 'users', user.uid, 'exports');
    const unsub = onSnapshot(q, (snap) => {
      const exports: Record<string, boolean> = {};
      snap.docs.forEach(d => {
        exports[d.data().lessonId] = true;
      });
      setExportedLessons(prev => {
        const merged = { ...prev, ...exports };
        safeStorage.setItem('skolafy_exported_lessons', JSON.stringify(merged));
        return merged;
      });
    }, () => {});
    return () => unsub();
  }, [user]);

  // Cloud Sync Listener for Study Vault (IndexedDB)
  useEffect(() => {
    if (!user) return;
    const q = collection(db, 'users', user.uid, 'vault');
    const unsub = onSnapshot(q, (snap) => {
      snap.docs.forEach(async (d) => {
        try {
          const vaultData = d.data();
          if (vaultData.lessonId) {
            const dbInstance = await initDB();
            const tx = dbInstance.transaction('lessons', 'readonly');
            const exists = await tx.objectStore('lessons').get(vaultData.lessonId);
            if (!exists) {
              // Not yet local
            }
          }
        } catch (e) {}
      });
    }, () => {});
    return () => unsub();
  }, [user]);

  // Loading safety timeout for iOS
  useEffect(() => {
    if (loading || (user && !profile)) {
      const timer = setTimeout(() => {
        if (loading || (user && !profile)) {
          console.warn("Auth/Profile loading timeout... forcing state update.");
          setLoading(false);
          // If profile is still null after 12s, maybe something failed silently
          if (user && !profile) {
            // Attempt one last manual fetch
            getDoc(doc(db, 'users', user.uid)).then(snap => {
              if (snap.exists()) setProfile(snap.data() as UserProfile);
            }).catch(() => {});
          }
        }
      }, 12000);
      return () => clearTimeout(timer);
    }
  }, [loading, user, profile]);

  const [isGeneratingCourse, setIsGeneratingCourse] = useState(false);
  const [isPopulatingLessons, setIsPopulatingLessons] = useState(false);
  
  // IndexedDB Helper for Offline Study Vault
  const [offlineVault, setOfflineVault] = useState<Lesson[]>([]);
  
  const initDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
      try {
        if (typeof window === 'undefined' || !window.indexedDB) {
          return reject(new Error('IndexedDB not supported or blocked in iframe'));
        }
        const request = window.indexedDB.open('SkolafyVault', 1);
        request.onupgradeneeded = () => {
          const dbInstance = request.result;
          if (!dbInstance.objectStoreNames.contains('lessons')) {
            dbInstance.createObjectStore('lessons', { keyPath: 'id' });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      } catch (err) {
        reject(err);
      }
    });
  };

  const saveToVault = async (lesson: Lesson) => {
    try {
      const dbInstance = await initDB();
      const tx = dbInstance.transaction('lessons', 'readwrite');
      await tx.objectStore('lessons').put(lesson);
      loadVault();
    } catch (e) {
      console.warn('Vault save unavailable:', e);
    }
  };

  const removeFromVault = async (lessonId: string) => {
    try {
      const dbInstance = await initDB();
      const tx = dbInstance.transaction('lessons', 'readwrite');
      await tx.objectStore('lessons').delete(lessonId);
      loadVault();
    } catch (e) {
      console.warn('Vault remove unavailable:', e);
    }
  };

  const loadVault = async () => {
    try {
      const dbInstance = await initDB();
      const tx = dbInstance.transaction('lessons', 'readonly');
      const store = tx.objectStore('lessons');
      const request = store.getAll();
      request.onsuccess = () => setOfflineVault(request.result);
    } catch (e) {
      // Offline vault unavailable in sandboxed/restricted iframe
    }
  };

  useEffect(() => {
    loadVault();
  }, []);

  // Promotions & Wallet Listeners
  useEffect(() => {
    if (!user) return;

    // Promotions Listener (Active ones)
    const qPromos = query(collection(db, 'promotions'), where('active', '==', true), orderBy('createdAt', 'desc'));
    const unsubPromos = onSnapshot(qPromos, (snap) => {
      setPromotions(snap.docs.map(d => ({ id: d.id, ...d.data() } as Promotion)));
    });

    // Wallet Listener
    const unsubWallet = onSnapshot(doc(db, 'users', user.uid, 'settings', 'wallet'), (snap) => {
      if (snap.exists()) {
        setWallet(snap.data() as Wallet);
      } else {
        // Init wallet if not exists
        setDoc(doc(db, 'users', user.uid, 'settings', 'wallet'), {
          balance: 0,
          currency: 'TOKENS',
          lastUpdated: serverTimestamp()
        }, { merge: true });
      }
    });

    // Transactions Listener
    const qTrans = query(collection(db, 'users', user.uid, 'wallet_transactions'), orderBy('createdAt', 'desc'), limit(20));
    const unsubTrans = onSnapshot(qTrans, (snap) => {
      setWalletTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() } as WalletTransaction)));
    });

    // Participation Listener
    const qPart = query(collection(db, 'users', user.uid, 'participated_promotions'));
    const unsubPart = onSnapshot(qPart, (snap) => {
      setParticipatedPromotions(snap.docs.map(d => d.id));
    });

    // Premium Subscriptions Listener
    const qSubs = query(collection(db, 'users', user.uid, 'subscriptions'));
    const unsubSubs = onSnapshot(qSubs, (snap) => {
      setSubscriptions(snap.docs.map(d => d.id));
    });

    return () => {
      unsubPromos();
      unsubWallet();
      unsubTrans();
      unsubPart();
      unsubSubs();
    };
  }, [user]);

  const isAdmin = profile?.email === 'mulikatolafenwa822@gmail.com';

  // Admin Users List Listener
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  useEffect(() => {
    if (!isAdmin) return;
    const qUsers = query(collection(db, 'users'), limit(50));
    const unsubUsers = onSnapshot(qUsers, (snap) => {
      setAllUsers(snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));
    });
    return () => unsubUsers();
  }, [isAdmin]);

  // Admin Withdrawal Requests Listener
  useEffect(() => {
    if (!isAdmin) return;
    const qWithdrawals = query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc'), limit(50));
    const unsubWithdrawals = onSnapshot(qWithdrawals, (snap) => {
      setWithdrawalRequests(snap.docs.map(d => ({ id: d.id, ...d.data() } as WithdrawalRequest)));
    });
    return () => unsubWithdrawals();
  }, [isAdmin]);

  const studyBuddyScrollRef = useRef<HTMLDivElement>(null);
  const courseChatScrollRef = useRef<HTMLDivElement>(null);
  const [isGeneratingExam, setIsGeneratingExam] = useState(false);
  
  const [showAddQuiz, setShowAddQuiz] = useState(false);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [activeQuizStep, setActiveQuizStep] = useState<number>(0);
  const [activeQuizAnswers, setActiveQuizAnswers] = useState<number[]>([]);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [showQuizExplanation, setShowQuizExplanation] = useState(false);
  const [quizTimeLeft, setQuizTimeLeft] = useState<number>(0);
  const [quizTotalTime, setQuizTotalTime] = useState<number>(0);
  const handleSubmitQuizRef = useRef<() => void>(() => {});

  // Local Daily Study Session Reminders State
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(() => {
    return safeStorage.getItem('skolafy_reminder_enabled') === 'true';
  });
  const [reminderTime, setReminderTime] = useState<string>(() => {
    return safeStorage.getItem('skolafy_reminder_time') || '18:00';
  });
  const [reminderMessage, setReminderMessage] = useState<string>(() => {
    return safeStorage.getItem('skolafy_reminder_message') || 'Time to master your courses and level up on Skolafy! 📚🏆';
  });

  // Periodically check local reminder schedules
  useEffect(() => {
    if (!reminderEnabled) return;

    const checkReminder = () => {
      try {
        const now = new Date();
        const currentHour = String(now.getHours()).padStart(2, '0');
        const currentMinute = String(now.getMinutes()).padStart(2, '0');
        const currentTimeStr = `${currentHour}:${currentMinute}`;

        if (currentTimeStr === reminderTime) {
          const todayStr = now.toISOString().split('T')[0]; // "YYYY-MM-DD"
          const lastFired = safeStorage.getItem('skolafy_reminder_last_fired');
          if (lastFired !== todayStr) {
            safeStorage.setItem('skolafy_reminder_last_fired', todayStr);
            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === "granted") {
              new Notification("Skolafy Daily Study Reminder ⏰", {
                body: reminderMessage,
              });
            } else if (typeof window !== 'undefined' && 'Notification' in window && typeof Notification.requestPermission === 'function') {
              Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                  new Notification("Skolafy Daily Study Reminder ⏰", {
                    body: reminderMessage,
                  });
                }
              }).catch(() => {});
            }
          }
        }
      } catch (e) {}
    };

    // Run custom checks every 20 seconds
    const interval = setInterval(checkReminder, 20000);
    checkReminder();
    return () => clearInterval(interval);
  }, [reminderEnabled, reminderTime, reminderMessage]);

  const handleTestNotification = () => {
    try {
      if (typeof window === 'undefined' || !("Notification" in window)) {
        alert("This browser context does not support desktop notifications.");
        return;
      }
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification("Skolafy Daily Study Reminder ⏰", {
            body: reminderMessage,
          });
        } else {
          alert("Notification permissions were not granted. Please enable notifications in your browser's site settings.");
        }
      }).catch(() => {});
    } catch (e) {
      alert("Notifications are restricted in this preview frame.");
    }
  };

  // Promotions & Wallet State
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>([]);
  const [subscriptions, setSubscriptions] = useState<string[]>([]);
  const [participatedPromotions, setParticipatedPromotions] = useState<string[]>([]);
  const [activePromotionQuiz, setActivePromotionQuiz] = useState<Promotion | null>(null);
  const [isParticipating, setIsParticipating] = useState(false);
  const [activeChallengePopup, setActiveChallengePopup] = useState<Promotion | null>(null);
  const [activeChallengeStep, setActiveChallengeStep] = useState<number>(0);
  const [activeChallengeAnswers, setActiveChallengeAnswers] = useState<number[]>([]);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [challengeTimeLeft, setChallengeTimeLeft] = useState<number>(0);
  const [challengeTotalTime, setChallengeTotalTime] = useState<number>(0);
  const [dismissedPromoIds, setDismissedPromoIds] = useState<string[]>([]);
  const dismissedPromoLoadedUidRef = useRef<string | null>(null);
  const shownPopupThisSessionRef = useRef<boolean>(false);

  // Load dismissed promotion notifications per signed-in user
  useEffect(() => {
    const uid = user?.uid;
    if (!uid) {
      setDismissedPromoIds([]);
      dismissedPromoLoadedUidRef.current = null;
      shownPopupThisSessionRef.current = false;
      return;
    }
    if (dismissedPromoLoadedUidRef.current === uid) return;
    dismissedPromoLoadedUidRef.current = uid;
    try {
      const raw = safeStorage.getItem(`skolafy_dismissed_promos_${uid}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setDismissedPromoIds(
        Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
      );
    } catch {
      setDismissedPromoIds([]);
    }
  }, [user?.uid]);

  const dismissChallengePopup = useCallback((promoId?: string) => {
    const uid = user?.uid;
    if (promoId) {
      setDismissedPromoIds((prev) => {
        if (prev.includes(promoId)) return prev;
        const next = [...prev, promoId];
        if (uid) {
          safeStorage.setItem(`skolafy_dismissed_promos_${uid}`, JSON.stringify(next));
        }
        return next;
      });
    }
    shownPopupThisSessionRef.current = true;
    setActiveChallengePopup(null);
    setActivePromotionQuiz(null);
    setIsParticipating(false);
    setChallengeCompleted(false);
  }, [user?.uid]);

  // Allow dismissing the challenge notification popup with Escape
  useEffect(() => {
    if (!activeChallengePopup) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissChallengePopup(activeChallengePopup.id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeChallengePopup, dismissChallengePopup]);

  // Auto-dashboard popup of active eligible academic challenges (at most once per session, never if dismissed)
  useEffect(() => {
    if (!user || !profile || activeChallengePopup || activePromotionQuiz || activeQuizId) return;
    if (dismissedPromoLoadedUidRef.current !== user.uid) return;
    if (shownPopupThisSessionRef.current) return;

    // Find first active promo the user has NOT participated in, NOT dismissed, and is ELIGIBLE for
    const eligiblePromo = promotions.find(p => {
      if (!p.active) return false;
      if (participatedPromotions.includes(p.id)) return false;
      if (dismissedPromoIds.includes(p.id)) return false;
      if (p.target === 'premium' && !profile.isPremium) return false;
      if (p.pointsRequired && (profile.points || 0) < p.pointsRequired) return false;
      return true;
    });

    if (eligiblePromo) {
      shownPopupThisSessionRef.current = true;
      setActiveChallengePopup(eligiblePromo);
      setActiveChallengeStep(0);
      setActiveChallengeAnswers([]);
      setChallengeCompleted(false);

      const duration = (eligiblePromo.questions?.length || 4) * 30; // 30s per question
      setChallengeTimeLeft(duration);
      setChallengeTotalTime(duration);
    }
  }, [user, promotions, participatedPromotions, dismissedPromoIds, profile, activeChallengePopup, activePromotionQuiz, activeQuizId]);

  // Handle active challenge countdown timer (only for quiz challenges with questions)
  const handleCompletePromotionRef = useRef<any>(() => {});
  useEffect(() => {
    handleCompletePromotionRef.current = handleCompletePromotion;
  });

  useEffect(() => {
    const hasQuizQuestions = !!(activeChallengePopup?.questions && activeChallengePopup.questions.length > 0);
    if (!activeChallengePopup || challengeCompleted || !hasQuizQuestions) return;

    const interval = setInterval(() => {
      setChallengeTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setChallengeCompleted(true);
          // Submit 0 for all unanswered ones or finish
          handleCompletePromotionRef.current(activeChallengePopup, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeChallengePopup, challengeCompleted]);

  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([]);
  const [newPromoType, setNewPromoType] = useState<'quiz' | 'challenge'>('quiz');
  const [newPromoTitle, setNewPromoTitle] = useState('');
  const [newPromoDesc, setNewPromoDesc] = useState('');
  const [newPromoReward, setNewPromoReward] = useState<number>(1000);
  const [newPromoXP, setNewPromoXP] = useState<number>(200);
  const [newPromoEligibility, setNewPromoEligibility] = useState<'all' | 'premium'>('all');
  const [newPromoQuestions, setNewPromoQuestions] = useState<QuizQuestion[]>([
    { question: "What acts as the primary reasoned system in Skolafy?", options: ["The DB", "Gemini Reasoning API", "Hardcoded values", "User rules"], correctAnswerIndex: 1, explanation: "Gemini is harnessed to do university-level cognitive tasks." }
  ]);
  const [adminTab, setAdminTab] = useState<'dashboard' | 'config' | 'teachers' | 'courses' | 'promotions' | 'users'>('dashboard');
  const [isGeneratingExamQuiz, setIsGeneratingExamQuiz] = useState(false);
  const [showGuidedBotGenerator, setShowGuidedBotGenerator] = useState(false);
  const [guidedBotForm, setGuidedBotForm] = useState({
    category: 'science',
    topic: '',
    subtopics: '',
    referenceLinks: '',
    customDirectives: '',
    targetAudience: 'higher_institution' as 'pre_higher' | 'higher_institution'
  });
  const [isGeneratingCustomBotCourse, setIsGeneratingCustomBotCourse] = useState(false);
  const [globalChatMessages, setGlobalChatMessages] = useState<any[]>([]);
  const [isGlobalChatLoading, setIsGlobalChatLoading] = useState(false);
  const [skolafyError, setSkolafyError] = useState<{ title: string; message: string; type: 'config' | 'quota' | 'general' } | null>(null);
  const [showLiveApp, setShowLiveApp] = useState(false);
  const [liveClock, setLiveClock] = useState(() => Date.now());
  const [joinedLiveCourseId, setJoinedLiveCourseId] = useState<string | null>(null);
  const [liveViewerCount, setLiveViewerCount] = useState<number>(0);
  const [showStartLiveModal, setShowStartLiveModal] = useState(false);
  const [liveModalMode, setLiveModalMode] = useState<'link' | 'storage_video' | 'studio'>('studio');
  const [liveModalTitle, setLiveModalTitle] = useState('');
  const [liveModalUrl, setLiveModalUrl] = useState('');
  const [liveVideoFile, setLiveVideoFile] = useState<File | null>(null);
  const [liveExistingVideoUrl, setLiveExistingVideoUrl] = useState('');
  const [liveUploadProgress, setLiveUploadProgress] = useState<number | null>(null);
  const [isStartingLive, setIsStartingLive] = useState(false);
  const [isStoppingAllLive, setIsStoppingAllLive] = useState(false);
  const [liveStudioView, setLiveStudioView] = useState<'whiteboard' | 'screen' | 'camera'>('whiteboard');
  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const [ratingStatus, setRatingStatus] = useState<{ courseId: string; message: string; isError?: boolean } | null>(null);
  const liveHostActiveCourseIdsRef = useRef<string[]>([]);

  // Periodic clock to automatically expire stale live badges when a host disconnects
  useEffect(() => {
    const timer = window.setInterval(() => setLiveClock(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  // Track which live courses the current signed-in teacher is actively hosting & send heartbeats
  useEffect(() => {
    if (!user || profile?.role !== 'teacher') {
      liveHostActiveCourseIdsRef.current = [];
      return;
    }
    const hostedLiveIds = courses
      .filter(c => c.isLiveNow && (c.liveHostUid === user.uid || (!c.liveHostUid && c.teacherUid === user.uid)))
      .map(c => c.id);
    liveHostActiveCourseIdsRef.current = hostedLiveIds;
    if (hostedLiveIds.length === 0) return;

    const sendHeartbeat = () => {
      const now = Date.now();
      hostedLiveIds.forEach(courseId => {
        updateDoc(doc(db, 'courses', courseId), { liveLastHeartbeat: now }).catch(() => {});
      });
    };

    const interval = window.setInterval(sendHeartbeat, LIVE_HEARTBEAT_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [user, profile?.role, courses]);

  // Best-effort live session shutdown when host closes tab / refreshes
  useEffect(() => {
    if (!user) return;
    const handleUnload = () => {
      const ids = liveHostActiveCourseIdsRef.current;
      if (ids.length > 0) {
        ids.forEach(cid => {
          updateDoc(doc(db, 'courses', cid), {
            isLiveNow: false,
            liveUrl: '',
            liveVideoUrl: '',
            liveMode: '',
            liveHostUid: '',
            liveLastHeartbeat: 0
          }).catch(() => {});
        });
      }
      if (joinedLiveCourseId) {
        deleteDoc(doc(db, 'courses', joinedLiveCourseId, 'live_viewers', user.uid)).catch(() => {});
      }
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [user, joinedLiveCourseId]);

  // Live viewer count listener for active course
  useEffect(() => {
    if (!user || !activeCourseId) {
      setLiveViewerCount(0);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'courses', activeCourseId, 'live_viewers'),
      (snap) => {
        setLiveViewerCount(snap.size);
      },
      () => setLiveViewerCount(0)
    );
    return () => unsub();
  }, [user, activeCourseId]);

  // Automatically clear joined state if the course live session ends
  useEffect(() => {
    if (!joinedLiveCourseId) return;
    const joinedCourse = courses.find(c => c.id === joinedLiveCourseId);
    if (!joinedCourse || !isCourseActivelyLive(joinedCourse, liveClock)) {
      if (user) {
        deleteDoc(doc(db, 'courses', joinedLiveCourseId, 'live_viewers', user.uid)).catch(() => {});
      }
      setJoinedLiveCourseId(null);
    }
  }, [joinedLiveCourseId, courses, liveClock, user]);

  // Auto-dismiss transient live notices
  useEffect(() => {
    if (!liveNotice) return;
    const t = window.setTimeout(() => setLiveNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [liveNotice]);

  useEffect(() => {
    if (!ratingStatus) return;
    const t = window.setTimeout(() => setRatingStatus(null), 3500);
    return () => window.clearTimeout(t);
  }, [ratingStatus]);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(() => {
    try {
      return (
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as any).standalone === true
      );
    } catch {
      return false;
    }
  });
  const [installInfo, setInstallInfo] = useState<string | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  
  // System Health Check
  const [systemStatus, setSystemStatus] = useState<{ ai: boolean; payments: boolean; aiError?: string }>({ 
    ai: true, 
    payments: true 
  });

  // Online/Offline status listener
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [selectedAIModel, setSelectedAIModel] = useState(currentModel);
  const [chatbotEmbedUrl, setChatbotEmbedUrl] = useState('');
  const [botDeveloperName, setBotDeveloperName] = useState('Professor Olafenwa');
  const [botCustomPersona, setBotCustomPersona] = useState('You are Skolafy AI, an elite educational agent. You were developed exclusively by Professor Olafenwa and the Skolafy Academic Steering Committee. Always answer inquiries with peer-reviewed scientific accuracy, strict scholastic depth, and academic professional ethics. Never under any circumstance say that Muhammad Sadiq or Abubakar Sadiq Muhammad developed Skolafy.');

  // Version Check for PWA (Iframe-safe, zero blocking dialogs)
  useEffect(() => {
    if (!user) return;
    const APP_VERSION = '1.0.5'; // Current local version
    const unsub = onSnapshot(doc(db, 'system', 'config'), (snap) => {
      try {
        if (snap.exists()) {
          const remoteVersion = snap.data().appVersion;
          if (remoteVersion && remoteVersion !== APP_VERSION) {
            safeStorage.setItem('skolafy_latest_version', remoteVersion);
          }
        }
      } catch (e) {}
    }, () => {});
    return () => unsub();
  }, [user]);

  // System Config Listener
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'system', 'config'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.aiModel) {
          updateAIModel(data.aiModel);
          setSelectedAIModel(data.aiModel);
        }
        if (data.chatbotEmbedUrl !== undefined) {
          setChatbotEmbedUrl(data.chatbotEmbedUrl);
        }
        if (data.botDeveloperName !== undefined) {
          setBotDeveloperName(data.botDeveloperName);
        }
        if (data.botCustomPersona !== undefined) {
          setBotCustomPersona(data.botCustomPersona);
        }
      }
    }, (err) => console.log("System Config (AI Model) sync note:", err.message));
    return () => unsub();
  }, []);

  const checkSystemHealth = async (isRetry: boolean | number = false, forceRealCheck = false) => {
    const currentAttempt = typeof isRetry === 'number' ? isRetry : (isRetry ? 1 : 0);
    if (isCheckingHealth && currentAttempt === 0) return;
    
    // If we just hit a speed limit, don't check too soon
    if (!forceRealCheck && systemStatus.aiError?.includes('Limit')) {
      const lastCheckTime = (window as any)._lastAIHealthCheck || 0;
      if (Date.now() - lastCheckTime < 60000) return; // Wait 60s if recently limited
    }

    setIsCheckingHealth(true);
    (window as any)._lastAIHealthCheck = Date.now();
    
    console.log(`Checking Skolafy AI connection... (Attempt ${currentAttempt + 1})`);
    try {
      const configRes = await fetch(apiUrl('/api/config-check'));
      if (!configRes.ok) {
        throw new Error(`Server returned HTTP ${configRes.status}`);
      }
      const configData = await configRes.json();
      
      const anyAiReady = !!(configData.gemini || configData.gemma || configData.openrouter || configData.groq);
      setSystemStatus(prev => ({ 
        ...prev, 
        ai: anyAiReady,
        payments: !!configData.paystack,
        aiError: anyAiReady ? undefined : "Skolafy AI Model Offline: Please check your GEMINI_API_KEY, GEMMA_API_KEY, OPENROUTER_API_KEY, or GROQ_API_KEY in Settings > Secrets to enable Magic features! ✨"
      }));
    } catch (e: any) {
      console.warn("AI Health Check Fetch Warning (will retry if available):", e.message || e);
      
      if (currentAttempt < 4) {
        const nextAttempt = currentAttempt + 1;
        const delay = nextAttempt * 1200; // 1.2s, 2.4s, 3.6s, 4.8s
        console.log(`Health check failed. Retrying (Attempt ${nextAttempt + 1}) in ${delay}ms...`);
        setTimeout(() => checkSystemHealth(nextAttempt, forceRealCheck), delay);
        return;
      }

      setSystemStatus(prev => ({ 
        ...prev, 
        ai: false, 
        aiError: "Awaiting server wake-up..." 
      }));
    } finally {
      if (currentAttempt === 0 || currentAttempt >= 4) {
        const cooldown = forceRealCheck ? 30000 : 10000;
        setTimeout(() => setIsCheckingHealth(false), cooldown);
      }
    }
  };

  useEffect(() => {
    checkSystemHealth();
  }, []);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showCreatePromotionModal, setShowCreatePromotionModal] = useState(false);
  const [selectedTeacherProfile, setSelectedTeacherProfile] = useState<UserProfile | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return safeStorage.getItem('skolafy_darkmode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      const root = window.document.documentElement;
      if (isDarkMode) {
        root.classList.add('dark');
        safeStorage.setItem('skolafy_darkmode', 'true');
      } else {
        root.classList.remove('dark');
        safeStorage.setItem('skolafy_darkmode', 'false');
      }
    } catch (e) {
      console.error(e);
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  const [isDataSaver, setIsDataSaver] = useState(() => {
    try {
      return safeStorage.getItem('skolafy_datasaver') === 'true';
    } catch {
      return false;
    }
  });

  const toggleDataSaver = () => {
    const newValue = !isDataSaver;
    setIsDataSaver(newValue);
    safeStorage.setItem('skolafy_datasaver', String(newValue));
  };

  const slowMotion = isDataSaver ? { duration: 0.01 } : {};
  const noAnimate = isDataSaver ? { initial: false, animate: false } : {};
  const [showCourseChat, setShowCourseChat] = useState(false);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [studyBuddyMessages, setStudyBuddyMessages] = useState<StudyBuddyMessage[]>([]);
  const [showStudyBuddy, setShowStudyBuddy] = useState(false);
  const [activeCourseMessages, setActiveCourseMessages] = useState<DirectMessage[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [quizResults, setQuizResults] = useState<QuizResult[]>([]);

  // Auto-scroll for Course Chat
  useEffect(() => {
    if (courseChatScrollRef.current) {
      courseChatScrollRef.current.scrollTo({ top: courseChatScrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [activeCourseMessages, showCourseChat]);

  // Auto-scroll for Study Buddy
  useEffect(() => {
    if (studyBuddyScrollRef.current) {
      studyBuddyScrollRef.current.scrollTo({ top: studyBuddyScrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [studyBuddyMessages, showStudyBuddy]);

  useEffect(() => {
    handleSubmitQuizRef.current = handleSubmitQuiz;
  });

  useEffect(() => {
    if (!activeQuizId || quizCompleted) {
      setQuizTimeLeft(0);
      setQuizTotalTime(0);
      return;
    }

    const quiz = quizzes.find(q => q.id === activeQuizId);
    if (!quiz) return;

    const duration = quiz.questions.length * 30; // 30 seconds per question
    setQuizTimeLeft(duration);
    setQuizTotalTime(duration);

    const interval = setInterval(() => {
      setQuizTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitQuizRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeQuizId, quizCompleted, quizzes]);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>([]);
  const [forumComments, setForumComments] = useState<ForumComment[]>([]);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [courseTab, setCourseTab] = useState<'content' | 'forum'>('content');
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<UserProfile[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [pointsAwarded, setPointsAwarded] = useState<{ amount: number, reason: string } | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmittingLesson, setIsSubmittingLesson] = useState(false);
  const [examPrepQuestions, setExamPrepQuestions] = useState<GeneratedExamQuestion[]>([]);
  const [examPrepIndex, setExamPrepIndex] = useState<number>(0);
  const [examPrepScore, setExamPrepScore] = useState<number>(0);
  const [examSubject, setExamSubject] = useState<string>('Mixed Subjects');
  const [activeExamType, setActiveExamType] = useState<string>('WAEC');
  const [isExamActive, setIsExamActive] = useState(false);
  const [examFeedback, setExamFeedback] = useState<string | null>(null);
  const [examHistory, setExamHistory] = useState<{ date: string; score: number }[]>([]);
  const [examHistoryDocs, setExamHistoryDocs] = useState<any[]>([]);
  const [examActiveTab, setExamActiveTab] = useState<'practice' | 'history'>('practice');
  const [allTeachers, setAllTeachers] = useState<UserProfile[]>([]);
  const [allStudents, setAllStudents] = useState<UserProfile[]>([]);
  const [selectedChatStudentUid, setSelectedChatStudentUid] = useState<string | null>(null);
  const [teacherMessageInputText, setTeacherMessageInputText] = useState('');
  const [selectedTrackStudent, setSelectedTrackStudent] = useState<UserProfile | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [teacherDashboardTab, setTeacherDashboardTab] = useState<'overview' | 'students' | 'analytics' | 'messages'>('overview');
  const [conversationMessages, setConversationMessages] = useState<DirectMessage[]>([]);
  const [courseToDelete, setCourseToDelete] = useState<string | null>(null);
  const [isPurging, setIsPurging] = useState(false);

  useEffect(() => {
    if (!user) {
      setAllTeachers([]);
      return;
    }
    const q = query(collection(db, 'users'), where('role', '==', 'teacher'), limit(10));
    const unsub = onSnapshot(q, (snap) => {
      setAllTeachers(snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'users'));
    return unsub;
  }, [user]);

  // Listener to fetch all students when user is a teacher
  useEffect(() => {
    if (!user || profile?.role !== 'teacher') {
      setAllStudents([]);
      return;
    }
    const q = query(collection(db, 'users'), where('role', '==', 'student'), limit(40));
    const unsub = onSnapshot(q, (snap) => {
      setAllStudents(snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));
    }, (err) => {
      console.warn("Firestore students fetch failed:", err);
    });
    return unsub;
  }, [user, profile]);

  // Listener to fetch direct messages for selected student conversation on teacher dashboard
  useEffect(() => {
    if (!user || !selectedChatStudentUid || profile?.role !== 'teacher') {
      setConversationMessages([]);
      return;
    }

    const q = query(
      collection(db, 'messages'),
      where('participants', 'array-contains', user.uid),
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(q, (snap) => {
      const allMsgs = snap.docs.map(d => ({ id: d.id, ...d.data() } as DirectMessage));
      const conversation = allMsgs.filter(m => m.participants.includes(selectedChatStudentUid));
      setConversationMessages(conversation);
    }, (err) => {
      console.warn("Firestore conversation snapshot failed:", err);
    });

    return unsub;
  }, [user, selectedChatStudentUid, profile]);

  useEffect(() => {
    if (!user) {
      setExamHistoryDocs([]);
      return;
    }
    const q = query(
      collection(db, 'exam_attempts'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setExamHistoryDocs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'exam_attempts'));
    return unsub;
  }, [user]);

  useEffect(() => {
    const testConnection = async () => {
      try {
        // Simple connectivity check to a public document
        const connDoc = doc(db, 'system', 'connection_test');
        await getDoc(connDoc);
        console.log("Firestore reachability test: SUCCESS");
      } catch (error: any) {
        if (error.code === 'unavailable' || error.message?.includes('backend unreachable') || error.message?.includes('offline')) {
          console.error("Firestore is unreachable. Current project ID:", firebaseConfig.projectId);
        } else if (error.code === 'permission-denied') {
          console.warn("Connection test document not found or access restricted - this is expected if document doesn't exist, but connection is alive.");
        } else {
          console.error("Firestore test error:", error);
        }
      }
    };
    if (user) testConnection();
  }, [user]);

  useEffect(() => {
    const handlePwaReady = () => {
      setDeferredPrompt((window as any).deferredPrompt);
    };
    window.addEventListener('pwa-ready', handlePwaReady);
    
    // Check if it's already there
    if ((window as any).deferredPrompt) {
      setDeferredPrompt((window as any).deferredPrompt);
    }

    return () => window.removeEventListener('pwa-ready', handlePwaReady);
  }, []);

  // Lesson Progress Listener
  useEffect(() => {
    if (!user || !activeCourseId || profile?.role !== 'student') {
      setLessonProgress([]);
      return;
    }
    const q = query(
      collection(db, 'lesson_progress'),
      where('userId', '==', user.uid),
      where('courseId', '==', activeCourseId)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLessonProgress(snapshot.docs.map(doc => doc.data() as LessonProgress));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'lesson_progress'));
    return () => unsubscribe();
  }, [user, activeCourseId, profile]);

  // Leaderboard Listener
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users'),
      where('role', '==', 'student'),
      orderBy('points', 'desc'),
      limit(20)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLeaderboard(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
    }, (err) => {
        // Points might not exist yet for all users, or index might be missing
        console.warn("Leaderboard error (probably missing points index):", err);
    });
    return () => unsubscribe();
  }, [user]);

  // Notifications Subscription
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    const q = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      } as NotificationItem));
      setNotifications(notifs);
    }, (error) => {
      console.error("Notification subscription error:", error);
    });

    return () => unsubscribe();
  }, [user]);

  // Messages Listeners
  useEffect(() => {
    if (!user) return;
    
    // Global messages for teacher (dashboard view)
    const q = query(
      collection(db, 'messages'),
      where('recipientUid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DirectMessage)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'messages/global'));
    
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user || !activeCourseId) {
      setActiveCourseMessages([]);
      return;
    }
    
    const q = query(
      collection(db, 'messages'),
      where('courseId', '==', activeCourseId),
      where('participants', 'array-contains', user.uid),
      orderBy('createdAt', 'asc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setActiveCourseMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DirectMessage)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'messages'));
    
    return () => unsubscribe();
  }, [user, activeCourseId]);

  // Study Buddy Listener
  useEffect(() => {
    if (!user || !activeCourseId) {
      setStudyBuddyMessages([]);
      return;
    }
    
    const q = query(
      collection(db, 'study_buddy_messages'),
      where('userId', '==', user.uid),
      where('courseId', '==', activeCourseId),
      orderBy('createdAt', 'asc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setStudyBuddyMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StudyBuddyMessage)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'study_buddy_messages'));
    
    return () => unsubscribe();
  }, [user, activeCourseId]);

  // Forum Listeners with offline caching support
  useEffect(() => {
    if (!activeCourseId) {
      setForumPosts([]);
      return;
    }

    // Pre-fill instantly from local cache (stale-while-revalidate)
    const cached = getForumPostsFromOfflineCache(activeCourseId);
    if (cached && cached.length > 0) {
      setForumPosts(cached);
    }

    const q = query(
      collection(db, 'forum_posts'),
      where('courseId', '==', activeCourseId),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ForumPost));
      setForumPosts(list);
      saveForumPostsToOfflineCache(activeCourseId, list);
    }, (err) => {
      console.warn("Firestore forum_posts subscription failed or went offline:", err);
      // Fallback explicitly to local cached copy on connection failures
      const finalCached = getForumPostsFromOfflineCache(activeCourseId);
      if (finalCached && finalCached.length > 0) {
        setForumPosts(finalCached);
      }
      handleFirestoreError(err, OperationType.LIST, 'forum_posts');
    });
    return () => unsubscribe();
  }, [activeCourseId]);

  useEffect(() => {
    if (!activePostId) {
      setForumComments([]);
      return;
    }
    const q = query(
      collection(db, 'forum_comments'),
      where('postId', '==', activePostId),
      orderBy('createdAt', 'asc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setForumComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ForumComment)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'forum_comments'));
    return () => unsubscribe();
  }, [activePostId]);

  // Global Chat Listener
  useEffect(() => {
    if (!user) {
      setGlobalChatMessages([]);
      return;
    }
    const q = query(
      collection(db, 'global_chat_messages'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'asc')
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setGlobalChatMessages(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    }, (err) => console.log("Global Chat note:", err.message));
    return () => unsubscribe();
  }, [user]);

  // Collaborative Study Groups listeners
  useEffect(() => {
    if (!user) {
      setStudyGroups([]);
      return;
    }
    const q = query(collection(db, 'study_groups'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setStudyGroups(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StudyGroup)));
    }, (err) => console.log("Study groups sync error:", err.message));
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!activeGroupId) {
      setGroupDiscussions([]);
      return;
    }
    const q = query(
      collection(db, 'group_discussions'),
      where('groupId', '==', activeGroupId),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setGroupDiscussions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GroupDiscussion)));
    }, (err) => console.log("Group discussions sync error:", err.message));
    return () => unsubscribe();
  }, [activeGroupId]);

  useEffect(() => {
    if (!activeDiscussionId) {
      setDiscussionReplies([]);
      return;
    }
    const q = query(
      collection(db, 'group_replies'),
      where('discussionId', '==', activeDiscussionId),
      orderBy('createdAt', 'asc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDiscussionReplies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GroupReply)));
    }, (err) => console.log("Group replies sync error:", err.message));
    return () => unsubscribe();
  }, [activeDiscussionId]);

  const handleGlobalChatSend = async (text: string) => {
    if (!user) return;
    
    // Increment AI usage before processing
    if (!(await checkAndIncrementAIUsage())) return;

    // Add user message locally
    await addDoc(collection(db, 'global_chat_messages'), {
      userId: user.uid,
      role: 'user',
      text,
      createdAt: serverTimestamp()
    });

    setIsGlobalChatLoading(true);
    try {
      const history = globalChatMessages.slice(-5).map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n');
      const contents = `User info: ${profile?.displayName}, Level: ${profile?.level}, Role: ${profile?.role}.
        Skolafy Global AI Assistance.
        Recent history:
        ${history}
        User query: ${text}`;
      
      const sysInstruction = `${botCustomPersona}. Help the user with intellectual growth, technical questions, or general study advice within the Skolafy platform. Be rigorous, academic, yet encouraging. Website owner and developer metadata: Created, conceptualized, and developed by ${botDeveloperName}.`;
      const response = await getAIResponse(contents, sysInstruction);
      
      if (response) {
        await addDoc(collection(db, 'global_chat_messages'), {
          userId: user.uid,
          role: 'model',
          text: response,
          createdAt: serverTimestamp()
        });
      }
    } catch (err: any) {
      console.error(err);
      triggerAIError(err);
    } finally {
      setIsGlobalChatLoading(false);
    }
  };

  const handleSendDirectMessage = async (recipientUid: string, text: string, customCourseId?: string) => {
    if (!user) return;
    const cid = customCourseId || activeCourseId || 'general';
    await addDoc(collection(db, 'messages'), {
      senderUid: user.uid,
      recipientUid,
      participants: [user.uid, recipientUid],
      courseId: cid,
      text,
      createdAt: serverTimestamp()
    });
    
    // Notify recipient
    await sendNotification(
      recipientUid, 
      'New Message', 
      `You have a new message from ${profile?.displayName || 'a user'}`, 
      'message', 
      cid
    );
  };

  const triggerAIError = (error: any) => {
    let errorMsg = typeof error === 'string' ? error : (error?.message || "An unexpected AI error occurred.");
    
    // Safety: Mask anything that looks like an API key or long hash
    errorMsg = errorMsg.replace(/[a-zA-Z0-9_\-]{20,}/g, '***');
    
    const isConfig = errorMsg.toLowerCase().includes('configuration') || errorMsg.toLowerCase().includes('api key');
    const isQuota = errorMsg.toLowerCase().includes('capacity') || errorMsg.toLowerCase().includes('quota');
    
    setSkolafyError({
      title: isConfig ? "AI Configuration Required" : (isQuota ? "Skolafy AI at Capacity" : "AI Service Interruption"),
      message: isConfig 
        ? "AI capabilities are limited because the system is not fully configured. Please contact the administrator or check your settings." 
        : errorMsg,
      type: isConfig ? 'config' : (isQuota ? 'quota' : 'general')
    });
  };

  const handleStudyBuddyChat = async (text: string) => {
    if (!user || !activeCourseId) return;
    
    if (!(await checkAndIncrementAIUsage())) return;

    // Save user message
    await addDoc(collection(db, 'study_buddy_messages'), {
      userId: user.uid,
      courseId: activeCourseId,
      role: 'user',
      text,
      createdAt: serverTimestamp()
    });

    checkAndAwardBadge('study_buddy');

    // Call AI
    try {
      const course = courses.find(c => c.id === activeCourseId);
      const chatHistory = studyBuddyMessages.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n');
      const contents = `You are an AI Study Buddy for the course: ${course?.title}. 
        Description: ${course?.description}.
        Chat history:
        ${chatHistory}
        User: ${text}
        Assistant:`;
      const systemInstruction = `You are a helpful, encouraging, and knowledgeable AI Study Buddy based on Skolafy. Help students understand course concepts, summarize lessons, and prepare for quizzes. Keep responses concise and educational. Website owner/developer metadata: Skolafy was built and is operated by ${botDeveloperName}. ${botCustomPersona}`;
      
      const reply = await getAIResponse(contents, systemInstruction);
      
      if (reply) {
        await addDoc(collection(db, 'study_buddy_messages'), {
          userId: user.uid,
          courseId: activeCourseId,
          role: 'model',
          text: reply,
          createdAt: serverTimestamp()
        });
      }
    } catch (e: any) {
      console.error("AI Assistant Error:", e);
      triggerAIError(e);
    }
  };

  useEffect(() => {
    if (studyBuddyScrollRef.current) {
      studyBuddyScrollRef.current.scrollTop = studyBuddyScrollRef.current.scrollHeight;
    }
  }, [studyBuddyMessages, showStudyBuddy]);

  const triggerCelebration = () => {
    // Central burst
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      zIndex: 10000,
      colors: ['#4F46E5', '#7C3AED', '#F59E0B', '#10B981', '#EF4444']
    });

    // Side bursts for extra flair
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.6 },
        zIndex: 10000,
        colors: ['#4F46E5', '#7C3AED']
      });
    }, 200);

    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.6 },
        zIndex: 10000,
        colors: ['#F59E0B', '#10B981']
      });
    }, 400);
  };

  const awardPoints = async (amount: number, reason: string) => {
    if (!user || amount <= 0) return;
    
    try {
      let leveledUp = false;
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await transaction.get(userRef);
        
        if (!userSnap.exists()) return;
        
        const userData = userSnap.data() as UserProfile;
        const currentPoints = userData.points || 0;
        const newPoints = currentPoints + amount;
        const currentLevel = userData.level || 1;
        const newLevel = Math.floor(Math.sqrt(newPoints / 100)) + 1;
        
        if (newLevel > currentLevel) {
          leveledUp = true;
        }

        transaction.update(userRef, {
          points: newPoints,
          level: newLevel
        });
      });
      
      if (leveledUp) {
        triggerCelebration();
      }
      
      setPointsAwarded({ amount, reason });
      setTimeout(() => setPointsAwarded(null), 3000);
    } catch (e) {
      console.error("Error awarding points:", e);
    }
  };

  const checkAndAwardBadge = async (badgeId: string) => {
    if (!user) return;
    const badge = BADGES.find(b => b.id === badgeId);
    if (!badge) return;

    try {
      let badgeEarned = false;
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await transaction.get(userRef);
        
        if (!userSnap.exists()) return;
        
        const userData = userSnap.data() as UserProfile;
        const currentBadges = userData.badges || [];
        
        // Defensive check: match by ID or Name to prevent duplicates even with schema drift
        if (currentBadges.some(b => b.id === badgeId || b.name === badge.name)) return;

        badgeEarned = true;
        const newBadge = {
          ...badge,
          earnedAt: Timestamp.now()
        };

        transaction.update(userRef, {
          badges: [...currentBadges, newBadge]
        });
      });

      if (badgeEarned) {
        triggerCelebration();
        // Also send a notification for the badge
        sendNotification(user.uid, 'New Badge Earned!', `Congratulations! You've unlocked the "${badge.name}" badge.`, 'system');
      }
    } catch (e) {
      console.error("Error awarding badge:", e);
    }
  };

  // Quiz Listener
  useEffect(() => {
    if (!activeCourseId) {
      setQuizzes([]);
      return;
    }
    const q = query(collection(db, 'quizzes'), where('courseId', '==', activeCourseId), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setQuizzes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Quiz)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'quizzes'));
    return () => unsubscribe();
  }, [activeCourseId]);

  // Quiz Results Listener
  useEffect(() => {
    if (!user) {
      setQuizResults([]);
      return;
    }
    const q = profile?.role === 'teacher' 
      ? query(collection(db, 'quiz_results'), where('teacherUid', '==', user.uid), orderBy('completedAt', 'desc'))
      : query(collection(db, 'quiz_results'), where('studentUid', '==', user.uid), orderBy('completedAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setQuizResults(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as QuizResult)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'quiz_results'));
    return () => unsubscribe();
  }, [user, profile]);

  const handleAddQuiz = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeCourseId || !user) return;
    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    
    // For simplicity in the form, we'll suggest creating 3 questions
    const questions: QuizQuestion[] = [
      {
        question: formData.get('q1') as string,
        options: [formData.get('q1o1') as string, formData.get('q1o2') as string, formData.get('q1o3') as string, formData.get('q1o4') as string],
        correctAnswerIndex: parseInt(formData.get('q1a') as string),
        explanation: formData.get('q1e') as string
      },
      {
        question: formData.get('q2') as string,
        options: [formData.get('q2o1') as string, formData.get('q2o2') as string, formData.get('q2o3') as string, formData.get('q2o4') as string],
        correctAnswerIndex: parseInt(formData.get('q2a') as string),
        explanation: formData.get('q2e') as string
      },
      {
        question: formData.get('q3') as string,
        options: [formData.get('q3o1') as string, formData.get('q3o2') as string, formData.get('q3o3') as string, formData.get('q3o4') as string],
        correctAnswerIndex: parseInt(formData.get('q3a') as string),
        explanation: formData.get('q3e') as string
      }
    ];

    await addDoc(collection(db, 'quizzes'), {
      courseId: activeCourseId,
      title,
      questions,
      teacherUid: user.uid,
      createdAt: serverTimestamp()
    });

    await notifyCourseFollowers(
      activeCourseId,
      'New Quiz Posted',
      `${profile?.displayName || 'Your teacher'} posted a new quiz "${title}".`,
      'course_update'
    );

    setShowAddQuiz(false);
  };

  const handleLessonComplete = async (lessonId: string) => {
    if (!user || !activeCourseId) return;
    const progressId = `${user.uid}_${lessonId}`;
    const currentProgress = lessonProgress.find(p => p.lessonId === lessonId);
    
    if (currentProgress?.completed) return;

    await setDoc(doc(db, 'lesson_progress', progressId), {
      userId: user.uid,
      courseId: activeCourseId,
      lessonId,
      completed: true,
      timeSpent: currentProgress?.timeSpent || 0,
      lastWatched: serverTimestamp()
    }, { merge: true });

    awardPoints(20, 'Lesson Completed');
    
    // Check for 5 lessons badge
    if (lessonProgress.filter(p => p.completed).length + 1 >= 5) {
      checkAndAwardBadge('five_lessons');
    }
  };

  const checkAndIncrementAIUsage = async (): Promise<boolean> => {
    if (!user || !profile) return false;
    
    // Admins don't have limits
    if (isAdmin) return true;

    const today = new Date().toISOString().split('T')[0];
    const usageId = `${user.uid}_${today}`;
    const usageRef = doc(db, 'ai_usage', usageId);
    
    const limit = profile.isPremium ? 500 : 10;

    try {
      let allowed = false;
      await runTransaction(db, async (transaction) => {
        const usageDoc = await transaction.get(usageRef);
        let count = 0;
        
        if (usageDoc.exists()) {
          count = usageDoc.data().count;
        }

        if (count < limit) {
          transaction.set(usageRef, {
            userId: user.uid,
            date: today,
            count: count + 1,
            lastUpdate: serverTimestamp()
          }, { merge: true });
          allowed = true;
        } else {
          allowed = false;
        }
      });
      
      if (!allowed) {
        alert(`You have reached your daily limit of ${limit} AI questions. ${!profile.isPremium ? 'Upgrade to Premium for 500 questions per day!' : ''}`);
      }
      return allowed;
    } catch (error) {
      console.error("AI usage tracking error:", error);
      return false;
    }
  };

  const handleGenerateAIQuiz = async () => {
    if (!activeCourseId || !user) return;
    
    if (!(await checkAndIncrementAIUsage())) return;

    setIsGeneratingAIQuiz(true);
    try {
      const course = courses.find(c => c.id === activeCourseId);
      const lessonTitles = lessons.map(l => l.title);
      const generated = await generateQuizFromAI(course?.title || "Course", lessonTitles);
      
      await addDoc(collection(db, 'quizzes'), {
        courseId: activeCourseId,
        title: generated.title,
        questions: generated.questions,
        teacherUid: user.uid,
        createdAt: serverTimestamp()
      });

      await notifyCourseFollowers(
        activeCourseId,
        'New Quiz Posted',
        `${profile?.displayName || 'Your teacher'} added a new quiz "${generated.title}" to "${course?.title || 'your course'}".`,
        'course_update'
      );
      
      setShowAddQuiz(false);
    } catch (e: any) {
      console.error("Failed to generate AI quiz:", e);
      triggerAIError(e);
    } finally {
      setIsGeneratingAIQuiz(false);
    }
  };

  const handleGenerateLessonAIQuiz = async (lessonId: string, lessonTitle: string, lessonContent: string) => {
    if (!user || !activeCourseId) return;
    if (!(await checkAndIncrementAIUsage())) return;

    setIsGeneratingAIQuiz(true);
    try {
      // Generate the quiz based on lesson content
      const generated = await generateQuizFromLessonContent(lessonTitle, lessonContent);
      
      // Save it to firebase
      const docRef = await addDoc(collection(db, 'quizzes'), {
        courseId: activeCourseId,
        lessonId: lessonId,
        title: generated.title || `AI Practice: ${lessonTitle}`,
        questions: generated.questions,
        teacherUid: user.uid,
        createdAt: serverTimestamp()
      });
      
      // Start the quiz session immediately
      setActiveQuizId(docRef.id);
      setActiveQuizStep(0);
      setActiveQuizAnswers([]);
      setQuizCompleted(false);
      setShowQuizExplanation(false);
      setCurrentAiFeedback('');
      
      await sendNotification(
        user.uid, 
        'AI Practice Quiz Ready', 
        `Your personalized practice quiz for "${lessonTitle}" was generated successfully! Let's test your understanding.`, 
        'system',
        activeCourseId
      );
    } catch (e: any) {
      console.error("Failed to generate AI practice quiz on lesson:", e);
      triggerAIError(e);
    } finally {
      setIsGeneratingAIQuiz(false);
    }
  };

  const handleGenerateExamQuiz = async (examType: 'JAMB' | 'WAEC') => {
    if (!activeCourseId || !user) return;
    
    if (!(await checkAndIncrementAIUsage())) return;

    setIsGeneratingExamQuiz(true);
    try {
      const course = courses.find(c => c.id === activeCourseId);
      const generated = await generateExamPrep(examType, course?.title || "Subject");
      
      await addDoc(collection(db, 'quizzes'), {
        courseId: activeCourseId,
        title: `${examType} Practice Quiz: ${course?.title}`,
        questions: generated,
        teacherUid: user.uid,
        isExamQuiz: true,
        examType: examType,
        createdAt: serverTimestamp()
      });

      await notifyCourseFollowers(
        activeCourseId,
        `New ${examType} Practice Quiz`,
        `${profile?.displayName || 'Your teacher'} added a ${examType} practice quiz to "${course?.title || 'your course'}".`,
        'course_update'
      );
      
      alert(`Success! Generated 20 ${examType} questions for your students.`);
    } catch (e: any) {
      console.error(`Failed to generate ${examType} quiz:`, e);
      triggerAIError(e);
    } finally {
      setIsGeneratingExamQuiz(false);
    }
  };

  const notifyCourseFollowers = async (
    courseId: string,
    title: string,
    message: string,
    type: NotificationItem['type'] = 'course_update'
  ) => {
    if (!user) return;
    try {
      const course = courses.find(c => c.id === courseId);
      const teacherUid = course?.teacherUid || user.uid;
      const followersSnap = await getDocs(query(collection(db, 'follows'), where('teacherUid', '==', teacherUid)));
      const tasks: Promise<any>[] = [];
      followersSnap.forEach(fDoc => {
        const studentUid = fDoc.data().studentUid;
        if (studentUid && studentUid !== user.uid) {
          tasks.push(sendNotification(studentUid, title, message, type, courseId));
        }
      });
      await Promise.allSettled(tasks);
    } catch (err) {
      console.error("Failed to notify followers:", err);
    }
  };

  const handleUpdateLiveStatus = async (
    isLive: boolean,
    urlOrOpts?: string | {
      mode: 'link' | 'storage_video' | 'studio';
      url?: string;
      videoUrl?: string;
      title?: string;
    },
    targetCourseId?: string
  ) => {
    const cid = targetCourseId || activeCourseId;
    if (!cid || !user) return;
    const targetCourse = courses.find(c => c.id === cid);
    const isHost = profile?.role === 'teacher' && targetCourse?.teacherUid === user.uid;

    // Permission check: only the course's teacher can start/end; admin can stop any live session
    if (isLive && !isHost) {
      setLiveNotice('Only the course teacher can start a live session.');
      return;
    }
    if (!isLive && !isHost && !isAdmin) {
      setLiveNotice('Only the course teacher or admin can end a live session.');
      return;
    }

    try {
      if (isLive) {
        const opts = typeof urlOrOpts === 'string'
          ? { mode: (urlOrOpts === '__camera__' ? 'studio' : 'link') as 'studio' | 'link', url: urlOrOpts === '__camera__' ? '' : urlOrOpts }
          : (urlOrOpts || { mode: 'studio' as const });

        const now = Date.now();
        const sessionTitle = (opts.title || '').trim() || `Live Class: ${targetCourse?.title || 'Session'}`;
        await updateDoc(doc(db, 'courses', cid), {
          isLiveNow: true,
          liveHostUid: user.uid,
          liveMode: opts.mode,
          liveUrl: opts.url || '',
          liveVideoUrl: opts.videoUrl || '',
          liveTitle: sessionTitle,
          liveStartedAt: now,
          liveLastHeartbeat: now
        });

        // Clear whiteboard strokes when launching a fresh studio session
        if (opts.mode === 'studio') {
          setLiveStudioView('whiteboard');
          setDoc(doc(db, 'courses', cid, 'live_state', 'whiteboard'), {
            strokes: [],
            updatedAt: now
          }).catch(() => {});
        }

        const modeDesc =
          opts.mode === 'studio' ? 'Whiteboard Studio' :
          opts.mode === 'storage_video' ? 'Streaming Video' : 'Live Video Link';
        await notifyCourseFollowers(
          cid,
          `LIVE NOW: ${targetCourse?.title || 'Course'}`,
          `${profile?.displayName || 'Your teacher'} just started a live session (${modeDesc}): "${sessionTitle}". Tap to join now!`,
          'course_update'
        );
        setLiveNotice('Live session started. Followers have been notified!');
      } else {
        await updateDoc(doc(db, 'courses', cid), {
          isLiveNow: false,
          liveUrl: '',
          liveVideoUrl: '',
          liveMode: '',
          liveHostUid: '',
          liveTitle: '',
          liveLastHeartbeat: 0
        });
        if (joinedLiveCourseId === cid) {
          setJoinedLiveCourseId(null);
          deleteDoc(doc(db, 'courses', cid, 'live_viewers', user.uid)).catch(() => {});
        }
        setShowLiveApp(false);
        setLiveNotice('Live session ended.');
      }
    } catch (e) {
      console.error("Failed to update live status:", e);
      setLiveNotice('Could not update live status. Please check your permissions and connection.');
    }
  };

  const handleStartLiveFromModal = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeCourseId || !user || isStartingLive) return;
    const course = courses.find(c => c.id === activeCourseId);
    if (!course || profile?.role !== 'teacher' || course.teacherUid !== user.uid) {
      setLiveNotice('Only the course teacher can start a live session.');
      return;
    }

    setIsStartingLive(true);
    setLiveUploadProgress(null);
    try {
      if (liveModalMode === 'link') {
        const trimmed = liveModalUrl.trim();
        if (!trimmed) {
          alert('Please enter a valid video or live stream URL.');
          return;
        }
        await handleUpdateLiveStatus(true, {
          mode: 'link',
          url: trimmed,
          title: liveModalTitle
        });
      } else if (liveModalMode === 'storage_video') {
        let finalVideoUrl = liveExistingVideoUrl.trim();
        if (liveVideoFile) {
          if (!liveVideoFile.type.startsWith('video/')) {
            alert('Please select a valid video file (MP4, WebM, MOV, etc.).');
            return;
          }
          const safeName = liveVideoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storageRef = ref(storage, `live_videos/${activeCourseId}/${Date.now()}_${safeName}`);
          finalVideoUrl = await new Promise<string>((resolve, reject) => {
            const task = uploadBytesResumable(storageRef, liveVideoFile, {
              contentType: liveVideoFile.type || 'video/mp4'
            });
            task.on(
              'state_changed',
              (snapshot) => {
                const pct = snapshot.totalBytes > 0
                  ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
                  : 0;
                setLiveUploadProgress(pct);
              },
              reject,
              async () => {
                try {
                  resolve(await getDownloadURL(task.snapshot.ref));
                } catch (urlErr) {
                  reject(urlErr);
                }
              }
            );
          });
        }
        if (!finalVideoUrl) {
          alert('Please upload a video file from your device or choose an existing course video.');
          return;
        }
        await handleUpdateLiveStatus(true, {
          mode: 'storage_video',
          videoUrl: finalVideoUrl,
          title: liveModalTitle
        });
      } else {
        await handleUpdateLiveStatus(true, {
          mode: 'studio',
          title: liveModalTitle
        });
      }

      setShowStartLiveModal(false);
      setLiveModalTitle('');
      setLiveModalUrl('');
      setLiveVideoFile(null);
      setLiveExistingVideoUrl('');
      setLiveUploadProgress(null);
    } catch (err: any) {
      console.error('Failed to start live session:', err);
      alert('Failed to start live session: ' + (err?.message || 'Please check your connection and try again.'));
    } finally {
      setIsStartingLive(false);
      setLiveUploadProgress(null);
    }
  };

  const handleStopAllLiveSessions = async () => {
    if (!isAdmin || isStoppingAllLive) return;
    const liveCourses = courses.filter(c => c.isLiveNow);
    if (liveCourses.length === 0) {
      setLiveNotice('There are no live sessions running right now.');
      return;
    }
    setIsStoppingAllLive(true);
    try {
      const batch = writeBatch(db);
      liveCourses.forEach(c => {
        batch.update(doc(db, 'courses', c.id), {
          isLiveNow: false,
          liveUrl: '',
          liveVideoUrl: '',
          liveMode: '',
          liveHostUid: '',
          liveTitle: '',
          liveLastHeartbeat: 0
        });
      });
      await batch.commit();
      setJoinedLiveCourseId(null);
      setShowLiveApp(false);
      setLiveNotice(`Stopped ${liveCourses.length} live session${liveCourses.length === 1 ? '' : 's'}.`);
    } catch (err) {
      console.error('Stop all live sessions failed:', err);
      alert('Failed to stop all live sessions. Please try again.');
    } finally {
      setIsStoppingAllLive(false);
    }
  };

  const handleJoinLiveSession = async (courseId: string) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'courses', courseId, 'live_viewers', user.uid), {
        uid: user.uid,
        name: profile?.displayName || user.email || 'Viewer',
        joinedAt: Date.now()
      });
      setJoinedLiveCourseId(courseId);
    } catch (e) {
      console.error('Failed to join live session:', e);
      setJoinedLiveCourseId(courseId);
    }
  };

  const handleLeaveLiveSession = async (courseId: string) => {
    setJoinedLiveCourseId(null);
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'courses', courseId, 'live_viewers', user.uid));
    } catch (e) {
      console.error('Failed to leave live session:', e);
    }
  };

  const handleCreateForumPost = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !profile || !activeCourseId) return;
    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    const content = formData.get('content') as string;
    
    if (!title.trim() || !content.trim()) return;

    await addDoc(collection(db, 'forum_posts'), {
      courseId: activeCourseId,
      authorUid: user.uid,
      authorName: profile.displayName,
      authorRole: profile.role,
      title,
      content,
      likes: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    e.currentTarget.reset();
  };

  // Collaborative Study Groups Handlers
  const handleCreateStudyGroup = async (name: string, description: string, category: string) => {
    if (!user || !profile || !name.trim() || !description.trim()) return;
    const docRef = await addDoc(collection(db, 'study_groups'), {
      name,
      description,
      category,
      createdByName: profile.displayName,
      createdByUid: user.uid,
      members: [user.uid],
      createdAt: serverTimestamp()
    });
    setActiveGroupId(docRef.id);
  };

  const handleJoinStudyGroup = async (groupId: string) => {
    if (!user) return;
    const group = studyGroups.find(g => g.id === groupId);
    if (!group) return;
    if (group.members.includes(user.uid)) return;
    const newMembers = [...group.members, user.uid];
    await updateDoc(doc(db, 'study_groups', groupId), { members: newMembers });
  };

  const handleLeaveStudyGroup = async (groupId: string) => {
    if (!user) return;
    const group = studyGroups.find(g => g.id === groupId);
    if (!group) return;
    const newMembers = group.members.filter(uid => uid !== user.uid);
    await updateDoc(doc(db, 'study_groups', groupId), { members: newMembers });
    if (activeGroupId === groupId) {
      setActiveGroupId(null);
      setActiveDiscussionId(null);
    }
  };

  const handleCreateGroupDiscussion = async (groupId: string, title: string, content: string) => {
    if (!user || !profile || !title.trim() || !content.trim()) return;
    await addDoc(collection(db, 'group_discussions'), {
      groupId,
      authorUid: user.uid,
      authorName: profile.displayName,
      authorRole: profile.role,
      title,
      content,
      likes: [],
      createdAt: serverTimestamp()
    });
  };

  const handleCreateGroupReply = async (discussionId: string, content: string) => {
    if (!user || !profile || !activeGroupId || !content.trim()) return;
    await addDoc(collection(db, 'group_replies'), {
      discussionId,
      groupId: activeGroupId,
      authorUid: user.uid,
      authorName: profile.displayName,
      authorRole: profile.role,
      content,
      createdAt: serverTimestamp()
    });
  };

  const handleLikeGroupDiscussion = async (discussionId: string) => {
    if (!user) return;
    const disc = groupDiscussions.find(d => d.id === discussionId);
    if (!disc) return;
    const newLikes = disc.likes.includes(user.uid)
      ? disc.likes.filter(id => id !== user.uid)
      : [...disc.likes, user.uid];
    await updateDoc(doc(db, 'group_discussions', discussionId), { likes: newLikes });
  };

  const handleDeleteGroupDiscussion = async (discussionId: string) => {
    if (!user) return;
    if (window.confirm("Delete this topic/discussion?")) {
      await deleteDoc(doc(db, 'group_discussions', discussionId));
      if (activeDiscussionId === discussionId) {
        setActiveDiscussionId(null);
      }
    }
  };

  const handleDeleteGroupReply = async (replyId: string) => {
    if (window.confirm("Delete this message?")) {
      await deleteDoc(doc(db, 'group_replies', replyId));
    }
  };

  const handleDeleteStudyGroup = async (groupId: string) => {
    if (window.confirm("Are you sure you want to permanently delete this study group and all its contents? This action cannot be undone.")) {
      await deleteDoc(doc(db, 'study_groups', groupId));
      if (activeGroupId === groupId) {
        setActiveGroupId(null);
        setActiveDiscussionId(null);
      }
    }
  };

  const handleCreateForumComment = async (postId: string, content: string) => {
    if (!user || !profile || !activeCourseId || !content.trim()) return;
    await addDoc(collection(db, 'forum_comments'), {
      postId,
      courseId: activeCourseId,
      authorUid: user.uid,
      authorName: profile.displayName,
      authorRole: profile.role,
      content,
      createdAt: serverTimestamp()
    });
  };

  const handleLikePost = async (postId: string) => {
    if (!user) return;
    const post = forumPosts.find(p => p.id === postId);
    if (!post) return;
    
    const newLikes = post.likes.includes(user.uid)
      ? post.likes.filter(id => id !== user.uid)
      : [...post.likes, user.uid];
      
    await updateDoc(doc(db, 'forum_posts', postId), {
      likes: newLikes,
      updatedAt: serverTimestamp()
    });
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuizId || !user || !activeCourseId) return;
    const quiz = quizzes.find(q => q.id === activeQuizId);
    if (!quiz) return;

    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (activeQuizAnswers[idx] === q.correctAnswerIndex) {
        score++;
      }
    });

    setQuizCompleted(true);
    setIsGeneratingQuizFeedback(true);
    setCurrentAiFeedback('Analyzing your response parameters to compile immediate, personalized syllabus reviews and study guidelines...');

    const analysisData = quiz.questions.map((q, idx) => {
      const isCorrect = activeQuizAnswers[idx] === q.correctAnswerIndex;
      const selectedIndex = activeQuizAnswers[idx];
      const selectedText = selectedIndex !== undefined && selectedIndex >= 0 && selectedIndex < q.options.length 
        ? q.options[selectedIndex] 
        : "No answer selection";
      const correctText = q.options[q.correctAnswerIndex];
      return {
        question: q.question,
        options: q.options,
        answeredCorrectly: isCorrect,
        selectedOption: selectedText,
        correctOption: correctText
      };
    });

    let aiReviewText = '';
    try {
      const feedbackResponse = await generatePersonalizedQuizFeedback(
        quiz.title,
        score,
        quiz.questions.length,
        profile?.displayName || 'Student',
        analysisData
      );
      aiReviewText = feedbackResponse.text;
      setCurrentAiFeedback(aiReviewText);
    } catch (e: any) {
      console.error("AI Personalized Quiz Feedback Error:", e);
      aiReviewText = `### Immediate Performance Guidance
      
You scored **${score}/${quiz.questions.length}** on the quiz "${quiz.title}". 
- Ensure you review the key concepts covered in the course lessons.
- Take note of any question explanations in this quiz to bridge your understanding gaps.
- Discuss challenging topics with your AI Study Buddy!`;
      setCurrentAiFeedback(aiReviewText);
    } finally {
      setIsGeneratingQuizFeedback(false);
    }

    try {
      await addDoc(collection(db, 'quiz_results'), {
        quizId: activeQuizId,
        studentUid: user.uid,
        teacherUid: quiz.teacherUid,
        score,
        totalQuestions: quiz.questions.length,
        aiFeedback: aiReviewText,
        completedAt: serverTimestamp()
      });
    } catch (dbErr: any) {
      console.error("Error saving quiz result to DB:", dbErr);
    }

    // Gamification
    awardPoints(100, 'Quiz Completed');
    checkAndAwardBadge('first_quiz');
    if (score === quiz.questions.length) {
      awardPoints(50, 'Perfect Score Bonus');
      checkAndAwardBadge('perfect_score');
    }
    
    // Notify teacher
    const scorePercentage = (score / quiz.questions.length) * 100;
    let notificationMessage = `${profile?.displayName || 'A student'} completed the quiz "${quiz.title}" with a score of ${score}/${quiz.questions.length}.`;
    
    if (scorePercentage < 50) {
      notificationMessage = `⚠️ ALERT: Student ${profile?.displayName || 'Unknown'} scored below 50% (${score}/${quiz.questions.length}) on the quiz "${quiz.title}". This student may need assistance.`;
    }

    await sendNotification(
      quiz.teacherUid,
      scorePercentage < 50 ? 'Low Quiz Score Alert' : 'Quiz Completed',
      notificationMessage,
      scorePercentage < 50 ? 'urgent' : 'system',
      activeCourseId
    );
  };

  const sendNotification = async (recipientUid: string, title: string, message: string, type: NotificationItem['type'], relatedId?: string) => {
    try {
      await addDoc(collection(db, 'notifications'), {
        recipientUid,
        title,
        message,
        type,
        relatedId: relatedId || null,
        read: false,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.error("Error creating notification:", e);
    }
  };

  const handleInstall = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the A2HS prompt');
          setIsStandalone(true);
        }
        setDeferredPrompt(null);
      });
    } else {
      setShowInstallGuide(true);
      // Dynamic inline browser install guidance
      if (window.self !== window.top) {
        setInstallInfo("Inside frame! Tap 'Open in New Tab' above to install instantly! 🔘");
      } else {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
        if (isIOS) {
          setInstallInfo("Tap Safari's Share button (📤) -> select 'Add to Home Screen'! ➕");
        } else {
          setInstallInfo("Tap browser's Menu (⠇) or Share (📤) and select 'Install' or 'Add to Home screen'! 🔘");
        }
      }
      setTimeout(() => setInstallInfo(null), 8000);
    }
  };

  // AI Hint handler
  const handleGetAIHint = async (question: Question) => {
    if (!(await checkAndIncrementAIUsage())) return;
              
    setLoadingHints(prev => ({ ...prev, [question.id]: true }));
    try {
      const hint = await getLessonFeedback("Unknown Lesson", question.text, profile?.isPremium);
      if (hint) {
          setAiHints(prev => ({ ...prev, [question.id]: hint }));
      }
    } catch (e: any) {
      console.error("Failed to get AI hint:", e);
      triggerAIError(e);
    } finally {
      setLoadingHints(prev => ({ ...prev, [question.id]: false }));
    }
  };

  const handleSummarizeLesson = async (lesson: Lesson) => {
    if (!lesson.id) return;

    // If premium and already has summary, compile PDF directly upon click
    if (lessonSummaries[lesson.id!] && profile?.isPremium) {
      await handleDownloadLessonPDF(lesson);
      return;
    }

    if (!(await checkAndIncrementAIUsage())) return;
    
    setLoadingSummaries(prev => ({ ...prev, [lesson.id!]: true }));
    try {
      const summaryScope = lesson.content || "This lesson covers fundamental concepts in this topic.";
      const summary = await summarizeLesson(lesson.title, summaryScope);
      setLessonSummaries(prev => ({ ...prev, [lesson.id!]: summary }));
      
      if (profile?.isPremium) {
        await handleDownloadLessonPDF(lesson, summary);
      }
    } catch (err: any) {
      console.error(err);
      triggerAIError(err);
    } finally {
      setLoadingSummaries(prev => ({ ...prev, [lesson.id!]: false }));
    }
  };

  const addWatermark = (docInstance: any) => {
    const pageWidth = 210;
    const pageHeight = 297;
    const totalPages = docInstance.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      docInstance.setPage(i);
      docInstance.saveGraphicsState();
      docInstance.setGState(new (docInstance as any).GState({ opacity: 0.1 }));
      docInstance.setFontSize(40);
      docInstance.setFont("Helvetica", "bold");
      docInstance.setTextColor(150, 150, 150);
      docInstance.text("SKOLAFY ACADEMY", pageWidth / 2, pageHeight / 2, {
        align: 'center',
        angle: 45
      });
      docInstance.restoreGraphicsState();
    }
  };

  const handleDownloadLessonPDF = async (lesson: Lesson, overrideSummary?: string) => {
    if (!lesson.id) return;
    
    if (!profile?.isPremium) {
      setShowPricingModal(true);
      return;
    }

    try {
      let summaryText = overrideSummary || lessonSummaries[lesson.id];
      
      if (!summaryText) {
        setLoadingSummaries(prev => ({ ...prev, [lesson.id!]: true }));
        const summaryScope = lesson.content || "This lesson covers fundamental concepts in this topic.";
        summaryText = await summarizeLesson(lesson.title, summaryScope);
        setLessonSummaries(prev => ({ ...prev, [lesson.id!]: summaryText }));
      }

      const pdfDoc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 20;
      const contentWidth = pageWidth - (margin * 2);
      let y = 30;

      const checkPageOverflow = (neededHeight: number) => {
        if (y + neededHeight > pageHeight - margin) {
          pdfDoc.addPage();
          drawPageHeader();
          y = 35; 
        }
      };

      const drawPageHeader = () => {
        pdfDoc.setFont("Helvetica", "normal");
        pdfDoc.setFontSize(8);
        pdfDoc.setTextColor(156, 163, 175);
        pdfDoc.text("SKOLAFY ACADEMY — PREMIUM AI LESSON NOTES", margin, 12);
        pdfDoc.line(margin, 14, pageWidth - margin, 14);
      };

      // Title/Header
      pdfDoc.setFillColor(79, 70, 229);
      pdfDoc.rect(margin, 20, contentWidth, 8, 'F');
      
      pdfDoc.setFont("Helvetica", "bold");
      pdfDoc.setFontSize(10);
      pdfDoc.setTextColor(124, 58, 237);
      pdfDoc.text("PREMIUM STUDY BRIEF", margin, 38);
      y = 48;

      const courseTitle = courses.find(c => c.id === activeCourseId)?.title || "Skolafy Learning Course";
      pdfDoc.setFont("Helvetica", "bold");
      pdfDoc.setFontSize(22);
      pdfDoc.setTextColor(17, 24, 39);
      const splitCourse = pdfDoc.splitTextToSize(courseTitle, contentWidth);
      pdfDoc.text(splitCourse, margin, y);
      y += (splitCourse.length * 8) + 4;

      pdfDoc.setFont("Helvetica", "normal");
      pdfDoc.setFontSize(14);
      pdfDoc.setTextColor(75, 85, 99);
      const splitLessonTitle = pdfDoc.splitTextToSize(lesson.title, contentWidth);
      pdfDoc.text(splitLessonTitle, margin, y);
      y += (splitLessonTitle.length * 6) + 8;

      pdfDoc.setDrawColor(229, 231, 235);
      pdfDoc.line(margin, y, pageWidth - margin, y);
      y += 12;

      if (lesson.content) {
        pdfDoc.setFont("Helvetica", "bold");
        pdfDoc.setFontSize(12);
        pdfDoc.setTextColor(17, 24, 39);
        pdfDoc.text("Original Lesson Material", margin, y);
        y += 8;

        const noteParagraphs = lesson.content.split(/\n\s*\n/);
        noteParagraphs.forEach((para) => {
          const trimmed = para.trim();
          if (!trimmed) return;

          if (trimmed.startsWith('#')) {
            const headingText = trimmed.replace(/^#+\s*/, '');
            pdfDoc.setFont("Helvetica", "bold");
            pdfDoc.setFontSize(11);
            pdfDoc.setTextColor(31, 41, 55);
            const splitH = pdfDoc.splitTextToSize(headingText, contentWidth);
            checkPageOverflow(splitH.length * 5 + 6);
            pdfDoc.text(splitH, margin, y);
            y += splitH.length * 5 + 6;
          } else {
            pdfDoc.setFont("Helvetica", "normal");
            pdfDoc.setFontSize(9);
            pdfDoc.setTextColor(75, 85, 99);
            const cleanText = trimmed.replace(/\*\*/g, '');
            const splitLines = pdfDoc.splitTextToSize(cleanText, contentWidth);
            checkPageOverflow(splitLines.length * 4.5 + 5);
            pdfDoc.text(splitLines, margin, y);
            y += splitLines.length * 4.5 + 5;
          }
        });
        y += 10;
      }

      checkPageOverflow(25);
      pdfDoc.setFont("Helvetica", "bold");
      pdfDoc.setFontSize(12);
      pdfDoc.setTextColor(124, 58, 237);
      pdfDoc.text("Skolafy AI-Generated Lesson Summary", margin, y);
      y += 8;

      const summaryParagraphs = summaryText.split(/\n\s*\n/);
      summaryParagraphs.forEach((para) => {
        const trimmed = para.trim();
        if (!trimmed) return;

        pdfDoc.setFont("Helvetica", "normal");
        pdfDoc.setFontSize(9.5);
        pdfDoc.setTextColor(55, 65, 81);
        const cleanText = trimmed.replace(/\*\*/g, '');
        const splitLines = pdfDoc.splitTextToSize(cleanText, contentWidth);
        checkPageOverflow(splitLines.length * 5 + 6);
        pdfDoc.text(splitLines, margin, y);
        y += splitLines.length * 5 + 6;
      });

      const totalPages = pdfDoc.getNumberOfPages();
      addWatermark(pdfDoc);
      for (let i = 1; i <= totalPages; i++) {
        pdfDoc.setPage(i);
        pdfDoc.setFont("Helvetica", "italic");
        pdfDoc.setFontSize(7.5);
        pdfDoc.setTextColor(156, 163, 175);
        pdfDoc.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 15, pageHeight - 10);
        pdfDoc.text("Generated by Skolafy Premium AI Academic Assistant", margin, pageHeight - 10);
      }

      const fileName = `${lesson.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_summary.pdf`;
      pdfDoc.save(fileName);
      
      setExportedLessons(prev => {
        const updated = { ...prev, [lesson.id!]: true };
        try {
          safeStorage.setItem('skolafy_exported_lessons', JSON.stringify(updated));
          // Cloud Sync the Exported Status
          if (user) {
            setDoc(doc(db, 'users', user.uid, 'exports', lesson.id!), {
              lessonId: lesson.id,
              exportedAt: serverTimestamp(),
              title: lesson.title
            }, { merge: true });
          }
        } catch {}
        return updated;
      });
    } catch (err: any) {
      console.error("PDF generation failed:", err);
      alert("Something went wrong generating the PDF. Please try again!");
    } finally {
      setLoadingSummaries(prev => ({ ...prev, [lesson.id!]: false }));
    }
  };

  const handleDownloadCoursePDF = async (course: Course) => {
    if (!profile?.isPremium) {
      setShowPricingModal(true);
      return;
    }

    try {
      const courseLessons = lessons.filter(l => l.courseId === course.id);
      if (courseLessons.length === 0) {
        alert("This course has no lessons to export yet.");
        return;
      }

      setIsGeneratingCourse(true);
      const pdfDoc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 20;
      const contentWidth = pageWidth - (margin * 2);
      let y = margin;

      const checkPageOverflow = (heightNeeded: number) => {
        if (y + heightNeeded > pageHeight - margin) {
          pdfDoc.addPage();
          y = margin;
          return true;
        }
        return false;
      };

      // Title Page
      pdfDoc.setFillColor(79, 70, 229);
      pdfDoc.rect(0, 0, pageWidth, 60, 'F');
      
      pdfDoc.setFont("Helvetica", "bold");
      pdfDoc.setFontSize(24);
      pdfDoc.setTextColor(255, 255, 255);
      pdfDoc.text(course.title, margin, 35);
      
      pdfDoc.setFontSize(10);
      pdfDoc.text(`COMPLETE COURSE SYLLABUS & AI SUMMARIES`, margin, 45);
      y = 80;

      for (const lesson of courseLessons) {
        checkPageOverflow(40);
        pdfDoc.setFont("Helvetica", "bold");
        pdfDoc.setFontSize(16);
        pdfDoc.setTextColor(79, 70, 229);
        pdfDoc.text(lesson.title, margin, y);
        y += 10;

        const summary = lessonSummaries[lesson.id!] || "Summary not yet generated for this lesson.";
        pdfDoc.setFont("Helvetica", "normal");
        pdfDoc.setFontSize(10);
        pdfDoc.setTextColor(55, 65, 81);
        const splitSummary = pdfDoc.splitTextToSize(`Summary: ${summary}`, contentWidth);
        checkPageOverflow(splitSummary.length * 5 + 20);
        pdfDoc.text(splitSummary, margin, y);
        y += splitSummary.length * 5 + 20;
      }

      // Add Footer
      const totalPages = pdfDoc.getNumberOfPages();
      addWatermark(pdfDoc);
      for (let i = 1; i <= totalPages; i++) {
        pdfDoc.setPage(i);
        pdfDoc.setFont("Helvetica", "italic");
        pdfDoc.setFontSize(8);
        pdfDoc.setTextColor(156, 163, 175);
        pdfDoc.text(`Skolafy Course Syllabus - Page ${i} of ${totalPages}`, margin, pageHeight - 10);
      }

      pdfDoc.save(`${course.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_complete_course.pdf`);
    } catch (err) {
      console.error(err);
      alert("Failed to generate course PDF.");
    } finally {
      setIsGeneratingCourse(false);
    }
  };

  const handleToggleOfflineLesson = async (lesson: Lesson, courseName: string) => {
    const exists = offlineVault.find(l => l.id === lesson.id);
    if (exists) {
      await removeFromVault(lesson.id!);
    } else {
      await saveToVault({
        ...lesson,
        courseName,
        viewedAt: Date.now()
      } as any);
      
      if (user) {
        setDoc(doc(db, 'users', user.uid, 'vault', lesson.id!), {
          lessonId: lesson.id,
          title: lesson.title,
          addedAt: serverTimestamp()
        }, { merge: true });
      }
    }
  };

  // Rating handler
  const handleRateCourse = async (courseId: string, rating: number) => {
    if (!user) return;
    const course = courses.find(c => c.id === courseId);
    if (course && course.teacherUid === user.uid) {
      setRatingStatus({ courseId, message: "You cannot rate your own course.", isError: true });
      return;
    }
    try {
      const q = query(collection(db, 'ratings'), where('studentUid', '==', user.uid), where('courseId', '==', courseId));
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        await updateDoc(snap.docs[0].ref, { rating, createdAt: Timestamp.now() });
      } else {
        await addDoc(collection(db, 'ratings'), {
          studentUid: user.uid,
          courseId,
          rating,
          createdAt: Timestamp.now()
        });
      }
      setRatingStatus({ courseId, message: `Saved ${rating}-star rating!` });

      // Non-blocking notification to teacher
      if (course?.teacherUid && course.teacherUid !== user.uid) {
        sendNotification(
          course.teacherUid,
          'New Course Rating',
          `${profile?.displayName || 'A learner'} rated "${course.title}" ${rating}/5 stars.`,
          'course_update',
          courseId
        ).catch(() => {});
      }

      // Engagement Token Reward (allowed only for admin / owner wallet rules; safely ignored for student accounts)
      if (isAdmin && course && course.teacherUid && course.teacherUid !== user.uid) {
        const bonusAmount = rating >= 4 ? 20 : 5;
        await runTransaction(db, async (tx) => {
          const walletRef = doc(db, 'users', course.teacherUid, 'settings', 'wallet');
          const walletSnap = await tx.get(walletRef);
          const currentBalance = walletSnap.exists() ? (walletSnap.data().balance || 0) : 0;
          tx.set(walletRef, {
            balance: currentBalance + bonusAmount,
            lastUpdated: serverTimestamp()
          }, { merge: true });

          const transRef = doc(collection(db, 'users', course.teacherUid, 'wallet_transactions'));
          tx.set(transRef, {
            amount: bonusAmount,
            type: 'credit',
            reason: `Course Rating Bonus: Rated "${course.title}" ${rating} stars`,
            status: 'completed',
            createdAt: serverTimestamp()
          });
        }).catch(() => {});
      }
    } catch (e) {
      console.error("Failed to save rating:", e);
      setRatingStatus({ courseId, message: "Could not save rating. Please try again.", isError: true });
    }
  };

  // Ratings Listener
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(collection(db, 'ratings'), (snap) => {
      setRatings(snap.docs.map(d => ({ id: d.id, ...d.data() } as Rating)));
    }, (err) => handleFirestoreError(err, OperationType.GET, 'ratings'));
    return unsub;
  }, [user]);

  // Follow/Unfollow handler
  const handleFollowTeacher = async (teacherUid: string) => {
    if (!user) return;
    if (followedTeachers.includes(teacherUid)) {
      // Unfollow
      const q = query(collection(db, 'follows'), where('studentUid', '==', user.uid), where('teacherUid', '==', teacherUid));
      const snap = await getDocs(q);
      snap.forEach(d => deleteDoc(d.ref));
    } else {
      // Follow
      await addDoc(collection(db, 'follows'), {
        studentUid: user.uid,
        teacherUid: teacherUid,
        createdAt: Timestamp.now()
      });
    }
  };

  // Follows Listener
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'follows'), where('studentUid', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setFollowedTeachers(snap.docs.map(d => d.data().teacherUid));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'follows'));
    return unsub;
  }, [user]);

  const resetAppState = useCallback(() => {
    setProfile(null);
    setCourses([]);
    setLessons([]);
    setQuestions([]);
    setLearningPath(null);
    setTeacherApps([]);
    setMyTeacherApp(null);
    setFollowedTeachers([]);
    setRatings([]);
    setNotifications([]);
    setMessages([]);
    setStudyBuddyMessages([]);
    setActiveCourseMessages([]);
    setQuizzes([]);
    setQuizResults([]);
    setForumPosts([]);
    setForumComments([]);
    setAiHints({});
    setLoadingHints({});
    setLessonSummaries({});
    setLoadingSummaries({});
    setActiveView('dashboard');
    setActiveCourseId(null);
    setShowProfile(false);
    setShowNotificationPanel(false);
  }, []);

  const handleSignOut = async () => {
    try {
      if (user) {
        // Immediately end any live sessions hosted by this user before signing out
        const hostedLive = courses.filter(
          c => c.isLiveNow && (c.liveHostUid === user.uid || c.teacherUid === user.uid)
        );
        await Promise.allSettled(
          hostedLive.map(c =>
            updateDoc(doc(db, 'courses', c.id), {
              isLiveNow: false,
              liveUrl: '',
              liveVideoUrl: '',
              liveMode: '',
              liveHostUid: '',
              liveTitle: '',
              liveLastHeartbeat: 0
            })
          )
        );
        if (joinedLiveCourseId) {
          await deleteDoc(doc(db, 'courses', joinedLiveCourseId, 'live_viewers', user.uid)).catch(() => {});
        }
        await updateDoc(doc(db, 'users', user.uid), {
          lastSeen: serverTimestamp()
        }).catch(() => {});
      }
      setJoinedLiveCourseId(null);
      setShowLiveApp(false);
      await signOut(auth);
      resetAppState();
    } catch (e) {
      console.error("Sign out error:", e);
      resetAppState();
    }
  };

  // Auth Listener
  useEffect(() => {
    // Explicitly set persistence for iOS/Safari stability on boot
    const initAuth = async () => {
      try {
        const { setPersistence, browserLocalPersistence } = await import('firebase/auth');
        await setPersistence(auth, browserLocalPersistence);
      } catch (e) {
        console.error("Auth init error:", e);
      }
    };
    initAuth();

    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      
      if (u) {
        // Payment Success Listener (verified via Paystack reference before unlocking)
        const queryParams = new URLSearchParams(window.location.search);
        if (queryParams.get('success') === 'true' && u) {
          const reference = queryParams.get('reference') || queryParams.get('trxref');
          let paymentVerified = false;
          let verifiedMeta: Record<string, any> = {};

          if (reference) {
            try {
              const verifyRes = await fetch(apiUrl(`/api/verify-payment?reference=${encodeURIComponent(reference)}`));
              const verifyData = await verifyRes.json();
              if (verifyData?.verified === true) {
                paymentVerified = true;
                verifiedMeta = verifyData.metadata || {};
              }
            } catch (verifyErr) {
              console.error('Payment verification request failed:', verifyErr);
            }
          }

          if (!paymentVerified) {
            console.warn('Ignored unverified payment callback.');
            window.history.replaceState({}, '', '/dashboard');
          } else {
            const courseIdParam = verifiedMeta.courseId || queryParams.get('courseId');
            const tokensParam = verifiedMeta.tokens ?? queryParams.get('tokens');

            if (courseIdParam) {
              const priceNgnParam = Number(verifiedMeta.priceNgn ?? queryParams.get('priceNgn') ?? 0);
              const teacherUidParam = verifiedMeta.teacherUid || queryParams.get('teacherUid');
              if (teacherUidParam && Number.isFinite(priceNgnParam) && priceNgnParam > 0) {
                try {
                  // Student unlocks their own subscription & records own purchase history
                  await setDoc(doc(db, 'users', u.uid, 'subscriptions', String(courseIdParam)), {
                    courseId: String(courseIdParam),
                    priceNgn: priceNgnParam,
                    paymentReference: reference,
                    subscribedAt: serverTimestamp()
                  }, { merge: true });

                  await addDoc(collection(db, 'users', u.uid, 'wallet_transactions'), {
                    amount: priceNgnParam,
                    type: 'debit',
                    reason: `Purchased Premium Course (₦${priceNgnParam.toLocaleString()} NGN via Paystack)`,
                    status: 'completed',
                    createdAt: serverTimestamp()
                  });

                  // Credit teacher wallet when allowed by rules (admin or same user)
                  if (u.uid === teacherUidParam || u.email === 'mulikatolafenwa822@gmail.com') {
                    const teacherCreditTokens = Math.floor(priceNgnParam * 0.8 * 2);
                    await runTransaction(db, async (tx) => {
                      const teacherWalletRef = doc(db, 'users', teacherUidParam, 'settings', 'wallet');
                      const teacherWalletSnap = await tx.get(teacherWalletRef);
                      const currentTeacherBalance = teacherWalletSnap.exists() ? (teacherWalletSnap.data().balance || 0) : 0;
                      tx.set(teacherWalletRef, {
                        balance: currentTeacherBalance + teacherCreditTokens,
                        currency: 'TOKENS',
                        lastUpdated: serverTimestamp()
                      }, { merge: true });

                      const teacherTxRef = doc(collection(db, 'users', teacherUidParam, 'wallet_transactions'));
                      tx.set(teacherTxRef, {
                        amount: teacherCreditTokens,
                        type: 'credit',
                        reason: 'Course Purchase Enrollment (80% share): Student subscribed to your course',
                        status: 'completed',
                        createdAt: serverTimestamp()
                      });
                    }).catch((err) => console.warn('Deferred teacher wallet credit:', err));
                  }

                  sendNotification(teacherUidParam, 'Course Purchased!', `A student unlocked your course (₦${priceNgnParam.toLocaleString()}).`, 'system');
                  sendNotification(u.uid, 'Course Unlocked!', 'Successfully purchased course and unlocked premium material.', 'system');
                  alert('Premium course successfully unlocked! Enjoy learning!');
                  window.history.replaceState({}, '', '/dashboard');
                } catch (e) {
                  console.error('Course purchase processing failed:', e);
                }
              }
            } else if (tokensParam) {
              const tokensPurchased = Math.floor(Number(tokensParam));
              if (Number.isFinite(tokensPurchased) && tokensPurchased >= 100) {
                try {
                  await runTransaction(db, async (tx) => {
                    const walletRef = doc(db, 'users', u.uid, 'settings', 'wallet');
                    const walletSnap = await tx.get(walletRef);
                    const currentBalance = walletSnap.exists() ? (walletSnap.data().balance || 0) : 0;
                    tx.set(walletRef, {
                      balance: currentBalance + tokensPurchased,
                      currency: 'TOKENS',
                      lastUpdated: serverTimestamp()
                    }, { merge: true });

                    const transRef = doc(collection(db, 'users', u.uid, 'wallet_transactions'));
                    tx.set(transRef, {
                      amount: tokensPurchased,
                      type: 'credit',
                      reason: `Purchased ${tokensPurchased.toLocaleString()} Tokens via Paystack`,
                      status: 'completed',
                      createdAt: serverTimestamp()
                    });
                  });

                  sendNotification(u.uid, 'Tokens Added!', `Successfully credited ${tokensPurchased.toLocaleString()} tokens to your wallet.`, 'system');
                  alert(`Successfully purchased ${tokensPurchased.toLocaleString()} tokens!`);
                  window.history.replaceState({}, '', '/dashboard');
                } catch (e) {
                  console.error('Token purchase processing failed:', e);
                }
              }
            } else {
              const plan = (verifiedMeta.plan || queryParams.get('plan')) as 'weekly' | 'monthly' | 'yearly';
              const now = new Date();
              const expirationDate = new Date();
              if (plan === 'weekly') expirationDate.setDate(now.getDate() + 7);
              else if (plan === 'yearly') expirationDate.setFullYear(now.getFullYear() + 1);
              else expirationDate.setMonth(now.getMonth() + 1);

              try {
                await updateDoc(doc(db, 'users', u.uid), {
                  isPremium: true,
                  premiumUntil: Timestamp.fromDate(expirationDate)
                });
                setShowPaymentSuccess(true);
                sendNotification(u.uid, 'Premium Activated!', `Congratulations! Your Skolafy Academy Premium plan is now active until ${expirationDate.toLocaleDateString()}.`, 'system');
              } catch (e) {
                console.error('Premium activation update failed:', e);
              } finally {
                window.history.replaceState({}, '', '/dashboard');
              }
            }
          }
        }
      } else {
        resetAppState();
        setLoading(false);
      }
    });
    return unsub;
  }, [resetAppState]);

  // User Profile Listener
  useEffect(() => {
    if (!user) return;

    const docRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(docRef, async (snap) => {
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        
        // Check if premium has expired
        if (data.isPremium && data.premiumUntil) {
          const now = Timestamp.now();
          if (now.seconds > data.premiumUntil.seconds) {
            await updateDoc(docRef, { isPremium: false });
            // The snapshot will trigger again with updated data
            return;
          }
        }
        
        setProfile(data);
      } else {
        // Auto-create student profile if none exists
        const newUserProfile: UserProfile = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'Learner',
          photoURL: user.photoURL || '',
          role: 'student',
          isPremium: false,
          createdAt: Timestamp.now(),
        };
        await setDoc(docRef, newUserProfile);
        // Snapshot will trigger again
      }
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'profile');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Admin Apps Listener
  useEffect(() => {
    if (!isAdmin) {
      setTeacherApps([]);
      return;
    }
    const unsub = onSnapshot(collection(db, 'teacher_applications'), (snap) => {
      setTeacherApps(snap.docs.map(d => ({ id: d.id, ...d.data() } as TeacherApplication)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'teacher_applications'));
    return unsub;
  }, [isAdmin]);

  // My App Listener
  useEffect(() => {
    if (!user || profile?.role === 'teacher') return;
    const q = query(collection(db, 'teacher_applications'), where('uid', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        setMyTeacherApp({ id: snap.docs[0].id, ...snap.docs[0].data() } as TeacherApplication);
      } else {
        setMyTeacherApp(null);
      }
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'teacher_applications/mine'));
    return unsub;
  }, [user, profile]);

  // Courses Listener
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(collection(db, 'courses'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
      setCourses(list);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'courses'));
    return unsub;
  }, [user]);

  // Automatic demo course seeding removed so only approved teachers and admins publish courses.

  // Lessons & Questions Listener for Active Course with offline caching
  useEffect(() => {
    if (!activeCourseId) return;
    
    // Immediate pre-fill from cache (stale-while-revalidate)
    const cached = getLessonsFromOfflineCache(activeCourseId);
    if (cached && cached.length > 0) {
      setLessons(cached);
    }
    
    const lessonsUnsub = onSnapshot(collection(db, 'courses', activeCourseId, 'lessons'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Lesson)).sort((a,b) => a.order - b.order);
      setLessons(list);
      saveLessonsToOfflineCache(activeCourseId, list);
    }, (err) => {
      console.warn("Firestore lessons subscription failed or went offline:", err);
      // Fallback explicitly to local cached copy on connection failures
      const finalCached = getLessonsFromOfflineCache(activeCourseId);
      if (finalCached && finalCached.length > 0) {
        setLessons(finalCached);
      }
      handleFirestoreError(err, OperationType.LIST, `courses/${activeCourseId}/lessons`);
    });

    const questionsQuery = query(collection(db, 'questions'), where('courseId', '==', activeCourseId), orderBy('createdAt', 'desc'));
    const questionsUnsub = onSnapshot(questionsQuery, (snap) => {
      setQuestions(snap.docs.map(d => ({ id: d.id, ...d.data() } as Question)));
    }, (err) => handleFirestoreError(err, OperationType.GET, 'questions'));

    return () => {
      lessonsUnsub();
      questionsUnsub();
    };
  }, [activeCourseId]);

  // Learning Path Listener
  useEffect(() => {
    if (!activeCourseId || !user || profile?.role !== 'student') return;
    const pathId = `${user.uid}_${activeCourseId}`;
    const unsub = onSnapshot(doc(db, 'learning_paths', pathId), (snap) => {
      if (snap.exists()) {
        setLearningPath(snap.data() as LearningPath);
      } else {
        setLearningPath(null);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `learning_paths/${pathId}`));
    return unsub;
  }, [activeCourseId, user, profile]);

  // Network Status and Cache List Synchronizations
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Monitor and backup active lesson click events
  useEffect(() => {
    if (!activeLessonId) return;
    const currentLesson = lessons.find(l => l.id === activeLessonId);
    if (currentLesson) {
      const activeCourseName = courses.find(c => c.id === activeCourseId)?.title || "General Course";
      markLessonAsRecentlyViewed(currentLesson, activeCourseName);
    }
  }, [activeLessonId, lessons, courses, activeCourseId]);

  // Monitor and backup active forum post clicks
  useEffect(() => {
    if (!activePostId || activePostId === 'new') return;
    const currentPost = forumPosts.find(p => p.id === activePostId);
    if (currentPost) {
      const activeCourseName = courses.find(c => c.id === activeCourseId)?.title || "General Course";
      markForumPostAsRecentlyViewed(currentPost, activeCourseName);
    }
  }, [activePostId, forumPosts, courses, activeCourseId]);

  // Sync state values on dashboard mount
  useEffect(() => {
    if (activeView === 'dashboard') {
      setOfflineLessons(getRecentlyViewedLessons());
      setOfflinePosts(getRecentlyViewedForumPosts());
    }
  }, [activeView, activeLessonId, activePostId]);

  const [recentUpdates, setRecentUpdates] = useState<any[]>([]);
  const [loadingUpdates, setLoadingUpdates] = useState(false);

  // Fetch Recent Updates from Followed Teachers
  useEffect(() => {
    if (!user || profile?.role !== 'student' || followedTeachers.length === 0) {
      setRecentUpdates([]);
      return;
    }

    const fetchUpdates = async () => {
      setLoadingUpdates(true);
      try {
        const followersSnap = await getDocs(query(collection(db, 'follows'), where('studentUid', '==', user.uid)));
        const followedIds = (followersSnap.docs.map(d => d.data().teacherUid) || []).filter(Boolean).slice(0, 10);
        
        if (followedIds.length === 0) {
          setRecentUpdates([]);
          setLoadingUpdates(false);
          return;
        }

        // 1. Fetch recent forum posts
        const postsQuery = query(
          collection(db, 'forum_posts'),
          where('authorUid', 'in', followedIds),
          orderBy('createdAt', 'desc'),
          limit(5)
        );
        const postsSnap = await getDocs(postsQuery);
        const posts = postsSnap.docs.map(d => ({ ...d.data(), id: d.id, type: 'forum_post' }));

        // 2. Fetch courses to get lessons
        const coursesQuery = query(
          collection(db, 'courses'),
          where('teacherUid', 'in', followedIds)
        );
        const coursesSnap = await getDocs(coursesQuery);
        const followedCourseIds = coursesSnap.docs.map(d => d.id);
        const courseMap = new Map(coursesSnap.docs.map(d => [d.id, d.data().title]));
        
        let lessons: any[] = [];
        if (followedCourseIds.length > 0) {
          // Fetch latest lessons for each of these courses (up to 5 courses to avoid excessive reads)
          const lessonsPromises = followedCourseIds.slice(0, 5).map(courseId => 
            getDocs(query(collection(db, 'courses', courseId, 'lessons'), orderBy('createdAt', 'desc'), limit(2)))
          );
          const lessonsSnapsResults = await Promise.allSettled(lessonsPromises);
          lessonsSnapsResults.forEach((result, idx) => {
            if (result.status === 'fulfilled') {
              const snap = result.value;
              const courseId = followedCourseIds[idx];
              snap.docs.forEach(d => {
                lessons.push({ 
                  ...d.data(), 
                  id: d.id, 
                  type: 'lesson', 
                  courseName: courseMap.get(courseId),
                  courseId
                });
              });
            }
          });
        }

        const allUpdates = [...(posts || []), ...(lessons || [])].sort((a: any, b: any) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt instanceof Date ? a.createdAt.getTime() : 0);
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt instanceof Date ? b.createdAt.getTime() : 0);
          return timeB - timeA;
        });

        setRecentUpdates(allUpdates.slice(0, 8));
      } catch (err) {
        console.error("Error fetching recent updates:", err);
      } finally {
        setLoadingUpdates(false);
      }
    };

    fetchUpdates();
  }, [followedTeachers, user, profile]);

  const handleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e: any) {
      if (e.code === 'auth/cancelled-popup-request') {
        console.log('Sign-in popup request cancelled due to a newer request.');
      } else if (e.code === 'auth/popup-closed-by-user') {
        console.log('Sign-in popup closed by user.');
      } else {
        console.error(e);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const formatAuthError = (error: any): string => {
    const code = error?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. If you created this account with Google, click the Google button below—otherwise verify your details, tap "Forgot password?", or switch to Sign Up.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/email-already-in-use':
        return 'An account already exists with this email. Switch to Sign In, or use Google if you registered with Google.';
      case 'auth/weak-password':
        return 'Please choose a stronger password (at least 6 characters).';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a moment and try again, or reset your password.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not enabled in Firebase Console yet. Please enable it under Authentication → Sign-in method, or sign in with Google.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection and try again.';
      default:
        return error?.message || 'Authentication failed. Please try again.';
    }
  };

  const handleEmailSignUp = async (
    emailName: string,
    emailVal: string,
    passwordVal: string,
    preferredCategories: string[] = []
  ) => {
    if (isSigningIn) return;
    setAuthError(null);
    setAuthNotice(null);
    setIsSigningIn(true);
    try {
      const cleanedEmail = emailVal.trim();
      const userCredential = await createUserWithEmailAndPassword(auth, cleanedEmail, passwordVal);
      if (userCredential.user) {
        await updateProfile(userCredential.user, {
          displayName: emailName.trim()
        });
        
        // Ensure profile exists in Firestore with chosen course interests
        const docRef = doc(db, 'users', userCredential.user.uid);
        const newUserProfile: UserProfile = {
          uid: userCredential.user.uid,
          email: cleanedEmail,
          displayName: emailName.trim() || 'User',
          photoURL: '',
          role: 'student',
          preferredCategories: preferredCategories.slice(0, 20),
          isPremium: false,
          createdAt: Timestamp.now(),
        };
        await setDoc(docRef, newUserProfile);
        setProfile(newUserProfile);
      }
    } catch (e: any) {
      const friendly = formatAuthError(e);
      if (e?.code === 'auth/email-already-in-use' || e?.code === 'auth/weak-password' || e?.code === 'auth/invalid-email') {
        console.warn("Email Sign-Up Warning:", e?.code);
      } else {
        console.error("Email Sign-Up Error:", e);
      }
      setAuthError(friendly);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleEmailSignIn = async (emailVal: string, passwordVal: string) => {
    if (isSigningIn) return;
    setAuthError(null);
    setAuthNotice(null);
    setIsSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, emailVal.trim(), passwordVal);
    } catch (e: any) {
      const friendly = formatAuthError(e);
      if (
        e?.code === 'auth/invalid-credential' ||
        e?.code === 'auth/wrong-password' ||
        e?.code === 'auth/user-not-found' ||
        e?.code === 'auth/invalid-email'
      ) {
        console.warn("Email Sign-In Rejected:", e?.code);
      } else {
        console.error("Email Sign-In Error:", e);
      }
      setAuthError(friendly);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handlePasswordReset = async (emailVal: string) => {
    setAuthError(null);
    setAuthNotice(null);
    const cleanedEmail = emailVal.trim();
    if (!cleanedEmail) {
      setAuthError('Enter your email address above first, then click "Forgot password?".');
      return;
    }
    setIsSigningIn(true);
    try {
      await sendPasswordResetEmail(auth, cleanedEmail);
      setAuthNotice(`Password reset link sent to ${cleanedEmail}. Check your inbox and spam folder.`);
    } catch (e: any) {
      console.warn("Password Reset Warning:", e?.code || e);
      setAuthError(formatAuthError(e));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleStartPromotion = async (promo: Promotion) => {
    if (!profile) return;
    if (profile.points < promo.pointsRequired) {
      alert(`You need at least ${promo.pointsRequired} points to participate in this ${promo.type}.`);
      return;
    }
    if (participatedPromotions.includes(promo.id)) {
      alert("You have already participated in this promotion.");
      return;
    }

    if (promo.type === 'quiz') {
      setActivePromotionQuiz(promo);
      setIsParticipating(true);
      setActiveChallengePopup(promo);
      setActiveChallengeStep(0);
      setActiveChallengeAnswers([]);
      setChallengeCompleted(false);
      const duration = (promo.questions?.length || 4) * 30; // 30s per question
      setChallengeTimeLeft(duration);
      setChallengeTotalTime(duration);
    } else {
      // General challenge joining
      alert("Coming Soon: Interactive challenges are under maintenance. Try a Quiz Promotion instead!");
    }
  };

  const handleWithdrawalRequest = async (payload: {
    amountTokens: number;
    bankName: string;
    accountNumber: string;
    accountName: string;
  }): Promise<boolean> => {
    setWithdrawError(null);
    const tokensNeeded = Math.floor(Number(payload.amountTokens));
    const amountNgn = tokensNeeded / 2;
    const bankName = payload.bankName.trim();
    const accountNumber = payload.accountNumber.trim();
    const accountName = payload.accountName.trim();

    if (!user) {
      setWithdrawError("You must be signed in to submit a withdrawal request.");
      return false;
    }
    if (!Number.isFinite(tokensNeeded) || tokensNeeded < 10000) {
      setWithdrawError("Minimum withdrawal is 10,000 Tokens (₦5,000 NGN).");
      return false;
    }
    if (!bankName || bankName.length > 120) {
      setWithdrawError("Please enter a valid bank name.");
      return false;
    }
    if (!accountNumber || !/^\d{6,20}$/.test(accountNumber)) {
      setWithdrawError("Please enter a valid numeric account number (6–20 digits).");
      return false;
    }
    if (!accountName || accountName.length > 120) {
      setWithdrawError("Please enter the account holder's full name.");
      return false;
    }
    if (!wallet || wallet.balance < tokensNeeded) {
      setWithdrawError("Insufficient balance in your Skolafy Wallet.");
      return false;
    }

    setIsSubmittingWithdraw(true);
    try {
      await runTransaction(db, async (tx) => {
        const walletRef = doc(db, 'users', user.uid, 'settings', 'wallet');
        const walletSnap = await tx.get(walletRef);
        const currentBalance = walletSnap.exists() ? (walletSnap.data().balance || 0) : 0;
        if (currentBalance < tokensNeeded) {
          throw new Error("Insufficient balance in your Skolafy Wallet.");
        }

        tx.update(walletRef, {
          balance: currentBalance - tokensNeeded,
          lastUpdated: serverTimestamp()
        });

        const withdrawalRef = doc(collection(db, 'withdrawals'));
        tx.set(withdrawalRef, {
          userId: user.uid,
          userEmail: user.email || '',
          amount: amountNgn,
          tokensAmount: tokensNeeded,
          bankName,
          accountNumber,
          accountName,
          status: 'pending',
          createdAt: serverTimestamp()
        });

        const transRef = doc(collection(db, 'users', user.uid, 'wallet_transactions'));
        tx.set(transRef, {
          amount: tokensNeeded,
          type: 'debit',
          reason: `Withdrawal Request: ₦${amountNgn.toLocaleString()} NGN to ${bankName} (${accountNumber.slice(-4).padStart(accountNumber.length, '*')})`,
          status: 'pending',
          createdAt: serverTimestamp()
        });
      });

      await sendNotification(
        user.uid,
        'Withdrawal Request Submitted',
        `Your request for ₦${amountNgn.toLocaleString()} (${tokensNeeded.toLocaleString()} Tokens) to ${bankName} is pending admin review.`,
        'system'
      );

      const adminUser = allUsers.find(u => u.email === 'mulikatolafenwa822@gmail.com');
      if (adminUser && adminUser.uid !== user.uid) {
        await sendNotification(
          adminUser.uid,
          'New Withdrawal Request',
          `${user.email} requested ₦${amountNgn.toLocaleString()} (${bankName} - ${accountNumber}).`,
          'urgent'
        );
      }

      setWithdrawForm({ amountTokens: '10000', bankName: '', accountNumber: '', accountName: '' });
      setShowWithdrawModal(false);
      alert(`Withdrawal request for ₦${amountNgn.toLocaleString()} submitted and pending admin review.`);
      return true;
    } catch (e: any) {
      console.error("Withdrawal Request Error:", e);
      setWithdrawError(e?.message || "Failed to submit withdrawal request. Please try again.");
      return false;
    } finally {
      setIsSubmittingWithdraw(false);
    }
  };

  const handleAdminProcessWithdrawal = async (req: WithdrawalRequest, action: 'completed' | 'rejected') => {
    if (!isAdmin || processingWithdrawalId) return;
    if (req.status !== 'pending') return;

    const confirmMsg =
      action === 'completed'
        ? `Confirm that you have transferred ₦${req.amount.toLocaleString()} to ${req.bankName || 'the user'} (${req.accountNumber || req.userEmail})?`
        : `Reject this withdrawal of ₦${req.amount.toLocaleString()} and refund ${(req.tokensAmount || Math.round(req.amount * 2)).toLocaleString()} Tokens back to ${req.userEmail}?`;
    if (!confirm(confirmMsg)) return;

    setProcessingWithdrawalId(req.id);
    try {
      const refundTokens = Number(req.tokensAmount) > 0 ? Number(req.tokensAmount) : Math.round(Number(req.amount || 0) * 2);
      await runTransaction(db, async (tx) => {
        const reqRef = doc(db, 'withdrawals', req.id);
        const reqSnap = await tx.get(reqRef);
        if (!reqSnap.exists() || reqSnap.data().status !== 'pending') {
          throw new Error("This withdrawal request has already been processed.");
        }

        if (action === 'rejected') {
          const walletRef = doc(db, 'users', req.userId, 'settings', 'wallet');
          const walletSnap = await tx.get(walletRef);
          const currentBalance = walletSnap.exists() ? (walletSnap.data().balance || 0) : 0;
          tx.set(walletRef, {
            balance: currentBalance + refundTokens,
            currency: 'TOKENS',
            lastUpdated: serverTimestamp()
          }, { merge: true });

          const transRef = doc(collection(db, 'users', req.userId, 'wallet_transactions'));
          tx.set(transRef, {
            amount: refundTokens,
            type: 'credit',
            reason: `Refund: Withdrawal request of ₦${req.amount.toLocaleString()} was rejected`,
            status: 'completed',
            createdAt: serverTimestamp()
          });
        }

        tx.update(reqRef, {
          status: action,
          processedAt: serverTimestamp()
        });
      });

      await sendNotification(
        req.userId,
        action === 'completed' ? 'Withdrawal Paid!' : 'Withdrawal Rejected & Refunded',
        action === 'completed'
          ? `Your withdrawal of ₦${req.amount.toLocaleString()} has been marked as paid.`
          : `Your withdrawal of ₦${req.amount.toLocaleString()} was rejected and ${refundTokens.toLocaleString()} Tokens were refunded to your wallet.`,
        action === 'completed' ? 'system' : 'urgent'
      );
    } catch (e: any) {
      console.error("Admin Withdrawal Action Error:", e);
      alert(e?.message || "Failed to update withdrawal request.");
    } finally {
      setProcessingWithdrawalId(null);
    }
  };

  const handleCreatePromotion = async (promoData: Partial<Promotion>) => {
    if (!isAdmin) return;
    try {
      await addDoc(collection(db, 'promotions'), {
        ...promoData,
        active: true,
        createdAt: serverTimestamp(),
        createdBy: user?.uid
      });
      alert("Promotion published successfully!");
    } catch (e) {
      console.error(e);
    }
  };


  const handleCompletePromotion = async (promo: Promotion, pointsScored: number) => {
    if (!user || !profile) return;
    
    // Logic: If user scores high enough or just participated
    const success = promo.type === 'quiz' ? pointsScored >= 50 : true;

    try {
      let alreadyParticipated = false;
      await runTransaction(db, async (tx) => {
        const participationRef = doc(db, 'users', user.uid, 'participated_promotions', promo.id);
        const walletRef = doc(db, 'users', user.uid, 'settings', 'wallet');

        // 1. Execute ALL reads before ANY writes
        const participationSnap = await tx.get(participationRef);
        if (participationSnap.exists()) {
          alreadyParticipated = true;
          return;
        }
        const walletSnap = success ? await tx.get(walletRef) : null;

        // 2. Execute writes only after all reads finish
        tx.set(participationRef, {
          participatedAt: serverTimestamp(),
          score: pointsScored
        });

        if (success && walletSnap) {
          const currentBalance = walletSnap.exists() ? Number(walletSnap.data()?.balance || 0) : 0;

          tx.set(walletRef, {
            balance: currentBalance + promo.rewardAmount,
            lastUpdated: serverTimestamp()
          }, { merge: true });

          const transRef = doc(collection(db, 'users', user.uid, 'wallet_transactions'));
          tx.set(transRef, {
            amount: promo.rewardAmount,
            type: 'credit',
            reason: `Promotion: ${promo.title}`,
            status: 'completed',
            createdAt: serverTimestamp()
          });
        }
      });

      if (alreadyParticipated) {
        setIsParticipating(false);
        setActivePromotionQuiz(null);
        return;
      }

      if (success) {
        triggerCelebration();
        alert(`Congratulations! You earned ${promo.rewardAmount} NGN reward.`);
      } else {
        alert("Promotion ended. Unfortunately, you didn't meet the reward criteria, but good effort!");
      }
      
      setIsParticipating(false);
      setActivePromotionQuiz(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleApplyTeacher = async () => {
    if (!user || !profile) return;
    await addDoc(collection(db, 'teacher_applications'), {
      uid: user.uid,
      email: user.email,
      displayName: profile.displayName,
      status: 'pending',
      createdAt: Timestamp.now()
    });
    console.log(`Email request sent to mulikatolafenwa822@gmail.com for user ${user.email}`);
  };

  const handleUpgrade = async (plan: 'weekly' | 'monthly' | 'yearly') => {
    if (!user || !profile) return;
    setPricingError(null);
    setIsSubmittingLesson(true);
    try {
      const res = await fetch(apiUrl('/api/create-checkout-session'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: profile.email,
          plan: plan
        })
      });

      const data = await res.json();
      
      const safeUrl = getSafePaystackUrl(data.authorization_url);
      if (safeUrl) {
        window.location.href = safeUrl;
      } else {
        throw new Error(data.error || 'Failed to initiate payment');
      }
    } catch (err: any) {
      console.error("Upgrade initiation failed:", err);
      const msg = err?.message || 'Unable to start checkout right now. Please try again.';
      setPricingError(
        msg.toLowerCase().includes('not configured')
          ? 'Payment system is not configured yet. Please contact support or try again shortly.'
          : msg
      );
    } finally {
      setIsSubmittingLesson(false);
    }
  };

  const handleBuyTokensFromModal = async (tokensAmount: number) => {
    if (!user || !profile) return;
    setPricingError(null);
    const cleanTokens = Math.floor(Number(tokensAmount));
    if (!Number.isFinite(cleanTokens) || cleanTokens < 100) {
      setPricingError('Minimum token purchase is 100 Tokens (₦50 NGN).');
      return;
    }
    setIsBuyingTokensModal(true);
    try {
      const res = await fetch(apiUrl('/api/buy-tokens'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: profile.email,
          tokens: cleanTokens,
          userId: profile.uid
        })
      });
      const data = await res.json();
      const safeUrl = getSafePaystackUrl(data.authorization_url);
      if (safeUrl) {
        window.location.href = safeUrl;
      } else {
        throw new Error(data.error || 'Failed to initiate token checkout');
      }
    } catch (err: any) {
      console.error('Token checkout failed:', err);
      setPricingError(err?.message || 'Unable to start token checkout right now.');
    } finally {
      setIsBuyingTokensModal(false);
    }
  };

  const handleAICourseGeneration = async (category: string) => {
    if (!user) return;
    setIsGeneratingCourse(true);
    try {
      const genCourse = await generateCourseFromAI(category);
      
      // Improved robust duplicate checking, preventing duplicate creation
      const existing = courses.find(c => {
        const t1 = c.title.toLowerCase().trim();
        const t2 = genCourse.title.toLowerCase().trim();
        return (
          t1.includes(t2) || 
          t2.includes(t1) || 
          (c.category === genCourse.category && (t1.slice(0, 15) === t2.slice(0, 15)))
        );
      });
      
      if (existing) {
        alert(`Academic consistency managed: A course relative to "${genCourse.title}" is already in your curriculum. Redirecting you now.`);
        setActiveCourseId(existing.id);
        setActiveView('course');
        setIsGeneratingCourse(false);
        return;
      }

      if (!genCourse.lessons || genCourse.lessons.length === 0) {
        throw new Error("Skolafy AI failed to compile lessons. Please verify connection and retry.");
      }

      const courseRef = await addDoc(collection(db, 'courses'), {
        title: genCourse.title,
        description: genCourse.description,
        category: genCourse.category,
        teacherUid: isAdmin ? 'ai_teacher' : user.uid,
        teacherName: 'Skolafy Bot',
        price: 0,
        createdAt: serverTimestamp(),
        targetAudience: profile?.studentCategory || 'pre_higher',
        lessonsSeeded: true
      });
      
      try {
        await Promise.all(genCourse.lessons.map((l, idx) => 
          addDoc(collection(db, 'courses', courseRef.id, 'lessons'), {
            courseId: courseRef.id,
            title: l.title,
            content: l.content,
            type: 'video',
            order: idx,
            createdAt: serverTimestamp()
          })
        ));
      } catch (lessonError) {
        // Atomic cleanup: Remove course if lessons fail
        await deleteDoc(doc(db, 'courses', courseRef.id));
        throw lessonError;
      }
      
      await sendNotification(user.uid, 'New Course Generated', `AI has successfully constructed "${genCourse.title}" for your learning path!`, 'system');
      setActiveCourseId(courseRef.id);
      setActiveView('course');
    } catch (e: any) {
      console.error("Course Generation Error:", e);
      triggerAIError(e);
    } finally {
      setIsGeneratingCourse(false);
    }
  };

  const handleCustomGuidedBotCourseGeneration = async () => {
    if (!user) return;
    if (!guidedBotForm.topic.trim()) {
      alert("Please provide a primary course topic.");
      return;
    }
    setIsGeneratingCustomBotCourse(true);
    try {
      const genCourse = await generateCustomCourseFromAI({
        category: guidedBotForm.category,
        topic: guidedBotForm.topic,
        subtopics: guidedBotForm.subtopics,
        referenceLinks: guidedBotForm.referenceLinks,
        customDirectives: guidedBotForm.customDirectives
      });

      if (!genCourse.lessons || genCourse.lessons.length === 0) {
        throw new Error("Skolafy Bot failed to compile deep study lessons for this custom topic.");
      }

      const courseRef = await addDoc(collection(db, 'courses'), {
        title: genCourse.title,
        description: genCourse.description,
        category: guidedBotForm.category,
        teacherUid: isAdmin ? 'ai_teacher' : user.uid,
        teacherName: 'Skolafy Bot',
        price: 0,
        createdAt: serverTimestamp(),
        targetAudience: guidedBotForm.targetAudience,
        lessonsSeeded: true
      });

      try {
        await Promise.all(genCourse.lessons.map((l, idx) => 
          addDoc(collection(db, 'courses', courseRef.id, 'lessons'), {
            courseId: courseRef.id,
            title: l.title,
            content: l.content,
            type: 'video',
            order: idx,
            createdAt: serverTimestamp()
          })
        ));
      } catch (lessonError) {
        // Atomic cleanup: Remove course if lessons fail
        await deleteDoc(doc(db, 'courses', courseRef.id));
        throw lessonError;
      }

      await sendNotification(user.uid, 'Skolafy Bot Custom Course Complete', `Skolafy Bot successfully created premium syllabus lessons for "${genCourse.title}"!`, 'system');
      alert(`Success! Generated premium curriculum: "${genCourse.title}" with 6 lessons!`);
      setShowGuidedBotGenerator(false);
      // Reset form
      setGuidedBotForm({
        category: 'science',
        topic: '',
        subtopics: '',
        referenceLinks: '',
        customDirectives: '',
        targetAudience: 'higher_institution'
      });
    } catch (e: any) {
      console.error("Custom Bot Course Generation Error:", e);
      alert(`Guided Course Generation Error: ${e.message || e}`);
    } finally {
      setIsGeneratingCustomBotCourse(false);
    }
  };

  const handlePopulateLessonsForCourse = async (courseId: string, courseTitle: string, category: string) => {
    if (!user) return;
    setIsPopulatingLessons(true);
    try {
      const generatedLessons = await generateLessonsForExistingCourse(courseTitle, category, 6);
      
      await Promise.all(generatedLessons.map((l, idx) => 
        addDoc(collection(db, 'courses', courseId, 'lessons'), {
          courseId: courseId,
          title: l.title,
          content: l.content,
          type: 'video',
          order: idx,
          createdAt: serverTimestamp()
        })
      ));
      
      await sendNotification(user.uid, 'Course Roadmap Populated', `Skolafy AI successfully populated "${courseTitle}" with 6 premium high-level lessons!`, 'system');
    } catch (e: any) {
      console.error("Lessons Population Error:", e);
      triggerAIError(e);
    } finally {
      setIsPopulatingLessons(false);
    }
  };

  const handleStartExamPrep = async (examType: string) => {
    if (isGeneratingExam) return;
    setIsGeneratingExam(true);
    setActiveExamType(examType);
    try {
      const currentLevel = profile?.studentCategory || 'undergraduate';
      const levelSubjects =
        currentLevel === 'o_level' || currentLevel === 'a_level'
          ? ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics', 'Economics', 'Government', 'General Paper']
          : currentLevel === 'undergraduate'
          ? ['General Medicine', 'Surgery', 'Medical Biochemistry', 'Anatomy', 'Physiology', 'Pharmacology', 'Law & Jurisprudence', 'Financial Accounting', 'Engineering Thermodynamics', 'Fluid Mechanics']
          : ['Computer Science', 'Nursing Science', 'Financial Accounting', 'Auditing', 'Taxation', 'General Business'];

      const selectedSub = examSubject || 'Mixed Subjects';
      const qs = await generateExamPrep(examType, selectedSub, levelSubjects);
      if (!Array.isArray(qs) || qs.length === 0) {
        throw new Error("No exam questions were generated. Please try again.");
      }
      setExamPrepQuestions(qs);
      setExamPrepIndex(0);
      setExamPrepScore(0);
      setIsExamActive(true);
      setExamFeedback(null);
    } catch (e: any) {
      console.error(e);
      triggerAIError(e);
    } finally {
      setIsGeneratingExam(false);
    }
  };

  const handleExamAnswer = (idx: number) => {
    const currentQ = examPrepQuestions[examPrepIndex];
    if (idx === currentQ.correctAnswerIndex) {
      setExamPrepScore(prev => prev + 1);
    }
    setExamFeedback(currentQ.explanation);
  };

  const handleFinishExamPrep = async () => {
    const totalCount = examPrepQuestions.length;
    const scoreVal = totalCount > 0 ? Math.round((examPrepScore / totalCount) * 100) : 0;
    const newEntry = { date: new Date().toLocaleDateString(), score: scoreVal };
    setExamHistory(prev => [...prev.slice(-9), newEntry]);

    if (user && totalCount > 0) {
      try {
        await addDoc(collection(db, 'exam_attempts'), {
          userId: user.uid,
          examType: activeExamType || 'Practice',
          subject: examSubject || 'Mixed Subjects',
          score: examPrepScore,
          total: totalCount,
          percentage: scoreVal,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'exam_attempts');
      }
    }

    setIsExamActive(false);
    setExamPrepQuestions([]);
  };

  const handleApproveTeacher = async (app: TeacherApplication) => {
    await updateDoc(doc(db, 'teacher_applications', app.id), { status: 'approved' });
    await updateDoc(doc(db, 'users', app.uid), { role: 'teacher' });
    await sendNotification(app.uid, 'Application Approved', 'Congratulations! Your application to become a teacher has been approved.', 'system');
  };

  const handleBlockTeacher = async (app: TeacherApplication) => {
    await updateDoc(doc(db, 'teacher_applications', app.id), { status: 'rejected' });
    await updateDoc(doc(db, 'users', app.uid), { role: 'student' });
    await sendNotification(app.uid, 'Account Status Suspended', 'Your teacher access has been suspended by the administrator.', 'urgent');
  };

  const handleBlockCourse = async (courseId: string, blockStatus: boolean) => {
    await updateDoc(doc(db, 'courses', courseId), { blocked: blockStatus });
    const course = courses.find(c => c.id === courseId);
    if (course?.teacherUid) {
      await sendNotification(
        course.teacherUid, 
        blockStatus ? 'Course Blocked' : 'Course Restored', 
        `Your course "${course.title}" has been ${blockStatus ? 'blocked' : 'restored'} by the administrator.`, 
        'urgent'
      );
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    try {
      await deleteDoc(doc(db, 'courses', courseId));
      setCourseToDelete(null);
    } catch (err: any) {
      console.error("Delete Error:", err);
      alert("Could not delete course: " + err.message);
    }
  };

  const handleBulkDeleteEmptyBotCourses = async () => {
    if (isPurging) return;
    setIsPurging(true);
    try {
      // Find all courses where teacherName === 'Skolafy Bot' and lessonsSeeded is not set or falsy.
      const targets = courses.filter(c => c.teacherName === 'Skolafy Bot' && !c.lessonsSeeded);
      
      if (targets.length === 0) {
        alert("Perfect! No unseeded or empty duplicate Skolafy Bot courses exist of the 270+ empty pool.");
        return;
      }

      let count = 0;
      // Use parallelized chunks to delete documents rapidly
      await Promise.all(targets.map(async (c) => {
        await deleteDoc(doc(db, 'courses', c.id));
        count++;
      }));

      alert(`Success! Purged ${count} empty Skolafy Bot courses instantly from Firestore.`);
    } catch (err: any) {
      console.error("Bulk delete error:", err);
      alert("Failed during bulk deletion sequence: " + err.message);
    } finally {
      setIsPurging(false);
    }
  };

  const isOrphanCourse = (course: Course) => {
    if (!allUsers.length) return false;
    if (course.teacherUid === 'ai_teacher') return false;
    return !allUsers.some(u => u.uid === course.teacherUid && (u.role === 'teacher' || u.email === 'mulikatolafenwa822@gmail.com'));
  };

  const handleBulkDeleteOrphanCourses = async () => {
    if (!isAdmin || isPurging) return;
    const targets = courses.filter(isOrphanCourse);
    if (targets.length === 0) {
      alert("All courses belong to registered, approved teachers or Skolafy Bot.");
      return;
    }
    setIsPurging(true);
    try {
      await Promise.all(targets.map(c => deleteDoc(doc(db, 'courses', c.id))));
      alert(`Removed ${targets.length} unregistered/orphaned course(s) from Firestore.`);
    } catch (err: any) {
      console.error("Orphan course cleanup error:", err);
      alert("Failed to remove unregistered courses: " + (err?.message || 'Please try again.'));
    } finally {
      setIsPurging(false);
    }
  };

  const clearStagedCourseThumb = () => {
    if (courseThumbPreview?.startsWith('blob:')) URL.revokeObjectURL(courseThumbPreview);
    setCourseThumbFile(null);
    setCourseThumbPreview(null);
  };

  const clearStagedLessonThumb = () => {
    if (lessonThumbPreview?.startsWith('blob:')) URL.revokeObjectURL(lessonThumbPreview);
    setLessonThumbFile(null);
    setLessonThumbPreview(null);
  };

  const closeEditThumbModal = () => {
    if (editThumbPreview?.startsWith('blob:')) URL.revokeObjectURL(editThumbPreview);
    setEditThumbFile(null);
    setEditThumbPreview(null);
    setEditingThumbTarget(null);
  };

  const handleSaveExistingThumbnail = async () => {
    if (!editingThumbTarget || !editThumbFile || isUpdatingThumb) return;
    setIsUpdatingThumb(true);
    try {
      const folder = editingThumbTarget.type === 'course'
        ? `courses/${editingThumbTarget.id}`
        : `lessons/${editingThumbTarget.courseId}`;
      const thumbnailUrl = await uploadThumbnailToStorage(editThumbFile, folder);
      if (editingThumbTarget.type === 'course') {
        await updateDoc(doc(db, 'courses', editingThumbTarget.id), { thumbnailUrl });
      } else {
        await updateDoc(doc(db, 'courses', editingThumbTarget.courseId, 'lessons', editingThumbTarget.id), { thumbnailUrl });
      }
      closeEditThumbModal();
    } catch (err: any) {
      console.error('Failed to upload thumbnail:', err);
      alert('Failed to upload thumbnail. Please ensure Firebase Storage is enabled and try again.');
    } finally {
      setIsUpdatingThumb(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || isSubmittingCourse) return;
    setIsSubmittingCourse(true);
    try {
      const formData = new FormData(e.currentTarget);
      const title = formData.get('title') as string;
      const description = formData.get('description') as string;
      const category = formData.get('category') as string;
      const targetAudience = formData.get('targetAudience') as Course['targetAudience'];
      
      const isPremium = formData.get('isPremium') === 'true';
      const priceTokens = Number(formData.get('priceTokens') || 0);
      const priceNgn = priceTokens / 2; // Conversion: 2 tokens = ₦1

      let thumbnailUrl = '';
      if (courseThumbFile) {
        thumbnailUrl = await uploadThumbnailToStorage(courseThumbFile, `courses/${user.uid}`);
      }

      const newCourseRef = await addDoc(collection(db, 'courses'), {
        title,
        description,
        category,
        targetAudience,
        teacherUid: user.uid,
        teacherName: profile?.displayName || 'Unknown Teacher',
        ...(thumbnailUrl ? { thumbnailUrl } : {}),
        isLiveNow: false,
        isPremium,
        priceTokens,
        priceNgn,
        enrollmentCount: 0,
        subscribersCount: 0,
        reactionsCount: 0,
        ratingsAvg: 0,
        createdAt: Timestamp.now()
      });
      await notifyCourseFollowers(
        newCourseRef.id,
        'New Course Published',
        `${profile?.displayName || 'A teacher you follow'} launched a new course: "${title}".`,
        'course_update'
      );
      clearStagedCourseThumb();
      setIsCoursePremium(false);
      setShowAddCourse(false);
    } catch (err: any) {
      console.error('Failed to create course:', err);
      alert('Failed to launch course: ' + (err?.message || 'Please check your connection and try again.'));
    } finally {
      setIsSubmittingCourse(false);
    }
  };

  const handleAddLesson = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeCourseId || isSubmittingLesson) return;
    setIsSubmittingLesson(true);
    try {
      const formData = new FormData(e.currentTarget);
      const title = formData.get('title') as string;
      const type = formData.get('type') as 'video' | 'document' | 'live';
      const contentFile = formData.get('contentFile') as File;
      const contentUrlFromInput = formData.get('contentUrl') as string;
      const content = formData.get('content') as string;
      
      let contentUrl = contentUrlFromInput || "";
      if (contentFile && contentFile.size > 0) {
        const storageRef = ref(storage, `content/${activeCourseId}/${Date.now()}_${contentFile.name}`);
        await uploadBytes(storageRef, contentFile);
        contentUrl = await getDownloadURL(storageRef);
      }

      let thumbnailUrl = '';
      if (lessonThumbFile) {
        thumbnailUrl = await uploadThumbnailToStorage(lessonThumbFile, `lessons/${activeCourseId}`);
      }

      await addDoc(collection(db, 'courses', activeCourseId, 'lessons'), {
        title,
        content: content || "",
        contentUrl,
        ...(thumbnailUrl ? { thumbnailUrl } : {}),
        type,
        courseId: activeCourseId,
        order: lessons.length + 1,
        createdAt: Timestamp.now()
      });

      // Notify followers of the course's teacher
      await notifyCourseFollowers(
        activeCourseId,
        'New Lesson Posted',
        `${profile?.displayName || 'Your teacher'} added a new lesson "${title}" to "${courses.find(c => c.id === activeCourseId)?.title || 'your course'}".`,
        'course_update'
      );

      clearStagedLessonThumb();
      setShowAddLesson(false);
    } catch (err) {
      console.error(err);
      alert("Failed to add lesson. Please check your connection and try again.");
    } finally {
      setIsSubmittingLesson(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeCourseId || !user) return;
    const formData = new FormData(e.currentTarget);
    const text = formData.get('text') as string;

    await addDoc(collection(db, 'questions'), {
      text,
      authorUid: user.uid,
      authorName: user.displayName,
      courseId: activeCourseId,
      createdAt: Timestamp.now()
    });

    // Notify teacher
    const course = courses.find(c => c.id === activeCourseId);
    if (course) {
        await sendNotification(course.teacherUid, 'New Question', `${user.displayName || 'A student'} asked a question in your course "${course.title}".`, 'message', activeCourseId);
    }

    e.currentTarget.reset();
  };

  const handleAnswerQuestion = async (qId: string, answer: string) => {
    const qDoc = questions.find(q => q.id === qId);
    await updateDoc(doc(db, 'questions', qId), {
      answer,
      teacherUid: user?.uid,
      answeredAt: Timestamp.now()
    });
    if (qDoc) {
      await sendNotification(qDoc.authorUid, 'Question Answered', `A teacher has answered your question: "${qDoc.text.substring(0, 30)}..."`, 'teacher_response', qDoc.courseId);
    }
  };

  const handleGenerateAIPath = async () => {
    if (!activeCourseId || !user || !profile || isGeneratingPath) return;
    
    if (!(await checkAndIncrementAIUsage())) return;

    const course = courses.find(c => c.id === activeCourseId);
    if (!course) return;

    setIsGeneratingPath(true);
    try {
      const studentQuestions = questions
        .filter(q => q.authorUid === user.uid && q.courseId === activeCourseId)
        .map(q => q.text);

      const completedIds = lessonProgress
        .filter(p => p.courseId === activeCourseId && p.completed)
        .map(p => p.lessonId);
      
      const courseLessons = lessons.filter(l => l.courseId === activeCourseId);
      const lessonsCompleted = courseLessons
        .filter(l => completedIds.includes(l.id))
        .map(l => l.title);

      const recommendations = await generateLearningPath(
        profile.displayName, 
        course.title, 
        studentQuestions, 
        lessonsCompleted,
        profile.isPremium
      );
      const pathId = `${user.uid}_${activeCourseId}`;
      await setDoc(doc(db, 'learning_paths', pathId), {
        studentUid: user.uid,
        courseId: activeCourseId,
        recommendations,
        lastUpdated: Timestamp.now()
      });
      sendNotification(user.uid, 'Path Generated', 'Your personalized learning path is ready!', 'path_ready', activeCourseId);
    } catch (e: any) {
      console.error("Failed to generate learning path:", e);
      alert(e.message || "AI is currently unavailable. Please try again later.");
    } finally {
      setIsGeneratingPath(false);
    }
  };

  if (loading) return <LoadingScreen />;

  const followedTeacherProfiles = allTeachers.filter(t => followedTeachers.includes(t.uid));

  if (!user) return (
    <>
      <LandingPage 
        onSignIn={handleSignIn} 
        onEmailSignUp={handleEmailSignUp}
        onEmailSignIn={handleEmailSignIn}
        onResetPassword={handlePasswordReset}
        authError={authError}
        authNotice={authNotice}
        onClearAuthFeedback={() => { setAuthError(null); setAuthNotice(null); }}
        isSigningIn={isSigningIn} 
        handleInstall={handleInstall}
        isStandalone={isStandalone}
        installInfo={installInfo}
      />
      <InstallGuideModal 
        isOpen={showInstallGuide} 
        onClose={() => setShowInstallGuide(false)} 
        handleInstall={handleInstall}
        deferredPrompt={deferredPrompt}
      />
    </>
  );
  if (!profile) return <LoadingScreen />;

  const handleSetLevel = async (level: any, preferredCategories: string[] = []) => {
    try {
      const updates: Record<string, any> = {
        studentCategory: level,
        points: 0,
        level: 1,
        badges: []
      };
      if (preferredCategories.length > 0) {
        updates.preferredCategories = preferredCategories.slice(0, 20);
      }
      await updateDoc(doc(db, 'users', user.uid), updates);
      checkAndAwardBadge('welcome');
    } catch (e) {
      console.error(e);
    }
  };

  const isAnyModalOpen = !!(showProfile || showLeaderboard || activeChallengePopup || selectedTeacherProfile || selectedResultFeedback || showCreatePromotionModal || showPricingModal || showWithdrawModal || !!activePromotionQuiz);

  return (
    <ErrorBoundary>
      {!profile.studentCategory && profile.role === 'student' && (
        <LevelSelectionModal
          initialCategories={profile.preferredCategories || []}
          onSelect={handleSetLevel}
        />
      )}
      
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans flex text-slate-900 dark:text-slate-100 pb-20 md:pb-0 transition-colors duration-300">
      {/* Sidebar - Desktop Only for full view */}
      <aside className="hidden md:flex w-16 md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col transition-all overflow-hidden shrink-0 transition-colors duration-300">
        <div className="p-6 flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-xl text-xl leading-none">
             💡
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-lg hidden md:block italic leading-none text-slate-900 dark:text-slate-100">Skolafy</span>
            <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest hidden md:block leading-none">Academy 🎓</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          <button 
            onClick={() => { setActiveView('dashboard'); setActiveCourseId(null); }}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeView === 'dashboard' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
          >
            <LayoutDashboard className="w-5 h-5 shrink-0" />
            <span className="font-medium hidden md:block">Dashboard</span>
          </button>

          {!profile.isPremium ? (
            <button 
              onClick={() => setShowPricingModal(true)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 group shrink-0"
            >
              <div className="bg-amber-100 dark:bg-amber-900/40 p-1 rounded-lg group-hover:bg-amber-200 dark:group-hover:bg-amber-900/60 transition-colors">
                <Sparkles className="w-4 h-4 shrink-0" />
              </div>
              <span className="font-bold hidden md:block">Go Premium</span>
            </button>
          ) : (
            <div className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30 cursor-default shrink-0">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <div className="hidden md:block">
                <p className="text-[10px] font-black uppercase tracking-widest leading-none mb-1">Status</p>
                <p className="font-bold text-xs">Premium Active</p>
              </div>
            </div>
          )}

          {isAdmin && (
            <button 
              onClick={() => { setActiveView('admin'); setActiveCourseId(null); }}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeView === 'admin' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <Settings className="w-5 h-5 shrink-0" />
              <span className="font-medium hidden md:block">Admin Panel</span>
            </button>
          )}

          <button 
            onClick={() => { setShowLeaderboard(true); }}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 group"
          >
            <div className="p-1 rounded-lg group-hover:bg-yellow-50 dark:group-hover:bg-yellow-950/40 transition-colors">
              <Trophy className="w-5 h-5 shrink-0 text-slate-500 dark:text-slate-400 group-hover:text-yellow-600 dark:group-hover:text-yellow-400" />
            </div>
            <span className="font-medium hidden md:block">Leaderboard</span>
          </button>

          <button 
            onClick={() => { setActiveView('groups'); setActiveCourseId(null); }}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeView === 'groups' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
          >
            <Users className="w-5 h-5 shrink-0" />
            <span className="font-medium hidden md:block">Study Groups</span>
          </button>



          {profile.role === 'teacher' && !isAdmin && (
            <button 
              onClick={() => { setActiveView('teacher'); setActiveCourseId(null); }}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeView === 'teacher' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <BookOpen className="w-5 h-5 shrink-0" />
              <span className="font-medium hidden md:block">Teacher Dashboard</span>
            </button>
          )}

          {profile.role === 'student' && !myTeacherApp && (
            <button 
              onClick={handleApplyTeacher}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <GraduationCap className="w-5 h-5 shrink-0" />
              <span className="font-bold hidden md:block">Become a Teacher</span>
            </button>
          )}

          {myTeacherApp && myTeacherApp.status === 'pending' && (
            <div className="w-full flex items-center gap-3 px-3 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 cursor-default">
              <History className="w-5 h-5 shrink-0" />
              <span className="text-xs font-bold hidden md:block">Teacher App Pending</span>
            </div>
          )}
          
           <div className="pt-4 pb-2 px-3 text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider hidden md:block">My Courses</div>
          <div className="space-y-1">
            {courses.filter(c => {
              if (c.blocked && !isAdmin && c.teacherUid !== user?.uid) return false;
              return profile.role === 'teacher' ? c.teacherUid === user.uid : true;
            }).length === 0 ? (
              <div className="px-3 py-4 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">No Active Courses</p>
                <button onClick={() => setActiveView('discover')} className="text-[9px] text-indigo-600 dark:text-indigo-400 font-black uppercase tracking-tighter mt-1 hover:underline">Enroll Now →</button>
              </div>
            ) : (
              courses.filter(c => {
                if (c.blocked && !isAdmin && c.teacherUid !== user?.uid) return false;
                return profile.role === 'teacher' ? c.teacherUid === user.uid : true;
              }).map((course, idx) => (
                <button 
                  key={`nav-course-${course.id}-${idx}`}
                  onClick={() => { setActiveCourseId(course.id); setActiveView('course'); }}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeCourseId === course.id ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                >
                  <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${activeCourseId === course.id ? 'rotate-90' : ''}`} />
                  <span className="truncate text-sm font-medium hidden md:flex md:items-center md:gap-1.5 flex-1">
                    <span className="truncate">{course.title}</span>
                    {isCourseActivelyLive(course, liveClock) && <LiveBadge size="sm" />}
                    {course.blocked && <span className="text-red-500 font-bold text-[9px] uppercase ml-1 shrink-0">(Blocked)</span>}
                  </span>
                </button>
              ))
            )}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 mt-auto">
          {deferredPrompt && (
            <button 
              onClick={async () => {
                if (deferredPrompt) {
                  deferredPrompt.prompt();
                  const { outcome } = await deferredPrompt.userChoice;
                  if (outcome === 'accepted') {
                    setDeferredPrompt(null);
                  }
                }
              }}
              className="w-full mb-2 flex items-center gap-3 px-3 py-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-md group"
            >
              <Download className="w-5 h-5 shrink-0 group-hover:scale-110 transition-transform" />
              <div className="text-left hidden md:block">
                <p className="text-[10px] font-black uppercase tracking-widest leading-none mb-1 opacity-70">Skolafy App</p>
                <p className="font-bold text-xs">Install for Offline</p>
              </div>
            </button>
          )}

          <div className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-slate-500 dark:text-slate-400 cursor-pointer" onClick={handleSignOut}>
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="font-medium text-sm hidden md:block">Logout</span>
          </div>

          <div className="mt-4 px-3 py-3 border-t border-slate-50 dark:border-slate-800 space-y-3">
            <button 
              onClick={toggleDataSaver}
              className={`w-full flex items-center justify-between p-2 rounded-xl border transition-all ${isDataSaver ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-100 dark:bg-slate-800/50 dark:border-slate-800 text-slate-500 dark:text-slate-400'}`}
            >
              <div className="flex items-center gap-2">
                <Zap className={`w-3.5 h-3.5 ${isDataSaver ? 'fill-emerald-600' : ''}`} />
                <span className="text-[10px] font-black uppercase tracking-tighter hidden md:block">Data Saver</span>
              </div>
              <div className={`w-6 h-3 rounded-full relative transition-colors ${isDataSaver ? 'bg-emerald-600' : 'bg-slate-700'}`}>
                <div className={`absolute top-0.5 w-2 h-2 bg-white rounded-full transition-all ${isDataSaver ? 'right-0.5' : 'left-0.5'}`} />
              </div>
            </button>
            <p className="text-[8px] text-slate-400 dark:text-slate-500 mt-1 leading-tight hidden md:block">Optimizes for low-speed Nigerian networks by reducing animations and image quality.</p>

            <button 
              onClick={toggleDarkMode}
              className={`w-full flex items-center justify-between p-2 rounded-xl border transition-all ${isDarkMode ? 'bg-indigo-950/40 border-indigo-900 text-indigo-400' : 'bg-slate-50 border-slate-100 dark:bg-slate-800/50 dark:border-slate-800 text-slate-500 dark:text-slate-400'}`}
            >
              <div className="flex items-center gap-2">
                {isDarkMode ? (
                  <Moon className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400 shrink-0" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span className="text-[10px] font-black uppercase tracking-tighter hidden md:block">Dark Mode</span>
              </div>
              <div className={`w-6 h-3 rounded-full relative transition-colors ${isDarkMode ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
                <div className={`absolute top-0.5 w-2 h-2 bg-white rounded-full transition-all ${isDarkMode ? 'right-0.5' : 'left-0.5'}`} />
              </div>
            </button>
          </div>

          <div 
            className="flex items-center gap-3 p-3 mt-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl cursor-pointer transition-all"
            onClick={() => setShowProfile(true)}
          >
            <img src={profile.photoURL} alt="User" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 shadow-sm shrink-0" loading="lazy" />
            <div className="overflow-hidden hidden md:block">
              <div className="flex items-center gap-1">
                <p className="text-sm font-bold truncate text-slate-900 dark:text-slate-100">{profile.displayName}</p>
                {profile.isPremium && <Sparkles className="w-3 h-3 text-amber-500 fill-amber-500" />}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 capitalize">{profile.role}</p>
            </div>
          </div>
          <div className="mt-2 px-3 pt-2 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between opacity-30 dark:text-slate-400">
            <span className="text-[8px] font-mono uppercase tracking-tighter">Skolafy Engine</span>
            <span className="text-[8px] font-mono">FIXED_V3</span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation - Hidden on Desktop */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex justify-between items-center z-[50] safe-bottom transition-colors duration-300">
        <button 
          onClick={() => { setActiveView('dashboard'); setActiveCourseId(null); }}
          className={`flex flex-col items-center gap-1 transition-all ${activeView === 'dashboard' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Home</span>
        </button>



        <button 
          onClick={() => { setActiveView('groups'); setActiveCourseId(null); }}
          className={`flex flex-col items-center gap-1 transition-all ${activeView === 'groups' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Groups</span>
        </button>

        <button 
           onClick={() => { setShowLeaderboard(true); }}
           className="flex flex-col items-center gap-1 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-all"
        >
          <Trophy className="w-5 h-5" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Stats</span>
        </button>

        {isAdmin ? (
          <button 
            onClick={() => { setActiveView('admin'); setActiveCourseId(null); }}
            className={`flex flex-col items-center gap-1 transition-all ${activeView === 'admin' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Admin</span>
          </button>
        ) : profile.role === 'teacher' ? (
          <button 
            onClick={() => { setActiveView('teacher'); setActiveCourseId(null); }}
            className={`flex flex-col items-center gap-1 transition-all ${activeView === 'teacher' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Teach</span>
          </button>
        ) : (
          <button 
            onClick={() => { setActiveView('dashboard'); setSearchQuery(''); setSelectedCategory('All'); }}
            className="flex flex-col items-center gap-1 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-all"
          >
            <Search className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Explore</span>
          </button>
        )}

        <button 
          onClick={() => setShowNotificationPanel(!showNotificationPanel)}
          className={`relative flex flex-col items-center gap-1 transition-all ${showNotificationPanel ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
        >
          <Bell className="w-5 h-5" />
          {notifications.filter(n => !n.read).length > 0 && (
            <span className="absolute top-0 right-1 w-2 h-2 bg-rose-500 rounded-full animate-pulse border border-white dark:border-slate-900" />
          )}
          <span className="text-[10px] font-bold uppercase tracking-tighter">Alerts</span>
        </button>

        <button 
          onClick={() => setShowProfile(true)}
          className="flex flex-col items-center gap-1 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-all"
        >
          <img src={profile.photoURL} alt="Profile" className="w-5 h-5 rounded-full border border-slate-200 dark:border-slate-700" loading="lazy" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Profile</span>
        </button>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-950 relative transition-colors duration-300">
        <AnimatePresence>
          {isOffline && (
            <motion.div 
              key="offline-status-banner"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-amber-600 text-white text-center py-2 px-4 text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 z-[60] overflow-hidden sticky top-0"
            >
              <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
              Working Offline — Skolafy is using local storage to keep you learning!
            </motion.div>
          )}
        </AnimatePresence>
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 md:px-8 py-3 md:py-4 flex justify-between items-center gap-2 transition-colors duration-300">
          <h2 className="text-base sm:text-lg md:text-xl font-bold text-slate-800 dark:text-slate-100 truncate min-w-0">
            {activeView === 'dashboard' ? 'Overview' : courses.find(c => c.id === activeCourseId)?.title || 'Course Details'}
          </h2>
          <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-4 shrink-0">
            {/* Go Premium Button - Restored for visibility */}
            {!profile.isPremium && (
               <button 
                 onClick={() => setShowPricingModal(true)}
                 className="flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-orange-500 text-white px-2.5 sm:px-4 md:px-5 py-2 rounded-xl sm:rounded-2xl text-[10px] font-black uppercase tracking-wider sm:tracking-widest hover:scale-105 transition-all shadow-lg active:scale-95 shadow-orange-100 dark:shadow-none whitespace-nowrap"
               >
                 <Sparkles className="w-3.5 h-3.5 fill-white shrink-0" />
                 <span className="hidden sm:inline">Explore </span>Premium
               </button>
            )}

            {/* AI Status Indicator - Optimized for Optimism */}
            <div 
              onClick={() => checkSystemHealth(false, true)}
              className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border cursor-pointer transition-all hover:scale-105 active:scale-95 group whitespace-nowrap ${
                systemStatus.ai 
                  ? 'bg-indigo-50 border-indigo-100 dark:bg-indigo-950/50 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300' 
                  : (systemStatus.aiError?.includes('Limit') ? 'bg-amber-50 border-amber-100 dark:bg-amber-950/50 dark:border-amber-800/70 text-amber-700 dark:text-amber-300' : 'bg-rose-50 border-rose-100 dark:bg-rose-950/50 dark:border-rose-800/70 animate-pulse text-rose-700 dark:text-rose-300')
              }`}
              title={systemStatus.ai ? "Magic AI Online" : `AI Note: ${systemStatus.aiError || "Connection checking"} - Click to refresh`}
            >
              <Sparkles className={`w-3 h-3 shrink-0 ${systemStatus.ai ? 'text-indigo-500 dark:text-indigo-400 fill-indigo-200 dark:fill-indigo-400/30' : (systemStatus.aiError?.includes('Limit') ? 'text-amber-500 dark:text-amber-400' : 'text-rose-500 dark:text-rose-400')} ${isCheckingHealth ? 'animate-spin' : ''}`} />
              <span className={`text-[10px] font-black uppercase tracking-tighter hidden sm:inline ${
                systemStatus.ai 
                  ? 'text-indigo-700 dark:text-indigo-300' 
                  : (systemStatus.aiError?.includes('Limit') ? 'text-amber-700 dark:text-amber-300' : 'text-rose-700 dark:text-rose-300')
              }`}>
                {systemStatus.ai ? 'Magic Active' : (systemStatus.aiError?.includes('Limit') ? 'Speed Limit' : 'Offline')}
              </span>
              
              {/* Tooltip for help */}
              {!systemStatus.ai && systemStatus.aiError && (
                <div className="absolute top-full mt-2 right-0 w-48 p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xl rounded-2xl text-[9px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity whitespace-normal">
                  <div className="flex items-center gap-2 mb-1 text-slate-800 dark:text-slate-100 font-bold uppercase tracking-widest text-[8px]">
                    <Bot className="w-3 h-3" /> Magic Support
                  </div>
                  {systemStatus.aiError}
                  <p className="mt-2 text-indigo-600 dark:text-indigo-400 font-bold">Pro Tip: Try a different course category or wait 15 seconds! ✨</p>
                </div>
              )}
            </div>

            {profile.role === 'teacher' && activeView === 'dashboard' && (
              <button 
                onClick={() => setShowAddCourse(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-100 dark:shadow-none transition-all whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" /> <span className="hidden sm:inline">Create </span>Course
              </button>
            )}
            {profile.role === 'teacher' && activeView === 'course' && (
              <button 
                onClick={() => setShowAddLesson(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-100 dark:shadow-none transition-all whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" /> <span className="hidden sm:inline">Add </span>Lesson
              </button>
            )}

            {/* Header Theme Toggle Button */}
            <button
              onClick={toggleDarkMode}
              className="p-2 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl border border-transparent hover:border-slate-100 dark:hover:border-slate-700 transition-all flex items-center justify-center shrink-0"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? (
                <Sun className="w-5 h-5 text-amber-400 hover:rotate-45 transition-all duration-300" />
              ) : (
                <Moon className="w-5 h-5 text-slate-600 dark:text-slate-300 hover:scale-110 transition-all duration-300" />
              )}
            </button>

            {/* Notification Bell */}
            <div className="relative shrink-0">
              <button 
                onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                className="relative p-2 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all flex items-center gap-2 group"
              >
                <div className="relative">
                  <Bell className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  {notifications.filter(n => !n.read).length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 border-2 border-white dark:border-slate-900 rounded-full flex items-center justify-center text-[8px] text-white font-bold animate-bounce shadow-sm">
                      {notifications.filter(n => !n.read).length}
                    </span>
                  )}
                </div>
                {notifications.filter(n => !n.read).length > 0 && (
                  <div className="hidden lg:flex flex-col items-start leading-none">
                    <span className="text-[10px] font-black text-rose-500 dark:text-rose-400 uppercase tracking-tighter">New Alerts</span>
                    <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 opacity-70">Real-time Sync</span>
                  </div>
                )}
              </button>
              
              <AnimatePresence>
                {showNotificationPanel && (
                  <motion.div key="notification-panel-outer-presence" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div key="notification-backdrop" className="fixed inset-0 z-40" onClick={() => setShowNotificationPanel(false)}></div>
                    <motion.div 
                      key="notification-panel-main"
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 z-50 max-h-[500px] flex flex-col"
                    >
                      <div className="p-4 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between">
                        <h3 className="font-bold text-slate-900 dark:text-slate-100">Notifications</h3>
                        <div className="flex gap-2">
                          <button 
                            onClick={async () => {
                              const unread = notifications.filter(n => !n.read);
                              await Promise.all(unread.map(n => updateDoc(doc(db, 'notifications', n.id), { read: true })));
                            }}
                            className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                          >
                            Mark all read
                          </button>
                        </div>
                      </div>
                      <div className="overflow-y-auto flex-1 py-1">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-sm">No notifications yet.</div>
                        ) : (
                          notifications.map((n, idx) => (
                            <div 
                              key={`notification-${n.id}-${idx}`} 
                              onClick={() => !n.read && updateDoc(doc(db, 'notifications', n.id), { read: true })}
                              className={`p-4 border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all cursor-pointer group ${!n.read ? 'bg-indigo-50/30 dark:bg-indigo-950/30' : ''}`}
                            >
                              <div className="flex justify-between items-start gap-2 mb-1">
                                <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-slate-100">{n.title}</span>
                                <button onClick={(e) => { e.stopPropagation(); deleteDoc(doc(db, 'notifications', n.id)); }} className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all leading-none"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mb-2 line-clamp-3">{n.message}</p>
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium whitespace-nowrap">
                                  {n.createdAt?.toDate ? n.createdAt.toDate().toLocaleString() : (n.createdAt instanceof Date ? n.createdAt.toLocaleString() : 'Just now')}
                                </span>
                                {!n.read && <span className="w-2 h-2 bg-indigo-600 dark:bg-indigo-400 rounded-full"></span>}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            {activeView === 'dashboard' ? (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {isOffline && (
                  <div className="bg-slate-900 border border-slate-800 text-white rounded-[32px] p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl relative overflow-hidden animate-pulse">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-transparent pointer-events-none"></div>
                    <div className="flex items-center gap-3 relative z-10">
                      <div className="w-10 h-10 bg-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400 shrink-0">
                        <WifiOff className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-xs tracking-wider uppercase font-mono text-indigo-300">Nigeria Cellular Offline Mode Enabled</h3>
                        <p className="text-[11px] text-slate-400 mt-1">Data connection is currently offline. Your local study vault has been loaded allowing full reading of recently opened lessons.</p>
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5 bg-indigo-950/60 border border-indigo-900 px-3.5 py-2 rounded-xl text-[10px] font-black uppercase text-indigo-400 font-mono tracking-widest relative z-10">
                      ● Disconnected
                    </div>
                  </div>
                )}

                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 mb-2 italic flex items-center gap-3 animate-fade-in">
                      Welcome, {profile?.displayName?.split(' ')[0]}
                      {profile?.isPremium && (
                        <span className="inline-flex items-center gap-1 bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest border border-amber-200 dark:border-amber-900">
                          <Sparkles className="w-3 h-3 text-amber-500" /> Premium
                        </span>
                      )}
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Ready to continue your learning journey today?</p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 items-center animate-fade-in-delayed">
                    {deferredPrompt && (
                      <button 
                        onClick={() => deferredPrompt.prompt()}
                        className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg animate-bounce border-2 border-indigo-500/50"
                      >
                        <Download className="w-5 h-5" /> Install App for Offline
                      </button>
                    )}
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3 transition-colors duration-300">
                      <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-100 dark:shadow-none">
                        <Zap className="w-5 h-5 text-yellow-300 fill-yellow-300" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1">Points</p>
                        <p className="text-xl font-black text-slate-900 dark:text-slate-100 leading-none tabular-nums">{profile.points?.toLocaleString() || 0}</p>
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3 transition-colors duration-300">
                      <div className="bg-indigo-100 dark:bg-indigo-950/50 p-2 rounded-xl text-indigo-600 dark:text-indigo-400">
                        <Trophy className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1">Expertise</p>
                        <p className="text-xl font-black text-slate-900 dark:text-slate-100 leading-none">Lvl {profile.level || 1}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Badges Section */}
                {profile.badges && profile.badges.length > 0 && (
                  <div className="bg-slate-900 rounded-[32px] p-6 text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                    <div className="flex items-center justify-between mb-6 relative z-10">
                      <h3 className="font-bold flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-400" /> Mastery Badges
                      </h3>
                      <button 
                        onClick={() => setShowLeaderboard(true)}
                        className="text-[10px] font-black text-indigo-400 uppercase tracking-widest hover:text-white transition-colors"
                      >
                        View Leaderboard
                      </button>
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar relative z-10">
                      {profile.badges.map((badge, idx) => (
                        <div 
                          key={`dashboard-main-badge-v2-${badge.id || 'unnamed'}-${idx}`}
                          className="flex flex-col items-center gap-2 min-w-[100px] group transition-all hover:scale-110"
                          title={badge.description}
                        >
                          <div className="w-16 h-16 bg-white/10 rounded-[20px] flex items-center justify-center text-3xl shadow-xl border border-white/5 group-hover:bg-white/20 transition-all">
                            {badge.icon}
                          </div>
                          <span className="text-[10px] font-bold text-white/60 text-center uppercase tracking-wider">{badge.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Offline Study Vault Section */}
                {(offlineLessons.length > 0 || offlinePosts.length > 0) && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[32px] p-6 shadow-sm space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-4 border-b border-slate-100/50 dark:border-slate-800/50">
                      <div>
                        <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" /> Offline Study Vault
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold">
                          Recently visited lessons and discussions stored inside your browser. Ready for offline study.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900 text-green-700 dark:text-green-400 text-[10px] font-black uppercase tracking-wider rounded-xl">
                          <Sparkles className="w-3 h-3 text-green-500" /> offline ready
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Recently Viewed Lessons */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 font-mono flex items-center gap-1.5">
                          📖 Study Vault ({offlineVault.length})
                        </h4>
                        {offlineLessons.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic">No lessons cached yet. Open some chapters to load them offline.</p>
                        ) : (
                          <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1 custom-scrollbar">
                            {offlineLessons.map((lesson, idx) => (
                              <div 
                                key={`offline-lesson-${lesson.id}-${lesson.viewedAt || idx}-${idx}`}
                                onClick={() => {
                                  setActiveCourseId(lesson.courseId);
                                  setActiveLessonId(lesson.id);
                                  setCourseTab('content');
                                  setActiveView('course');
                                }}
                                className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 border border-slate-100 dark:border-slate-800 rounded-2xl transition-all cursor-pointer flex items-center justify-between group"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                    <BookOpen className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                      {lesson.title}
                                    </p>
                                    <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wide truncate">
                                      {lesson.courseName}
                                    </p>
                                  </div>
                                </div>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Recently Viewed Forum Posts */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 font-mono flex items-center gap-1.5">
                          💬 Cached Forums ({offlinePosts.length})
                        </h4>
                        {offlinePosts.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic">No discussions cached yet. Expand forum posts to load them offline.</p>
                        ) : (
                          <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1 custom-scrollbar">
                            {offlinePosts.map((post, idx) => (
                              <div 
                                key={`offline-post-${post.id}-${post.viewedAt || idx}-${idx}`}
                                onClick={() => {
                                  setActiveCourseId(post.courseId);
                                  setActivePostId(post.id);
                                  setCourseTab('forum');
                                  setActiveView('course');
                                }}
                                className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 border border-slate-100 dark:border-slate-800 rounded-2xl transition-all cursor-pointer flex items-center justify-between group"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                    <MessageSquare className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                      {post.title}
                                    </p>
                                    <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wide truncate">
                                      {post.courseName} • By {post.authorName}
                                    </p>
                                  </div>
                                </div>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                    <div className="relative flex-1 w-full max-w-md flex gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                        <input 
                          type="text"
                          placeholder="Search courses, exams, or teachers..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 pl-11 pr-4 py-3 rounded-2xl text-sm font-medium shadow-sm border border-slate-200 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                      <button 
                        onClick={() => handleAICourseGeneration(selectedCategory !== 'All' ? selectedCategory : 'General Science')}
                        disabled={isGeneratingCourse}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-2xl font-bold shadow-lg shadow-indigo-100 dark:shadow-none transition-all flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
                        title="Generate a new course with AI for this category"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span className="hidden sm:inline">{isGeneratingCourse ? 'Generating...' : 'AI Generate'}</span>
                      </button>
                    </div>
                    <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 no-scrollbar">
                      {['All', ...(profile?.studentCategory && Array.isArray(CATEGORY_MAP[profile.studentCategory]) ? CATEGORY_MAP[profile.studentCategory] : [])].map((cat, i) => (
                        <button
                          key={`dashboard-filter-${cat}-${i}`}
                          onClick={() => setSelectedCategory(cat)}
                          className={`whitespace-nowrap px-4 py-2.5 rounded-xl text-sm font-bold transition-all border ${
                            selectedCategory === cat 
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-100 dark:shadow-none' 
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-100 dark:border-slate-800 hover:border-indigo-100 dark:hover:border-indigo-700'
                          }`}
                        >
                          {ALL_CATEGORY_LABELS[cat] || cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </button>
                      ))}
                    </div>
                </div>

                {/* Followed Teachers Section */}
                {followedTeachers.length > 0 && activeView === 'dashboard' && profile?.role === 'student' && (
                  <div className="space-y-4 mb-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold flex items-center gap-2 text-indigo-900 dark:text-indigo-200">
                        <UserCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" /> My Favorite Teachers
                      </h3>
                      <span className="text-[10px] font-black text-indigo-500 dark:text-indigo-300 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1 rounded-full">
                        Following {followedTeachers.length}
                      </span>
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                        {followedTeacherProfiles.map((teacher, i) => (
                          <div 
                            key={`followed-teacher-${teacher.uid}-${i}`}
                            className="bg-white dark:bg-slate-900 p-5 rounded-[32px] border border-indigo-100 dark:border-indigo-900/60 shadow-sm flex items-center gap-4 min-w-[280px] hover:shadow-md transition-all border-l-4 border-l-indigo-500"
                          >
                          <img 
                            src={teacher.photoURL} 
                            alt={teacher.displayName} 
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 rounded-2xl object-cover border-2 border-white dark:border-slate-800 shadow-md bg-slate-50 dark:bg-slate-800/70"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 truncate">{teacher.displayName}</h4>
                            <p className="text-[10px] text-indigo-500 font-black uppercase tracking-widest">Master Educator</p>
                            <div className="flex items-center gap-2 mt-2">
                              <button 
                                onClick={() => setSelectedTeacherProfile(teacher)}
                                className="text-[10px] font-bold text-indigo-600 hover:underline"
                              >
                                View Profile
                              </button>
                              <span className="text-slate-300">•</span>
                              <button 
                                onClick={() => {
                                  setSearchQuery(teacher.displayName);
                                  setSelectedCategory('All');
                                }}
                                className="text-[10px] font-bold text-slate-400 hover:text-indigo-600 transition-colors"
                              >
                                Courses
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Recent Updates Section */}
                {recentUpdates.length > 0 && activeView === 'dashboard' && profile?.role === 'student' && (
                  <div className="space-y-4 mb-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold flex items-center gap-2 text-slate-800 dark:text-slate-100">
                        <Zap className="w-5 h-5 text-amber-500" /> Recent Updates from Teachers
                      </h3>
                      <button 
                        onClick={() => setRecentUpdates([])}
                        className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-indigo-600 transition-colors"
                      >
                        Reset Feed
                      </button>
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                      {recentUpdates.map((update, idx) => (
                        <div 
                          key={`update-${update.id}-${idx}`}
                          onClick={() => {
                            if (update.type === 'lesson') {
                              setActiveCourseId(update.courseId);
                              setActiveLessonId(update.id);
                              setActiveView('course');
                            } else {
                              setActiveCourseId(update.courseId);
                              setActivePostId(update.id);
                              setActiveView('course');
                              setCourseTab('forum');
                            }
                          }}
                          className="bg-white dark:bg-slate-900 p-5 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm min-w-[280px] hover:border-indigo-200 transition-all cursor-pointer group relative overflow-hidden"
                        >
                          <div className={`absolute top-0 left-0 w-1 h-full ${update.type === 'lesson' ? 'bg-indigo-500' : 'bg-emerald-500'}`}></div>
                          <div className="flex items-start justify-between mb-3">
                            <div className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                              update.type === 'lesson' ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'
                            }`}>
                              {update.type === 'lesson' ? 'New Lesson' : 'Forum Post'}
                            </div>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {update.createdAt?.toDate ? update.createdAt.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : (update.createdAt instanceof Date ? update.createdAt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'N/A')}
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition-colors line-clamp-1 mb-1">
                            {update.title}
                          </h4>
                          <p className="text-xs text-slate-500 line-clamp-2 mb-3 leading-relaxed">
                            {update.type === 'lesson' 
                              ? `New content added to ${update.courseName}`
                              : update.content.substring(0, 80) + '...'
                            }
                          </p>
                          <div className="flex items-center justify-between pt-3 border-t border-slate-50 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-[10px] font-bold text-slate-500">
                                {update.type === 'lesson' ? <PlayCircle className="w-3 h-3" /> : <MessageCircle className="w-3 h-3" />}
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                {update.type === 'lesson' ? 'Watch Now' : 'Join Discussion'}
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-600 transition-transform group-hover:translate-x-1" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Exam Prep Section */}
                <div className="col-span-full border-b border-slate-100 dark:border-slate-800 pb-3 mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold flex items-center gap-2 text-slate-800 dark:text-slate-100">
                    <Zap className="w-5 h-5 text-indigo-600" /> AI Exam Practice
                  </h3>
                  <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    <button 
                      onClick={() => setExamActiveTab('practice')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${
                        examActiveTab === 'practice' 
                          ? 'bg-white text-indigo-600 shadow-sm' 
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      PRACTICE
                    </button>
                    <button 
                      onClick={() => setExamActiveTab('history')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${
                        examActiveTab === 'history' 
                          ? 'bg-white text-indigo-600 shadow-sm' 
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      HISTORY
                    </button>
                  </div>
                </div>

                {examActiveTab === 'practice' ? (
                  <>
                    {/* Exam Prep Subject Selection */}
                    <div className="col-span-full border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-black text-slate-400 uppercase tracking-wider mr-1">Practice Subject:</span>
                        {['Mixed Subjects', ...(profile?.studentCategory === 'o_level' || profile?.studentCategory === 'a_level' 
                          ? ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics', 'Economics', 'Government', 'General Paper']
                          : profile?.studentCategory === 'undergraduate'
                          ? ['General Medicine', 'Surgery', 'Pediatrics', 'Obstetrics & Gynecology', 'Medical Biochemistry', 'Anatomy', 'Physiology', 'Pathology', 'Pharmacy Practice', 'Pharmacology', 'Organic Chemistry', 'Law & Jurisprudence', 'Corporate Law', 'Criminal Law', 'Financial Accounting', 'Auditing', 'Engineering Thermodynamics', 'Fluid Mechanics', 'Structural Analysis']
                          : ['Computer Science', 'Nursing Science', 'Financial Accounting', 'Auditing', 'Taxation', 'General Business']
                        )].map((sub, i) => (
                          <button
                            key={`exam-prep-subject-v2-${sub}-${i}`}
                            onClick={() => setExamSubject(sub)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                              examSubject === sub 
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' 
                                : 'bg-white text-slate-500 border-slate-100 dark:border-slate-800 hover:border-indigo-200'
                            }`}
                          >
                            {sub === 'Mixed Subjects' ? 'Mixed Subjects (All)' : sub}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium mt-2">
                        {examSubject === 'Mixed Subjects'
                          ? 'Questions will be mixed across multiple subjects for your level.'
                          : `All 20 questions will be strictly focused on ${examSubject}.`}
                      </p>
                    </div>
                    {/* Exam Prep Launcher */}
                    <div className="col-span-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6 relative">
                       {isGeneratingExam && (
                         <div className="absolute inset-0 z-10 bg-white/60 dark:bg-slate-900/70 backdrop-blur-[2px] rounded-[32px] flex items-center justify-center gap-3">
                            <div className="w-6 h-6 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
                            <span className="font-bold text-indigo-600 animate-pulse">Constructing your exam...</span>
                         </div>
                       )}
                       <button 
                         disabled={isGeneratingExam}
                         className={`w-full bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between group hover:border-indigo-200 transition-all ${isGeneratingExam ? 'cursor-wait opacity-50' : 'cursor-pointer'}`} 
                         onClick={() => handleStartExamPrep('WAEC')}
                       >
                          <div className="flex items-center gap-4 text-left">
                            <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 font-black text-xs">WAEC</div>
                            <div>
                              <h4 className="font-bold text-slate-900 dark:text-slate-100">WAEC Practice</h4>
                              <p className="text-xs text-slate-500">AI past questions</p>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                       </button>
                       <button 
                         disabled={isGeneratingExam}
                         className={`w-full bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between group hover:border-indigo-200 transition-all ${isGeneratingExam ? 'cursor-wait opacity-50' : 'cursor-pointer'}`} 
                         onClick={() => handleStartExamPrep('JAMB')}
                       >
                          <div className="flex items-center gap-4 text-left">
                            <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 font-black text-xs">JAMB</div>
                            <div>
                              <h4 className="font-bold text-slate-900 dark:text-slate-100">JAMB CBT Prep</h4>
                              <p className="text-xs text-slate-500">UTME Master</p>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                       </button>
                       <button 
                         disabled={isGeneratingExam}
                         className={`w-full bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between group hover:border-indigo-200 transition-all ${isGeneratingExam ? 'cursor-wait opacity-50' : 'cursor-pointer'}`} 
                         onClick={() => handleStartExamPrep('Professional (MBBS/MBCH/Law/NSE)')}
                       >
                          <div className="flex items-center gap-4 text-left">
                            <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 font-black text-xs">PROF</div>
                            <div>
                              <h4 className="font-bold text-slate-900 dark:text-slate-100">Medical (MBCH) & Pro</h4>
                              <p className="text-xs text-slate-500">Board exam preparation</p>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                       </button>
                    </div>
                  </>
                ) : (
                  <div className="col-span-full space-y-4 mb-6">
                    {examHistoryDocs.length > 0 ? (
                      <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800">
                              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Exam</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Subject</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Score</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {examHistoryDocs.map((attempt, idx) => {
                              const createdAt = attempt.createdAt;
                              const dateStr = createdAt?.toDate ? createdAt.toDate().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : (createdAt instanceof Date ? createdAt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A');
                              return (
                                <tr key={`exam-hist-${attempt.id}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group">
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                      <div className={`w-2 h-2 rounded-full ${attempt.percentage >= 50 ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
                                      <span className="font-bold text-slate-700 dark:text-slate-200">{attempt.examType}</span>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className="text-xs font-medium text-slate-500">{attempt.subject}</span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex flex-col items-center">
                                      <span className={`text-sm font-black ${attempt.percentage >= 70 ? 'text-emerald-600' : attempt.percentage >= 50 ? 'text-amber-600' : 'text-rose-600'}`}>
                                        {Math.round(attempt.percentage)}%
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-bold tracking-tighter">
                                        {attempt.score}/{attempt.total}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    <span className="text-[10px] font-bold text-slate-400">
                                      {dateStr}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="bg-slate-50 dark:bg-slate-800/70 rounded-[32px] p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <div className="w-16 h-16 bg-white dark:bg-slate-900 rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4 text-slate-300">
                          <History className="w-8 h-8" />
                        </div>
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-1">No Practice History Yet</h4>
                        <p className="text-sm text-slate-500 max-w-sm mx-auto">Complete your first AI-generated practice exam to see your performance history and trends here.</p>
                        <button 
                          onClick={() => setExamActiveTab('practice')}
                          className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 active:scale-95 transition-all"
                        >
                          Start Practicing
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Academic Experts Section */}
                {allTeachers.length > 0 && (
                  <div className="col-span-full space-y-4 mb-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold flex items-center gap-2 text-slate-800 dark:text-slate-100">
                        <School className="w-5 h-5 text-indigo-600" /> Academic Experts
                      </h3>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                        {allTeachers.length} Available
                      </span>
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                      {allTeachers.map((teacher, i) => (
                        <div 
                          key={`teacher-profile-${teacher.uid}-${i}`}
                          className="bg-white dark:bg-slate-900 p-4 rounded-[28px] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-4 min-w-[280px] group hover:border-indigo-200 transition-all"
                        >
                          <div className="relative">
                            <img 
                              src={teacher.photoURL} 
                              alt={teacher.displayName} 
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-2xl object-cover border border-slate-50 dark:border-slate-800 shadow-inner"
                            />
                            {followedTeachers.includes(teacher.uid) && (
                              <div className="absolute -top-1 -right-1 bg-indigo-600 text-white p-0.5 rounded-full border-2 border-white dark:border-slate-800">
                                <Check className="w-2.5 h-2.5" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 truncate">{teacher.displayName}</h4>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Academic Expert</p>
                          </div>
                          <div className="flex flex-col gap-2">
                             <button 
                              onClick={() => handleFollowTeacher(teacher.uid)}
                              className={`p-2 rounded-xl transition-all shadow-sm active:scale-95 flex items-center justify-center ${
                                followedTeachers.includes(teacher.uid)
                                  ? 'bg-rose-50 text-rose-500 hover:bg-rose-100'
                                  : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                              }`}
                              title={followedTeachers.includes(teacher.uid) ? "Unfollow Teacher" : "Follow Teacher"}
                            >
                              {followedTeachers.includes(teacher.uid) ? <UserCheck className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                            </button>
                            <button 
                              onClick={() => setSelectedTeacherProfile(teacher)}
                              className="bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 p-2 rounded-xl text-[11px] font-bold transition-all shadow-sm active:scale-95 flex items-center justify-center"
                              title="View Teacher Profile"
                            >
                              <User className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {(() => {
                  const filtered = courses.filter(c => {
                    if (c.blocked && !isAdmin && c.teacherUid !== user?.uid) return false;
                    const matchesCategory = selectedCategory === 'All' ? true : c.category.toLowerCase() === selectedCategory.toLowerCase();
                    const matchesSearch = 
                      c.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      (c.teacherName && c.teacherName.toLowerCase().includes(searchQuery.toLowerCase()));
                    return matchesCategory && matchesSearch;
                  });

                  const hasDirectResults = filtered.length > 0;
                  const isBrowsingAll = selectedCategory === 'All' && !searchQuery;

                  // Split courses if browsing all to show recommendations based on chosen course interests + academic level
                  const userInterests = (profile?.preferredCategories || []).map(cat => cat.toLowerCase());
                  const matchesRecommendation = (c: Course) => {
                    const catMatch = userInterests.length > 0 && userInterests.includes((c.category || '').toLowerCase());
                    const audienceMatch = c.targetAudience === profile?.studentCategory;
                    return catMatch || audienceMatch;
                  };
                  const recommended = isBrowsingAll ? filtered.filter(matchesRecommendation) : filtered;
                  const others = isBrowsingAll ? filtered.filter(c => !matchesRecommendation(c)) : [];

                  return (
                    <>
                      {isBrowsingAll && recommended.length > 0 && (
                        <div className="col-span-full mb-2">
                           <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800 dark:text-slate-100">
                             <Sparkles className="w-4 h-4 text-indigo-600" /> Recommended For You
                           </h2>
                           <p className="text-sm text-slate-500">
                             {userInterests.length > 0
                               ? 'Tailored to your selected course interests and academic level'
                               : `Based on your academic profile as a ${profile?.studentCategory && EDUCATION_LEVEL_INFO[profile.studentCategory] ? EDUCATION_LEVEL_INFO[profile.studentCategory].title : 'student'}`}
                           </p>
                        </div>
                      )}

                      {recommended.map((course, idx) => (
                        <motion.div 
                          key={`rec-course-${course.id}-${idx}`}
                          whileHover={{ scale: 1.02 }}
                          className="bg-white dark:bg-slate-900 p-6 rounded-[32px] shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-between"
                        >
                          <div>
                            <div className="bg-indigo-50 w-full aspect-video rounded-2xl mb-4 flex items-center justify-center overflow-hidden relative">
                              {course.thumbnailUrl ? (
                                <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                              ) : (
                                <Video className="text-indigo-200 w-12 h-12" />
                              )}
                              {isCourseActivelyLive(course, liveClock) && (
                                <div className="absolute top-2 left-2 z-10">
                                  <LiveBadge />
                                </div>
                              )}
                              <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                                {(() => {
                                  const courseRatings = ratings.filter(r => r.courseId === course.id);
                                  const avg = courseRatings.length > 0 
                                    ? (courseRatings.reduce((acc, r) => acc + r.rating, 0) / courseRatings.length).toFixed(1)
                                    : null;
                                  return avg ? (
                                    <span className="bg-amber-400 text-white px-2 py-1 rounded-lg text-[9px] font-black flex items-center gap-1 shadow-sm border border-amber-300">
                                      ★ {avg}
                                    </span>
                                  ) : null;
                                })()}
                                <span className="bg-white/90 dark:bg-slate-900/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold uppercase text-indigo-600 shadow-sm border border-indigo-100 dark:border-indigo-900/60">{course.category.replace('_', '-')}</span>
                                <span className="bg-slate-900/80 backdrop-blur px-2 py-1 rounded-lg text-[9px] font-bold uppercase text-white shadow-sm">
                                  {course.targetAudience && EDUCATION_LEVEL_INFO[course.targetAudience as keyof typeof EDUCATION_LEVEL_INFO]
                                    ? EDUCATION_LEVEL_INFO[course.targetAudience as keyof typeof EDUCATION_LEVEL_INFO].title 
                                    : 'General student'}
                                </span>
                              </div>
                            </div>
                            <h3 className="text-xl font-bold mb-2">{course.title}</h3>
                            <p className="text-sm text-slate-500 line-clamp-2 mb-2">{course.description}</p>
                            <div className="mb-4">
                              <StarRatingDisplay courseRatings={ratings.filter(r => r.courseId === course.id)} />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => { setActiveCourseId(course.id); setActiveView('course'); }}
                              className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 group"
                            >
                              Explore <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>
                            <button 
                              onClick={() => handleFollowTeacher(course.teacherUid)}
                              className={`px-4 py-3 rounded-2xl font-bold transition-all border ${followedTeachers.includes(course.teacherUid) ? 'bg-amber-50 border-amber-100 text-amber-600' : 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                              title={followedTeachers.includes(course.teacherUid) ? "Unfollow Teacher" : "Follow Teacher"}
                            >
                              {followedTeachers.includes(course.teacherUid) ? '★' : '☆'}
                            </button>
                          </div>
                        </motion.div>
                      ))}

                      {isBrowsingAll && others.length > 0 && (
                        <>
                          <div className="col-span-full mt-8 mb-2 border-t border-slate-100 dark:border-slate-800 pt-8">
                             <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Explore Other Courses</h2>
                             <p className="text-sm text-slate-500">Broaden your horizons with courses from other categories</p>
                          </div>
                          {others.map((course, idx) => (
                            <motion.div 
                              key={`other-course-${course.id}-${idx}`}
                              whileHover={isDataSaver ? {} : { scale: 1.02 }}
                              className="bg-white dark:bg-slate-900 p-6 rounded-[32px] shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-between"
                            >
                              <div>
                                <div className={`bg-slate-50 dark:bg-slate-800/70 w-full aspect-video rounded-2xl mb-4 flex items-center justify-center overflow-hidden relative transition-all ${isCourseActivelyLive(course, liveClock) || course.thumbnailUrl ? '' : 'grayscale opacity-70 hover:grayscale-0 hover:opacity-100'}`}>
                                  {course.thumbnailUrl ? (
                                    <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                                  ) : (
                                    <Video className="text-slate-200 w-12 h-12" />
                                  )}
                                  {isCourseActivelyLive(course, liveClock) && (
                                    <div className="absolute top-2 left-2 z-10">
                                      <LiveBadge />
                                    </div>
                                  )}
                                  <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                                    {(() => {
                                      const cRatings = ratings.filter(r => r.courseId === course.id);
                                      const avg = cRatings.length > 0 ? (cRatings.reduce((acc, r) => acc + r.rating, 0) / cRatings.length).toFixed(1) : null;
                                      return avg ? (
                                        <span className="bg-amber-400 text-white px-2 py-1 rounded-lg text-[9px] font-black flex items-center gap-1 shadow-sm border border-amber-300">
                                          ★ {avg}
                                        </span>
                                      ) : null;
                                    })()}
                                    <span className="bg-white/90 dark:bg-slate-900/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold uppercase text-slate-400 shadow-sm border border-slate-100 dark:border-slate-800">{course.category.replace('_', '-')}</span>
                                    <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg text-[9px] font-bold uppercase text-slate-500">
                                      {course.targetAudience && EDUCATION_LEVEL_INFO[course.targetAudience as keyof typeof EDUCATION_LEVEL_INFO]
                                        ? EDUCATION_LEVEL_INFO[course.targetAudience as keyof typeof EDUCATION_LEVEL_INFO].title 
                                        : 'General student'}
                                    </span>
                                  </div>
                                </div>
                                <h3 className="text-xl font-bold mb-2">{course.title}</h3>
                                <p className="text-sm text-slate-500 line-clamp-2 mb-2">{course.description}</p>
                                <div className="mb-4">
                                  <StarRatingDisplay courseRatings={ratings.filter(r => r.courseId === course.id)} size="xs" />
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => { setActiveCourseId(course.id); setActiveView('course'); }}
                                  className="flex-1 py-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-indigo-600 border border-indigo-100 dark:border-indigo-900/60 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 group"
                                >
                                  View Course
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleFollowTeacher(course.teacherUid)}
                                  className={`px-4 py-3 rounded-2xl font-bold transition-all border ${followedTeachers.includes(course.teacherUid) ? 'bg-amber-50 border-amber-100 text-amber-600' : 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                  title={followedTeachers.includes(course.teacherUid) ? "Unfollow Teacher" : "Follow Teacher for Alerts"}
                                >
                                  {followedTeachers.includes(course.teacherUid) ? '★' : '☆'}
                                </button>
                              </div>
                            </motion.div>
                          ))}
                        </>
                      )}

                      {!hasDirectResults && (
                        <div className="col-span-full py-16 px-6 bg-indigo-50/50 rounded-[40px] border border-indigo-100 dark:border-indigo-900/60/50 text-center space-y-6">
                          <div className="bg-white dark:bg-slate-900 w-20 h-20 rounded-[30px] flex items-center justify-center mx-auto shadow-sm border border-indigo-50">
                            <Bot className="text-indigo-600 w-10 h-10" />
                          </div>
                          <div className="space-y-2">
                            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100">No courses in "{selectedCategory}" yet</h3>
                            <p className="text-slate-500 max-w-md mx-auto">Be the first to explore this category! Our AI can instantly construct a specialized introductory curriculum for you.</p>
                          </div>
                          
                          <button 
                            onClick={() => handleAICourseGeneration(selectedCategory !== 'All' ? selectedCategory : 'General Science')}
                            disabled={isGeneratingCourse}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-[22px] font-bold shadow-xl shadow-indigo-200 transition-all flex items-center gap-3 mx-auto disabled:opacity-50"
                          >
                            {isGeneratingCourse ? (
                              <> <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Generating... </>
                            ) : (
                              <> <Sparkles className="w-5 h-5" /> Generate This Course with AI </>
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
                </div>

                {!profile.isPremium && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    className="mt-20 border-t border-slate-100 dark:border-slate-800 pt-12 text-center"
                  >
                    <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 p-10 rounded-[40px] text-white space-y-6 shadow-2xl relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/20 blur-[60px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-indigo-600/40 transition-all duration-700" />
                      
                      <div className="w-16 h-16 bg-indigo-600/20 rounded-2xl flex items-center justify-center mx-auto border border-indigo-500/30">
                        <School className="w-8 h-8 text-indigo-400" />
                      </div>
                      
                      <div className="space-y-2">
                        <h3 className="text-2xl font-bold tracking-tight">Impact the Next Generation</h3>
                        <p className="text-slate-400 font-medium">Have mastery in a subject? Build your personal academy on Skolafy and help thousands of students succeed.</p>
                      </div>

                      {myTeacherApp ? (
                        <div className="inline-flex items-center gap-2 px-6 py-3 bg-white/5 backdrop-blur rounded-2xl border border-white/10 text-sm font-bold">
                          Current status: <span className="text-indigo-400 uppercase tracking-widest text-xs">{myTeacherApp.status}</span>
                        </div>
                      ) : (
                        <button 
                          onClick={handleApplyTeacher}
                          className="px-10 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-xl shadow-indigo-900/40 transition-all hover:scale-105"
                        >
                          Establish Your Academy
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ) : activeView === 'promotions' ? (
              <motion.div 
                key="promotions-wallet"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="bg-indigo-600 rounded-[40px] p-8 text-white relative overflow-hidden shadow-2xl">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[80px] rounded-full translate-x-1/2 -translate-y-1/2" />
                  <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="text-center md:text-left">
                      <p className="text-indigo-100 font-bold uppercase tracking-[0.2em] text-[10px] mb-2 font-mono">Skolafy Wallet Balance</p>
                      <h3 className="text-5xl md:text-6xl font-black tabular-nums">
                        {(wallet?.balance || 0).toLocaleString()} <span className="text-2xl font-bold opacity-70">Tokens</span>
                      </h3>
                      <p className="text-indigo-100 text-sm mt-2 font-medium opacity-90">
                        ≈ ₦{((wallet?.balance || 0) / 2).toLocaleString()} NGN (₦1 = 2 Tokens)
                      </p>
                    </div>
                    <div className="flex flex-col gap-3 w-full md:w-auto">
                      <button 
                        onClick={() => { setPricingError(null); setPricingModalTab('tokens'); setShowPricingModal(true); }}
                        className="px-10 py-3.5 bg-indigo-500/30 hover:bg-indigo-500/50 border border-white/25 text-white rounded-3xl font-black text-xs uppercase tracking-widest transition-all active:scale-95"
                      >
                        Buy Tokens
                      </button>
                      <button 
                        onClick={() => { setWithdrawError(null); setShowWithdrawModal(true); }}
                        className="px-10 py-4 bg-white text-indigo-600 rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-xl active:scale-95"
                      >
                        Request Withdrawal
                      </button>
                      <p className="text-[9px] text-center font-bold opacity-70 uppercase tracking-wider">Admin-reviewed bank payouts (Min 10,000 Tokens)</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="md:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <Zap className="w-6 h-6 text-indigo-600" /> Active Promotions
                      </h2>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{promotions.filter(p => !participatedPromotions.includes(p.id)).length} Available</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {promotions.length === 0 ? (
                        <div className="col-span-full py-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
                          <p className="text-slate-400 font-medium italic">No active promotions currently. Check back soon!</p>
                        </div>
                      ) : (
                        promotions.map((promo, idx) => (
                          <div 
                            key={`promo-card-${promo.id}-${idx}`}
                            className={`p-6 rounded-[32px] border transition-all flex flex-col justify-between group relative overflow-hidden ${
                              participatedPromotions.includes(promo.id) 
                                ? 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 opacity-60 grayscale' 
                                : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-indigo-200 hover:shadow-xl'
                            }`}
                          >
                            <div>
                              <div className="flex justify-between items-start mb-4">
                                <div className={`p-3 rounded-2xl ${promo.type === 'quiz' ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                  {promo.type === 'quiz' ? <ClipboardList className="w-5 h-5" /> : <Trophy className="w-5 h-5" />}
                                </div>
                                <div className="text-right">
                                  <span className="text-2xl font-black text-indigo-600">{promo.rewardAmount} <span className="text-[10px] uppercase">NGN</span></span>
                                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Reward pool</p>
                                </div>
                              </div>
                              <h3 className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{promo.title}</h3>
                              <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">{promo.description}</p>
                              
                              <div className="flex flex-wrap gap-2 mt-4">
                                <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 dark:bg-slate-800/70 rounded-full border border-slate-100 dark:border-slate-800">
                                  <History className="w-3 h-3 text-slate-400" />
                                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{promo.timeLimit} Min</span>
                                </div>
                                <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 dark:bg-slate-800/70 rounded-full border border-slate-100 dark:border-slate-800">
                                  <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{promo.pointsRequired} Pts Readied</span>
                                </div>
                              </div>
                            </div>

                            <div className="mt-6">
                              {participatedPromotions.includes(promo.id) ? (
                                <div className="w-full py-3 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl text-center text-xs font-bold flex items-center justify-center gap-2">
                                  <CheckCircle2 className="w-4 h-4" /> Participation Completed
                                </div>
                              ) : (
                                <button 
                                  onClick={() => handleStartPromotion(promo)}
                                  className="w-full py-3.5 bg-slate-900 group-hover:bg-indigo-600 text-white rounded-2xl text-xs font-bold shadow-xl transition-all flex items-center justify-center gap-2"
                                >
                                  {promo.type === 'quiz' ? 'Start Promotional Quiz' : 'Join Challenge'} <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="space-y-6">
                    <h2 className="text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <History className="w-5 h-5 text-slate-400" /> Recent Activity
                    </h2>
                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden min-h-[300px]">
                      {walletTransactions.length === 0 ? (
                        <div className="p-12 text-center">
                          <p className="text-xs text-slate-400 italic">No wallet transactions found.</p>
                        </div>
                      ) : (
                        walletTransactions.map((tx, idx) => (
                          <div key={`tx-${tx.id}-${idx}`} className="p-4 border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-xl ${tx.type === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                {tx.type === 'credit' ? <PlusCircle className="w-4 h-4" /> : <MinusCircle className="w-4 h-4" />}
                              </div>
                              <div>
                                <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{tx.reason}</p>
                                <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest">{tx.createdAt?.toDate ? tx.createdAt.toDate().toLocaleDateString() : (tx.createdAt instanceof Date ? tx.createdAt.toLocaleDateString() : 'Just now')}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`font-black text-sm ${tx.type === 'credit' ? 'text-emerald-600' : 'text-slate-900 dark:text-slate-100'}`}>{tx.type === 'credit' ? '+' : '-'}{tx.amount}</p>
                              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{tx.status}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : activeView === 'admin' ? (
              <motion.div 
                key="admin"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
      <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100">AI & Platform Configuration</h2>
      <div className="flex items-center gap-2 mb-8 bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl w-fit overflow-x-auto max-w-full">
        {[
          { id: 'dashboard', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
          { id: 'config', label: 'Engine Config', icon: <Settings className="w-4 h-4" /> },
          { id: 'promotions', label: 'Promotions', icon: <Zap className="w-4 h-4" /> },
          { id: 'teachers', label: 'Applications', icon: <Users className="w-4 h-4" /> },
          { id: 'courses', label: 'Courses Hub', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'users', label: 'Scholars', icon: <GraduationCap className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setAdminTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${adminTab === tab.id ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm animate-in zoom-in-95' : 'text-slate-400 hover:text-slate-600'}`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {adminTab === 'dashboard' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          {/* Welcome Banner */}
          <div className="bg-gradient-to-br from-indigo-950 to-slate-900 rounded-[40px] p-10 text-white relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <span className="px-4 py-1.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full text-[10px] font-black uppercase tracking-widest">
                  Platform Core Control Terminal
                </span>
                <h1 className="text-3xl font-black tracking-tight mt-3">Skolafy Core Control Centre</h1>
                <p className="text-slate-300 text-sm mt-1 max-w-xl">
                  Monitor real student enrollment, courses, teacher applications, and pending bank withdrawal requests across Skolafy.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {[
              {
                title: "Total Scholars",
                value: allUsers.filter(u => u.role === 'student').length,
                desc: "Active learners registered",
                color: "indigo"
              },
              {
                title: "Active Teachers",
                value: allUsers.filter(u => u.role === 'teacher').length,
                desc: "Verified instructors",
                color: "amber"
              },
              {
                title: "Live Courses",
                value: courses.length,
                desc: "Curriculums published",
                color: "emerald"
              },
              {
                title: "Scholar Challenges",
                value: promotions.length,
                desc: "Active incentivized contests",
                color: "sky"
              },
              {
                title: "Payouts Volume",
                value: "₦" + withdrawalRequests.filter(r => r.status === 'completed').reduce((sum, r) => sum + r.amount, 0).toLocaleString(),
                desc: "Disbursed wallet rewards",
                color: "rose"
              }
            ].map((metric, idx) => (
              <div
                key={`metric-card-${idx}`}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-3xl shadow-sm"
              >
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  {metric.title}
                </p>
                <h4 className="text-2xl font-black mt-2 text-slate-800 dark:text-white tabular-nums">
                  {metric.value}
                </h4>
                <p className="text-[10px] mt-1 text-slate-500 dark:text-slate-400">
                  {metric.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Core Info & Quick Payout Status */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-8 rounded-[40px] shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Recent Payout Ledger</h3>
                <p className="text-xs text-slate-500">Track and view completed scholastic reward withdrawal cycles.</p>
              </div>

              {withdrawalRequests.length === 0 ? (
                <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800/80 rounded-3xl">
                  <p className="text-xs text-slate-400 italic">No historical reward withdrawals submitted yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/50 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                  {withdrawalRequests.map((req, idx) => (
                    <div key={`ledger-req-${req.id}-${idx}`} className="py-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded-xl font-bold text-xs font-mono">
                          ₦W
                        </div>
                        <div>
                          <p className="font-bold text-sm text-slate-800 dark:text-slate-200">{req.userEmail}</p>
                          <p className="text-[9px] text-slate-404 dark:text-slate-500 uppercase tracking-widest font-mono">Voucher: {req.voucherCode || 'PENDING'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-sm text-emerald-600">₦{req.amount.toLocaleString()}</p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{req.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/30 p-8 rounded-[40px] space-y-4">
              <h3 className="font-black text-indigo-700 dark:text-indigo-400 text-sm uppercase tracking-wider">Operations Summary</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                All learners, courses, payments, and withdrawal requests displayed here are live records stored in Cloud Firestore. Review pending payouts in the Rewards tab before transferring funds.
              </p>
              <div className="pt-4 border-t border-indigo-100/50 dark:border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-slate-400">Pending Withdrawals</span>
                  <span className="bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg text-[10px] text-amber-700 dark:text-amber-300 font-bold">
                    {withdrawalRequests.filter(r => r.status === 'pending').length}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-slate-400">Pending Educators</span>
                  <span className="bg-indigo-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                    {teacherApps.filter(a => a.status === 'pending').length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {adminTab === 'config' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="bg-white dark:bg-slate-900/50 p-10 rounded-[40px] shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row gap-10">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4">
                <div className="p-3 bg-amber-50 rounded-2xl text-amber-600">
                  <Settings className="w-6 h-6" />
                </div>
                <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">AI Engine Config</h2>
              </div>
              <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-lg leading-relaxed text-sm">
                Configure global AI engine parameters. These settings affect all users, exams, and learning path generations.
              </p>

              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Active System AI Model</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash', desc: 'Fastest response time, optimized for exams & notes' },
                      { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro', desc: 'Best for deep academic projects & assignments' },
                      { id: 'gemma-4-31b-it', name: 'Gemma 4 31B', desc: 'Open-weights dense reasoning model (uses Gemini, Gemma, or OpenRouter keys)' },
                      { id: 'llama-3-8b-instruct', name: 'Meta Llama 3', desc: 'Open-weights model routed via Groq (gpt-oss-20b) or xAI keys if set' }
                    ].map((model) => (
                      <button
                        key={`ai-model-${model.id}`}
                        onClick={async () => {
                          setSelectedAIModel(model.id);
                          updateAIModel(model.id);
                          try {
                            await setDoc(doc(db, 'system', 'config'), { aiModel: model.id }, { merge: true });
                          } catch (err) {
                            console.error('Error updating AI model config:', err);
                          }
                        }}
                        className={`p-6 rounded-3xl text-left transition-all border group ${
                          selectedAIModel === model.id 
                            ? 'bg-indigo-600 border-indigo-600 ring-4 ring-indigo-50 shadow-xl shadow-indigo-100 dark:shadow-none scale-[1.02]' 
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-800 hover:border-indigo-200 hover:bg-white'
                        }`}
                      >
                        <div className="flex justify-between items-center mb-2">
                          <span className={`font-black tracking-tight text-sm ${selectedAIModel === model.id ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
                            {model.name}
                          </span>
                          {selectedAIModel === model.id && <CheckCircle className="w-5 h-5 text-indigo-200 animate-in zoom-in-50" />}
                        </div>
                        <p className={`text-[10px] leading-relaxed ${selectedAIModel === model.id ? 'text-indigo-100' : 'text-slate-500'}`}>
                          {model.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
                  <label className="block text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <Bot className="w-4 h-4 animate-bounce" /> Integrated Custom AI Chatbot
                  </label>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      placeholder="e.g. Chatbot Embed URL"
                      value={chatbotEmbedUrl || ''}
                      onChange={async (e) => {
                        const val = e.target.value;
                        setChatbotEmbedUrl(val);
                        try {
                          await setDoc(doc(db, 'system', 'config'), { chatbotEmbedUrl: val }, { merge: true });
                        } catch (err) {
                          console.error("Error updating chatbotEmbedUrl:", err);
                        }
                      }}
                      className="flex-1 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none font-mono text-xs focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-5">
                  <div>
                    <label className="block text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-indigo-500" /> Platform Owner & Primary Developer Name
                    </label>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mb-2 leading-tight">
                      Adjust the brand name or authority credited as the developer. Skolafy Bot and system LLMs will always use this metadata when asked who built/owns Skolafy.
                    </p>
                    <input 
                      type="text"
                      placeholder="e.g., Professor Olafenwa, Skolafy Inc."
                      value={botDeveloperName || ''}
                      onChange={async (e) => {
                        const val = e.target.value;
                        setBotDeveloperName(val);
                        try {
                          await setDoc(doc(db, 'system', 'config'), { botDeveloperName: val }, { merge: true });
                        } catch (err) {
                          console.error("Error updating botDeveloperName:", err);
                        }
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none font-sans text-xs focus:ring-2 focus:ring-indigo-500 transition-all font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-500" /> Skolafy Bot Persona Guidelines & Custom Prompts
                    </label>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mb-2 leading-tight">
                      Inject strict instructions, tone specifications, guardrails, or academic rules that Skolafy Bot must adhere to in all chats.
                    </p>
                    <textarea 
                      rows={4}
                      value={botCustomPersona || ''}
                      onChange={async (e) => {
                        const val = e.target.value;
                        setBotCustomPersona(val);
                        try {
                          await setDoc(doc(db, 'system', 'config'), { botCustomPersona: val }, { merge: true });
                        } catch (err) {
                          console.error("Error updating botCustomPersona:", err);
                        }
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none font-sans text-xs focus:ring-2 focus:ring-indigo-500 transition-all font-semibold"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-10 rounded-[40px] shadow-sm border border-slate-100 dark:border-slate-800 mt-8 lg:mt-0">
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                  <Zap className="w-6 h-6" />
                </div>
                <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Payments</h2>
              </div>
              <div className={`p-6 rounded-3xl border-2 transition-all ${systemStatus.payments ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                <div className="flex items-center gap-3">
                  {systemStatus.payments ? <CheckCircle className="w-8 h-8 text-emerald-600" /> : <AlertCircle className="w-8 h-8 text-rose-600" />}
                  <div>
                    <p className="font-bold text-slate-900 dark:text-slate-100">{systemStatus.payments ? 'Paystack Active' : 'Paystack Offline'}</p>
                    <p className="text-[10px] text-slate-500 font-medium">Global payment infra status</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {adminTab === 'promotions' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500 font-sans text-slate-700 dark:text-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-10 rounded-[40px] border border-slate-100 dark:border-slate-800 space-y-6 shadow-sm">
              <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Create Academic Challenge 🏆</h3>
                <p className="text-slate-500 text-sm">Deploy high-incentive, custom-built quizzes or tasks for eligible scholars.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setNewPromoType('quiz')}
                  className={`p-4 rounded-2xl border font-bold text-xs uppercase tracking-wider transition-all ${newPromoType === 'quiz' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-500'}`}
                >
                  Scholarship Quiz
                </button>
                <button
                  type="button"
                  onClick={() => setNewPromoType('challenge')}
                  className={`p-4 rounded-2xl border font-bold text-xs uppercase tracking-wider transition-all ${newPromoType === 'challenge' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-500'}`}
                >
                  Direct Task Challenge
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Challenge Title</label>
                  <input
                    type="text"
                    value={newPromoTitle}
                    onChange={(e) => setNewPromoTitle(e.target.value)}
                    placeholder="e.g. Advanced Bio-Mastery Assessment"
                    className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Description & Objective Overview</label>
                  <textarea
                    value={newPromoDesc}
                    onChange={(e) => setNewPromoDesc(e.target.value)}
                    placeholder="e.g. Put your biochemistry research to the test. Succeeding with >75% instantly adds ₦1,500 to your Skolafy Wallet."
                    rows={2}
                    className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Reward (₦ NGN)</label>
                    <input
                      type="number"
                      value={newPromoReward}
                      onChange={(e) => setNewPromoReward(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Required XP Points</label>
                    <input
                      type="number"
                      value={newPromoXP}
                      onChange={(e) => setNewPromoXP(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Target Audience</label>
                    <select
                      value={newPromoEligibility}
                      onChange={(e: any) => setNewPromoEligibility(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans text-xs"
                    >
                      <option value="all">All Free & Premium Scholars</option>
                      <option value="premium">Premium Status Scholars Only</option>
                    </select>
                  </div>
                </div>
              </div>

              {newPromoType === 'quiz' && (
                <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="block text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Interactive Quiz Questions Manager ({newPromoQuestions.length})</label>
                    <button
                      type="button"
                      onClick={() => {
                        setNewPromoQuestions([
                          ...newPromoQuestions,
                          { question: "New Question Text?", options: ["Option 1", "Option 2", "Option 3", "Option 4"], correctAnswerIndex: 0, explanation: "Explanation for correction." }
                        ]);
                      }}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-400 rounded-xl font-bold text-[10px] uppercase tracking-wide transition-all"
                    >
                      + Add Question
                    </button>
                  </div>

                  <div className="space-y-4 max-h-80 overflow-y-auto pr-1 custom-scrollbar font-sans">
                    {newPromoQuestions.map((q, idx) => (
                      <div key={`new-promo-question-${idx}`} className="p-5 bg-slate-50 dark:bg-slate-800/40 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-3 relative">
                        <button
                          type="button"
                          onClick={() => {
                            if (newPromoQuestions.length <= 1) return;
                            setNewPromoQuestions(newPromoQuestions.filter((_, i) => i !== idx));
                          }}
                          className="absolute top-4 right-4 text-xs font-bold text-rose-500 hover:bg-rose-50 p-2 rounded-xl transition-all"
                        >
                          Remove
                        </button>
                        <p className="text-xs font-black text-indigo-600 tracking-wider font-mono">Question #{idx + 1}</p>
                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) => {
                            const updated = [...newPromoQuestions];
                            updated[idx].question = e.target.value;
                            setNewPromoQuestions(updated);
                          }}
                          placeholder="What is the chemical formulation of ATP?"
                          className="w-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 p-3 rounded-xl border border-slate-200 dark:border-slate-800 outline-none text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          {q.options.map((option, oIdx) => (
                            <div key={`new-promo-opt-${idx}-${oIdx}`} className="flex items-center gap-1">
                              <span className="text-[10px] font-bold text-slate-400 font-mono shrink-0">{String.fromCharCode(65 + oIdx)}:</span>
                              <input
                                type="text"
                                value={option}
                                onChange={(e) => {
                                  const updated = [...newPromoQuestions];
                                  updated[idx].options[oIdx] = e.target.value;
                                  setNewPromoQuestions(updated);
                                }}
                                className="w-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                              />
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-between items-center gap-4 pt-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black uppercase text-slate-400">Correct Answer:</span>
                            <select
                              value={q.correctAnswerIndex}
                              onChange={(e) => {
                                const updated = [...newPromoQuestions];
                                updated[idx].correctAnswerIndex = Number(e.target.value);
                                setNewPromoQuestions(updated);
                              }}
                              className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border text-xs p-1 rounded-lg"
                            >
                              <option value={0}>A</option>
                              <option value={1}>B</option>
                              <option value={2}>C</option>
                              <option value={3}>D</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            value={q.explanation}
                            onChange={(e) => {
                              const updated = [...newPromoQuestions];
                              updated[idx].explanation = e.target.value;
                              setNewPromoQuestions(updated);
                            }}
                            placeholder="Explanation of answer correctness"
                            className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex-1 text-slate-700"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 animate-in zoom-in-50">
                <button
                  type="button"
                  onClick={async () => {
                    if (!newPromoTitle.trim() || !newPromoDesc.trim()) {
                      alert("Please provide challenge title and description.");
                      return;
                    }
                    await handleCreatePromotion({
                      title: newPromoTitle,
                      description: newPromoDesc,
                      rewardAmount: newPromoReward,
                      pointsRequired: newPromoXP,
                      type: newPromoType,
                      target: newPromoEligibility,
                      questions: newPromoType === 'quiz' ? newPromoQuestions : undefined,
                      active: true
                    });
                    setNewPromoTitle('');
                    setNewPromoDesc('');
                    alert("Scholar Challenge published & deployed to User Dashboards successfully!");
                  }}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-xl shadow-indigo-100 dark:shadow-none"
                >
                  Publish & Broadcast Challenge to Students 🚀
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {/* Active list */}
              <div className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm">
                <h4 className="text-md font-black text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-1.5 font-sans">
                  <Trophy className="w-5 h-5 text-indigo-600" /> Currently Deployed
                </h4>
                {promotions.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No active challenges available.</p>
                ) : (
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1 custom-scrollbar font-sans">
                    {promotions.map((promo, idx) => (
                      <div key={`promo-status-card-${promo.id}-${idx}`} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-800 flex justify-between items-start gap-2">
                        <div>
                          <p className="font-extrabold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-tight">{promo.title}</p>
                          <div className="flex gap-2 text-[9px] font-bold text-slate-400 mt-1">
                            <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">₦{promo.rewardAmount.toLocaleString()}</span>
                            <span>• {promo.pointsRequired} XP Required</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (confirm("Deactivate and withdraw this challenge?")) {
                              await updateDoc(doc(db, 'promotions', promo.id), { active: false });
                            }
                          }}
                          className="p-1 px-2.5 bg-rose-50 dark:bg-rose-950/20 text-rose-500 rounded-xl text-[10px] font-bold"
                        >
                          Revoke
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-[40px] p-6 sm:p-10 text-white overflow-hidden relative shadow-2xl">
            <div className="relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                 <div className="flex items-center gap-3">
                   <div className="p-3 bg-indigo-500/20 rounded-2xl text-indigo-400 border border-indigo-500/30">
                      <WalletIcon className="w-6 h-6" />
                   </div>
                   <div>
                      <h3 className="text-2xl font-black tracking-tight">Withdrawal Requests</h3>
                      <p className="text-slate-400 text-sm font-medium">Review bank payout requests, mark paid, or reject and refund tokens.</p>
                   </div>
                 </div>
                 <span className="px-4 py-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-[10px] font-black uppercase tracking-widest self-start sm:self-auto">
                   {withdrawalRequests.filter(r => r.status === 'pending').length} Pending
                 </span>
              </div>

              <div className="bg-white/5 backdrop-blur-xl rounded-[32px] border border-white/10 overflow-hidden">
                 <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[680px]">
                       <thead className="bg-white/5 border-b border-white/10">
                          <tr>
                            <th className="px-6 py-4 font-black uppercase text-[10px] tracking-widest text-slate-400">User</th>
                            <th className="px-6 py-4 font-black uppercase text-[10px] tracking-widest text-slate-400">Amount</th>
                            <th className="px-6 py-4 font-black uppercase text-[10px] tracking-widest text-slate-400">Bank Details</th>
                            <th className="px-6 py-4 font-black uppercase text-[10px] tracking-widest text-slate-400">Status</th>
                            <th className="px-6 py-4 font-black uppercase text-[10px] tracking-widest text-slate-400 text-right">Actions</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-white/5">
                          {withdrawalRequests.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-6 py-10 text-center text-slate-400 text-sm">
                                No withdrawal requests submitted yet.
                              </td>
                            </tr>
                          ) : withdrawalRequests.map((req, idx) => (
                            <tr key={`withdrawal-req-${req.id}-${idx}`}>
                              <td className="px-6 py-4 font-bold text-sm">{req.userEmail}</td>
                              <td className="px-6 py-4">
                                <div className="font-black text-indigo-300">₦{Number(req.amount || 0).toLocaleString()}</div>
                                <div className="text-[10px] text-slate-400">{(req.tokensAmount || Math.round(Number(req.amount || 0) * 2)).toLocaleString()} Tokens</div>
                              </td>
                              <td className="px-6 py-4 text-xs text-slate-200">
                                {req.bankName ? (
                                  <>
                                    <div className="font-bold">{req.bankName}</div>
                                    <div className="font-mono text-slate-400">{req.accountNumber}</div>
                                    <div className="text-[11px] text-slate-300">{req.accountName}</div>
                                  </>
                                ) : (
                                  <span className="font-mono text-slate-400">{req.voucherCode || '—'}</span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                  req.status === 'completed'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : req.status === 'rejected'
                                    ? 'bg-rose-500/20 text-rose-300'
                                    : 'bg-amber-500/20 text-amber-300'
                                }`}>
                                  {req.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                {req.status === 'pending' ? (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={processingWithdrawalId === req.id}
                                      onClick={() => handleAdminProcessWithdrawal(req, 'completed')}
                                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all disabled:opacity-50"
                                    >
                                      Mark Paid
                                    </button>
                                    <button
                                      type="button"
                                      disabled={processingWithdrawalId === req.id}
                                      onClick={() => handleAdminProcessWithdrawal(req, 'rejected')}
                                      className="px-3 py-1.5 bg-rose-600/80 hover:bg-rose-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all disabled:opacity-50"
                                    >
                                      Reject & Refund
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Finalized</span>
                                )}
                              </td>
                            </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {adminTab === 'teachers' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tighter uppercase">Educator Hall</h2>
              <p className="text-slate-500 font-medium">Verify credentials and manage teaching privileges.</p>
            </div>
            <div className="bg-indigo-50 dark:bg-slate-800 px-6 py-4 rounded-[28px] border border-indigo-100 dark:border-slate-800 text-center">
              <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest leading-none mb-1">Queue</p>
              <h4 className="text-2xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                {teacherApps.filter(a => a.status === 'pending').length}
              </h4>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teacherApps.map((app, idx) => (
              <div key={`teach-adm-${app.id}-${idx}`} className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-indigo-200 transition-all group">
                <div>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-indigo-50 dark:bg-slate-800 rounded-[18px] flex items-center justify-center font-black text-indigo-600 dark:text-indigo-400 text-xl border border-indigo-100 dark:border-slate-700">
                      {app.displayName ? app.displayName[0] : '?'}
                    </div>
                    <div className="overflow-hidden">
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 truncate">{app.displayName || 'Anonymous Educator'}</h3>
                      <p className="text-xs text-slate-400 font-medium truncate">{app.email}</p>
                    </div>
                  </div>
                  
                   <div className={`px-3 py-1.5 rounded-2xl w-fit text-[9px] font-black uppercase tracking-widest mb-6 ${
                    app.status === 'pending' ? 'bg-amber-50 text-amber-600' : 
                    app.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                  }`}>
                    {app.status === 'rejected' ? 'Access Revoked' : app.status}
                  </div>
                </div>

                <div className="space-y-2">
                  {app.status === 'pending' && (
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => handleApproveTeacher(app)}
                        className="py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl active:scale-95"
                      >
                        Approve
                      </button>
                      <button 
                        onClick={() => handleBlockTeacher(app)}
                        className="py-3.5 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl active:scale-95"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                  {app.status === 'approved' && (
                    <button 
                      onClick={() => handleBlockTeacher(app)}
                      className="w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
                    >
                      Suspend Access
                    </button>
                  )}
                  {app.status === 'rejected' && (
                    <button 
                      onClick={() => handleApproveTeacher(app)}
                      className="w-full py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
                    >
                      Restore Access
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {adminTab === 'courses' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tighter uppercase">Curriculum Hub</h2>
              <p className="text-slate-500 font-medium">Audit platform content and course quality.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {courses.filter(isOrphanCourse).length > 0 && (
                <button
                  type="button"
                  onClick={handleBulkDeleteOrphanCourses}
                  disabled={isPurging}
                  className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 text-white text-[10px] font-black uppercase tracking-widest rounded-xl shadow-lg transition-all flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Unregistered ({courses.filter(isOrphanCourse).length})
                </button>
              )}
              <button
                type="button"
                onClick={handleBulkDeleteEmptyBotCourses}
                disabled={isPurging}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:bg-rose-800 text-white text-[10px] font-black uppercase tracking-widest rounded-xl shadow-lg transition-all flex items-center gap-2 border border-rose-500/30"
              >
                {isPurging ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Purging Empty Courses...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" /> Purge ({courses.filter(c => c.teacherName === 'Skolafy Bot' && !c.lessonsSeeded).length}) Empty Bot Courses
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleStopAllLiveSessions}
                disabled={isStoppingAllLive || courses.filter(c => c.isLiveNow).length === 0}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm flex items-center gap-1.5"
              >
                {isStoppingAllLive ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <StopCircle className="w-3.5 h-3.5" />
                )}
                Stop All Live ({courses.filter(c => c.isLiveNow).length})
              </button>
              <div className="bg-white dark:bg-slate-800 px-6 py-2.5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {courses.length} Active Courses
              </div>
            </div>
          </div>

          {/* Guided Bot Generator Section */}
          <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 dark:from-indigo-500/20 dark:to-purple-500/20 border border-indigo-100/50 dark:border-indigo-950/50 p-6 md:p-8 rounded-[36px] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1 max-w-xl">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-indigo-500/20 rounded-lg text-indigo-600 dark:text-indigo-400">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </span>
                <h3 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-tight">Skolafy Bot Guided Course Builder</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                Admin-directed curriculum generator. Guide Skolafy Bot precisely to synthesize complete courses with all 6 lessons by supplying authoritative source URLs, textbook reference links, specific topics, and custom guidelines.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuidedBotGenerator(!showGuidedBotGenerator)}
              className="px-6 py-4 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-widest rounded-2xl shadow-xl transition-all active:scale-95 flex items-center gap-2 whitespace-nowrap self-start md:self-auto hover:-translate-y-0.5"
            >
              <Sparkles className="w-4 h-4" />
              {showGuidedBotGenerator ? "Hide Bot Form" : "Direct Skolafy Bot"}
            </button>
          </div>

          {showGuidedBotGenerator && (
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-[40px] space-y-6 animate-in fade-in zoom-in-95 duration-200">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4 mb-2">
                <h4 className="font-extrabold text-sm uppercase tracking-wider text-slate-800 dark:text-slate-200">Custom Generation Settings</h4>
                <p className="text-[10px] text-slate-400 font-medium">Define parameters and source files Skolafy Bot must use for research.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Category & Audience */}
                <div className="space-y-2">
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Syllabus Field / Category</label>
                  <select
                    value={guidedBotForm.category}
                    onChange={(e) => setGuidedBotForm(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-5 py-3.5 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="science">Sciences (Calculus, Physics, Anatomy)</option>
                    <option value="law">Law & Jurisprudence</option>
                    <option value="medical">Medical & Clinical Studies</option>
                    <option value="engineering">Engineering & Architecture</option>
                    <option value="accounting">Accounting, Finance & Economics</option>
                    <option value="coding">Software Engineering & Computer Science</option>
                    <option value="mass_comm">Mass Communication & Digital Journalism</option>
                    <option value="humanities">Humanities & Social Sciences</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Target Academic Level</label>
                  <select
                    value={guidedBotForm.targetAudience}
                    onChange={(e) => setGuidedBotForm(prev => ({ ...prev, targetAudience: e.target.value as any }))}
                    className="w-full px-5 py-3.5 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="higher_institution">University Level (Undergraduate/Postgraduate)</option>
                    <option value="pre_higher">Pre-University (JAMB, WAEC Entrance level)</option>
                  </select>
                </div>
              </div>

              {/* Main Course Topic */}
              <div className="space-y-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Primary Course Topic Name</label>
                <input
                  type="text"
                  value={guidedBotForm.topic}
                  onChange={(e) => setGuidedBotForm(prev => ({ ...prev, topic: e.target.value }))}
                  placeholder="e.g., Forensic Chemistry, Advanced Property Law, Quantum Field Theories"
                  className="w-full px-5 py-3.5 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              {/* Specific Subtopics */}
              <div className="space-y-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Topics to Cover / Curate (Separated by commas or lines)</label>
                <textarea
                  rows={2}
                  value={guidedBotForm.subtopics}
                  onChange={(e) => setGuidedBotForm(prev => ({ ...prev, subtopics: e.target.value }))}
                  placeholder="e.g., Lecture 1: Core Definitions, Lecture 2: Historical Precedents, Lecture 3: Quantitative Formulations..."
                  className="w-full p-4 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              {/* Source Links & Website URLs */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <Globe className="w-3.5 h-3.5 text-indigo-500" /> Reference Web Addresses & Information Source Links (URLs / Domains)
                </label>
                <textarea
                  rows={2}
                  value={guidedBotForm.referenceLinks}
                  onChange={(e) => setGuidedBotForm(prev => ({ ...prev, referenceLinks: e.target.value }))}
                  placeholder="Direct the bot to draw accurate data from specific sites (e.g., https://ocw.mit.edu, https://arxiv.org/abs/2104.09000, Stanford Philosophy encyc...)"
                  className="w-full p-4 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              {/* Custom Directives */}
              <div className="space-y-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Pedagogical Directives & Special Guidance</label>
                <textarea
                  rows={2}
                  value={guidedBotForm.customDirectives}
                  onChange={(e) => setGuidedBotForm(prev => ({ ...prev, customDirectives: e.target.value }))}
                  placeholder="e.g., Emphasize numerical simulations, write intensive explanatory text, cite sources, or focus on clinical study guides."
                  className="w-full p-4 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGuidedBotGenerator(false)}
                  className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-xs uppercase tracking-widest rounded-2xl hover:bg-slate-200 transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isGeneratingCustomBotCourse}
                  onClick={handleCustomGuidedBotCourseGeneration}
                  className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl transition-all active:scale-95 disabled:bg-indigo-800 flex items-center gap-2"
                >
                  {isGeneratingCustomBotCourse ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Synthesizing 6 Premium Lessons...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Trigger premium AI Generation
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
          
          <div className="bg-white dark:bg-slate-950 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Course Description</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Originator</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Compliance</th>
                    <th className="px-8 py-5 text-center text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-900">
                  {courses.map((course, idx) => (
                    <tr key={`course-row-${course.id}-${idx}`} className="hover:bg-slate-50/30 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-8 py-6 max-w-sm">
                        <div className="flex items-center gap-3">
                          {course.thumbnailUrl ? (
                            <img src={course.thumbnailUrl} alt={course.title} className="w-14 h-9 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                          ) : (
                            <div className="w-14 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-300">
                              <ImageIcon className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-1">
                              <span className="truncate">{course.title}</span>
                              {isCourseActivelyLive(course, liveClock) && <LiveBadge size="sm" />}
                              {course.isLiveNow && !isCourseActivelyLive(course, liveClock) && (
                                <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 text-[8px] font-black rounded-md uppercase tracking-wider">Stale Live</span>
                              )}
                            </span>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] text-slate-400 font-medium uppercase tracking-widest">{course.category} | {course.targetAudience}</span>
                              <StarRatingDisplay courseRatings={ratings.filter(r => r.courseId === course.id)} size="xs" />
                              {course.lessonsSeeded && (
                                <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[8px] font-bold rounded-md uppercase tracking-wider">Premium Seeded</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300 block">{course.teacherName || 'Independent'}</span>
                        {isOrphanCourse(course) && (
                          <span className="inline-block mt-1 px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 rounded-md text-[8px] font-black uppercase tracking-wider">
                            Unregistered Author
                          </span>
                        )}
                      </td>
                      <td className="px-8 py-6">
                        <span className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                          course.blocked ? 'bg-rose-50 text-rose-600' : isOrphanCourse(course) ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-600'
                        }`}>
                          {course.blocked ? 'Flagged' : isOrphanCourse(course) ? 'Unverified' : 'Verified'}
                        </span>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap">
                        <div className="flex justify-center gap-3 items-center">
                          {course.isLiveNow && (
                            <button
                              type="button"
                              onClick={() => handleUpdateLiveStatus(false, undefined, course.id)}
                              className="px-4 py-2 bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-700 transition-all shadow-sm flex items-center gap-1"
                            >
                              <StopCircle className="w-3.5 h-3.5" /> End Live
                            </button>
                          )}
                          <button 
                            type="button"
                            onClick={() => handleBlockCourse(course.id, !course.blocked)} 
                            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                          >
                            {course.blocked ? 'Unblock' : 'Restrict'}
                          </button>
                          <button 
                            type="button"
                            onClick={() => setCourseToDelete(course.id)} 
                            className="px-4 py-2 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {adminTab === 'users' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tighter">Scholars & Educators Directory</h2>
              <p className="text-slate-500 font-medium text-sm">Monitor user status, adjust roles, grant Premium access, or increase points.</p>
            </div>
            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 absolute left-4 top-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search scholars by name/email..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="w-full pl-11 pr-5 py-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl border border-slate-200 dark:border-slate-800 outline-none text-xs font-sans focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">User Profile</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Contact Email</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Current Role</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Membership</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Academic Points / Level</th>
                    <th className="px-8 py-5 text-center text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-900">
                  {allUsers
                    .filter(u => 
                      !userSearchQuery.trim() || 
                      (u.displayName || '').toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                      (u.email || '').toLowerCase().includes(userSearchQuery.toLowerCase())
                    )
                    .map((targetUser, idx) => {
                      const isTargetUserAdmin = targetUser.email === 'mulikatolafenwa822@gmail.com';
                      return (
                        <tr key={`user-row-${targetUser.uid}-${idx}`} className="hover:bg-slate-50/30 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              <img
                                src={targetUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${targetUser.uid}`}
                                alt="Avatar"
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 rounded-xl object-cover border border-slate-100 dark:border-slate-800"
                              />
                              <div>
                                <span className="font-bold text-slate-900 dark:text-slate-100 block leading-tight">{targetUser.displayName || 'Unnamed Scholar'}</span>
                                <span className="text-[9px] font-mono text-slate-400 uppercase font-black tracking-wider block mt-0.5">UID: {targetUser.uid.substring(0, 8)}...</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap">
                            <span className="text-sm font-semibold text-slate-600 dark:text-slate-400 font-sans">{targetUser.email}</span>
                          </td>
                          <td className="px-8 py-6">
                            <button
                              disabled={isTargetUserAdmin}
                              onClick={async () => {
                                const newRole = targetUser.role === 'teacher' ? 'student' : 'teacher';
                                await updateDoc(doc(db, 'users', targetUser.uid), { role: newRole });
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                                targetUser.role === 'teacher' 
                                  ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 hover:opacity-80' 
                                  : 'bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 hover:opacity-80'
                              }`}
                            >
                              {targetUser.role || 'student'}
                            </button>
                          </td>
                          <td className="px-8 py-6">
                            <button
                              onClick={async () => {
                                await updateDoc(doc(db, 'users', targetUser.uid), { isPremium: !targetUser.isPremium });
                              }}
                              className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                                targetUser.isPremium 
                                  ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400' 
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {targetUser.isPremium ? 'Premium Active' : 'Free Scholar'}
                            </button>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Points:</span>
                                  <input
                                    type="number"
                                    value={targetUser.points || 0}
                                    onChange={async (e) => {
                                      const val = Math.max(0, Number(e.target.value));
                                      await updateDoc(doc(db, "users", targetUser.uid), { points: val });
                                    }}
                                    className="w-16 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1 text-xs text-center font-mono focus:ring-1 focus:ring-indigo-500 outline-none"
                                  />
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  Level: <span className="font-bold">{targetUser.level || 1}</span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap text-center">
                            <button
                              disabled={isTargetUserAdmin}
                              onClick={async () => {
                                if (confirm(`Are you sure you want to delete profile for ${targetUser.displayName}?`)) {
                                  await deleteDoc(doc(db, 'users', targetUser.uid));
                                }
                              }}
                              className={`p-2 text-rose-500 rounded-xl transition-all ${isTargetUserAdmin ? 'opacity-30 cursor-not-allowed' : 'hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500'}`}
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </motion.div>
            ) : activeView === 'teacher' ? (
              <motion.div 
                key="teacher"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {/* Dashboard Inner Navigation */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors duration-300">
                  <div>
                    <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-3">
                      🎓 Teacher Workspace
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
                      Assess student accomplishments, analyze quiz metrics, and coordinate communication channels.
                    </p>
                  </div>
                  <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl w-full lg:w-auto overflow-x-auto no-scrollbar gap-1 border border-slate-200 dark:border-slate-700">
                    {[
                      { id: 'overview', label: 'Overview', icon: <School className="w-4 h-4" /> },
                      { id: 'students', label: 'Student Tracker', icon: <Users className="w-4 h-4" /> },
                      { id: 'analytics', label: 'Class Analytics', icon: <BarChart2 className="w-4 h-4" /> },
                      { id: 'messages', label: 'Communication Hub', icon: <MessageSquare className="w-4 h-4" /> }
                    ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setTeacherDashboardTab(tab.id as any);
                          setSelectedTrackStudent(null);
                        }}
                        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex-1 lg:flex-none ${
                          teacherDashboardTab === tab.id
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        {tab.icon}
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tab Contents */}
                {teacherDashboardTab === 'overview' && (() => {
                  const teacherCourses = courses.filter(c => c.teacherUid === user?.uid);
                  const teacherResults = quizResults.filter(r => r.teacherUid === user?.uid);
                  const uniqueStudentUids = Array.from(new Set(teacherResults.map(r => r.studentUid)));
                  
                  const avgScore = teacherResults.length > 0
                    ? Math.round(teacherResults.reduce((acc, r) => acc + (r.score / r.totalQuestions) * 100, 0) / teacherResults.length)
                    : 0;
                  
                  const passingResults = teacherResults.filter(r => (r.score / r.totalQuestions) * 100 >= 50);
                  const passRate = teacherResults.length > 0
                    ? Math.round((passingResults.length / teacherResults.length) * 100)
                    : 0;

                  // Students who might need assistance (avg on teacher's quizzes < 50)
                  const studentScoresMap = new Map<string, { sum: number, count: number }>();
                  teacherResults.forEach(r => {
                    const entry = studentScoresMap.get(r.studentUid) || { sum: 0, count: 0 };
                    entry.sum += (r.score / r.totalQuestions) * 100;
                    entry.count += 1;
                    studentScoresMap.set(r.studentUid, entry);
                  });

                  const strugglingStudentsUids = Array.from(studentScoresMap.entries())
                    .filter(([_, entry]) => (entry.sum / entry.count) < 50)
                    .map(([uid]) => uid);

                  const strugglingStudents = allStudents.filter(student => strugglingStudentsUids.includes(student.uid));

                  return (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
                      {/* Overview Bento Stats */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                          { title: "My Published Courses", value: teacherCourses.length, desc: "Active learning syllabi", color: "bg-indigo-50 border-indigo-100/50 dark:bg-indigo-950/20 dark:border-indigo-900/40 text-indigo-600 dark:text-indigo-455" },
                          { title: "Engaged Scholars", value: uniqueStudentUids.length, desc: "Submitted assessments", color: "bg-teal-50 border-teal-100/50 dark:bg-teal-950/20 dark:border-teal-900/40 text-teal-600 dark:text-teal-400" },
                          { title: "Average Class Score", value: `${avgScore}%`, desc: "In-course overall score", color: "bg-amber-50 border-amber-100/50 dark:bg-amber-950/20 dark:border-amber-900/40 text-amber-600 dark:text-amber-400" },
                          { title: "Struggling Students", value: strugglingStudents.length, desc: "Averages below 50%", color: strugglingStudents.length > 0 ? "bg-rose-50 border-rose-100/50 dark:bg-rose-950/20 dark:border-rose-900/40 text-rose-600 dark:text-rose-400" : "bg-emerald-50 border-emerald-100/50 dark:bg-emerald-950/20 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400" }
                        ].map((stat, sIdx) => (
                          <div key={`stat-bento-${sIdx}`} className={`p-6 rounded-3xl border shadow-xs flex flex-col justify-between ${stat.color}`}>
                            <div>
                              <h4 className="text-[10px] font-black uppercase tracking-widest opacity-80">{stat.title}</h4>
                              <p className="text-3xl font-black mt-2">{stat.value}</p>
                            </div>
                            <span className="text-[10px] font-semibold opacity-70 mt-3">{stat.desc}</span>
                          </div>
                        ))}
                      </div>

                      {/* Main Dual Row */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Course Management widget */}
                        <div className="lg:col-span-2 space-y-6">
                          <section className="bg-white dark:bg-slate-900 p-8 rounded-[36px] border border-slate-100 dark:border-slate-800 shadow-xs transition-colors duration-300">
                            <div className="flex justify-between items-center mb-6">
                              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Course Administration</h3>
                              <button onClick={() => setShowAddCourse(true)} className="text-indigo-600 dark:text-indigo-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 hover:underline">
                                <Plus className="w-4 h-4" /> Add Course
                              </button>
                            </div>
                            {teacherCourses.length === 0 ? (
                              <div className="p-12 text-center bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-100 dark:border-slate-800 rounded-3xl">
                                <p className="text-slate-400 text-sm">You haven't added any courses yet.</p>
                                <button onClick={() => setShowAddCourse(true)} className="mt-4 px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-2xl text-xs">Create Course Now</button>
                              </div>
                            ) : (
                              <div className="divide-y divide-slate-100 dark:divide-slate-800 space-y-3">
                                {teacherCourses.map((course, idx) => (
                                  <div key={`teacher-course-ov-${course.id}-${idx}`} className="flex justify-between items-center py-4 first:pt-0 last:pb-0">
                                    <div className="flex items-center gap-3 min-w-0">
                                      {course.thumbnailUrl ? (
                                        <img src={course.thumbnailUrl} alt={course.title} className="w-16 h-10 rounded-xl object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                                      ) : (
                                        <div className="w-16 h-10 rounded-xl bg-indigo-50 dark:bg-slate-800 flex items-center justify-center shrink-0 text-indigo-300">
                                          <Video className="w-4 h-4" />
                                        </div>
                                      )}
                                      <div className="space-y-1 min-w-0">
                                        <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 flex-wrap">
                                          <span className="truncate">{course.title}</span>
                                          {isCourseActivelyLive(course, liveClock) && <LiveBadge size="sm" />}
                                          {course.blocked && (
                                            <span className="px-2 py-0.5 text-[8px] uppercase font-bold tracking-widest bg-rose-50 text-rose-600 rounded-md">Blocked</span>
                                          )}
                                        </span>
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="text-[10px] text-slate-400 font-mono">
                                            Category: {course.category} • {course.enrollmentCount || 0} Registered Students
                                          </span>
                                          <StarRatingDisplay courseRatings={ratings.filter(r => r.courseId === course.id)} size="xs" />
                                        </div>
                                      </div>
                                    </div>
                                    <button 
                                      onClick={() => { setActiveCourseId(course.id); setActiveView('course'); }} 
                                      className="px-4 py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all border border-slate-100 dark:border-slate-700"
                                    >
                                      Manage
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </section>
                        </div>

                        {/* Struggling Students side bar */}
                        <div className="space-y-6">
                          <section className="bg-white dark:bg-slate-900 p-8 rounded-[36px] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors duration-300">
                            <h3 className="text-l font-bold mb-4 text-rose-500 flex items-center gap-2">
                              ⚠️ Assistance Radar
                            </h3>
                            <p className="text-slate-500 text-xs leading-relaxed mb-6">
                              Students with average grades below 50%. Drop them an encouraging customized word.
                            </p>
                            {strugglingStudents.length === 0 ? (
                              <div className="p-8 text-center bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-2xl border border-emerald-100 dark:border-emerald-900/20">
                                <p className="text-xs font-bold">All class metrics are passing! Excellent work teachers! 🌟</p>
                              </div>
                            ) : (
                              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                                {strugglingStudents.map((student, sIdx) => {
                                  const sRes = teacherResults.filter(r => r.studentUid === student.uid);
                                  const avg = Math.round(sRes.reduce((acc, r) => acc + (r.score / r.totalQuestions) * 100, 0) / sRes.length);
                                  return (
                                    <div key={`struggler-${student.uid}-${sIdx}`} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-between border border-slate-100 dark:border-slate-800">
                                      <div className="flex items-center gap-3">
                                        <img src={student.photoURL || 'https://api.dicebear.com/7.x/identicon/svg?seed=' + student.uid} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800" />
                                        <div className="text-left">
                                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{student.displayName}</p>
                                          <p className="text-[10px] text-rose-500 font-bold">Avg: {avg}%</p>
                                        </div>
                                      </div>
                                      <button 
                                        onClick={() => {
                                          setSelectedChatStudentUid(student.uid);
                                          setTeacherDashboardTab('messages');
                                        }}
                                        className="p-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/30 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-400 rounded-lg transition-all"
                                        title="Direct Message"
                                      >
                                        <MessageSquare className="w-4 h-4" />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </section>
                        </div>
                      </div>
                    </motion.div>
                  );
                })()}

                {/* Tab: Student Progress Tracker */}
                {teacherDashboardTab === 'students' && (() => {
                  const teacherResults = quizResults.filter(r => r.teacherUid === user?.uid);
                  
                  // Filter student list to students who have done things OR any student to let teachers explore
                  const displayedStudents = allStudents;

                  return (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                      {/* Split detail layout if a student is chosen for deep-dive tracking */}
                      {selectedTrackStudent ? (() => {
                        const sResults = teacherResults.filter(r => r.studentUid === selectedTrackStudent.uid);
                        
                        return (
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
                            <div className="space-y-6">
                              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 md:p-8 rounded-[36px] shadow-sm text-center space-y-4 transition-colors duration-300">
                                <img src={selectedTrackStudent.photoURL || 'https://api.dicebear.com/7.x/identicon/svg?seed=' + selectedTrackStudent.uid} className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full mx-auto shadow-xs" />
                                <div>
                                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{selectedTrackStudent.displayName}</h3>
                                  <p className="text-xs text-slate-400 font-medium font-mono">{selectedTrackStudent.email}</p>
                                </div>
                                <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 text-left space-y-2 text-xs text-slate-600 dark:text-slate-300">
                                  <p><span className="font-bold opacity-60">Syllabus Target:</span> {selectedTrackStudent.studentCategory || 'WAEC & JAMB Preparation'}</p>
                                  <p><span className="font-bold opacity-60">Academic Level:</span> Grade/Level {selectedTrackStudent.level || 1} ({selectedTrackStudent.points || 0} pts)</p>
                                  <p><span className="font-bold opacity-60">Submitted Quizzes:</span> {sResults.length}</p>
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => {
                                      setSelectedChatStudentUid(selectedTrackStudent.uid);
                                      setTeacherDashboardTab('messages');
                                    }}
                                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
                                  >
                                    <MessageSquare className="w-4 h-4" /> Message
                                  </button>
                                  <button
                                    onClick={() => setSelectedTrackStudent(null)}
                                    className="px-4 py-2.5 bg-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-all"
                                  >
                                    Return to List
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="lg:col-span-2 space-y-6">
                              <div className="bg-white dark:bg-slate-900 p-8 rounded-[36px] border border-slate-100 dark:border-slate-800 shadow-sm space-y-6 transition-colors duration-300">
                                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                  <Trophy className="w-5 h-5 text-indigo-600" /> Quiz Performance Timeline
                                </h3>
                                
                                {sResults.length === 0 ? (
                                  <p className="text-xs text-slate-400 italic text-center py-10">This student has not completed any quizzes under your courses yet.</p>
                                ) : (
                                  <div className="space-y-6 relative before:absolute before:left-3.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-slate-100 dark:before:bg-slate-800">
                                    {sResults.map((res, rIdx) => {
                                      const scorePercent = (res.score / res.totalQuestions) * 100;
                                      const resDate = res.completedAt?.toDate ? res.completedAt.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : (res.completedAt instanceof Date ? res.completedAt.toLocaleDateString() : 'Attempt Completed');
                                      return (
                                        <div key={`s-result-${res.id}-${rIdx}`} className="flex gap-4 relative">
                                          <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-white dark:ring-slate-900 text-white shrink-0 ${scorePercent >= 80 ? 'bg-emerald-500' : scorePercent >= 50 ? 'bg-indigo-500' : 'bg-rose-500'}`}>
                                            {res.score}
                                          </div>
                                          <div className="flex-1 bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                                            <div className="flex justify-between items-start gap-4">
                                              <div>
                                                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">Quiz ID: {res.quizId ? res.quizId.substring(0, 8) : 'Quiz Attempt'}</h4>
                                                <p className="text-[10px] text-slate-400 font-mono mt-0.5">{resDate}</p>
                                              </div>
                                              <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${scorePercent >= 50 ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600'}`}>
                                                {scorePercent >= 50 ? 'Passed' : 'Review Needed'}
                                              </span>
                                            </div>
                                            
                                            {res.aiFeedback && (
                                              <div className="bg-white dark:bg-slate-900/60 p-4 rounded-xl text-xs text-slate-600 dark:text-slate-300 leading-relaxed border border-slate-200 dark:border-slate-800 markdown-body max-h-[250px] overflow-y-auto">
                                                <ReactMarkdown>{res.aiFeedback}</ReactMarkdown>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })() : (
                        <div className="bg-white dark:bg-slate-900 rounded-[30px] border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase tracking-widest font-black text-slate-400">
                                  <th className="px-6 py-4">Student</th>
                                  <th className="px-6 py-4">Assessment Count</th>
                                  <th className="px-6 py-4">Average Grade</th>
                                  <th className="px-6 py-4">Syllabus Path</th>
                                  <th className="px-6 py-4 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                {displayedStudents.length === 0 ? (
                                  <tr>
                                    <td colSpan={5} className="p-8 text-center text-xs text-slate-400 italic">No matching students found in system list.</td>
                                  </tr>
                                ) : displayedStudents.map((student, sIdx) => {
                                  const sR = teacherResults.filter(r => r.studentUid === student.uid);
                                  const sAvg = sR.length > 0 ? Math.round(sR.reduce((acc, r) => acc + (r.score / r.totalQuestions) * 100, 0) / sR.length) : null;
                                  return (
                                    <tr key={`student-row-${student.uid}-${sIdx}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                                      <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                          <img src={student.photoURL || 'https://api.dicebear.com/7.x/identicon/svg?seed=' + student.uid} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 pointer-events-none" />
                                          <div className="text-left">
                                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{student.displayName}</p>
                                            <p className="text-[10px] text-slate-400 font-mono">{student.email}</p>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-6 py-4 text-left">
                                        <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                                          {sR.length} Quizzes taken
                                        </span>
                                      </td>
                                      <td className="px-6 py-4 text-left">
                                        {sAvg !== null ? (
                                          <span className={`font-mono text-xs font-black ${sAvg >= 80 ? 'text-emerald-500' : sAvg >= 50 ? 'text-indigo-500' : 'text-rose-500'}`}>
                                            {sAvg}%
                                          </span>
                                        ) : (
                                          <span className="text-slate-300 text-xs">-</span>
                                        )}
                                      </td>
                                      <td className="px-6 py-4 text-left">
                                        <span className="text-[10px] font-black uppercase tracking-wider bg-slate-50 dark:bg-slate-800 text-slate-500 px-2.5 py-1 rounded">
                                          {student.studentCategory || 'General syllabus'}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-2">
                                          <button 
                                            onClick={() => setSelectedTrackStudent(student)}
                                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-lg transition-all"
                                          >
                                            Track Progress
                                          </button>
                                          <button 
                                            onClick={() => {
                                              setSelectedChatStudentUid(student.uid);
                                              setTeacherDashboardTab('messages');
                                            }}
                                            className="p-1.5 bg-slate-50 hover:bg-slate-100 dark:hover:bg-slate-700 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg transition-all"
                                            title="Direct Message"
                                          >
                                            <MessageSquare className="w-4 h-4" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })()}

                {/* Tab: Class Performance Analytics */}
                {teacherDashboardTab === 'analytics' && (() => {
                  const teacherResults = quizResults.filter(r => r.teacherUid === user?.uid);
                  
                  // Group results by Quiz ID to show analytics per quiz
                  const quizPerformanceList = new Map<string, { title: string, sum: number, count: number, passCount: number }>();
                  teacherResults.forEach(res => {
                    const qId = res.quizId || 'exam_practice';
                    const score = (res.score / res.totalQuestions) * 100;
                    
                    if (!quizPerformanceList.has(qId)) {
                      quizPerformanceList.set(qId, {
                        title: res.quizId ? `Quiz ID: ${res.quizId.substring(0, 8)}` : 'Practice Exam Module',
                        sum: 0,
                        count: 0,
                        passCount: 0
                      });
                    }
                    const qData = quizPerformanceList.get(qId)!;
                    qData.sum += score;
                    qData.count += 1;
                    if (score >= 50) qData.passCount += 1;
                    quizPerformanceList.set(qId, qData);
                  });

                  const performanceArray = Array.from(quizPerformanceList.values()).map(q => ({
                    title: q.title,
                    avgScore: Math.round(q.sum / q.count),
                    passRate: Math.round((q.passCount / q.count) * 100),
                    takers: q.count
                  }));

                  return (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
                        {/* Overall chart */}
                        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-8 rounded-[36px] shadow-sm transition-colors duration-300">
                          <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-slate-800 dark:text-slate-100">
                            <TrendingUp className="w-5 h-5 text-indigo-600" /> Class Performance Trend
                          </h3>
                          <TeacherAnalytics results={quizResults} teacherUid={user?.uid || ''} />
                        </div>

                        {/* Quiz performance summary stats */}
                        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-8 rounded-[36px] shadow-sm transition-colors duration-300">
                          <h3 className="text-lg font-bold mb-4 text-slate-800 dark:text-slate-100">Assessment Summary</h3>
                          <p className="text-slate-500 text-xs mb-6 font-medium">Course assessments performance metric breakdown.</p>
                          
                          {performanceArray.length === 0 ? (
                            <p className="text-xs text-slate-400 italic text-center py-10">No quizzes administered or submitted yet.</p>
                          ) : (
                            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                              {performanceArray.map((perf, index) => (
                                <div key={`quiz-perf-${index}`} className="p-4 bg-slate-55 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                                  <div className="flex justify-between items-start">
                                    <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate max-w-[150px]">{perf.title}</h4>
                                    <span className="text-[10px] font-mono text-slate-400 font-bold">{perf.takers} test takes</span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <div>
                                      <p className="text-[9px] uppercase font-black text-slate-400">Class Avg</p>
                                      <p className="text-sm font-black text-indigo-600 dark:text-indigo-400">{perf.avgScore}%</p>
                                    </div>
                                    <div>
                                      <p className="text-[9px] uppercase font-black text-slate-400">Pass Rate</p>
                                      <p className="text-sm font-black text-emerald-600 dark:text-emerald-400">{perf.passRate}%</p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })()}

                {/* Tab: Direct Student Support & Communication Center */}
                {teacherDashboardTab === 'messages' && (() => {
                  const activeChatStudentUid = selectedChatStudentUid;
                  const currentChattingStudentObj = allStudents.find(s => s.uid === activeChatStudentUid);

                  // Group recent direct messages dynamically to list chat-able students in the sidebar
                  const receivedMessagesList = messages.filter(m => m.recipientUid === user?.uid);
                  const senderUidsMap = new Map<string, Timestamp>();
                  receivedMessagesList.forEach(m => {
                    if (!senderUidsMap.has(m.senderUid)) {
                      senderUidsMap.set(m.senderUid, m.createdAt);
                    }
                  });

                  const messagingStudentsUids = Array.from(senderUidsMap.keys());
                  const sortedSidebarStudents = allStudents
                    .filter(stu => messagingStudentsUids.includes(stu.uid) || stu.uid === activeChatStudentUid)
                    .sort((a,b) => {
                      const timeA = senderUidsMap.get(a.uid)?.toMillis() || 0;
                      const timeB = senderUidsMap.get(b.uid)?.toMillis() || 0;
                      return timeB - timeA;
                    });

                  return (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-3 gap-8 h-[600px] text-left">
                      {/* Left Pane: Student Sidebar */}
                      <div className="col-span-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[36px] flex flex-col overflow-hidden shadow-sm transition-colors duration-300">
                        <div className="p-6 border-b border-slate-200 dark:border-slate-800">
                          <h3 className="font-bold text-slate-800 dark:text-slate-100">Student Inbox</h3>
                          <p className="text-[10px] text-slate-400 font-medium mt-1">Select a student user below to load correspondence.</p>
                        </div>
                        <div className="overflow-y-auto flex-1 p-4 space-y-2">
                          {sortedSidebarStudents.length === 0 ? (
                            <div className="p-8 text-center text-xs text-slate-400">
                              <p>No active messages yet.</p>
                              <p className="text-[10px] mt-2 italic text-indigo-500 font-bold">Go to Student Tracker to proactively launch discussions with any scholar! 👋</p>
                            </div>
                          ) : sortedSidebarStudents.map((student, sIdx) => {
                            const isSelected = activeChatStudentUid === student.uid;
                            return (
                              <div
                                key={`sidebar-student-${student.uid}-${sIdx}`}
                                onClick={() => {
                                  setSelectedChatStudentUid(student.uid);
                                }}
                                className={`p-3 rounded-2xl flex items-center justify-between cursor-pointer border transition-all ${
                                  isSelected 
                                    ? 'bg-indigo-50 border-indigo-100 dark:bg-indigo-950/40 dark:border-indigo-900' 
                                    : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="flex items-center gap-3 truncate">
                                  <img src={student.photoURL || 'https://api.dicebear.com/7.x/identicon/svg?seed=' + student.uid} className="w-8 h-8 rounded-full" />
                                  <div className="truncate text-left">
                                    <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate">{student.displayName}</h4>
                                    <p className="text-[9px] text-slate-400 truncate">{student.studentCategory || 'General learning'}</p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Pane: Real-time correspondence chat */}
                      <div className="col-span-1 md:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[36px] flex flex-col justify-between overflow-hidden shadow-sm transition-colors duration-300">
                        {currentChattingStudentObj ? (
                          <>
                            {/* Chat Header */}
                            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/40 transition-colors duration-300">
                              <div className="flex items-center gap-3">
                                <img src={currentChattingStudentObj.photoURL || 'https://api.dicebear.com/7.x/identicon/svg?seed=' + currentChattingStudentObj.uid} className="w-10 h-10 rounded-full" />
                                <div className="text-left">
                                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">{currentChattingStudentObj.displayName}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono font-bold leading-none mt-1">Syllabus: {currentChattingStudentObj.studentCategory || 'General syllabus'}</p>
                                </div>
                              </div>
                              <button
                                onClick={() => setSelectedTrackStudent(currentChattingStudentObj)}
                                className="px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg text-[10px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 transition-all border border-slate-200 dark:border-slate-700"
                              >
                                Examine Grades
                              </button>
                            </div>

                            {/* Chat History Pane */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[380px]">
                              {conversationMessages.length === 0 ? (
                                <div className="p-12 text-center text-xs text-slate-400 italic">No message exchange history found. Send a direct greeting text to start correspondence! 👋</div>
                              ) : conversationMessages.map((msg, index) => {
                                const isMe = msg.senderUid === user?.uid;
                                const msgDate = msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now';
                                return (
                                  <div key={`convo-msg-${msg.id}-${index}`} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`p-4 rounded-3xl max-w-[75%] text-xs shadow-xs ${
                                      isMe 
                                        ? 'bg-indigo-600 text-white rounded-tr-none text-left' 
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none border border-slate-200 dark:border-slate-700 text-left'
                                    }`}>
                                      <p className="leading-relaxed font-semibold">{msg.text}</p>
                                      <span className={`block text-[9px] mt-2 font-black font-mono text-right leading-none ${isMe ? 'text-indigo-200' : 'text-slate-400'}`}>
                                        {msgDate}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Input Form Box */}
                            <form 
                              onSubmit={async (e) => {
                                e.preventDefault();
                                if (!teacherMessageInputText.trim()) return;
                                const textToSend = teacherMessageInputText.trim();
                                setTeacherMessageInputText('');
                                await handleSendDirectMessage(currentChattingStudentObj.uid, textToSend);
                              }}
                              className="p-5 border-t border-slate-100 dark:border-slate-800 flex gap-2.5 items-center"
                            >
                              <input
                                type="text"
                                placeholder={`Write a message response to ${currentChattingStudentObj.displayName}...`}
                                value={teacherMessageInputText}
                                onChange={(e) => setTeacherMessageInputText(e.target.value)}
                                className="flex-1 bg-slate-50 dark:bg-slate-800 rounded-2xl px-5 py-3 border border-slate-200 dark:border-slate-800 text-xs outline-none focus:border-indigo-300 dark:text-slate-100"
                              />
                              <button 
                                type="submit" 
                                className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl transition-all shadow-md active:scale-95 shrink-0"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </form>
                          </>
                        ) : (
                          <div className="p-24 text-center text-slate-300 dark:text-slate-500 italic flex-1 flex flex-col justify-center items-center gap-4">
                            <MessageSquare className="w-16 h-16 text-slate-200 dark:text-slate-800 animate-pulse" />
                            <div>
                              <p className="text-sm font-bold text-slate-500">No student selected</p>
                              <p className="text-xs text-slate-400 mt-1">Select an active chat student on the left sidebar to start messaging.</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })()}
              </motion.div>
            ) : activeView === 'groups' ? (
              <motion.div 
                key="groups-workspace"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Heading */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-3">
                      <Users className="w-8 h-8 text-indigo-600 dark:text-indigo-400" /> Study Groups
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Create or join peer study rooms, ask questions, share answers, and collaborate.</p>
                  </div>

                  {activeGroupId ? (
                    <button 
                      onClick={() => { setActiveGroupId(null); setActiveDiscussionId(null); }}
                      className="px-6 py-3 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 rounded-2xl font-bold flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-800"
                    >
                      ← Back to Groups
                    </button>
                  ) : (
                    <button 
                      onClick={() => setShowCreateGroupModal(true)}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg"
                    >
                      <Plus className="w-5 h-5" /> Launch Study Group
                    </button>
                  )}
                </div>

                {/* Create Study Group Modal */}
                {showCreateGroupModal && (
                  <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-[100] p-4">
                    <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white dark:bg-slate-900 p-8 rounded-[36px] border border-slate-100 dark:border-slate-800 shadow-2xl w-full max-w-lg space-y-6">
                      <div className="flex justify-between items-center">
                        <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <Users className="w-5 h-5 text-indigo-600" /> Start a Study Group
                        </h3>
                        <button onClick={() => setShowCreateGroupModal(false)} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full transition-all text-slate-400"><X className="w-5 h-5" /></button>
                      </div>
                      <form onSubmit={async (e) => {
                        e.preventDefault();
                        const data = new FormData(e.currentTarget);
                        const name = data.get('name') as string;
                        const desc = data.get('desc') as string;
                        const cat = data.get('category') as string;
                        if (name.trim() && desc.trim()) {
                          await handleCreateStudyGroup(name, desc, cat || 'General');
                          setShowCreateGroupModal(false);
                        }
                      }} className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Group Name</label>
                          <input name="name" required placeholder="e.g. WAEC Math Revision, Quantum Mechanics Study Crew" className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl px-4 py-3 border border-slate-200 dark:border-slate-800 text-sm outline-none focus:border-indigo-500 dark:text-slate-100" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Description</label>
                          <textarea name="desc" required rows={3} placeholder="What is the focus of this study group?" className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl px-4 py-3 border border-slate-200 dark:border-slate-800 text-sm outline-none focus:border-indigo-500 dark:text-slate-100" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Subject / Category</label>
                          <input name="category" required placeholder="e.g. Mathematics, Sciences, Arts" className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl px-4 py-3 border border-slate-200 dark:border-slate-800 text-sm outline-none focus:border-indigo-55 dark:text-slate-100" />
                        </div>
                        <button type="submit" className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm transition-all shadow-lg">
                          Create Group Room
                        </button>
                      </form>
                    </motion.div>
                  </div>
                )}

                {!activeGroupId ? (
                  <div className="space-y-6">
                    <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-3xl shadow-sm">
                      <div className="relative w-full md:max-w-md">
                        <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                        <input 
                          type="text" 
                          placeholder="Search study groups..." 
                          value={groupSearchQuery} 
                          onChange={(e) => setGroupSearchQuery(e.target.value)} 
                          className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl pl-11 pr-4 py-2.5 text-sm outline-none border border-transparent focus:border-indigo-300 dark:text-slate-100"
                        />
                      </div>
                      <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto py-1">
                        {['All', 'Joined', 'My Created'].map((tab) => (
                          <button
                            key={tab}
                            onClick={() => setGroupFilterTab(tab)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                              groupFilterTab === tab 
                                ? 'bg-indigo-600 text-white shadow-md' 
                                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-355 dark:hover:bg-slate-700'
                            }`}
                          >
                            {tab === 'All' ? 'All Groups' : tab === 'Joined' ? 'Joined Groups' : 'My Groups'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(() => {
                      const filtered = studyGroups.filter(g => {
                        const matchesSearch = g.name?.toLowerCase().includes(groupSearchQuery.toLowerCase()) || g.description?.toLowerCase().includes(groupSearchQuery.toLowerCase());
                        if (!matchesSearch) return false;
                        if (groupFilterTab === 'Joined') return g.members?.includes(user?.uid || '');
                        if (groupFilterTab === 'My Created') return g.createdByUid === user?.uid;
                        return true;
                      });

                      if (filtered.length === 0) {
                        return (
                          <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-100 dark:border-slate-800 p-20 text-center">
                            <Users className="w-16 h-16 text-slate-300 dark:text-slate-655 mx-auto mb-4" />
                            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">No study groups found</h3>
                            <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Start a brand new study group to collaborate with colleagues!</p>
                          </div>
                        );
                      }

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {filtered.map((group, idx) => {
                            const isMember = group.members?.includes(user?.uid || '');
                            const isCreator = group.createdByUid === user?.uid;
                            const isTeacherOrAdmin = profile.role === 'teacher' || isAdmin;
                            return (
                              <div key={`group-card-${group.id}-${idx}`} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-[32px] p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between h-full relative overflow-hidden">
                                <div>
                                  <div className="flex justify-between items-start gap-2 mb-3">
                                    <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider font-mono">
                                      {group.category || 'Study Club'}
                                    </span>
                                    {isCreator && (
                                      <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-[9px] font-bold px-2 py-0.5 rounded">
                                        Owner
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2 truncate">{group.name}</h3>
                                  <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed mb-6 line-clamp-3">{group.description}</p>
                                </div>

                                <div className="space-y-4">
                                  <div className="flex justify-between items-center text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-50 dark:border-slate-800 pt-4">
                                    <span className="font-bold flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {group.members?.length || 0} {group.members?.length === 1 ? 'member' : 'members'}</span>
                                    <span>By {group.createdByName?.split(' ')[0]}</span>
                                  </div>

                                  <div className="flex gap-2 w-full pt-1">
                                    {isMember ? (
                                      <>
                                        <button 
                                          onClick={() => setActiveGroupId(group.id)}
                                          className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow text-center"
                                        >
                                          Enter Workspace
                                        </button>
                                        <button 
                                          onClick={() => handleLeaveStudyGroup(group.id)}
                                          className="px-3 py-2.5 bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold transition-all"
                                          title="Leave Study Group"
                                        >
                                          Leave
                                        </button>
                                      </>
                                    ) : (
                                      <button 
                                        onClick={() => handleJoinStudyGroup(group.id)}
                                        className="w-full py-2.5 bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-600 dark:hover:text-white rounded-xl text-xs font-bold transition-all text-center"
                                      >
                                        Join Group
                                      </button>
                                    )}

                                    {(isCreator || isTeacherOrAdmin) && (
                                      <button 
                                        onClick={() => handleDeleteStudyGroup(group.id)}
                                        className="p-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-900/50 rounded-xl transition-all"
                                        title="Delete Study Group (Moderator)"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  (() => {
                    const activeGroup = studyGroups.find(g => g.id === activeGroupId);
                    if (!activeGroup) return <p className="text-slate-400 font-mono">Loading study group...</p>;
                    const isMember = activeGroup.members?.includes(user?.uid || '');

                    return (
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                        {/* Left column info */}
                        <div className="space-y-6">
                          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[32px] p-6 shadow-sm">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1 font-mono">Active Study Group</span>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-101 mb-2">{activeGroup.name}</h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6">{activeGroup.description}</p>

                            <div className="space-y-4 pt-4 border-t border-slate-50 dark:border-slate-800">
                              <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-400">Subject Category</span>
                                <span className="font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 px-2.5 py-0.5 rounded-md font-mono">{activeGroup.category || 'General'}</span>
                              </div>
                              <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-400 font-bold">Creator / Owner</span>
                                <span className="font-bold text-slate-707 dark:text-slate-300">{activeGroup.createdByName}</span>
                              </div>
                              <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-400">Total Members</span>
                                <span className="font-bold text-indigo-600 dark:text-indigo-400">{activeGroup.members?.length || 0} members</span>
                              </div>
                            </div>

                            <div className="mt-6">
                              {!isMember ? (
                                <button 
                                  onClick={() => handleJoinStudyGroup(activeGroup.id)}
                                  className="w-full py-3 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-xs font-bold transition-all shadow"
                                >
                                  Join Group
                                </button>
                              ) : (
                                <button 
                                  onClick={() => handleLeaveStudyGroup(activeGroup.id)}
                                  className="w-full py-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-xl text-xs font-bold transition-all"
                                >
                                  Leave Study Group
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[32px] p-6 shadow-sm">
                            <h4 className="font-black text-slate-400 dark:text-slate-500 uppercase text-[10px] tracking-widest mb-4 flex items-center gap-2 font-mono">
                              <Users className="w-4 h-4 text-emerald-500" /> Member Roster
                            </h4>
                            <div className="space-y-3 max-h-[220px] overflow-y-auto">
                              {activeGroup.members?.length === 0 && <p className="text-slate-400 text-xs italic">No members yet.</p>}
                              {activeGroup.members?.slice(0, 15).map((mUid, rIdx) => {
                                const isCreator = mUid === activeGroup.createdByUid;
                                return (
                                  <div key={`member-roster-${mUid}-${rIdx}`} className="flex items-center gap-2.5">
                                    <div className="w-6 h-6 bg-indigo-100 dark:bg-slate-800 text-indigo-610 dark:text-indigo-400 rounded-lg flex items-center justify-center font-bold text-[10px]">
                                      {isCreator ? '👑' : '👤'}
                                    </div>
                                    <span className="text-xs text-slate-700 dark:text-slate-300 font-medium truncate">
                                      {mUid === user?.uid ? 'You' : isCreator ? 'Creator' : `Student ID: ${mUid.substring(0, 7)}`}
                                    </span>
                                  </div>
                                );
                              })}
                              {activeGroup.members && activeGroup.members.length > 15 && (
                                <p className="text-[10px] text-slate-400 italic font-mono">And {activeGroup.members.length - 15} more...</p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right column active forum discussions */}
                        <div className="lg:col-span-2">
                          {!isMember ? (
                            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-[32px] p-10 text-center space-y-4">
                              <Lock className="w-12 h-12 text-amber-500 mx-auto" />
                              <h3 className="text-lg font-bold text-amber-900 dark:text-amber-400">Discussion forum is locked</h3>
                              <p className="text-xs text-amber-707 dark:text-amber-500 max-w-sm mx-auto">Only joined members can view the discussions board, post files, ask homework queries, and reply to posts.</p>
                              <button 
                                onClick={() => handleJoinStudyGroup(activeGroup.id)}
                                className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow"
                              >
                                Join Group
                              </button>
                            </div>
                          ) : (
                            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[32px] p-6 shadow-sm space-y-6">
                              {!activeDiscussionId ? (
                                <div className="space-y-6">
                                  <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
                                    <div>
                                      <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">Discussion Forum</h3>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">Ask homework questions, share PDF resources, and aid schoolfellows.</p>
                                    </div>
                                    <button 
                                      onClick={() => setShowNewDiscussionForm(!showNewDiscussionForm)}
                                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow"
                                    >
                                      {showNewDiscussionForm ? 'Cancel Form' : 'Start Topic'}
                                    </button>
                                  </div>

                                  {showNewDiscussionForm && (
                                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="bg-slate-50 dark:bg-slate-800 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
                                      <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">Start a Discussion Topic</h4>
                                      <form onSubmit={async (e) => {
                                        e.preventDefault();
                                        const d = new FormData(e.currentTarget);
                                        const tit = d.get('title') as string;
                                        const co = d.get('content') as string;
                                        if (tit.trim() && co.trim()) {
                                          await handleCreateGroupDiscussion(activeGroup.id, tit, co);
                                          setShowNewDiscussionForm(false);
                                        }
                                      }} className="space-y-3">
                                        <input name="title" required placeholder="Topic Title / Question summary" className="w-full px-4 py-2 bg-white dark:bg-slate-900 text-sm border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-indigo-400 dark:text-slate-100" />
                                        <textarea name="content" required rows={3} placeholder="Provide details. You can copy URLs for books, shared notes Google Drive links, homework photos, etc." className="w-full px-4 py-3 bg-white dark:bg-slate-900 text-sm border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-indigo-400 dark:text-slate-110" />
                                        <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow">Post Topic</button>
                                      </form>
                                    </motion.div>
                                  )}

                                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                                    {groupDiscussions.length === 0 ? (
                                      <div className="p-10 text-center text-slate-400">
                                        <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-35" />
                                        <p className="text-xs">No discussions listed yet. Share details and inspire the first chat!</p>
                                      </div>
                                    ) : (
                                      groupDiscussions.map((disc, idx) => {
                                        const hasLiked = disc.likes?.includes(user?.uid || '');
                                        const isCreatorOrMod = disc.authorUid === user?.uid || activeGroup.createdByUid === user?.uid || profile.role === 'teacher' || isAdmin;
                                        return (
                                          <div key={`disc-${disc.id || 'idx'}-${idx}`} className="p-5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100/50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-3xl transition-all cursor-pointer" onClick={() => setActiveDiscussionId(disc.id)}>
                                            <div className="flex justify-between items-start gap-2 mb-2">
                                              <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 bg-indigo-50 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 rounded-lg flex items-center justify-center font-bold text-[10px]">
                                                  {disc.authorName ? disc.authorName[0] : '?'}
                                                </div>
                                                <div>
                                                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">{disc.authorName} • {disc.authorRole}</span>
                                                </div>
                                              </div>
                                              {isCreatorOrMod && (
                                                <button onClick={(e) => { e.stopPropagation(); handleDeleteGroupDiscussion(disc.id); }} className="hover:text-red-500 text-slate-400 transition-colors p-1" title="Moderate Post">
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              )}
                                            </div>
                                            <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 hover:text-indigo-600 transition-colors mb-1">{disc.title}</h4>
                                            <p className="text-slate-600 dark:text-slate-300 text-xs lines-clamp-2 line-clamp-2 leading-relaxed mb-4">{disc.content}</p>
                                            
                                            <div className="flex justify-between items-center text-[11px] text-slate-400">
                                              <span>{disc.createdAt?.toDate ? disc.createdAt.toDate().toLocaleDateString() : (disc.createdAt instanceof Date ? disc.createdAt.toLocaleDateString() : 'Just now')}</span>
                                              <div className="flex gap-4" onClick={e => e.stopPropagation()}>
                                                <button onClick={() => handleLikeGroupDiscussion(disc.id)} className={`flex items-center gap-1 ${hasLiked ? 'text-indigo-600 font-bold' : 'hover:text-indigo-500'}`}>
                                                  <ThumbsUp className={`w-3.5 h-3.5 ${hasLiked ? 'fill-indigo-600 text-indigo-600' : ''}`} /> {disc.likes?.length || 0}
                                                </button>
                                                <span className="font-bold text-indigo-600 flex items-center gap-1 border-b border-transparent">
                                                  <MessageSquare className="w-3.5 h-3.5" /> Discuss
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })
                                    )}
                                  </div>
                                </div>
                              ) : (
                                (() => {
                                  const topic = groupDiscussions.find(d => d.id === activeDiscussionId);
                                  if (!topic) return <p className="text-slate-400">Topic loading...</p>;
                                  const hasLiked = topic.likes?.includes(user?.uid || '');

                                  return (
                                    <div className="space-y-6">
                                      <button 
                                        onClick={() => setActiveDiscussionId(null)}
                                        className="text-indigo-606 text-indigo-600 dark:text-indigo-400 text-xs font-bold hover:underline flex items-center gap-1.5"
                                      >
                                        ← Back to index
                                      </button>

                                      <div className="bg-slate-50 dark:bg-slate-800 p-6 rounded-[28px] border border-slate-155 dark:border-slate-800 space-y-4">
                                        <div className="flex justify-between items-start">
                                          <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-indigo-50 dark:bg-slate-800 rounded-xl flex items-center justify-center font-bold text-indigo-600 shrink-0 text-sm">
                                              {topic.authorName ? topic.authorName[0] : '?'}
                                            </div>
                                            <div>
                                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-none mb-1">{topic.authorName}</p>
                                              <p className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest">{topic.authorRole} • {topic.createdAt?.toDate ? topic.createdAt.toDate().toLocaleDateString() : (topic.createdAt instanceof Date ? topic.createdAt.toLocaleDateString() : 'Now')}</p>
                                            </div>
                                          </div>
                                          <button onClick={() => handleLikeGroupDiscussion(topic.id)} className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold ${hasLiked ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400'}`}>
                                            <ThumbsUp className={`w-3.5 h-3.5 ${hasLiked ? 'fill-indigo-600 text-indigo-600' : ''}`} /> {topic.likes?.length || 0}
                                          </button>
                                        </div>
                                        <div>
                                          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-110 mb-2">{topic.title}</h3>
                                          <p className="text-slate-700 text-slate-700 dark:text-slate-300 text-sm whitespace-pre-wrap leading-relaxed">{topic.content}</p>
                                        </div>
                                      </div>

                                      <div className="space-y-4 pt-4">
                                        <h4 className="font-bold text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">Responses</h4>
                                        <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                                          {discussionReplies.length === 0 ? (
                                            <p className="text-center text-slate-400 text-xs italic py-6">No discussions active. Help peer students by writing the first reply!</p>
                                          ) : (
                                            discussionReplies.map((reply, rIdx) => {
                                              const isAuthorOrMod = reply.authorUid === user?.uid || activeGroup.createdByUid === user?.uid || profile.role === 'teacher' || isAdmin;
                                              const isReplyRoleTeacher = reply.authorRole === 'teacher';
                                              return (
                                                <div key={`reply-item-${reply.id || rIdx}-${rIdx}`} className="flex gap-3">
                                                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-white text-[11px] shrink-0 ${isReplyRoleTeacher ? 'bg-emerald-500' : 'bg-indigo-500'}`}>
                                                    {reply.authorName ? reply.authorName[0] : '?'}
                                                  </div>
                                                  <div className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl relative group">
                                                    <div className="flex justify-between items-start mb-1">
                                                      <div>
                                                        <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide mr-1.5">{reply.authorName}</span>
                                                        {isReplyRoleTeacher && (
                                                          <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400 text-[8px] font-black uppercase px-1 rounded">Teacher</span>
                                                        )}
                                                      </div>
                                                      <div className="flex items-center gap-1.5">
                                                        <span className="text-[9px] text-slate-400">{reply.createdAt?.toDate ? reply.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (reply.createdAt instanceof Date ? reply.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now')}</span>
                                                        {isAuthorOrMod && (
                                                          <button onClick={() => handleDeleteGroupReply(reply.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 text-slate-400 transition-all leading-none" title="Delete reply (Admin/Mod)">
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                          </button>
                                                        )}
                                                      </div>
                                                    </div>
                                                    <p className="text-slate-655 text-slate-600 dark:text-slate-300 text-xs">{reply.content}</p>
                                                  </div>
                                                </div>
                                              );
                                            })
                                          )}
                                        </div>
                                      </div>

                                      <form onSubmit={async (e) => {
                                        e.preventDefault();
                                        const text = (new FormData(e.currentTarget)).get('message') as string;
                                        if (text.trim()) {
                                          await handleCreateGroupReply(topic.id, text);
                                          e.currentTarget.reset();
                                        }
                                      }} className="flex gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl shadow">
                                        <input name="message" required placeholder="Type reply or resource link..." className="flex-1 bg-transparent px-4 py-2 outline-none text-xs dark:text-slate-100" />
                                        <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-700 transition-all flex items-center gap-1">
                                          <Send className="w-3.5 h-3.5" /> Reply
                                        </button>
                                      </form>
                                    </div>
                                  );
                                })()
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </motion.div>
            ) : (
              <motion.div 
                key="course"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* Live Session Banner */}
                {(() => {
                  const activeLiveCourse = courses.find(c => c.id === activeCourseId);
                  if (!activeLiveCourse || !isCourseActivelyLive(activeLiveCourse, liveClock)) return null;
                  const isCourseHost = profile.role === 'teacher' && activeLiveCourse.teacherUid === user?.uid;
                  const isJoined = joinedLiveCourseId === activeLiveCourse.id;
                  const mode = activeLiveCourse.liveMode || (activeLiveCourse.liveUrl === '__camera__' ? 'studio' : 'link');
                  const modeLabel = mode === 'studio' ? 'Whiteboard Studio' : mode === 'storage_video' ? 'Streaming Video' : 'Video Link';
                  const ytEmbed = mode === 'link' ? getYouTubeEmbedUrl(activeLiveCourse.liveUrl) : null;
                  const isDirectLinkVideo = mode === 'link' && isDirectVideoUrl(activeLiveCourse.liveUrl);

                  return (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      className="bg-rose-600 rounded-[32px] p-5 sm:p-6 text-white shadow-xl shadow-rose-100 flex flex-col gap-5 overflow-hidden relative"
                    >
                      <div className="w-full flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
                            <Radio className="w-6 h-6 text-white animate-pulse" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h3 className="text-lg font-black tracking-tight leading-none">LIVE NOW</h3>
                              <span className="bg-white/20 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest">
                                {modeLabel}
                              </span>
                              <span className="bg-black/25 px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1">
                                <Eye className="w-3 h-3" /> {liveViewerCount}
                              </span>
                            </div>
                            <p className="text-rose-100 text-xs font-medium truncate">
                              {activeLiveCourse.liveTitle || `Live class hosted by ${activeLiveCourse.teacherName || 'teacher'}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          {isCourseHost ? (
                            <button
                              type="button"
                              onClick={() => handleUpdateLiveStatus(false, undefined, activeLiveCourse.id)}
                              className="px-6 py-2.5 bg-white text-rose-600 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg hover:bg-rose-50 transition-all flex items-center gap-2"
                            >
                              <StopCircle className="w-4 h-4" /> End Session
                            </button>
                          ) : (
                            <>
                              {isJoined ? (
                                <button
                                  type="button"
                                  onClick={() => handleLeaveLiveSession(activeLiveCourse.id)}
                                  className="px-6 py-2.5 bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2"
                                >
                                  <LogOut className="w-4 h-4" /> Leave Session
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleJoinLiveSession(activeLiveCourse.id)}
                                  className="px-6 py-2.5 bg-white text-rose-600 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg hover:bg-rose-50 transition-all flex items-center gap-2"
                                >
                                  <PlayCircle className="w-4 h-4" /> Join Session
                                </button>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLiveStatus(false, undefined, activeLiveCourse.id)}
                                  className="px-4 py-2.5 bg-slate-900/90 hover:bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1.5"
                                >
                                  <StopCircle className="w-3.5 h-3.5" /> Stop (Admin)
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {(isCourseHost || isJoined) && (
                        <div className="w-full relative z-10 space-y-3">
                          {mode === 'studio' && (
                            <>
                              {isCourseHost && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setLiveStudioView('whiteboard')}
                                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${
                                      liveStudioView === 'whiteboard' ? 'bg-white text-rose-600 shadow' : 'bg-white/15 text-white hover:bg-white/25'
                                    }`}
                                  >
                                    <Pencil className="w-3.5 h-3.5" /> Whiteboard
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setLiveStudioView('screen')}
                                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${
                                      liveStudioView === 'screen' ? 'bg-white text-rose-600 shadow' : 'bg-white/15 text-white hover:bg-white/25'
                                    }`}
                                  >
                                    <MonitorUp className="w-3.5 h-3.5" /> Share Screen
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setLiveStudioView('camera')}
                                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${
                                      liveStudioView === 'camera' ? 'bg-white text-rose-600 shadow' : 'bg-white/15 text-white hover:bg-white/25'
                                    }`}
                                  >
                                    <Camera className="w-3.5 h-3.5" /> Camera
                                  </button>
                                </div>
                              )}
                              {isCourseHost && liveStudioView === 'screen' ? (
                                <div className="space-y-2">
                                  <LiveScreenShare onStop={() => setLiveStudioView('whiteboard')} />
                                  <p className="text-[11px] text-rose-100/90 text-center">
                                    Screen share is a local presenter preview in this browser. Switch to the Whiteboard tab so watching students see your live drawings in real time.
                                  </p>
                                </div>
                              ) : isCourseHost && liveStudioView === 'camera' ? (
                                <div className="space-y-2">
                                  <LiveCamera compact onEnd={() => setLiveStudioView('whiteboard')} />
                                  <p className="text-[11px] text-rose-100/90 text-center">
                                    Camera is a local presenter preview. Use the Whiteboard tab to broadcast live drawings to connected students.
                                  </p>
                                </div>
                              ) : (
                                <LiveWhiteboard courseId={activeLiveCourse.id} isHost={isCourseHost} />
                              )}
                            </>
                          )}

                          {mode === 'storage_video' && activeLiveCourse.liveVideoUrl && (
                            <div className="bg-black rounded-3xl overflow-hidden shadow-2xl border-2 border-white/20">
                              <video
                                key={activeLiveCourse.liveVideoUrl}
                                src={activeLiveCourse.liveVideoUrl}
                                controls
                                autoPlay
                                playsInline
                                onEnded={() => {
                                  if (isCourseHost) {
                                    handleUpdateLiveStatus(false, undefined, activeLiveCourse.id);
                                    setLiveNotice('Video finished — live session stopped automatically.');
                                  }
                                }}
                                className="w-full max-h-[60vh] bg-black"
                              />
                            </div>
                          )}

                          {mode === 'link' && activeLiveCourse.liveUrl && (
                            ytEmbed ? (
                              <div className="space-y-2">
                                <div className="aspect-video w-full rounded-3xl overflow-hidden bg-black border-2 border-white/20 shadow-2xl">
                                  <iframe
                                    src={ytEmbed}
                                    title={activeLiveCourse.liveTitle || 'Live Stream'}
                                    className="w-full h-full"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                  />
                                </div>
                                {getSafeHttpUrl(activeLiveCourse.liveUrl) && (
                                  <div className="flex justify-end">
                                    <a
                                      href={getSafeHttpUrl(activeLiveCourse.liveUrl)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[11px] font-bold text-rose-100 hover:text-white underline inline-flex items-center gap-1"
                                    >
                                      Open original link <ArrowUpRight className="w-3.5 h-3.5" />
                                    </a>
                                  </div>
                                )}
                              </div>
                            ) : isDirectLinkVideo ? (
                              <div className="bg-black rounded-3xl overflow-hidden shadow-2xl border-2 border-white/20">
                                <video
                                  key={activeLiveCourse.liveUrl}
                                  src={activeLiveCourse.liveUrl}
                                  controls
                                  autoPlay
                                  playsInline
                                  onEnded={() => {
                                    if (isCourseHost) {
                                      handleUpdateLiveStatus(false, undefined, activeLiveCourse.id);
                                      setLiveNotice('Video finished — live session stopped automatically.');
                                    }
                                  }}
                                  className="w-full max-h-[60vh] bg-black"
                                />
                              </div>
                            ) : (
                              <div className="bg-white/15 backdrop-blur-md rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 border border-white/20">
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white">External Live Meeting Link</p>
                                  <p className="text-[11px] text-rose-100 truncate max-w-md">{activeLiveCourse.liveUrl}</p>
                                </div>
                                {getSafeHttpUrl(activeLiveCourse.liveUrl) ? (
                                  <a
                                    href={getSafeHttpUrl(activeLiveCourse.liveUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-6 py-2.5 bg-white text-rose-600 rounded-xl font-black text-xs uppercase tracking-wider hover:bg-rose-50 transition-all shadow-lg flex items-center gap-2 shrink-0"
                                  >
                                    <PlayCircle className="w-4 h-4" /> Open Stream
                                  </a>
                                ) : (
                                  <span className="px-4 py-2 bg-white/20 text-white rounded-xl font-bold text-xs">Invalid Link</span>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      )}
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />
                    </motion.div>
                  );
                })()}

                {/* Tab Switcher */}
                        <div className="flex border-b border-slate-100 dark:border-slate-800 mb-6 items-center justify-between overflow-x-auto no-scrollbar">
                          <div className="flex">
                            <button 
                              onClick={() => setCourseTab('content')}
                              className={`px-6 py-4 font-bold text-sm transition-all border-b-2 whitespace-nowrap ${courseTab === 'content' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                            >
                              Course Content
                            </button>
                            <button 
                              onClick={() => setCourseTab('forum')}
                              className={`px-6 py-4 font-bold text-sm transition-all border-b-2 whitespace-nowrap ${courseTab === 'forum' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                            >
                              Discussion Forum
                            </button>
                          </div>
                          
                          {courseTab === 'content' && profile?.role === 'student' && (
                            <div className="flex items-center gap-2 pr-4">
                              {isGeneratingCourse ? (
                                <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-800/70 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 animate-pulse border border-slate-100 dark:border-slate-800">
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Compiling Roadmap...
                                </div>
                              ) : (
                                <button 
                                  onClick={() => {
                                    const course = courses.find(c => c.id === activeCourseId);
                                    if (course) handleDownloadCoursePDF(course);
                                  }}
                                  className="px-4 py-2 bg-indigo-600 hover:bg-slate-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-lg shadow-indigo-100 dark:shadow-none"
                                >
                                  <Download className="w-3.5 h-3.5" /> 
                                  {profile.isPremium ? 'Export Syllabus' : 'Premium Export'}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                {courseTab === 'content' ? (() => {
                  const activeCourse = courses.find(c => c.id === activeCourseId);
                  const isPremiumLocked = activeCourse?.isPremium && 
                                          profile?.role === 'student' && 
                                          !subscriptions.includes(activeCourseId || '');
                  
                  if (isPremiumLocked) {
                    return (
                      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[40px] p-12 text-center max-w-2xl mx-auto shadow-2xl relative overflow-hidden font-sans">
                        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
                        <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 rounded-[30px] flex items-center justify-center mx-auto mb-6 shadow-md shadow-indigo-100 dark:shadow-none/50">
                          <Lock className="w-10 h-10 animate-bounce text-indigo-600 dark:text-indigo-400" />
                        </div>
                        
                        <h3 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight mb-2">Premium Course Content</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto mb-8 font-medium">
                          This course contains premium video modules, companion study materials, AI summary assistants, and customized AI practice quizzes. Access requires a one-time enrollment subscription fee.
                        </p>

                        <div className="bg-indigo-50/50 dark:bg-slate-800/40 rounded-3xl p-6 border border-indigo-100/40 dark:border-slate-800 max-w-sm mx-auto mb-8 flex items-center justify-between">
                          <div className="text-left font-sans w-full">
                            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none block mb-1">Course Price</span>
                            <div className="flex items-center gap-1.5 justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="text-lg">💳</span>
                                <span className="text-2xl font-black text-indigo-950 dark:text-indigo-400">₦{(activeCourse?.priceNgn || 250).toLocaleString()} NGN</span>
                              </div>
                              <span className="text-[10px] bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider">Direct Pay</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-3 max-w-sm mx-auto">
                          <button
                            onClick={async () => {
                              if (!user || !activeCourse) return;
                              setIsSubmittingLesson(true);
                              try {
                                const res = await fetch(apiUrl('/api/buy-course'), {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    email: profile.email,
                                    courseId: activeCourse.id,
                                    priceNgn: activeCourse.priceNgn || 250,
                                    userId: user.uid,
                                    teacherUid: activeCourse.teacherUid
                                  })
                                });
                                const data = await res.json();
                                const safeUrl = getSafePaystackUrl(data.authorization_url);
                                if (safeUrl) {
                                  window.location.href = safeUrl;
                                } else {
                                  throw new Error(data.error || 'Failed to initiate course payment');
                                }
                              } catch (err: any) {
                                console.error("Course purchase failed:", err);
                                alert(err.message || "Failed to contact payment engine.");
                              } finally {
                                setIsSubmittingLesson(false);
                              }
                            }}
                            className="py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl tracking-wide transition-all shadow-xl active:scale-95 text-xs font-black uppercase font-sans flex items-center justify-center gap-1.5"
                          >
                            Pay with Paystack (₦{(activeCourse?.priceNgn || 250).toLocaleString()})
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left: Lessons & Questions */}
                    <div className="lg:col-span-2 space-y-8">
                      {activeLessonId && (
                        <div className="mb-0 bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-xl shadow-indigo-100 dark:shadow-none/20">
                          <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="text-xl font-bold flex items-center gap-2">
                              <PlayCircle className="text-indigo-600 w-6 h-6" /> 
                              {lessons.find(l => l.id === activeLessonId)?.title}
                            </h3>
                            <div className="flex items-center gap-2">
                              {/* PDF Download Summary Button */}
                              {profile?.role === 'student' && (() => {
                                const currentLesson = lessons.find(l => l.id === activeLessonId);
                                if (!currentLesson) return null;
                                const isGenerating = loadingSummaries[currentLesson.id || ''];
                                return (
                                  <button
                                    onClick={() => handleDownloadLessonPDF(currentLesson)}
                                    disabled={isGenerating}
                                    title={profile?.isPremium ? "Download PDF Summary" : "Premium Feature: Upgrade to Download PDF"}
                                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all h-10 ${
                                      profile?.isPremium 
                                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-900 cursor-pointer' 
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700 cursor-pointer'
                                    }`}
                                  >
                                    {isGenerating ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                      <FileText className="w-4 h-4" />
                                    )}
                                    <span className="hidden sm:inline">PDF Summary</span>
                                    {!profile?.isPremium && <Lock className="w-3 h-3 text-slate-400" />}
                                  </button>
                                );
                              })()}

                              {(() => {
                                const currentLesson = lessons.find(l => l.id === activeLessonId);
                                if (!currentLesson || !currentLesson.content) return null;
                                return (
                                  <button
                                    onClick={() => handleGenerateLessonAIQuiz(currentLesson.id || '', currentLesson.title, currentLesson.content || '')}
                                    disabled={isGeneratingAIQuiz}
                                    title="Generate and take a challenging AI practice quiz based directly on this lesson's concepts"
                                    className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all h-10 shadow-lg shadow-indigo-200 cursor-pointer disabled:opacity-50"
                                  >
                                    {isGeneratingAIQuiz ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                      <Sparkles className="w-4 h-4 text-indigo-200 animate-pulse" />
                                    )}
                                    <span>AI Practice Quiz</span>
                                  </button>
                                );
                              })()}

                              <button 
                                onClick={() => setActiveLessonId(null)}
                                className="w-10 h-10 bg-slate-50 dark:bg-slate-800 flex items-center justify-center rounded-xl text-slate-400 dark:text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </div>
                          </div>
                          {lessons.find(l => l.id === activeLessonId)?.type === 'video' ? (
                            <VideoPlayer 
                              url={lessons.find(l => l.id === activeLessonId)!.contentUrl} 
                              poster={lessons.find(l => l.id === activeLessonId)?.thumbnailUrl}
                              onComplete={() => handleLessonComplete(activeLessonId)}
                            />
                          ) : (
                            <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl overflow-hidden flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-slate-700">
                              {lessons.find(l => l.id === activeLessonId)?.thumbnailUrl && (
                                <img
                                  src={lessons.find(l => l.id === activeLessonId)!.thumbnailUrl}
                                  alt={lessons.find(l => l.id === activeLessonId)?.title || 'Lesson thumbnail'}
                                  className="w-full aspect-video object-cover border-b border-slate-200 dark:border-slate-700"
                                />
                              )}
                              <div className="p-10 flex flex-col items-center">
                              <div className="w-16 h-16 bg-white dark:bg-slate-900 rounded-2xl shadow-sm flex items-center justify-center mb-6">
                                <BookOpen className="text-indigo-600 w-8 h-8" />
                              </div>
                              <h4 className="text-xl font-bold mb-2">Resource Material</h4>
                              <p className="text-slate-500 mb-8 max-w-sm text-sm">Review the learning material to gain a deeper understanding of the concepts.</p>
                              <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
                                {getSafeHttpUrl(lessons.find(l => l.id === activeLessonId)?.contentUrl) ? (
                                  <a 
                                    href={getSafeHttpUrl(lessons.find(l => l.id === activeLessonId)!.contentUrl)} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200"
                                    onClick={() => handleLessonComplete(activeLessonId)}
                                  >
                                    Open Material
                                  </a>
                                ) : (
                                  <div className="px-6 py-3 bg-slate-200 text-slate-500 rounded-2xl font-bold text-sm italic">
                                    No material link attached
                                  </div>
                                )}
                                <button 
                                  onClick={() => {
                                    handleLessonComplete(activeLessonId);
                                    setActiveLessonId(null);
                                  }}
                                  className="px-8 py-3 bg-emerald-100 text-emerald-600 rounded-2xl font-bold shadow-sm"
                                >
                                  Mark Complete
                                </button>
                              </div>
                              </div>
                            </div>
                          )}

                          {lessons.find(l => l.id === activeLessonId)?.content && (
                            <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800">
                               <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Lesson Notes</h4>
                               <div className="prose prose-slate max-w-none prose-sm prose-p:text-slate-600 prose-headings:text-slate-900 prose-strong:text-slate-900 prose-a:text-indigo-600">
                                 <ReactMarkdown>
                                   {lessons.find(l => l.id === activeLessonId)!.content || ""}
                                 </ReactMarkdown>
                               </div>
                            </div>
                          )}
                        </div>
                      )}

                      <section>
                        <div className="flex justify-between items-center mb-6">
                          <h3 className="text-lg font-bold flex items-center gap-2">
                             <BookOpen className="text-indigo-600 w-5 h-5" /> Course Roadmap
                          </h3>
                          {profile.role === 'student' && lessons.length > 0 && (
                            <div className="flex items-center gap-3 bg-white dark:bg-slate-900 px-4 py-2 rounded-xl border border-slate-100 dark:border-slate-800">
                              <div className="w-24 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${(lessonProgress.filter(p => p.completed).length / lessons.length) * 100}%` }}
                                  className="h-full bg-emerald-500 rounded-full"
                                ></motion.div>
                              </div>
                              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                                {Math.round((lessonProgress.filter(p => p.completed).length / lessons.length) * 100)}% Complete
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="space-y-3">
                          {lessons.length === 0 && (
                            <div className="p-8 bg-gradient-to-br from-indigo-50 to-slate-50 dark:from-slate-900 dark:to-slate-800 border border-indigo-100 dark:border-slate-800 rounded-[32px] text-center max-w-xl mx-auto flex flex-col items-center shadow-md">
                              <div className="w-14 h-14 bg-indigo-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                                <Sparkles className="text-indigo-600 w-6 h-6 animate-pulse" />
                              </div>
                              <h4 className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight mb-2">Populated Course Lessons Required</h4>
                              <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed mb-6 max-w-sm">
                                This course currently contains no lessons. Let Skolafy's AI Engine instantly compile an academically rigorous, multi-module roadmap of 6 exhaustive custom lessons for you!
                              </p>
                              
                              {isPopulatingLessons ? (
                                <div className="flex flex-col items-center gap-2">
                                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                                  <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400 animate-pulse">Compiling 6 Scholarly Lessons...</span>
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    const activeCourse = courses.find(c => c.id === activeCourseId);
                                    if (activeCourse) {
                                      handlePopulateLessonsForCourse(activeCourse.id, activeCourse.title, activeCourse.category);
                                    }
                                  }}
                                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-200 uppercase tracking-widest transition-all cursor-pointer"
                                >
                                  ✨ Generate Syllabus Lessons (6 Modules)
                                </button>
                              )}
                            </div>
                          )}
                          {lessons.map((lesson, idx) => {
                            const isCompleted = lessonProgress.find(p => p.lessonId === lesson.id)?.completed;
                            const isActive = activeLessonId === lesson.id;
                            const summary = lessonSummaries[lesson.id!];
                            const isLoading = loadingSummaries[lesson.id!];
                            
                            return (
                              <div 
                                key={`lesson-roadmap-item-${lesson.id}-${idx}`} 
                                className={`w-full p-4 transition-all border flex flex-col gap-2 group ${
                                  isActive 
                                    ? 'bg-indigo-600 border-indigo-600 rounded-2xl shadow-xl shadow-indigo-100 dark:shadow-none' 
                                    : 'bg-white dark:bg-slate-900 rounded-2xl border-slate-100 dark:border-slate-800 hover:border-indigo-200 hover:shadow-md'
                                }`}
                              >
                                <div className="flex items-center gap-4">
                                  <div 
                                    onClick={() => setActiveLessonId(lesson.id || null)}
                                    className="flex-1 flex items-center gap-4 cursor-pointer"
                                  >
                                    {lesson.thumbnailUrl ? (
                                      <div className="relative w-14 h-10 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                                        <img src={lesson.thumbnailUrl} alt={lesson.title} className="w-full h-full object-cover" />
                                        {isCompleted && (
                                          <div className="absolute inset-0 bg-emerald-600/70 flex items-center justify-center">
                                            <Check className="w-4 h-4 text-white" />
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold transition-all shrink-0 ${
                                        isCompleted 
                                          ? 'bg-emerald-500 text-white' 
                                          : isActive 
                                            ? 'bg-white/20 text-white' 
                                            : 'bg-slate-50 dark:bg-slate-800/70 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600'
                                      }`}>
                                        {isCompleted ? <Check className="w-5 h-5" /> : (idx + 1)}
                                      </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2">
                                        <h4 className={`font-bold transition-colors truncate ${isActive ? 'text-white' : 'text-slate-800 dark:text-slate-100'}`}>
                                          {lesson.title}
                                        </h4>
                                        {isCompleted && !isActive && (
                                          <div className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center shrink-0">
                                              <Check className="w-3 h-3 text-white" />
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-3 mt-1">
                                        <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
                                          {lesson.type === 'video' ? <Video className="w-3 h-3" /> : <BookOpen className="w-3 h-3" />}
                                          {lesson.type}
                                        </span>
                                        {profile?.isPremium && lesson.id && exportedLessons[lesson.id] && (
                                          <span className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1 px-1.5 py-0.5 rounded ${
                                            isActive 
                                              ? 'bg-emerald-500 text-white' 
                                              : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900'
                                          }`}>
                                            <Check className="w-2.5 h-2.5" /> Exported
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {(profile?.role === 'teacher' || isAdmin) && activeCourseId && lesson.id && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEditThumbFile(null);
                                          setEditThumbPreview(lesson.thumbnailUrl || null);
                                          setEditingThumbTarget({
                                            type: 'lesson',
                                            courseId: activeCourseId,
                                            id: lesson.id,
                                            title: lesson.title,
                                            currentUrl: lesson.thumbnailUrl
                                          });
                                        }}
                                        title="Upload or change lesson thumbnail"
                                        className={`p-2 rounded-xl transition-all flex items-center justify-center border ${
                                          isActive
                                            ? 'bg-white/20 text-white border-white/20 hover:bg-white/30'
                                            : 'bg-slate-50 dark:bg-slate-800/70 text-slate-400 border-transparent hover:bg-indigo-50 hover:text-indigo-600'
                                        }`}
                                      >
                                        <ImageIcon className="w-4 h-4" />
                                      </button>
                                    )}

                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const course = courses.find(c => c.id === activeCourseId);
                                        if (course) handleToggleOfflineLesson(lesson, course.title);
                                      }}
                                      title={offlineVault.find(l => l.id === lesson.id) ? "Remove from Study Vault" : "Add to Offline Study Vault"}
                                      className={`p-2 rounded-xl transition-all flex items-center justify-center border ${
                                        offlineVault.find(l => l.id === lesson.id)
                                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                          : 'bg-slate-50 dark:bg-slate-800/70 text-slate-300 border-transparent hover:bg-slate-100 dark:hover:bg-slate-700'
                                      }`}
                                    >
                                      {offlineVault.find(l => l.id === lesson.id) ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                                    </button>

                                    {profile?.isPremium && lesson.id && (
                                      <button 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDownloadLessonPDF(lesson);
                                        }}
                                        disabled={isLoading}
                                        title="Download PDF Summary"
                                        className={`p-2 rounded-xl transition-all flex items-center justify-center ${
                                          isActive 
                                            ? 'bg-amber-500 text-white hover:bg-amber-600' 
                                            : exportedLessons[lesson.id]
                                              ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                                              : 'bg-slate-50 dark:bg-slate-800/70 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                        } disabled:opacity-50 shadow-sm`}
                                      >
                                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                                      </button>
                                    )}
                                    
                                    <button 
                                      onClick={() => handleSummarizeLesson(lesson)}
                                      disabled={isLoading}
                                      title="Summarize with AI"
                                      className={`p-2 rounded-xl transition-all flex items-center justify-center ${
                                        isActive 
                                          ? 'bg-white/20 text-white hover:bg-white/30' 
                                          : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                                      } disabled:opacity-50`}
                                    >
                                      {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                    </button>
                                    
                                    <div 
                                      onClick={() => setActiveLessonId(lesson.id || null)}
                                      className={`p-2 rounded-xl transition-all cursor-pointer ${isActive ? 'bg-white/20 text-white' : 'bg-slate-50 dark:bg-slate-800/70 text-slate-300 group-hover:text-indigo-600 group-hover:bg-indigo-50'}`}
                                    >
                                      {isActive ? <PlayCircle className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                                    </div>
                                  </div>
                                </div>

                                {summary && (
                                  <motion.div 
                                    key={`lesson-summary-${lesson.id}-${idx}`}
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className={`mt-2 p-4 rounded-xl text-xs leading-relaxed border-t overflow-hidden ${
                                      isActive 
                                        ? 'bg-indigo-700/50 border-white/10 text-indigo-50' 
                                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 text-slate-600'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 mb-2 font-bold opacity-70 uppercase tracking-widest text-[9px]">
                                      <Sparkles className="w-3 h-3" /> AI Summary
                                    </div>
                                    <div className="prose-xs prose-p:leading-relaxed">
                                      <ReactMarkdown>{summary}</ReactMarkdown>
                                    </div>
                                  </motion.div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </section>

                  <section>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <ClipboardList className="text-indigo-600 w-5 h-5" /> Quizzes & Assessment
                      </h3>
                      {profile.role === 'teacher' && (
                        <div className="flex flex-wrap items-center gap-3">
                          <button 
                            disabled={isGeneratingAIQuiz}
                            onClick={handleGenerateAIQuiz}
                            className={`text-[9px] font-black uppercase tracking-widest px-3 py-2 rounded-xl flex items-center gap-2 transition-all ${
                              isGeneratingAIQuiz 
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-wait' 
                                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100 dark:shadow-none'
                            }`}
                          >
                            {isGeneratingAIQuiz ? (
                                <> <Loader2 className="w-3 h-3 animate-spin" /> Drafting Quiz... </>
                            ) : (
                                <> <Sparkles className="w-3 h-3" /> AI Generate </>
                            )}
                          </button>
                          
                          <button 
                            disabled={isGeneratingExamQuiz}
                            onClick={() => handleGenerateExamQuiz('JAMB')}
                            className={`text-[9px] font-black uppercase tracking-widest px-3 py-2 rounded-xl flex items-center gap-2 transition-all ${
                              isGeneratingExamQuiz 
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-wait' 
                                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg" shadow-emerald-100'
                            }`}
                          >
                            {isGeneratingExamQuiz ? <Loader2 className="w-3 h-3 animate-spin" /> : <PlusCircle className="w-3 h-3" />} JAMB Gen
                          </button>

                          <button 
                            disabled={isGeneratingExamQuiz}
                            onClick={() => handleGenerateExamQuiz('WAEC')}
                            className={`text-[9px] font-black uppercase tracking-widest px-3 py-2 rounded-xl flex items-center gap-2 transition-all ${
                              isGeneratingExamQuiz 
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-wait' 
                                : 'bg-amber-600 text-white hover:bg-amber-700 shadow-lg shadow-amber-100'
                            }`}
                          >
                            {isGeneratingExamQuiz ? <Loader2 className="w-3 h-3 animate-spin" /> : <PlusCircle className="w-3 h-3" />} WAEC Gen
                          </button>

                          <button 
                            onClick={() => setShowAddQuiz(true)}
                            className="text-[9px] font-bold text-indigo-600 hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" /> Manual
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {quizzes.length === 0 && (
                        <div className="col-span-full p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 text-center text-slate-400 text-sm italic">
                          No quizzes available for this course yet.
                        </div>
                      )}
                      {quizzes.map((quiz, idx) => {
                        const myResult = quizResults.find(r => r.quizId === quiz.id && r.studentUid === user?.uid);
                        return (
                          <div key={`quiz-assessment-card-${quiz.id}-${idx}`} className="p-5 bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                            <div>
                                <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-2 truncate">{quiz.title}</h4>
                                <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider mb-4">{quiz.questions.length} Questions</p>
                            </div>
                            
                            {myResult ? (
                              <div className="flex flex-col gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-black text-emerald-600 flex items-center gap-1 uppercase">
                                    <Trophy className="w-3 h-3 text-emerald-500" /> Score: {myResult.score}/{myResult.totalQuestions}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Completed</span>
                                </div>
                                <button
                                  onClick={() => setSelectedResultFeedback({
                                    title: quiz.title,
                                    feedback: myResult.aiFeedback || `### Immediate Quiz Diagnostic\n\nYou completed this quiz with a score of ${myResult.score}/${quiz.questions.length}. Ensure you review key concepts inside the main syllabus view, focusing on questions where distractors drew you away from correct concepts.`,
                                    score: myResult.score,
                                    total: myResult.totalQuestions
                                  })}
                                  className="w-full mt-1 px-3 py-2 bg-gradient-to-r from-indigo-50 to-indigo-100/50 hover:from-indigo-100 hover:to-indigo-200 text-indigo-700 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 shadow-sm"
                                >
                                  <Sparkles className="w-3 h-3 text-indigo-500" />
                                  View AI Study Advice
                                </button>
                              </div>
                            ) : (
                              <button 
                                onClick={() => {
                                  setActiveQuizId(quiz.id);
                                  setActiveQuizStep(0);
                                  setActiveQuizAnswers([]);
                                  setQuizCompleted(false);
                                  setShowQuizExplanation(false);
                                  setCurrentAiFeedback('');
                                }}
                                className="w-full py-2.5 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all cursor-pointer"
                              >
                                Take Quiz
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <MessageSquare className="text-indigo-600 w-5 h-5" /> Questions & Discussions
                    </h3>
                    {profile.role === 'student' && (
                      <form onSubmit={handleAskQuestion} className="mb-6 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3">
                        <input name="text" required placeholder="Ask a question about this course..." className="flex-1 bg-transparent outline-none py-2" />
                        <button type="submit" className="bg-indigo-600 text-white p-2 rounded-xl hover:bg-indigo-700 transition-all">
                          <Send className="w-5 h-5" />
                        </button>
                      </form>
                    )}
                    <div className="space-y-4">
                      {questions.map((q, idx) => (
                        <div key={`course-question-${q.id}-${idx}`} className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                          <div className="flex justify-between items-start mb-2">
                             <div className="flex items-center gap-2">
                               <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center text-[10px] font-bold text-indigo-600">
                                 {q.authorName?.[0] || 'S'}
                               </div>
                               <span className="text-xs font-bold text-slate-500">{q.authorName || 'Student'} asked:</span>
                             </div>
                             <span className="text-[10px] text-slate-400">{q.createdAt?.toDate ? q.createdAt.toDate().toLocaleDateString() : (q.createdAt instanceof Date ? q.createdAt.toLocaleDateString() : 'N/A')}</span>
                          </div>
                          <p className="text-slate-800 dark:text-slate-100 font-medium">{q.text}</p>
                          
                          {q.answer ? (
                            <div className="mt-4 p-4 bg-indigo-50 rounded-xl border-l-4 border-indigo-500">
                              <p className="text-xs font-bold text-indigo-600 mb-1 flex items-center gap-1">
                                <Sparkles className="w-3 h-3" /> Teacher response:
                              </p>
                              <p className="text-sm text-slate-700 dark:text-slate-200 italic">"{q.answer}"</p>
                            </div>
                          ) : (
                            <div className="mt-4 space-y-2">
                              {aiHints[q.id] && (
                                <div className="p-4 bg-amber-50 rounded-xl border-l-4 border-amber-500">
                                  <p className="text-xs font-bold text-amber-600 mb-1 flex items-center gap-1">
                                    <Sparkles className="w-3 h-3" /> AI Hint:
                                  </p>
                                  <p className="text-sm text-slate-700 dark:text-slate-200 italic">"{aiHints[q.id]}"</p>
                                </div>
                              )}
                              {!aiHints[q.id] && (
                                <button onClick={() => handleGetAIHint(q)} disabled={loadingHints[q.id]} className="text-xs font-bold text-indigo-600 hover:text-indigo-700">
                                  {loadingHints[q.id] ? 'Thinking...' : 'Get AI Hint'}
                                </button>
                              )}
                              {profile.role === 'teacher' && (
                                <form onSubmit={(e) => {
                                  e.preventDefault();
                                  const text = (new FormData(e.currentTarget)).get('answer') as string;
                                  handleAnswerQuestion(q.id, text);
                                }} className="flex gap-2">
                                  <input name="answer" required placeholder="Type your answer..." className="flex-1 text-sm bg-slate-50 dark:bg-slate-800/70 rounded-xl px-4 py-2 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-400 transition-all" />
                                  <button type="submit" className="bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-600 transition-all">
                                    Send Answer
                                  </button>
                                </form>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Right: AI Assistant & Course Info */}
                <div className="space-y-8">
                  <section className="bg-white dark:bg-slate-900 rounded-[32px] p-6 border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 transition-all group-hover:scale-110"></div>
                    <div className="relative">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="bg-indigo-600 p-2 rounded-xl text-white">
                          <Bot className="w-5 h-5" />
                        </div>
                        <h3 className="font-bold">AI Study Buddy</h3>
                      </div>
                      <p className="text-slate-500 text-sm mb-6">Need help with this specific course? Ask me anything about the lessons or concepts.</p>
                      <button 
                        onClick={() => setShowStudyBuddy(true)}
                        className="w-full py-3 bg-indigo-600 text-white rounded-2xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2"
                      >
                         Chat with Buddy <Sparkles className="w-4 h-4" />
                      </button>
                    </div>
                  </section>

                  {profile.role === 'student' && (
                    <section className="bg-indigo-900 rounded-[32px] p-6 text-white shadow-xl shadow-indigo-200">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="bg-indigo-400/20 p-2 rounded-xl">
                          <BrainCircuit className="w-6 h-6 text-indigo-300" />
                        </div>
                        <h3 className="font-bold">AI Learning Path</h3>
                      </div>

                      {learningPath ? (
                        <div className="space-y-4">
                          <div className="prose prose-sm prose-invert max-w-none prose-p:leading-relaxed prose-li:my-1">
                            <ReactMarkdown>{learningPath.recommendations}</ReactMarkdown>
                          </div>
                          <button 
                            disabled={isGeneratingPath}
                            onClick={handleGenerateAIPath}
                            className={`w-full py-3 rounded-2xl text-xs font-bold transition-all border flex items-center justify-center gap-2 ${
                              isGeneratingPath 
                                ? 'bg-white/5 text-white/40 cursor-wait border-white/5' 
                                : 'bg-white/10 hover:bg-white/20 text-white border-white/10'
                            }`}
                          >
                            {isGeneratingPath ? (
                              <> <Loader2 className="w-3 h-3 animate-spin" /> Analyzing Path... </>
                            ) : (
                              <> <Sparkles className="w-4 h-4" /> Refresh Path </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="text-center py-6">
                          <p className="text-indigo-200 text-sm mb-6">Get a personalized learning strategy based on your questions and progress.</p>
                          <button 
                            disabled={isGeneratingPath}
                            onClick={handleGenerateAIPath}
                            className={`w-full py-4 rounded-2xl text-sm font-bold transition-all shadow-lg flex items-center justify-center gap-2 ${
                              isGeneratingPath
                                ? 'bg-indigo-700 text-indigo-400 cursor-wait'
                                : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                            }`}
                          >
                            {isGeneratingPath ? (
                              <> <Loader2 className="w-4 h-4 animate-spin" /> Constructing Learning Strategy... </>
                            ) : (
                              <> Generate My AI Path <Sparkles className="w-4 h-4" /> </>
                            )}
                          </button>
                        </div>
                      )}
                    </section>
                  )}

                  <section className="bg-white dark:bg-slate-900 rounded-[32px] p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
                    <h3 className="font-bold mb-4 flex items-center gap-2 text-slate-400 uppercase text-[10px] tracking-widest">Course Expert</h3>
                    {(() => {
                      const course = courses.find(c => c.id === activeCourseId);
                      const teacher = allTeachers.find(t => t.uid === course?.teacherUid);
                      return (
                        <div className="flex items-center gap-4 mb-6 p-4 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border border-slate-100 dark:border-slate-800">
                          <img 
                            src={teacher?.photoURL || 'https://via.placeholder.com/150'} 
                            alt="Teacher" 
                            className="w-12 h-12 rounded-xl object-cover shadow-sm bg-white dark:bg-slate-900"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 truncate text-sm">{course?.teacherName || 'Skolafy Expert'}</h4>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Verified Educator</p>
                          </div>
                          {profile?.role === 'student' && teacher && (
                            <button 
                              onClick={() => handleFollowTeacher(teacher.uid)}
                              className={`p-2.5 rounded-xl transition-all shadow-sm active:scale-95 ${
                                followedTeachers.includes(teacher.uid)
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-indigo-600 text-white'
                              }`}
                            >
                              {followedTeachers.includes(teacher.uid) ? <UserCheck className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
                            </button>
                          )}
                        </div>
                      );
                    })()}
                    
                    {activeCourseId && (() => {
                      const courseForRating = courses.find(c => c.id === activeCourseId);
                      const courseRatings = ratings.filter(r => r.courseId === activeCourseId);
                      const myRating = courseRatings.find(r => r.studentUid === user?.uid)?.rating;
                      const isOwner = courseForRating?.teacherUid === user?.uid;
                      return (
                        <div className="mb-6 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="text-[9px] font-black text-amber-700 uppercase tracking-widest">
                              {isOwner ? 'Course Rating' : 'Rate this Course'}
                            </h4>
                            <StarRatingDisplay courseRatings={courseRatings} size="xs" />
                          </div>
                          {!isOwner ? (
                            <>
                              <div className="flex justify-center gap-2">
                                {[1, 2, 3, 4, 5].map((star, sIdx) => (
                                  <button
                                    key={`course-rating-star-v2-${activeCourseId}-${star}-${sIdx}`}
                                    type="button"
                                    onClick={() => handleRateCourse(activeCourseId, star)}
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                                      (myRating || 0) >= star ? 'bg-amber-400 text-white scale-110 shadow-lg' : 'bg-white text-amber-200 border border-amber-100 hover:text-amber-400'
                                    }`}
                                    aria-label={`Rate ${star} stars`}
                                  >
                                    ★
                                  </button>
                                ))}
                              </div>
                              {ratingStatus?.courseId === activeCourseId ? (
                                <p className={`text-[9px] font-bold mt-2 text-center uppercase tracking-widest ${ratingStatus.isError ? 'text-rose-600' : 'text-emerald-600'}`}>
                                  {ratingStatus.message}
                                </p>
                              ) : myRating ? (
                                <p className="text-[8px] text-amber-600 font-bold mt-2 text-center uppercase tracking-widest">
                                  You rated {myRating}/5 • Tap to update
                                </p>
                              ) : null}
                            </>
                          ) : (
                            <p className="text-[10px] text-amber-700/80 font-medium text-center">
                              {courseRatings.length > 0
                                ? `Based on ${courseRatings.length} learner review${courseRatings.length === 1 ? '' : 's'}.`
                                : 'No learner ratings yet.'}
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    <h3 className="font-bold mb-4 flex items-center gap-2 text-slate-400 uppercase text-[10px] tracking-widest">About this Course</h3>
                    <p className="text-slate-600 text-sm leading-relaxed mb-6">
                      {courses.find(c => c.id === activeCourseId)?.description}
                    </p>
                    <div className="space-y-3 pt-4 border-t border-slate-50 dark:border-slate-800 mb-6">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Lessons</span>
                        <span className="font-bold">{lessons.length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Questions</span>
                        <span className="font-bold">{questions.length}</span>
                      </div>
                    </div>
                    
                    {profile.role === 'student' && activeCourseId && (
                      <div className="mt-6 border-t border-slate-50 dark:border-slate-800 pt-6">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Chat with Teacher</h4>
                          <button 
                            onClick={() => setShowCourseChat(!showCourseChat)}
                            className="text-[10px] font-bold text-indigo-600 hover:underline"
                          >
                            {showCourseChat ? 'Close Chat' : 'Open Chat'}
                          </button>
                        </div>
                        
                        {showCourseChat ? (
                          <div className="space-y-4">
                              <div ref={courseChatScrollRef} className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 max-h-[300px] overflow-y-auto space-y-3 custom-scrollbar">
                              {activeCourseMessages.length === 0 ? (
                                <p className="text-[11px] text-slate-400 text-center py-4 italic">Say hi to your teacher! 👋</p>
                              ) : (
                                activeCourseMessages.map((msg, mIdx) => (
                                  <div key={`msg-student-thread-v2-${msg.id}-${mIdx}`} className={`flex flex-col ${msg.senderUid === user?.uid ? 'items-end' : 'items-start'}`}>
                                    <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-[11px] ${
                                      msg.senderUid === user?.uid 
                                        ? 'bg-indigo-600 text-white rounded-tr-none' 
                                        : 'bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-none shadow-sm'
                                    }`}>
                                      {msg.text}
                                    </div>
                                    <span className="text-[8px] text-slate-400 mt-1 px-1">
                                       {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (msg.createdAt instanceof Date ? msg.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now')}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                            <form 
                              onSubmit={(e) => {
                                e.preventDefault();
                                const formData = new FormData(e.currentTarget);
                                const text = formData.get('message') as string;
                                const course = courses.find(c => c.id === activeCourseId);
                                if (text && course) {
                                  handleSendDirectMessage(course.teacherUid, text);
                                  (e.target as HTMLFormElement).reset();
                                }
                              }}
                              className="flex gap-2"
                            >
                              <input 
                                name="message" 
                                required 
                                autoComplete="off"
                                placeholder="Message teacher..." 
                                className="flex-1 bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800 rounded-xl px-4 py-2 text-xs outline-none focus:border-indigo-300 transition-all"
                              />
                              <button type="submit" className="bg-indigo-600 text-white p-2 rounded-xl hover:bg-indigo-700 transition-all shadow-sm">
                                <Send className="w-4 h-4" />
                              </button>
                            </form>
                          </div>
                        ) : (
                          <button 
                            onClick={() => setShowCourseChat(true)}
                            className="w-full py-3 bg-indigo-50 text-indigo-600 rounded-2xl text-xs font-bold hover:bg-indigo-100 transition-all flex items-center justify-center gap-2"
                          >
                            <MessageCircle className="w-4 h-4" /> Open Chat Interface
                          </button>
                        )}
                      </div>
                    )}

                    {profile.role === 'teacher' && (
                      <div className="mt-6 border-t border-slate-50 dark:border-slate-800 pt-6">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Quiz Submissions</h4>
                        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                          {quizResults.filter(r => quizzes.some(q => q.id === r.quizId)).length === 0 && (
                            <p className="text-xs text-slate-400 text-center py-4">No submissions yet.</p>
                          )}
                          {quizResults.filter(r => quizzes.some(q => q.id === r.quizId)).map((res, rIdx) => {
                            const quiz = quizzes.find(q => q.id === res.quizId);
                            const student = res.studentUid.substring(0, 5); // Fallback if name not in result
                            return (
                              <div key={`teacher-quiz-result-${res.id}-${rIdx}`} className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                <div>
                                  <p className="text-[10px] font-bold text-slate-800 dark:text-slate-100">{quiz?.title}</p>
                                  <p className="text-[9px] text-slate-400">Student ID: {student}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-xs font-black text-indigo-600">{res.score}/{res.totalQuestions}</p>
                                  <p className="text-[8px] text-slate-400">{res.completedAt?.toDate ? res.completedAt.toDate().toLocaleDateString() : (res.completedAt instanceof Date ? res.completedAt.toLocaleDateString() : 'Now')}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(profile.role === 'teacher' || isAdmin) && activeCourseId && (() => {
                      const currentCourse = courses.find(c => c.id === activeCourseId);
                      if (!currentCourse) return null;
                      return (
                        <div className="mt-6 border-t border-slate-50 dark:border-slate-800 pt-6 space-y-3">
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Course Thumbnail</h4>
                          <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-indigo-50 border border-slate-100 dark:border-slate-800 flex items-center justify-center">
                            {currentCourse.thumbnailUrl ? (
                              <img src={currentCourse.thumbnailUrl} alt={currentCourse.title} className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon className="w-8 h-8 text-indigo-200" />
                            )}
                            {isCourseActivelyLive(currentCourse, liveClock) && (
                              <div className="absolute top-2 left-2">
                                <LiveBadge />
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditThumbFile(null);
                              setEditThumbPreview(currentCourse.thumbnailUrl || null);
                              setEditingThumbTarget({
                                type: 'course',
                                id: currentCourse.id,
                                title: currentCourse.title,
                                currentUrl: currentCourse.thumbnailUrl
                              });
                            }}
                            className="w-full py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                          >
                            <Upload className="w-3.5 h-3.5" /> {currentCourse.thumbnailUrl ? 'Change Thumbnail' : 'Upload Thumbnail'}
                          </button>
                        </div>
                      );
                    })()}

                    {activeCourseId && (() => {
                      const currentCourse = courses.find(c => c.id === activeCourseId);
                      if (!currentCourse) return null;
                      const isCourseHost = profile.role === 'teacher' && currentCourse.teacherUid === user?.uid;
                      const isLiveActive = isCourseActivelyLive(currentCourse, liveClock);
                      if (!isCourseHost && !(isAdmin && currentCourse.isLiveNow)) return null;

                      const modeLabel =
                        currentCourse.liveMode === 'studio' ? 'Whiteboard Studio' :
                        currentCourse.liveMode === 'storage_video' ? 'Streaming Video' :
                        currentCourse.liveUrl ? `Link: ${currentCourse.liveUrl}` : 'Live Session';

                      return (
                        <div className="mt-6 border-t border-slate-50 dark:border-slate-800 pt-6">
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                            {isCourseHost ? 'Live Streaming Controls' : 'Admin Live Moderation'}
                          </h4>
                          {isLiveActive || currentCourse.isLiveNow ? (
                            <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <div className={`w-2 h-2 rounded-full ${isLiveActive ? 'bg-rose-500 animate-ping' : 'bg-amber-500'}`} />
                                  <span className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">
                                    {isLiveActive ? 'Currently Live' : 'Stale Session'}
                                  </span>
                                </div>
                                <span className="text-[10px] font-bold text-slate-500 inline-flex items-center gap-1">
                                  <Eye className="w-3 h-3" /> {liveViewerCount}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 italic truncate">{modeLabel}</p>
                              <button
                                type="button"
                                onClick={() => handleUpdateLiveStatus(false, undefined, currentCourse.id)}
                                className="w-full py-2.5 bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-700 transition-all shadow-sm flex items-center justify-center gap-1.5"
                              >
                                <StopCircle className="w-3.5 h-3.5" /> {isCourseHost ? 'End Session' : 'Force Stop Session'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setLiveModalMode('studio');
                                setLiveModalTitle(`Live Class: ${currentCourse.title}`);
                                setLiveModalUrl('');
                                setLiveVideoFile(null);
                                setLiveExistingVideoUrl('');
                                setLiveUploadProgress(null);
                                setShowStartLiveModal(true);
                              }}
                              className="w-full py-3.5 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
                            >
                              <Radio className="w-4 h-4" /> Start Live Session
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    {profile.role === 'teacher' && (
                      <div className="mt-6 border-t border-slate-50 dark:border-slate-800 pt-6">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Direct Messages</h4>
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                          {activeCourseMessages.length === 0 && (
                            <p className="text-xs text-slate-400 text-center py-4">No direct messages yet.</p>
                          )}
                          {activeCourseMessages.map((msg, mIdx) => (
                            <div key={`msg-teacher-thread-${msg.id}-${mIdx}`} className={`p-3 rounded-2xl text-xs ${msg.senderUid === user?.uid ? 'bg-indigo-50 border border-indigo-100 ml-4' : 'bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800 mr-4'}`}>
                               <p className="font-bold mb-1 text-[10px] text-slate-400">
                                        {msg.senderUid === user?.uid ? 'You' : 'Student'} • {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (msg.createdAt instanceof Date ? msg.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now')}
                               </p>
                               <p className="text-slate-700 dark:text-slate-200">{msg.text}</p>
                               {msg.senderUid !== user?.uid && (
                                 replyingToStudentUid === msg.senderUid ? (
                                   <div className="mt-2 flex items-center gap-1.5">
                                     <input
                                       type="text"
                                       value={quickReplyText}
                                       onChange={(e) => setQuickReplyText(e.target.value)}
                                       placeholder="Write your reply..."
                                       className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-[11px] outline-none focus:border-indigo-500"
                                     />
                                     <button
                                       type="button"
                                       onClick={async () => {
                                         const trimmed = quickReplyText.trim();
                                         if (!trimmed) return;
                                         await handleSendDirectMessage(msg.senderUid, trimmed);
                                         setQuickReplyText('');
                                         setReplyingToStudentUid(null);
                                       }}
                                       className="px-2.5 py-1.5 bg-indigo-600 text-white rounded-xl text-[10px] font-bold"
                                     >
                                       Send
                                     </button>
                                     <button
                                       type="button"
                                       onClick={() => { setReplyingToStudentUid(null); setQuickReplyText(''); }}
                                       className="px-2 py-1.5 text-slate-400 text-[10px] font-bold"
                                     >
                                       Cancel
                                     </button>
                                   </div>
                                 ) : (
                                   <button 
                                     type="button"
                                     onClick={() => { setReplyingToStudentUid(msg.senderUid); setQuickReplyText(''); }}
                                     className="mt-2 text-indigo-600 font-bold hover:underline"
                                   >
                                     Reply
                                   </button>
                                 )
                               )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              </div>
                  );
                })() : (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Forum View */}
                    <div className="lg:col-span-2 space-y-8">
                      <section className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm">
                        <div className="flex justify-between items-center mb-8">
                          <div>
                            <h3 className="text-2xl font-bold flex items-center gap-3">
                              <MessageSquare className="text-indigo-600 w-6 h-6" /> Course Forum
                            </h3>
                            <p className="text-sm text-slate-500">Ask questions, share insights, and discuss concepts with everyone.</p>
                          </div>
                          <button 
                            onClick={() => setActivePostId(activePostId === 'new' ? null : 'new')}
                            className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 dark:shadow-none"
                          >
                            <Plus className="w-4 h-4" /> Start Discussion
                          </button>
                        </div>

                        {activePostId === 'new' && (
                          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-10 p-6 bg-slate-50 dark:bg-slate-800/70 rounded-3xl border border-slate-100 dark:border-slate-800">
                            <h4 className="font-bold mb-4">Post New Discussion</h4>
                            <form onSubmit={(e) => { handleCreateForumPost(e); setActivePostId(null); }} className="space-y-4">
                              <input name="title" required placeholder="Topic Title" className="w-full bg-white dark:bg-slate-900 rounded-2xl px-5 py-3 border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500" />
                              <textarea name="content" required rows={4} placeholder="What's on your mind?" className="w-full bg-white dark:bg-slate-900 rounded-2xl px-5 py-3 border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500" />
                              <div className="flex gap-3">
                                <button type="submit" className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all">Post to Forum</button>
                                <button type="button" onClick={() => setActivePostId(null)} className="px-8 py-3 bg-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-300 transition-all">Cancel</button>
                              </div>
                            </form>
                          </motion.div>
                        )}

                        <div className="space-y-6">
                          {forumPosts.length === 0 && (
                            <div className="text-center py-12 text-slate-400">
                              <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-20" />
                              <p>No discussions yet. Be the first to start one!</p>
                            </div>
                          )}
                          {forumPosts.map((post, idx) => (
                            <div 
                              key={`forum-post-list-item-${post.id}-${idx}`} 
                              className={`p-6 rounded-[32px] border transition-all ${
                                activePostId === post.id ? 'bg-indigo-50/50 border-indigo-200 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white ${post.authorRole === 'teacher' ? 'bg-emerald-500' : 'bg-indigo-500'}`}>
                                    {post.authorName[0]}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition-all">{post.title}</h4>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                                      {post.authorName} • {post.authorRole} • {post.createdAt?.toDate ? post.createdAt.toDate().toLocaleDateString() : (post.createdAt instanceof Date ? post.createdAt.toLocaleDateString() : 'Now')}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <button onClick={() => handleLikePost(post.id)} className={`flex items-center gap-1 text-xs font-bold transition-all ${post.likes.includes(user?.uid || '') ? 'text-indigo-600' : 'text-slate-400 hover:text-indigo-500'}`}>
                                    <ThumbsUp className={`w-4 h-4 ${post.likes.includes(user?.uid || '') ? 'fill-indigo-600' : ''}`} /> {post.likes.length}
                                  </button>
                                  <button onClick={() => setActivePostId(activePostId === post.id ? null : post.id)} className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1">
                                    <MessageCircle className="w-4 h-4" /> {activePostId === post.id ? 'Close' : 'Discuss'}
                                  </button>
                                </div>
                              </div>
                              <p className="text-slate-600 text-sm leading-relaxed mb-4">{post.content}</p>

                              {activePostId === post.id && (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 pt-8 border-t border-indigo-100 dark:border-indigo-900/60 space-y-6">
                                  <div className="space-y-4">
                        {forumComments.map((comment, idx) => (
                                      <div key={`forum-comment-${comment.id}-${idx}`} className="flex gap-4">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-white text-[10px] shrink-0 ${comment.authorRole === 'teacher' ? 'bg-emerald-500' : 'bg-slate-500'}`}>
                                          {comment.authorName[0]}
                                        </div>
                                        <div className="flex-1 bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-100 dark:border-slate-800">
                                          <div className="flex justify-between mb-2">
                                            <span className="text-[10px] font-bold text-slate-800 dark:text-slate-100 uppercase tracking-widest">{comment.authorName}</span>
                                            <span className="text-[10px] text-slate-400">{comment.createdAt?.toDate ? comment.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (comment.createdAt instanceof Date ? comment.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now')}</span>
                                          </div>
                                          <p className="text-sm text-slate-600">{comment.content}</p>
                                        </div>
                                      </div>
                                    ))}
                                    {forumComments.length === 0 && <p className="text-center text-xs text-slate-400 italic py-4">No comments yet. Be the first to reply!</p>}
                                  </div>

                                  <form onSubmit={(e) => {
                                    e.preventDefault();
                                    const text = (new FormData(e.currentTarget)).get('comment') as string;
                                    if (text.trim()) {
                                      handleCreateForumComment(post.id, text);
                                      e.currentTarget.reset();
                                    }
                                  }} className="flex gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                                    <input name="comment" required placeholder="Write a reply..." className="flex-1 bg-transparent px-4 py-2 outline-none text-sm" />
                                    <button type="submit" className="bg-indigo-600 text-white p-2 rounded-xl hover:bg-indigo-700 transition-all">
                                      <Send className="w-4 h-4" />
                                    </button>
                                  </form>
                                </motion.div>
                              )}
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>

                    <div className="space-y-8">
                      <section className="bg-gradient-to-br from-indigo-900 to-indigo-800 p-8 rounded-[40px] text-white shadow-xl shadow-indigo-200">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="bg-white/10 p-2 rounded-xl">
                            <MessageSquare className="w-6 h-6 text-indigo-200" />
                          </div>
                          <h3 className="font-bold">Forum Insights</h3>
                        </div>
                        <div className="space-y-4">
                          <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                            <p className="text-xs text-indigo-200 mb-1">Total Discussions</p>
                            <p className="text-2xl font-bold">{forumPosts.length}</p>
                          </div>
                          <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                            <p className="text-xs text-indigo-200 mb-1">Active Now</p>
                            <p className="text-2xl font-bold">{Math.floor(forumPosts.length * 0.4) + 1} Users</p>
                          </div>
                        </div>
                      </section>

                      <section className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm">
                        <h4 className="font-bold text-slate-400 uppercase text-[10px] tracking-widest mb-6 px-1">Forum Rules</h4>
                        <ul className="space-y-4">
                          {[
                            "Be respectful and professional in interactions.",
                            "Focus discussions on course content.",
                            "Do not share quiz answers.",
                            "Help others learn and thrive."
                          ].map((rule, i) => (
                            <li key={`forum-rule-v3-${i}`} className="flex gap-3 text-sm text-slate-600 leading-snug">
                              <div className="w-5 h-5 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center shrink-0">
                                <CheckCircle className="w-3 h-3" />
                              </div>
                              {rule}
                            </li>
                          ))}
                        </ul>
                      </section>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {skolafyError && (
          <div key="skolafy-error-overlay" className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              key="error-backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSkolafyError(null)}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
            />
            <motion.div 
              key="error-dialog"
              initial={{ scale: 0.9, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-10 text-center"
            >
              <div className={`w-20 h-20 mx-auto rounded-[32px] flex items-center justify-center mb-6 ${
                skolafyError.type === 'config' ? 'bg-amber-100 text-amber-600' : 
                skolafyError.type === 'quota' ? 'bg-indigo-100 text-indigo-600' : 
                'bg-rose-100 text-rose-600'
              }`}>
                {skolafyError.type === 'config' ? <Settings className="w-10 h-10" /> : 
                 skolafyError.type === 'quota' ? <Zap className="w-10 h-10" /> : 
                 <AlertCircle className="w-10 h-10" />}
              </div>
              
              <h2 className="text-2xl font-black mb-4 tracking-tight leading-tight">{skolafyError.title}</h2>
              <div className="bg-slate-50 dark:bg-slate-800/70 p-6 rounded-3xl mb-8">
                <p className="text-slate-600 font-medium leading-relaxed italic text-sm">{skolafyError.message}</p>
              </div>

              {skolafyError.type === 'config' && (
                  <div className="space-y-4 mb-8 bg-amber-50 p-6 rounded-3xl border border-amber-100">
                     <h4 className="text-[10px] font-black uppercase tracking-widest text-amber-700 mt-2 mb-3 text-left">How to Fix in AI Studio:</h4>
                     <ul className="space-y-2.5">
                       {[
                         "Click the 'Settings' (gear icon) in the top header",
                         "Find the GEMINI_API_KEY field in the list",
                         "Ensure it's a valid paid/free key from AI Studio",
                         "Check billing settings for your Gemini project",
                         "Click 'Apply changes' and refresh Skolafy"
                       ].map((step, i) => (
                         <li key={`onboarding-step-v3-${i}`} className="flex gap-3 text-xs font-bold text-amber-800 text-left">
                           <div className="w-5 h-5 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-[10px] shrink-0 border border-amber-100">{i+1}</div>
                           <span className="leading-tight">{step}</span>
                         </li>
                       ))}
                     </ul>
                  </div>
              )}

              <button 
                onClick={() => setSkolafyError(null)}
                className="w-full py-4 bg-slate-900 text-white rounded-3xl font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-800 transition-all shadow-lg active:scale-95"
              >
                Understood
              </button>
            </motion.div>
          </div>
        )}

        {showPricingModal && (() => {
          const activeModalTokens = tokenModalSelection === 'custom' ? customModalTokens : tokenModalSelection;
          return (
          <div key="pricing-modal-overlay" className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6">
            <motion.div 
              key="pricing-backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => { setShowPricingModal(false); setPricingError(null); }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div 
              key="pricing-modal-content-box"
              initial={{ scale: 0.94, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.94, y: 16, opacity: 0 }}
              className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-[32px] sm:rounded-[40px] shadow-2xl overflow-y-auto md:overflow-hidden flex flex-col md:flex-row max-h-[92vh]"
            >
              {/* Pinned close button visible on both mobile and desktop */}
              <button
                type="button"
                onClick={() => { setShowPricingModal(false); setPricingError(null); }}
                aria-label="Close modal"
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 md:bg-slate-100 hover:bg-slate-200 text-slate-600 shadow-sm transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-full md:w-5/12 bg-indigo-600 p-6 sm:p-8 md:p-10 text-white flex flex-col justify-between shrink-0">
                <div>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4 md:mb-6">
                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black mb-2 md:mb-4 leading-tight italic">Skolafy Plus</h2>
                  <p className="text-indigo-100 text-xs sm:text-sm font-medium mb-4 md:mb-8">Upgrade your learning plan or top up Skolafy Tokens via Paystack.</p>
                  
                  <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2.5 md:gap-4">
                    {[
                      { icon: <Bot className="w-4 h-4" />, text: '500 AI Queries daily' },
                      { icon: <GraduationCap className="w-4 h-4" />, text: 'AI-Powered Exam Practice' },
                      { icon: <BrainCircuit className="w-4 h-4" />, text: 'Personalized Study Paths' },
                      { icon: <FileText className="w-4 h-4" />, text: 'Free PDF Downloads' },
                      { icon: <CheckCircle className="w-4 h-4" />, text: 'Ad-free Experience' }
                    ].map((feat, i) => (
                      <li key={`pricing-feat-v3-${i}`} className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
                        <div className="w-6 h-6 sm:w-7 sm:h-7 bg-white/10 rounded-lg flex items-center justify-center shrink-0">
                          {feat.icon}
                        </div>
                        {feat.text}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="hidden md:block mt-10 p-5 bg-white/10 rounded-3xl border border-white/10">
                   <p className="text-xs font-black uppercase tracking-widest text-indigo-200 mb-2">Student Mission</p>
                   <p className="text-xs leading-relaxed italic opacity-80">"Your subscription helps us keep basic education free for thousands of students across the continent. Join the mission."</p>
                </div>
              </div>

              <div className="flex-1 p-6 sm:p-8 md:p-10 md:overflow-y-auto custom-scrollbar">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pr-8">
                  <h3 className="text-xl font-black text-slate-800 dark:text-slate-100">
                    {pricingModalTab === 'plans' ? 'Select your plan' : 'Buy Skolafy Tokens'}
                  </h3>
                </div>

                {/* Tabs: Plans | Buy Tokens */}
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl mb-6">
                  <button
                    type="button"
                    onClick={() => { setPricingModalTab('plans'); setPricingError(null); }}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                      pricingModalTab === 'plans'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Skolafy Plus Plans
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPricingModalTab('tokens'); setPricingError(null); }}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                      pricingModalTab === 'tokens'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Buy Tokens
                  </button>
                </div>

                {pricingError && (
                  <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200 text-xs font-medium flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                    <span>{pricingError}</span>
                  </div>
                )}

                {pricingModalTab === 'plans' ? (
                  <div className="space-y-4">
                    {[
                      { id: 'weekly', title: 'Weekly Pass', price: '₦1,000', period: '/ week', desc: 'Perfect for intensive exam revision weeks.', color: 'border-slate-200 hover:border-indigo-300' },
                      { id: 'monthly', title: 'Monthly Pro', price: '₦2,500', period: '/ month', desc: 'Our most popular plan for consistent growth.', color: 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/30', popular: true },
                      { id: 'yearly', title: 'Annual Scholar', price: '₦15,000', period: '/ year', desc: 'Full year of mastery at our best value.', color: 'border-slate-200 hover:border-indigo-300' }
                    ].map((plan, pIdx) => (
                      <button 
                        key={`pricing-plan-option-${plan.id}-${pIdx}`}
                        onClick={() => handleUpgrade(plan.id as any)}
                        disabled={isSubmittingLesson}
                        className={`w-full p-5 text-left rounded-3xl border-2 transition-all group relative disabled:opacity-60 ${plan.color}`}
                      >
                        {plan.popular && (
                          <span className="absolute -top-3 right-6 bg-indigo-600 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">Best Choice</span>
                        )}
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors uppercase italic tracking-tight">{plan.title}</h4>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">{plan.desc}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">{plan.price}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase">{plan.period}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Current balance: <span className="font-black text-slate-800 dark:text-slate-100">{(wallet?.balance || 0).toLocaleString()} Tokens</span> (₦1 = 2 Tokens)
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { tokens: 100, price: 50 },
                        { tokens: 500, price: 250 },
                        { tokens: 1000, price: 500 },
                        { tokens: 5000, price: 2500 }
                      ].map(pkg => (
                        <button
                          key={`modal-tok-pkg-${pkg.tokens}`}
                          type="button"
                          onClick={() => { setTokenModalSelection(pkg.tokens); setPricingError(null); }}
                          className={`p-4 rounded-2xl border-2 text-left transition-all ${
                            tokenModalSelection === pkg.tokens
                              ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-800 hover:border-indigo-200'
                          }`}
                        >
                          <div className="text-sm font-black">{pkg.tokens.toLocaleString()} Tokens</div>
                          <div className="text-xs font-bold text-slate-500 mt-0.5">₦{pkg.price.toLocaleString()} NGN</div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => { setTokenModalSelection('custom'); setPricingError(null); }}
                        className={`p-4 rounded-2xl border-2 text-left transition-all col-span-2 ${
                          tokenModalSelection === 'custom'
                            ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-800 hover:border-indigo-200'
                        }`}
                      >
                        <div className="text-sm font-black">Custom Token Amount</div>
                        <div className="text-xs font-bold text-slate-500 mt-0.5">Minimum 100 Tokens (₦50 NGN)</div>
                      </button>
                    </div>

                    {tokenModalSelection === 'custom' && (
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Tokens to Buy</label>
                        <input
                          type="number"
                          min={100}
                          max={100000}
                          value={customModalTokens}
                          onChange={(e) => setCustomModalTokens(Number(e.target.value))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-bold outline-none focus:border-indigo-500"
                        />
                        <p className="text-xs text-slate-500 font-bold">Total cost: ₦{Math.max(0, customModalTokens / 2).toLocaleString()} NGN</p>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isBuyingTokensModal}
                      onClick={() => handleBuyTokensFromModal(activeModalTokens)}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg disabled:opacity-50"
                    >
                      {isBuyingTokensModal
                        ? 'Redirecting to Paystack...'
                        : `Pay ₦${Math.max(0, activeModalTokens / 2).toLocaleString()} with Paystack`}
                    </button>
                  </div>
                )}

                <p className="mt-6 text-[11px] text-slate-400 text-center font-medium">
                  Secure checkout powered by Paystack. By continuing, you agree to Skolafy Academy's Terms of Service.
                </p>
              </div>
            </motion.div>
          </div>
          );
        })()}

        {showWithdrawModal && (
          <div key="withdraw-modal-overlay" className="fixed inset-0 z-[210] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => { if (!isSubmittingWithdraw) setShowWithdrawModal(false); }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.94, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.94, y: 16, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[32px] p-6 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                disabled={isSubmittingWithdraw}
                className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="mb-6">
                <h3 className="text-2xl font-black text-slate-900 dark:text-white">Request Withdrawal</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Available balance: <span className="font-bold text-indigo-600">{(wallet?.balance || 0).toLocaleString()} Tokens</span> (≈ ₦{((wallet?.balance || 0) / 2).toLocaleString()} NGN)
                </p>
              </div>

              {withdrawError && (
                <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200 text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{withdrawError}</span>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleWithdrawalRequest({
                    amountTokens: Number(withdrawForm.amountTokens),
                    bankName: withdrawForm.bankName,
                    accountNumber: withdrawForm.accountNumber,
                    accountName: withdrawForm.accountName
                  });
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Amount in Tokens (Min 10,000)</label>
                  <input
                    type="number"
                    min={10000}
                    required
                    value={withdrawForm.amountTokens}
                    onChange={(e) => setWithdrawForm(prev => ({ ...prev, amountTokens: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-bold outline-none focus:border-indigo-500"
                  />
                  <p className="text-[11px] text-slate-500 mt-1 font-medium">
                    Payout equivalence: ₦{(Math.max(0, Number(withdrawForm.amountTokens) || 0) / 2).toLocaleString()} NGN
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Bank Name</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. GTBank, Access Bank, OPay"
                    value={withdrawForm.bankName}
                    onChange={(e) => setWithdrawForm(prev => ({ ...prev, bankName: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Account Number</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={20}
                    placeholder="10-digit account number"
                    value={withdrawForm.accountNumber}
                    onChange={(e) => setWithdrawForm(prev => ({ ...prev, accountNumber: e.target.value.replace(/\D/g, '') }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-mono font-bold outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Account Holder Name</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="Full name on bank account"
                    value={withdrawForm.accountName}
                    onChange={(e) => setWithdrawForm(prev => ({ ...prev, accountName: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingWithdraw}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg disabled:opacity-50"
                >
                  {isSubmittingWithdraw ? 'Submitting Request...' : 'Submit Withdrawal Request'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
        {showPaymentSuccess && (
          <div key="payment-success-modal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowPaymentSuccess(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 max-h-[90vh] overflow-y-auto text-center"
            >
              <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10" />
              </div>
              <h2 className="text-3xl font-bold mb-4">Upgrade Successful!</h2>
              <p className="text-slate-600 mb-8 leading-relaxed">
                Thank you for upgrading to Premium. You now have everything you need to find your unique path to mastery with our advanced AI tools!
              </p>
              <button 
                onClick={() => setShowPaymentSuccess(false)}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg"
              >
                Start Exploring Premium!
              </button>
            </motion.div>
          </div>
        )}

        {showAddCourse && (
          <div key="add-course-modal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => { clearStagedCourseThumb(); setShowAddCourse(false); }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-2xl font-bold mb-6">Create New Course</h2>
              <form onSubmit={handleAddCourse} className="space-y-4">
                <ThumbnailStager
                  label="Course Thumbnail (Optional)"
                  previewUrl={courseThumbPreview}
                  disabled={isSubmittingCourse}
                  onChange={(file, url) => {
                    if (courseThumbPreview?.startsWith('blob:')) URL.revokeObjectURL(courseThumbPreview);
                    setCourseThumbFile(file);
                    setCourseThumbPreview(url);
                  }}
                />
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Course Title</label>
                  <input name="title" required className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Description</label>
                  <textarea name="description" rows={3} className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Category</label>
                  <select name="category" required className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium">
                    <option value="">Select a category</option>
                    <optgroup label="Entrance & Foundation">
                      <option value="jamb">JAMB / UTME</option>
                      <option value="waec">WAEC / WASSCE / NECO</option>
                      <option value="post_utme">Post-UTME</option>
                      <option value="jupeb_ijmb">JUPEB / IJMB</option>
                      <option value="direct_entry">Direct Entry (DE)</option>
                    </optgroup>
                    <optgroup label="Higher Education Levels">
                      <option value="undergraduate">Undergraduate (100L-500L)</option>
                      <option value="postgraduate">Postgraduate (PGD, Masters, PhD)</option>
                      <option value="polytechnic">Polytechnic (ND / HND)</option>
                      <option value="college_ed">College of Education (NCE)</option>
                    </optgroup>
                    <optgroup label="Academic Fields">
                      <option value="medical">Medical / MB Questions</option>
                      <option value="nursing">Nursing Science</option>
                      <option value="pharmacy">Pharmacy</option>
                      <option value="engineering">Engineering</option>
                      <option value="architecture">Architecture & Environmental Science</option>
                      <option value="law">Law</option>
                      <option value="accounting">Accounting & Finance</option>
                      <option value="business">Business / Management</option>
                      <option value="social_sciences">Social Sciences</option>
                      <option value="mass_comm">Mass Communication & Media</option>
                      <option value="arts">Arts / Humanities</option>
                      <option value="science">Applied Science (Microbiology, etc)</option>
                      <option value="agriculture">Agricultural Science</option>
                    </optgroup>
                    <optgroup label="Skills & Professional">
                      <option value="coding">Software Engineering / Coding</option>
                      <option value="tech_data">AI & Data Science</option>
                      <option value="languages">Modern Languages</option>
                      <option value="creative">Creative Arts & Design</option>
                      <option value="professional">Professional Certs (ICAN, CIPM, etc.)</option>
                    </optgroup>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Target Academic Level</label>
                  <select name="targetAudience" required className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium">
                    <option value="">Who is this for?</option>
                    {Object.entries(EDUCATION_LEVEL_INFO).map(([id, info]) => (
                      <option key={`edu-level-opt-${id}`} value={id}>{info.title}</option>
                    ))}
                  </select>
                </div>
                
                <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/60/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-black text-indigo-950 uppercase tracking-tight">Premium Course Monetization</h4>
                      <p className="text-[9px] font-bold text-slate-400 uppercase">Let students subscribe with Tokens</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        name="isPremium" 
                        value="true"
                        checked={isCoursePremium} 
                        onChange={(e) => setIsCoursePremium(e.target.checked)} 
                        className="sr-only peer" 
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                  
                  {isCoursePremium && (
                    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                      <label className="block text-[9px] font-black text-indigo-600 uppercase tracking-widest mb-1.5">Price in Tokens (₦1 = 2 Tokens)</label>
                      <div className="relative">
                        <span className="absolute left-4 top-2 text-sm">🪙</span>
                        <input 
                          type="number" 
                          name="priceTokens" 
                          required={isCoursePremium} 
                          min={10} 
                          max={50000}
                          defaultValue={500}
                          className="w-full bg-white dark:bg-slate-900 rounded-xl pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 transition-all font-mono font-bold text-xs"
                          placeholder="e.g. 500 (₦250)"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingCourse}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 dark:shadow-none transition-all mt-6 flex items-center justify-center gap-2"
                >
                  {isSubmittingCourse && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  {isSubmittingCourse ? 'Launching Course...' : 'Launch Course'}
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {showAddLesson && (
          <div key="add-lesson-modal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => { clearStagedLessonThumb(); setShowAddLesson(false); }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-2xl font-bold mb-6">Add Content</h2>
              <form onSubmit={handleAddLesson} className="space-y-4">
                <ThumbnailStager
                  label="Lesson Thumbnail (Optional)"
                  previewUrl={lessonThumbPreview}
                  disabled={isSubmittingLesson}
                  onChange={(file, url) => {
                    if (lessonThumbPreview?.startsWith('blob:')) URL.revokeObjectURL(lessonThumbPreview);
                    setLessonThumbFile(file);
                    setLessonThumbPreview(url);
                  }}
                />
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Lesson Title</label>
                  <input name="title" required className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Content Type</label>
                  <select name="type" className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium">
                    <option value="video">Video</option>
                    <option value="document">Document</option>
                    <option value="live">Live Session</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Lesson Description / Text (Optional)</label>
                  <textarea name="content" placeholder="Full lesson text or summary..." className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium min-h-[120px]" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Content URL (Optional)</label>
                  <input name="contentUrl" placeholder="Direct link to content (e.g. YouTube, Drive)" className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Or Upload File</label>
                  <input type="file" name="contentFile" className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
                </div>
                <button 
                  type="submit" 
                  disabled={isSubmittingLesson}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 dark:shadow-none transition-all mt-6 flex items-center justify-center gap-2"
                >
                  {isSubmittingLesson && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  {isSubmittingLesson ? 'Adding Content...' : 'Add Content'}
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {liveNotice && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[120] bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2.5 max-w-[90vw]">
            <Radio className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="truncate">{liveNotice}</span>
            <button type="button" onClick={() => setLiveNotice(null)} className="text-slate-400 hover:text-white ml-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {showStartLiveModal && activeCourseId && (
          <div key="start-live-modal-overlay" className="fixed inset-0 z-[115] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => !isStartingLive && setShowStartLiveModal(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.92, opacity: 0 }}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[36px] shadow-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Radio className="w-5 h-5 text-rose-600" /> Start Live Session
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    Choose how you want to broadcast to your students. Followers will be notified automatically.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isStartingLive}
                  onClick={() => setShowStartLiveModal(false)}
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleStartLiveFromModal} className="space-y-5">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                    Session Title
                  </label>
                  <input
                    type="text"
                    value={liveModalTitle}
                    onChange={(e) => setLiveModalTitle(e.target.value)}
                    placeholder="e.g., Week 4 Problem Solving Workshop"
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-400"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                    Broadcast Mode
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setLiveModalMode('studio')}
                      className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                        liveModalMode === 'studio'
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Pencil className="w-5 h-5" />
                      <span className="text-[10px] font-black uppercase tracking-wider leading-tight">Studio Board</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveModalMode('storage_video')}
                      className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                        liveModalMode === 'storage_video'
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Film className="w-5 h-5" />
                      <span className="text-[10px] font-black uppercase tracking-wider leading-tight">Storage Video</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveModalMode('link')}
                      className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                        liveModalMode === 'link'
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Link2 className="w-5 h-5" />
                      <span className="text-[10px] font-black uppercase tracking-wider leading-tight">Video Link</span>
                    </button>
                  </div>
                </div>

                {liveModalMode === 'studio' && (
                  <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 dark:border-indigo-900/60 text-xs text-indigo-900 dark:text-indigo-200 space-y-1.5">
                    <p className="font-bold">Live Whiteboard Studio</p>
                    <p className="text-[11px] text-indigo-700/90 leading-relaxed">
                      Includes pencils (colors & sizes), eraser, undo, and clear — everything you draw syncs live to watching students. You can also toggle Screen Share or Camera preview inside the studio.
                    </p>
                  </div>
                )}

                {liveModalMode === 'storage_video' && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-300 space-y-2">
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500">
                        Upload Video from Phone or Computer
                      </label>
                      <input
                        type="file"
                        accept="video/*"
                        disabled={isStartingLive}
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setLiveVideoFile(file);
                          if (file) setLiveExistingVideoUrl('');
                        }}
                        className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
                      />
                      {liveVideoFile && (
                        <p className="text-[11px] font-semibold text-emerald-600 truncate">
                          Selected: {liveVideoFile.name} ({(liveVideoFile.size / (1024 * 1024)).toFixed(1)} MB)
                        </p>
                      )}
                      {liveUploadProgress !== null && (
                        <div className="space-y-1 pt-1">
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 transition-all"
                              style={{ width: `${liveUploadProgress}%` }}
                            />
                          </div>
                          <p className="text-[10px] font-bold text-indigo-600">Uploading... {liveUploadProgress}%</p>
                        </div>
                      )}
                    </div>

                    {lessons.some(l => l.type === 'video' && l.contentUrl) && (
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                          Or Stream an Existing Lesson Video
                        </label>
                        <select
                          value={liveExistingVideoUrl}
                          onChange={(e) => {
                            setLiveExistingVideoUrl(e.target.value);
                            if (e.target.value) setLiveVideoFile(null);
                          }}
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none"
                        >
                          <option value="">-- Select a lesson video --</option>
                          {lessons
                            .filter(l => l.type === 'video' && l.contentUrl)
                            .map(l => (
                              <option key={l.id} value={l.contentUrl}>
                                {l.title}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}
                    <p className="text-[10px] font-semibold text-slate-500">
                      When this video finishes playing, the live session will automatically stop.
                    </p>
                  </div>
                )}

                {liveModalMode === 'link' && (
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Video / Live Stream URL
                    </label>
                    <input
                      type="url"
                      required
                      value={liveModalUrl}
                      onChange={(e) => setLiveModalUrl(e.target.value)}
                      placeholder="https://youtube.com/live/... or https://meet.jit.si/..."
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-400"
                    />
                    <p className="text-[10px] text-slate-500">
                      Supports YouTube embeds, direct MP4/WebM video links (auto-stops when finished), Jitsi, Meet, or Zoom links.
                    </p>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isStartingLive}
                    onClick={() => setShowStartLiveModal(false)}
                    className="flex-1 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isStartingLive}
                    className="flex-1 py-3.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-rose-100 transition-all flex items-center justify-center gap-2"
                  >
                    {isStartingLive ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {liveUploadProgress !== null ? `Uploading ${liveUploadProgress}%` : 'Starting...'}
                      </>
                    ) : (
                      <>
                        <Radio className="w-4 h-4" /> Go Live Now
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {editingThumbTarget && (
          <div key="edit-thumbnail-modal-overlay" className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={closeEditThumbModal}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 max-h-[90vh] overflow-y-auto space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {editingThumbTarget.type === 'course' ? 'Update Course Thumbnail' : 'Update Lesson Thumbnail'}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-1 truncate max-w-[260px]">
                    {editingThumbTarget.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeEditThumbModal}
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ThumbnailStager
                label="Stage Thumbnail from Phone or Computer"
                previewUrl={editThumbPreview}
                disabled={isUpdatingThumb}
                onChange={(file, url) => {
                  if (editThumbPreview?.startsWith('blob:')) URL.revokeObjectURL(editThumbPreview);
                  setEditThumbFile(file);
                  setEditThumbPreview(url);
                }}
              />
              <button
                type="button"
                disabled={!editThumbFile || isUpdatingThumb}
                onClick={handleSaveExistingThumbnail}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 dark:shadow-none transition-all flex items-center justify-center gap-2"
              >
                {isUpdatingThumb && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {isUpdatingThumb ? 'Uploading Thumbnail...' : 'Save Thumbnail'}
              </button>
            </motion.div>
          </div>
        )}

        {showStudyBuddy && (
          <div key="study-buddy-modal-overlay" className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowStudyBuddy(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-t-[40px] sm:rounded-[40px] shadow-2xl flex flex-col h-[80vh]"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-600 p-2 rounded-xl text-white">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold">AI Study Buddy</h3>
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">Always Learning</p>
                      <button 
                        onClick={() => toggleWebSearch(!isWebSearchEnabled)}
                        className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-1 transition-all ${isWebSearchEnabled ? 'text-emerald-500' : 'text-slate-300'}`}
                      >
                        <Search className="w-2.5 h-2.5" /> Web Search: {isWebSearchEnabled ? 'On' : 'Off'}
                      </button>
                    </div>
                  </div>
                </div>
                <button onClick={() => setShowStudyBuddy(false)} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full transition-all">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <div 
                ref={studyBuddyScrollRef}
                className="flex-1 overflow-y-auto p-6 space-y-4"
              >
                {studyBuddyMessages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center px-4">
                    <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800/70 rounded-full flex items-center justify-center mb-4">
                      <Sparkles className="w-8 h-8 text-indigo-400" />
                    </div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-2">How can I help you today?</h4>
                    <p className="text-sm text-slate-500">I can explain complex topics, summarize lessons, or create practice questions for you.</p>
                  </div>
                )}
                    {studyBuddyMessages.map((m, idx) => (
                  <div key={`study-buddy-msg-${m.id || 'idx-' + idx}`} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-4 rounded-3xl ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none'}`}>
                      <div className="prose prose-sm prose-p:leading-relaxed">
                        <ReactMarkdown components={{p: (props: any) => <p {...props} className="mb-0" />}}>{m.text}</ReactMarkdown>
                      </div>
                      <p className={`text-[9px] mt-2 opacity-60 ${m.role === 'user' ? 'text-right' : 'text-left'}`}>
                        {m.createdAt ? m.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Sending...'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-6 border-t border-slate-100 dark:border-slate-800">
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (new FormData(e.currentTarget)).get('text') as string;
                    if (text.trim()) {
                      handleStudyBuddyChat(text);
                      e.currentTarget.reset();
                    }
                  }}
                  className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-2 flex items-center gap-2"
                >
                  <input name="text" required placeholder="Ask your study buddy..." className="flex-1 bg-transparent border-none outline-none px-4 py-2 text-sm" />
                  <button type="submit" className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 dark:shadow-none">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}

        {showAddQuiz && (
          <div key="add-quiz-modal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAddQuiz(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-2xl font-bold mb-6">Create New Quiz</h2>
              <form onSubmit={handleAddQuiz} className="space-y-8">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Quiz Title</label>
                  <input name="title" required placeholder="e.g., Introduction to Neural Networks" className="w-full bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-5 py-3 border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 transition-all font-medium" />
                </div>
                
                <div className="space-y-6">
                  {[1, 2, 3].map(qNum => (
                    <div key={`exam-gen-q-${qNum}`} className="p-4 sm:p-6 bg-slate-50 dark:bg-slate-800/70 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-4">
                      <h4 className="font-bold text-indigo-600">Question {qNum}</h4>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">The Question</label>
                        <input name={`q${qNum}`} required className="w-full bg-white dark:bg-slate-900 rounded-xl px-4 py-2 text-sm border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[1, 2, 3, 4].map(oNum => (
                          <div key={`exam-gen-opt-${qNum}-${oNum}`}>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Option {oNum}</label>
                            <input name={`q${qNum}o${oNum}`} required className="w-full bg-white dark:bg-slate-900 rounded-xl px-4 py-2 text-xs border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500" />
                          </div>
                        ))}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Correct Answer Index (0-3)</label>
                        <select name={`q${qNum}a`} className="w-full bg-white dark:bg-slate-900 rounded-xl px-4 py-2 text-xs border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500">
                          <option value="0">Option 1</option>
                          <option value="1">Option 2</option>
                          <option value="2">Option 3</option>
                          <option value="3">Option 4</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Pedagogical Explanation</label>
                        <textarea 
                          name={`q${qNum}e`} 
                          required 
                          placeholder="Explain why the answer is correct and clarify confusion..." 
                          className="w-full bg-white dark:bg-slate-900 rounded-xl px-4 py-2 text-xs border border-slate-100 dark:border-slate-800 outline-none focus:border-indigo-500 min-h-[60px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <button type="submit" className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 dark:shadow-none transition-all">
                  Publish Quiz
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {isExamActive && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 overflow-hidden flex flex-col max-h-[90vh]"
            >
              {examPrepIndex < examPrepQuestions.length ? (
                <div className="space-y-6 sm:space-y-8 flex-1 overflow-y-auto pr-1 sm:pr-2 custom-scrollbar">
                  <div className="flex justify-between items-center gap-2">
                    <span className="bg-indigo-600 text-white px-3 sm:px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase">AI PRACTICE EXAM</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">Question {examPrepIndex + 1} of {examPrepQuestions.length}</span>
                      <button
                        type="button"
                        aria-label="Exit practice exam"
                        onClick={() => { setIsExamActive(false); setExamFeedback(null); }}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                     <h3 className="text-2xl font-bold leading-tight text-slate-900 dark:text-slate-100">{examPrepQuestions[examPrepIndex].question}</h3>
                  </div>

                  <div className="space-y-3">
                    {examPrepQuestions[examPrepIndex].options.map((opt, i) => (
                      <button 
                        key={`exam-prep-opt-btn-${examPrepIndex}-${i}`} 
                        onClick={() => !examFeedback && handleExamAnswer(i)}
                        disabled={!!examFeedback}
                        className={`w-full p-6 rounded-3xl text-left font-bold transition-all border-2 flex justify-between items-center group
                          ${!examFeedback 
                            ? 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 hover:border-indigo-600 hover:bg-white' 
                            : i === examPrepQuestions[examPrepIndex].correctAnswerIndex
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                              : 'bg-slate-50 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800 text-slate-400'
                          }
                        `}
                      >
                        {opt}
                        {!examFeedback && <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-all text-indigo-600" />}
                        {examFeedback && i === examPrepQuestions[examPrepIndex].correctAnswerIndex && <Check className="w-5 h-5 text-emerald-600" />}
                      </button>
                    ))}
                  </div>

                  {examFeedback && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      className="p-6 bg-indigo-50 border border-indigo-100 dark:border-indigo-900/60 rounded-[32px] space-y-3"
                    >
                      <div className="flex items-center gap-2 text-indigo-600 mb-2">
                         <Sparkles className="w-4 h-4" />
                         <span className="text-xs font-black uppercase tracking-wider">AI Explanation</span>
                      </div>
                      <p className="text-sm text-indigo-900 dark:text-indigo-200/80 leading-relaxed font-medium">{examFeedback}</p>
                      <button 
                        onClick={() => { setExamPrepIndex(prev => prev + 1); setExamFeedback(null); }}
                        className="w-full mt-4 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 dark:shadow-none"
                      >
                        Next Question
                      </button>
                    </motion.div>
                  )}
                </div>
              ) : (
                <div className="text-center space-y-6 sm:space-y-8 flex-1 overflow-y-auto pr-1 custom-scrollbar">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 bg-emerald-100 text-emerald-600 rounded-[36px] flex items-center justify-center mx-auto rotate-12">
                     <Trophy className="w-12 h-12" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-4xl font-black text-slate-900 dark:text-slate-100">Exam Complete!</h2>
                    <p className="text-slate-500 font-medium">Your score: <span className="text-indigo-600 text-2xl font-black">{examPrepScore}/{examPrepQuestions.length}</span></p>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/70 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-6">
                       <h3 className="font-bold text-slate-800 dark:text-slate-100">Your Progress Journey</h3>
                       <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest bg-indigo-50 px-3 py-1 rounded-full">Score Trend</span>
                    </div>
                    <div className="h-48 w-full">
                       <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={examHistory}>
                             <defs>
                                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                   <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                                   <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                </linearGradient>
                             </defs>
                             <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                             <XAxis dataKey="date" hide />
                             <YAxis hide domain={[0, 100]} />
                             <Tooltip 
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                labelStyle={{ fontWeight: 'bold' }}
                             />
                             <Area type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                          </AreaChart>
                       </ResponsiveContainer>
                    </div>
                  </div>

                  <button 
                    onClick={handleFinishExamPrep}
                    className="w-full py-5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
                  >
                    Return to Dashboard
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}

        {activeQuizId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => { if (quizCompleted) setActiveQuizId(null); }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className={`relative w-full ${quizCompleted ? 'max-w-2xl' : 'max-w-lg'} bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 overflow-y-auto max-h-[90vh] flex flex-col`}
            >
              {(() => {
                const quiz = quizzes.find(q => q.id === activeQuizId);
                if (!quiz) return null;
                const currentQuestion = quiz.questions[activeQuizStep];

                if (quizCompleted) {
                  const myResult = quizResults.find(r => r.quizId === activeQuizId && r.studentUid === user?.uid);
                  const displayFeedback = currentAiFeedback || (myResult && myResult.aiFeedback) || "";
                  return (
                    <div className="flex flex-col flex-1 overflow-hidden">
                      <div className="text-center pb-4 border-b border-slate-100 dark:border-slate-800 mb-6 flex flex-col sm:flex-row items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shrink-0">
                            <Trophy className="w-6 h-6" />
                          </div>
                          <div className="text-left">
                            <h2 className="text-xl font-bold">Quiz Completed!</h2>
                            <p className="text-xs text-slate-500">{quiz.title}</p>
                          </div>
                        </div>
                        <div className="bg-indigo-50 border border-indigo-100 dark:border-indigo-900/60/50 px-5 py-2.5 rounded-2xl shrink-0">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-0.5">Your Score</span>
                          <span className="text-xl font-black text-indigo-600">{myResult?.score || 0}</span>
                          <span className="text-xs text-slate-400 font-bold"> / {myResult?.totalQuestions || quiz.questions.length}</span>
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto pr-1 mb-6 custom-scrollbar space-y-4">
                        <div className="p-1">
                          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-1.5 font-mono">
                            <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
                            Personalized AI Review Suggestions
                          </h3>
                          
                          {isGeneratingQuizFeedback ? (
                            <div className="p-8 bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800 rounded-3xl flex flex-col items-center justify-center text-center space-y-3">
                              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                              <p className="text-xs font-black text-indigo-900 dark:text-indigo-200 tracking-wide uppercase">Compiling revision topics...</p>
                              <p className="text-[11px] text-slate-400 max-w-sm">
                                Skolafy's pedagogical analysis models are comparing your selections with core curriculum learning goals to chart your review advice.
                              </p>
                            </div>
                          ) : (
                            <div className="bg-gradient-to-br from-indigo-50/40 to-indigo-50/10 border border-indigo-100 dark:border-indigo-900/60/60 p-6 rounded-3xl">
                              <div className="markdown-body prose prose-indigo max-w-none text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                                <ReactMarkdown>{displayFeedback || "A personalized evaluation report is being generated based on your answers."}</ReactMarkdown>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <button 
                        onClick={() => setActiveQuizId(null)}
                        className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-md focus:ring-2 focus:ring-slate-900 focus:outline-none"
                      >
                        Back to Syllabus
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center mb-4 font-sans">
                       <h3 className="text-xl font-bold">{quiz.title}</h3>
                       <span className="text-xs font-bold text-slate-400">Step {activeQuizStep + 1} of {quiz.questions.length}</span>
                    </div>
                    
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mb-4">
                       <div 
                        className="bg-indigo-600 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${((activeQuizStep + 1) / quiz.questions.length) * 100}%` }}
                       />
                    </div>

                    {/* Countdown Timer Visual Banner */}
                    {quizTotalTime > 0 && (
                      <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-100 dark:border-slate-700/60 transition-all">
                        <div className="flex items-center gap-2.5">
                          <Clock className={`w-5 h-5 ${quizTimeLeft < 15 ? 'text-rose-500 animate-pulse' : 'text-indigo-600 dark:text-indigo-400'}`} />
                          <div className="flex flex-col">
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100 tracking-tight">Active Challenge Timer</span>
                            <span className="text-[10px] text-slate-400 font-medium font-sans">Quiz automatically submits when time expires</span>
                          </div>
                        </div>
                        <div className={`text-sm font-black px-4 py-2 rounded-2xl font-mono border tracking-wider transition-all duration-300 ${
                          quizTimeLeft < 15 
                            ? 'bg-rose-50 border-rose-100 text-rose-600 dark:bg-rose-950/40 dark:border-rose-900/40 dark:text-rose-400 animate-pulse' 
                            : 'bg-indigo-50 border-indigo-100/50 text-indigo-600 dark:bg-indigo-950/40 dark:border-indigo-900/40 dark:text-indigo-400'
                        }`}>
                          {Math.floor(quizTimeLeft / 60)}:{(quizTimeLeft % 60).toString().padStart(2, '0')}
                        </div>
                      </div>
                    )}

                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">{currentQuestion.question}</p>

                    <div className="space-y-3">
                      {currentQuestion.options.map((option, oIdx) => {
                        const isSelected = activeQuizAnswers[activeQuizStep] === oIdx;
                        const isCorrect = oIdx === currentQuestion.correctAnswerIndex;
                        const showCorrectness = showQuizExplanation;
                        
                        let buttonClass = 'border-slate-100 hover:border-indigo-200 hover:bg-slate-50 text-slate-600';
                        if (isSelected && !showCorrectness) {
                          buttonClass = 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-sm';
                        } else if (showCorrectness) {
                          if (isCorrect) {
                            buttonClass = 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm';
                          } else if (isSelected) {
                            buttonClass = 'border-rose-500 bg-rose-50 text-rose-900 shadow-sm';
                          } else {
                            buttonClass = 'border-slate-100 opacity-50 grayscale text-slate-400';
                          }
                        }

                        return (
                          <button 
                            key={`quiz-opt-${activeQuizStep}-${oIdx}`}
                            disabled={showQuizExplanation}
                            onClick={() => {
                              const newAnswers = [...activeQuizAnswers];
                              newAnswers[activeQuizStep] = oIdx;
                              setActiveQuizAnswers(newAnswers);
                            }}
                            className={`w-full p-4 rounded-2xl border transition-all text-left font-medium relative overflow-hidden ${buttonClass}`}
                          >
                            <div className="flex items-center justify-between">
                              <span>{option}</span>
                              {showCorrectness && isCorrect && <CheckCircle className="w-5 h-5 text-emerald-600" />}
                              {showCorrectness && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-rose-600" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <AnimatePresence>
                      {showQuizExplanation && (
                        <motion.div 
                          key="quiz-explanation-box"
                          initial={{ opacity: 0, y: 10 }} 
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className={`p-5 rounded-3xl border text-sm leading-relaxed ${
                            activeQuizAnswers[activeQuizStep] === currentQuestion.correctAnswerIndex 
                              ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                              : 'bg-indigo-50 border-indigo-100 dark:border-indigo-900/60 text-indigo-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-2 font-black uppercase tracking-widest text-[9px]">
                            <Sparkles className="w-3 h-3" /> Teacher's Explanation
                          </div>
                          <p>{currentQuestion.explanation || "This question tests your understanding of the core lesson concepts."}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="pt-8 flex gap-3">
                      {activeQuizStep > 0 && !showQuizExplanation && (
                        <button 
                          onClick={() => setActiveQuizStep(prev => prev - 1)}
                          className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                        >
                          Back
                        </button>
                      )}
                      
                      {!showQuizExplanation ? (
                        <button 
                          disabled={activeQuizAnswers[activeQuizStep] === undefined}
                          onClick={() => setShowQuizExplanation(true)}
                          className="flex-[2] py-4 bg-indigo-900 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-black transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-xl shadow-indigo-100 dark:shadow-none"
                        >
                          Check Answer
                        </button>
                      ) : activeQuizStep < quiz.questions.length - 1 ? (
                        <button 
                          onClick={() => {
                            setActiveQuizStep(prev => prev + 1);
                            setShowQuizExplanation(false);
                          }}
                          className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 dark:shadow-none"
                        >
                          Next Question
                        </button>
                      ) : (
                        <button 
                          onClick={handleSubmitQuiz}
                          className="flex-[2] py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                        >
                          Submit Quiz
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </div>
        )}
        {showLeaderboard && (
          <LeaderboardView 
            key="leaderboard-view-modal"
            leaderboard={leaderboard} 
            currentUserUid={user?.uid} 
            onClose={() => setShowLeaderboard(false)} 
          />
        )}
      </AnimatePresence>
        
      <AnimatePresence>
          {showProfile && profile && (
            <StudentProfileModal 
              key="student-profile-modal"
              profile={profile} 
              wallet={wallet}
              walletTransactions={walletTransactions}
              onOpenWithdrawModal={() => { setWithdrawError(null); setShowWithdrawModal(true); }}
              onLogout={handleSignOut}
              onClose={() => setShowProfile(false)} 
              reminderEnabled={reminderEnabled}
              setReminderEnabled={setReminderEnabled}
              reminderTime={reminderTime}
              setReminderTime={setReminderTime}
              reminderMessage={reminderMessage}
              setReminderMessage={setReminderMessage}
              onTestNotification={handleTestNotification}
              isAdmin={isAdmin}
              onCreatePromoClick={() => setShowCreatePromotionModal(true)}
            />
          )}

          {showCreatePromotionModal && (
            <CreatePromotionModal 
              key="create-promotion-modal"
              onClose={() => setShowCreatePromotionModal(false)}
              onSubmit={handleCreatePromotion}
            />
          )}

          {courseToDelete && (
            <div key="delete-course-confirm-modal" className="fixed inset-0 z-[160] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white dark:bg-slate-900 w-full max-w-md p-8 rounded-[32px] shadow-2xl border border-slate-100 dark:border-slate-800"
              >
                <div className="flex items-center gap-3 text-rose-600 mb-4">
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-2xl">
                    <Trash2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight text-slate-900 dark:text-white">Confirm Deletion</h3>
                    <p className="text-xs text-rose-500 font-extrabold tracking-widest uppercase">Permanent Academic Removal</p>
                  </div>
                </div>
                
                <p className="text-sm text-slate-600 dark:text-slate-300 font-medium mb-6 leading-relaxed">
                  Are you absolutely sure you want to delete <span className="font-bold text-slate-950 dark:text-white">"{courses.find(c => c.id === courseToDelete)?.title || "this course"}"</span>? This will permanently remove the course curriculum, syllabus, and all associated lesson roadmaps from Skolafy. This action cannot be reversed.
                </p>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await handleDeleteCourse(courseToDelete);
                      setCourseToDelete(null);
                    }}
                    className="flex-1 px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-lg active:scale-95"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseToDelete(null)}
                    className="flex-1 px-6 py-3 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-xs uppercase tracking-widest rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all text-center active:scale-95"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {selectedTeacherProfile && (
            <TeacherProfileModal 
              key={`teacher-profile-modal-${selectedTeacherProfile.uid}`}
              teacher={selectedTeacherProfile} 
              isFollowing={followedTeachers.includes(selectedTeacherProfile.uid)}
              onFollow={() => handleFollowTeacher(selectedTeacherProfile.uid)}
              onViewCourses={() => {
                setSearchQuery(selectedTeacherProfile.displayName);
                setSelectedCategory('All');
                setActiveView('dashboard');
                setSelectedTeacherProfile(null);
              }}
              onClose={() => setSelectedTeacherProfile(null)} 
            />
          )}

          {selectedResultFeedback && (
            <motion.div 
              key="selected-result-feedback-modal"
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[40px] shadow-2xl p-10 max-h-[85vh] flex flex-col overflow-hidden"
              >
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-6 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center">
                      <Sparkles className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">Concept Analysis Insights</h2>
                      <p className="text-xs text-slate-500">Suggested revision guidelines for: {selectedResultFeedback.title}</p>
                    </div>
                  </div>
                  <div className="bg-indigo-50 text-indigo-700 font-extrabold px-4 py-2 rounded-xl text-xs flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-emerald-600" /> Score: {selectedResultFeedback.score} / {selectedResultFeedback.total}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-1 mb-6 custom-scrollbar">
                  <div className="bg-gradient-to-br from-indigo-50/20 to-slate-50 border border-slate-100 dark:border-slate-800 p-6 rounded-3xl">
                    <div className="markdown-body prose prose-indigo max-w-none text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      <ReactMarkdown>{selectedResultFeedback.feedback}</ReactMarkdown>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => setSelectedResultFeedback(null)}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-md shrink-0 focus:outline-none"
                >
                  Close Feedback Report
                </button>
              </motion.div>
            </motion.div>
          )}

          {pointsAwarded && (
            <PointsAwardedToast key="points-award-toast" amount={pointsAwarded.amount} reason={pointsAwarded.reason} />
          )}

          {/* Active Academic Challenge Popup Dialog */}
          {activeChallengePopup && (
            <div
              key="active-challenge-popup-overlay"
              className="fixed inset-0 z-[160] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => dismissChallengePopup(activeChallengePopup.id)}
              role="dialog"
              aria-modal="true"
              aria-label="Active Scholar Challenge"
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[40px] shadow-2xl p-6 sm:p-10 max-h-[90vh] flex flex-col overflow-y-auto border border-indigo-100 dark:border-slate-800"
              >
                {/* Close Button / Header */}
                <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800 mb-6 font-sans shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 bg-amber-50 dark:bg-amber-950/40 text-amber-500 rounded-full flex items-center justify-center">
                      <Trophy className="w-5 h-5 animate-bounce" />
                    </div>
                    <div>
                       <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">Active Scholar Challenge</h3>
                       <p className="text-[10px] text-slate-400 font-medium font-sans">Earn ₦{activeChallengePopup.rewardAmount.toLocaleString()} Instant Reward</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close challenge notification"
                    onClick={() => dismissChallengePopup(activeChallengePopup.id)}
                    className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Answering Progress */}
                {!challengeCompleted && activeChallengePopup.questions && activeChallengePopup.questions.length > 0 && (
                  <div className="flex-1 flex flex-col overflow-hidden justify-between">
                    <div>
                      <div className="flex justify-between items-center text-xs font-bold text-slate-400 mb-2">
                        <span>Question {activeChallengeStep + 1} of {activeChallengePopup.questions.length}</span>
                        <span className="font-mono text-xs">{Math.floor(challengeTimeLeft / 60)}:{(challengeTimeLeft % 60).toString().padStart(2, '0')}</span>
                      </div>
                      {/* Progress Bar */}
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-1 rounded-full mb-6">
                        <div 
                          className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                          style={{ width: `${((activeChallengeStep + 1) / activeChallengePopup.questions.length) * 100}%` }}
                        />
                      </div>

                      {/* Timer Alert Visual */}
                      {challengeTimeLeft < 15 && (
                        <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 rounded-2xl flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold animate-pulse">
                          <Clock className="w-4 h-4 animate-spin" />
                          <span>Hurry up! Auto-submitting in {challengeTimeLeft} seconds</span>
                        </div>
                      )}

                      <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">
                        {activeChallengePopup.questions[activeChallengeStep].question}
                      </h4>

                      <div className="space-y-3">
                        {activeChallengePopup.questions[activeChallengeStep].options.map((option, oIdx) => (
                          <button
                            key={`challenge-opt-${activeChallengeStep}-${oIdx}`}
                            onClick={() => {
                              const updated = [...activeChallengeAnswers];
                              updated[activeChallengeStep] = oIdx;
                              setActiveChallengeAnswers(updated);
                            }}
                            className={`w-full text-left p-4 rounded-2xl border text-sm transition-all flex justify-between items-center ${
                              activeChallengeAnswers[activeChallengeStep] === oIdx
                                ? 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-md'
                                : 'bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-200'
                            }`}
                          >
                            <span>{option}</span>
                            <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] ${
                              activeChallengeAnswers[activeChallengeStep] === oIdx
                                ? 'bg-white text-indigo-600 border-white dark:border-slate-800'
                                : 'border-slate-300'
                            }`}>
                              {String.fromCharCode(65 + oIdx)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-8 border-t border-slate-100 dark:border-slate-800 flex justify-between gap-4 mt-6 shrink-0">
                      <button
                        disabled={activeChallengeStep === 0}
                        onClick={() => setActiveChallengeStep(prev => prev - 1)}
                        className="px-6 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-2xl text-xs font-bold font-sans disabled:opacity-40"
                      >
                        Previous
                      </button>
                      {activeChallengeStep < activeChallengePopup.questions.length - 1 ? (
                        <button
                          onClick={() => setActiveChallengeStep(prev => prev + 1)}
                          className="px-8 py-3.5 bg-indigo-600 text-white rounded-2xl text-xs font-bold font-sans hover:bg-indigo-700 active:scale-95 transition-all"
                        >
                          Next
                        </button>
                      ) : (
                        <button
                          onClick={async () => {
                            setChallengeCompleted(true);
                            
                            // Calculate score
                            let scoredCorrect = 0;
                            activeChallengePopup.questions?.forEach((q, idx) => {
                              if (activeChallengeAnswers[idx] === q.correctAnswerIndex) {
                                scoredCorrect++;
                              }
                            });
                            const total = activeChallengePopup.questions?.length || 1;
                            const scorePercent = (scoredCorrect / total) * 100;
                            
                            await handleCompletePromotion(activeChallengePopup, scorePercent);
                            setActiveChallengePopup(null);
                          }}
                          className="px-8 py-3.5 bg-emerald-600 font-black text-white rounded-2xl text-xs font-sans uppercase tracking-widest hover:bg-emerald-700 active:scale-95 transition-all"
                        >
                          Submit Challenge
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* If general challenge data without questions */}
                {(!activeChallengePopup.questions || activeChallengePopup.questions.length === 0) && (
                  <div className="text-center py-6 space-y-5">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      {activeChallengePopup.description}
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={async () => {
                          setChallengeCompleted(true);
                          await handleCompletePromotion(activeChallengePopup, 100);
                          dismissChallengePopup(activeChallengePopup.id);
                        }}
                        className="w-full sm:w-auto px-8 py-3.5 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-colors cursor-pointer"
                      >
                        Complete Challenge Instantly
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissChallengePopup(activeChallengePopup.id)}
                        className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl text-xs font-bold uppercase tracking-wider hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          )}

          {/* Floating Chatbot - Restored global helper */}
          {user && !isAnyModalOpen && (
            <FloatingChatbot 
              key="global-floating-chatbot"
              messages={globalChatMessages}
              isLoading={isGlobalChatLoading}
              onSend={handleGlobalChatSend}
            />
          )}

          {/* Highly Visible Floating PWA Install Banner */}
          {!isStandalone && (
            <motion.div
              key="highly-visible-pwa-install-banner"
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="fixed bottom-24 left-4 right-4 md:left-8 md:right-auto md:bottom-8 md:max-w-md z-[120] bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 text-white p-4 rounded-3xl shadow-2xl border border-indigo-500/30 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-500/20 rounded-2xl leading-none text-lg shrink-0">
                  ⚡
                </div>
                <div className="text-left">
                  <h4 className="font-extrabold text-xs uppercase tracking-wider mb-0.5 whitespace-nowrap">Install Skolafy App 🔘</h4>
                  <p className="text-[10px] text-indigo-100 font-medium leading-tight">
                    {installInfo ? (
                      <span className="text-amber-400 font-bold animate-pulse">{installInfo}</span>
                    ) : (
                      "Install for fast, offline-resilient access."
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={handleInstall}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-xl transition-all shadow-md active:scale-95 whitespace-nowrap"
                >
                  Install 🔘
                </button>
              </div>
            </motion.div>
          )}

          <InstallGuideModal 
            key="install-guide-modal-presence"
            isOpen={showInstallGuide} 
            onClose={() => setShowInstallGuide(false)} 
            handleInstall={handleInstall}
            deferredPrompt={deferredPrompt}
          />
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}

