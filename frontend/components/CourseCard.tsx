
"use client";

import Link from "next/link";
import {
  BookOpen,
  Code2,
  Globe,
  Star,
  Users,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useEffect } from "react";
import { Course } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { interactionsApi } from "@/lib/api";

interface CourseCardProps {
  course: Course;
  reason?: string;
}

export default function CourseCard({
  course,
  reason,
}: CourseCardProps) {
  const { isAuthenticated } = useAuth();
  
useEffect(() => {
  if (!isAuthenticated || !reason) return;

  void interactionsApi
    .record("RECOMMENDATION_IMPRESSION", course.id)
    .catch(() => {});
}, [isAuthenticated, course.id, reason]);

const category = course.category.toLowerCase();

  const CourseIcon = category.includes("web")
    ? Globe
    : category.includes("programming")
      ? Code2
      : BookOpen;

  const gradient = category.includes("web")
    ? "from-blue-500 to-cyan-500"
    : category.includes("programming")
      ? "from-indigo-600 to-violet-500"
      : "from-emerald-500 to-teal-500";

  const difficultyStyles = {
    BEGINNER: "bg-green-100 text-green-700",
    INTERMEDIATE: "bg-amber-100 text-amber-700",
    ADVANCED: "bg-red-100 text-red-700",
  };

  const instructor =
    course.instructorName ||
    course.instructor?.name ||
    "LearnHub Instructor";

  const enrollments =
    course.enrollmentCount ??
    course._count?.enrollments ??
    0;

  function handleClick() {
  if (isAuthenticated) {
    void interactionsApi
      .record(
        reason ? "RECOMMENDATION_CLICK" : "CLICK",
        course.id,
      )
      .catch(() => {});
  }
}

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">

      <div
        className={`flex h-44 items-center justify-center bg-gradient-to-br ${gradient}`}
        style={
          course.thumbnailUrl
            ? {
                backgroundImage: `url("${course.thumbnailUrl}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      >
        {!course.thumbnailUrl && (
          <CourseIcon size={64} className="text-white/90" />
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

          <span className="text-xs font-semibold text-indigo-600">
            {course.category}
          </span>

          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${difficultyStyles[course.difficulty]}`}
          >
            {course.difficulty.charAt(0) +
              course.difficulty.slice(1).toLowerCase()}
          </span>

        </div>

        <h3 className="mb-2 text-lg font-bold text-slate-900">
          {course.title}
        </h3>

        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-slate-500">
          {course.description}
        </p>

        <p className="mb-4 text-sm text-slate-600">
          By {instructor}
        </p>

        <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-slate-600">

          <span className="flex items-center gap-1">
            <Star size={16} className="fill-amber-400 text-amber-400" />

            {course.averageRating
              ? course.averageRating.toFixed(1)
              : "Not rated"}
          </span>

          <span className="flex items-center gap-1">
            <Users size={16} />
            {enrollments} learners
          </span>

        </div>

        {reason && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-indigo-50 p-3 text-xs text-indigo-700">
            <Sparkles size={16} className="shrink-0" />
            {reason}
          </div>
        )}

        <Link
          href={`/courses/${course.id}`}
          onClick={handleClick}
          className="mt-auto flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700"
        >
          View Course
          <ArrowRight size={17} />
        </Link>

      </div>
    </article>
  );
}
