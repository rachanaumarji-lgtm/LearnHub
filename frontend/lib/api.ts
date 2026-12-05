
import {
  AuthResponse,
  User,
  Course,
  RecommendationResponse,
  SearchResponse,
} from "@/types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api";

export function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem("learnhub_token");
}

export function saveToken(token: string) {
  localStorage.setItem("learnhub_token", token);
}

export function removeToken() {
  localStorage.removeItem("learnhub_token");
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) {
      removeToken();

      window.dispatchEvent(
        new Event("learnhub:unauthorized"),
      );
    }

    const message = Array.isArray(data?.message)
      ? data.message.join(", ")
      : data?.message ||
        "Something went wrong. Please try again.";

    throw new Error(message);
  }

  return data as T;
}

export const authApi = {
  login(email: string, password: string) {
    return apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  register(
    name: string,
    email: string,
    password: string,
  ) {
    return apiRequest<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name,
        email,
        password,
      }),
    });
  },

  me() {
    return apiRequest<User>("/auth/me");
  },
};

export const coursesApi = {
  getAll() {
    return apiRequest<Course[]>("/courses");
  },

  getById(id: string) {
    return apiRequest<Course>(
      `/courses/${encodeURIComponent(id)}`,
    );
  },

  search(params: Record<string, string>) {
    const query = new URLSearchParams(params);

    return apiRequest<SearchResponse>(
      `/search/courses?${query.toString()}`,
    );
  },
};

export const recommendationsApi = {
  getForMe(limit = 10) {
    return apiRequest<RecommendationResponse>(
      `/recommendations/me?limit=${limit}`,
    );
  },

  getPopular(limit = 10) {
    return apiRequest<RecommendationResponse>(
      `/recommendations/popular?limit=${limit}`,
    );
  },

  getSimilar(courseId: string, limit = 5) {
    return apiRequest<RecommendationResponse>(
      `/recommendations/similar/${encodeURIComponent(courseId)}?limit=${limit}`,
    );
  },
};

export const interactionsApi = {
  record(
    type: "VIEW" | "SEARCH" | "CLICK" | "START_LESSON" | "RECOMMENDATION_IMPRESSION" | "RECOMMENDATION_CLICK", 
    courseId?: string,
    lessonId?: string,
    metadata?: Record<string, unknown>,
  ) {
    return apiRequest("/interactions", {
      method: "POST",
      body: JSON.stringify({
        type,
        courseId,
        lessonId,
        metadata,
      }),
    });
  },

  getMine() {
    return apiRequest("/interactions/me");
  },
};

import type {
  CourseDetail,
  LearningCourse,
  LessonProgress,
  EnrollmentRecord,
  EnrolledCourse,
  LearningQuiz,
  QuizResult,
} from "@/types";

export const enrollmentsApi = {
  enroll: (courseId: string) =>
    apiRequest<{
      message: string;
      enrollment: EnrollmentRecord;
    }>("/enrollments", {
      method: "POST",
      body: JSON.stringify({ courseId }),
    }),

  getStatus: (courseId: string) =>
    apiRequest<{
      enrolled: boolean;
      enrollment: EnrollmentRecord | null;
    }>(`/enrollments/status/${courseId}`),

  getMine: () =>
    apiRequest<EnrolledCourse[]>("/enrollments/me"),
};

export const learningApi = {
  getCourseDetail: (courseId: string) =>
    apiRequest<CourseDetail>(`/courses/${courseId}`),

  getCourse: (courseId: string) =>
    apiRequest<LearningCourse>(
      `/learning/courses/${courseId}`,
    ),

  updateProgress: (
    lessonId: string,
    data: {
      watchTime?: number;
      lastPosition?: number;
    },
  ) =>
    apiRequest<LessonProgress>(
      `/learning/lessons/${lessonId}/progress`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    ),

  completeLesson: (lessonId: string) =>
    apiRequest<{
      lessonCompleted: boolean;
      courseCompleted: boolean;
      progressPercentage: number;
    }>(`/learning/lessons/${lessonId}/complete`, {
      method: "POST",
    }),
};

export const quizzesApi = {
  getQuiz: (quizId: string) =>
    apiRequest<LearningQuiz>(`/quizzes/${quizId}`),

  submit: (
    quizId: string,
    answers: {
      questionId: string;
      selectedOption: number;
    }[],
  ) =>
    apiRequest<QuizResult>(
      `/quizzes/${quizId}/submit`,
      {
        method: "POST",
        body: JSON.stringify({ answers }),
      },
    ),

  getAttempts: (quizId: string) =>
    apiRequest<
      {
        id: string;
        score: number;
        passed: boolean;
        submittedAt: string;
      }[]
    >(`/quizzes/${quizId}/attempts`),
};

import type {
  Skill,
  LearningGoal,
  SkillGapResponse,
} from "@/types";

export const goalsApi = {
  getSkills: () =>
    apiRequest<Skill[]>("/goals/skills"),

  getAll: () =>
    apiRequest<LearningGoal[]>("/goals"),

  getById: (goalId: string) =>
    apiRequest<LearningGoal>(
      `/goals/${goalId}`,
    ),

  create: (data: {
    title: string;
    description?: string;
    skillIds: string[];
  }) =>
    apiRequest<{ id: string }>("/goals", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  remove: (goalId: string) =>
    apiRequest<{ message: string }>(
      `/goals/${goalId}`,
      {
        method: "DELETE",
      },
    ),

  getRecommendations: (
    goalId: string,
    limit = 10,
  ) =>
    apiRequest<SkillGapResponse>(
      `/recommendations/skill-gap/${goalId}?limit=${limit}`,
    ),
};

import type {
  AnalyticsOverview,
  PopularCourseAnalytics,
  AnalyticsHistory,
  JobExecution,
} from "@/types";

export const analyticsApi = {
  getOverview: () =>
    apiRequest<AnalyticsOverview>(
      "/analytics/overview",
    ),

  getPopularCourses: () =>
    apiRequest<PopularCourseAnalytics[]>(
      "/analytics/popular-courses",
    ),

  getHistory: () =>
    apiRequest<AnalyticsHistory[]>(
      "/analytics/history",
    ),

  getJobs: () =>
    apiRequest<JobExecution[]>(
      "/analytics/jobs",
    ),

  createSnapshot: () =>
    apiRequest<AnalyticsHistory>(
      "/analytics/snapshot",
      { method: "POST" },
    ),
};
