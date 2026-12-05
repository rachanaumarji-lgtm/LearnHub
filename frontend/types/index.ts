
export type Role = "STUDENT" | "INSTRUCTOR" | "ADMIN";

export type Difficulty =
  | "BEGINNER"
  | "INTERMEDIATE"
  | "ADVANCED";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  bio?: string | null;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  thumbnailUrl?: string | null;
  instructorId?: string;
  instructorName?: string;

  instructor?: {
    id: string;
    name: string;
  };

  averageRating?: number;
  enrollmentCount?: number;
  lessonCount?: number;

  _count?: {
    lessons: number;
    enrollments: number;
    ratings: number;
  };
}

export interface RecommendedCourse extends Course {
  score: number;
  reason: string;
}

export interface RecommendationResponse {
  count: number;
  recommendations: RecommendedCourse[];
}

export interface SearchResponse {
  courses: Course[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  processingTimeMs: number;
}

export interface LessonProgress {
  id: string;
  completed: boolean;
  watchTime: number;
  lastPosition: number;
  completedAt?: string | null;
}

export interface LearningLesson {
  id: string;
  title: string;
  description?: string | null;
  content?: string | null;
  videoUrl?: string | null;
  resourceUrl?: string | null;
  duration: number;
  position: number;
  isPreview: boolean;
  progress?: LessonProgress[];
  quiz?: {
    id: string;
    title: string;
    passingScore: number;
  } | null;
}

export interface CourseDetail extends Course {
  lessons: LearningLesson[];
}

export interface LearningCourse extends CourseDetail {
  totalLessons: number;
  completedLessons: number;
  progressPercentage: number;
}

export interface EnrollmentRecord {
  id: string;
  courseId: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  enrolledAt: string;
  completedAt?: string | null;
}

export interface EnrolledCourse extends EnrollmentRecord {
  course: Course;
  totalLessons: number;
  completedLessons: number;
  progressPercentage: number;
}

export interface LearningQuiz {
  id: string;
  title: string;
  passingScore: number;
  questions: {
    id: string;
    question: string;
    options: string[];
    position: number;
  }[];
}

export interface QuizResult {
  attemptId: string;
  score: number;
  passed: boolean;
  correctAnswers: number;
  totalQuestions: number;
  passingScore: number;
  message: string;
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

export interface LearningGoal {
  id: string;
  userId: string;
  title: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;

  targetSkills: Skill[];
  acquiredSkills: Skill[];
  missingSkills: Skill[];

  progressPercentage: number;
}

export interface SkillGapCourse
  extends RecommendedCourse {
  matchedSkillIds: string[];
  skillCoverage: number;
}

export interface SkillGapResponse {
  goalId: string;
  count: number;
  recommendations: SkillGapCourse[];
  message?: string;
}

export interface AnalyticsOverview {
  totalStudents: number;
  totalCourses: number;
  activeLearners: number;
  totalEnrollments: number;
  completionRate: number;
  quizPassRate: number;
  averageQuizScore: number;
  averageRating: number;
  recommendationCTR: number;
}

export interface PopularCourseAnalytics {
  id: string;
  title: string;
  category: string;
  enrollmentCount: number;
  completedCount: number;
  completionRate: number;
  averageRating: number;
}

export interface AnalyticsHistory
  extends AnalyticsOverview {
  id: string;
  date: string;
}

export interface JobExecution {
  id: string;
  jobName: string;
  status: string;
  startedAt: string;
  completedAt?: string | null;
  error?: string | null;
}
