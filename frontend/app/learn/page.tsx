
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Trophy } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { enrollmentsApi } from "@/lib/api";
import type { EnrolledCourse } from "@/types";

export default function MyLearningPage() {
  const { user, loading: authLoading } = useAuth();

  const [courses, setCourses] =
    useState<EnrolledCourse[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setCourses([]);
      setLoading(false);
      return;
    }

    enrollmentsApi
      .getMine()
      .then(setCourses)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const completed = courses.filter(
    (item) => item.status === "COMPLETED",
  ).length;

  return (
    <>
      <Navbar />

      <main className="mx-auto min-h-screen max-w-6xl px-6 py-10">
        <h1 className="text-3xl font-bold">
          My Learning
        </h1>

        <p className="mt-2 text-slate-500">
          Track your courses and learning progress.
        </p>

        {!authLoading && !user ? (
          <div className="mt-10 rounded-xl bg-white p-8 text-center">
            <p className="mb-4">
              Sign in to view your enrolled courses.
            </p>
            <Link
              href="/login"
              className="text-indigo-600"
            >
              Sign in
            </Link>
          </div>
        ) : loading || authLoading ? (
          <p className="mt-10">Loading courses...</p>
        ) : (
          <>
            <div className="my-8 grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Enrolled Courses",
                  value: courses.length,
                },
                {
                  label: "In Progress",
                  value: courses.length - completed,
                },
                {
                  label: "Completed",
                  value: completed,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <p className="text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {error && (
              <p className="mb-5 text-red-600">
                {error}
              </p>
            )}

            {courses.length === 0 && !error && (
              <div className="rounded-xl bg-white p-10 text-center">
                <BookOpen className="mx-auto mb-4 text-indigo-600" />
                <p className="mb-4">
                  You haven't enrolled in any courses.
                </p>
                <Link
                  href="/#courses"
                  className="text-indigo-600"
                >
                  Explore Courses
                </Link>
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {courses.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div className="mb-3 flex items-center gap-2 text-indigo-600">
                    {item.status === "COMPLETED" ? (
                      <Trophy size={20} />
                    ) : (
                      <BookOpen size={20} />
                    )}

                    {item.status === "COMPLETED"
                      ? "Completed"
                      : "In Progress"}
                  </div>

                  <h2 className="mb-3 text-xl font-bold">
                    {item.course.title}
                  </h2>

                  <p className="mb-5 text-sm text-slate-500">
                    {item.course.description}
                  </p>

                  <div className="mb-2 flex justify-between text-sm">
                    <span>
                      {item.completedLessons}/
                      {item.totalLessons} lessons
                    </span>
                    <span>
                      {item.progressPercentage}%
                    </span>
                  </div>

                  <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-indigo-600"
                      style={{
                        width: `${item.progressPercentage}%`,
                      }}
                    />
                  </div>

                  <Link
                    href={`/learn/${item.courseId}`}
                    className="block rounded-lg bg-indigo-600 px-5 py-3 text-center font-semibold text-white"
                  >
                    {item.status === "COMPLETED"
                      ? "Review Course"
                      : "Continue Learning"}
                  </Link>
                </article>
              ))}
            </div>
          </>
        )}
      </main>

      <Footer />
    </>
  );
}
