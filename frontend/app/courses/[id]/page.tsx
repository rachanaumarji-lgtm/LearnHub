
"use client";
import SimilarCourses from "@/components/SimilarCourses";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  Clock,
  User,
  ArrowLeft,
  PlayCircle,
  CheckCircle,
} from "lucide-react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import {
  learningApi,
  enrollmentsApi,
  interactionsApi,
} from "@/lib/api";
import type { CourseDetail } from "@/types";

function CourseDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [course, setCourse] =
    useState<CourseDetail | null>(null);

  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const courseId = params.id;

  useEffect(() => {
    learningApi
      .getCourseDetail(courseId)
      .then(setCourse)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [courseId]);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setEnrolled(false);
      return;
    }

    enrollmentsApi
      .getStatus(courseId)
      .then((data) => setEnrolled(data.enrolled))
      .catch((err) => setError(err.message));

    interactionsApi
      .record("VIEW", courseId)
      .catch(() => {});
  }, [courseId, user, authLoading]);

  async function handleEnroll() {
    if (!user) {
      router.push("/login");
      return;
    }

    try {
      setBusy(true);
      setError("");

      await enrollmentsApi.enroll(courseId);
      setEnrolled(true);

      router.push(`/learn/${courseId}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Enrollment failed",
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center">
        Loading course...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="p-12 text-center">
        <p>{error || "Course not found"}</p>
        <Link href="/" className="text-indigo-600">
          Return home
        </Link>
      </div>
    );
  }

  const duration = course.lessons.reduce(
    (total, lesson) => total + lesson.duration,
    0,
  );

  return (
    <>
      <Navbar />

      <main className="mx-auto max-w-6xl px-6 py-10">
        <Link
          href="/"
          className="mb-6 flex items-center gap-2 text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to courses
        </Link>

        <div className="rounded-3xl bg-indigo-950 p-10 text-white">
          <p className="mb-3 text-indigo-200">
            {course.category} · {course.difficulty}
          </p>

          <h1 className="mb-4 text-4xl font-bold">
            {course.title}
          </h1>

          <p className="max-w-3xl text-indigo-100">
            {course.description}
          </p>

          <div className="mt-6 flex flex-wrap gap-6">
            <span className="flex items-center gap-2">
              <User size={18} />
              {course.instructor?.name ||
                course.instructorName ||
                "Instructor"}
            </span>

            <span className="flex items-center gap-2">
              <BookOpen size={18} />
              {course.lessons.length} lessons
            </span>

            <span className="flex items-center gap-2">
              <Clock size={18} />
              {Math.round(duration / 60)} minutes
            </span>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <h2 className="mb-5 text-2xl font-bold">
              Course curriculum
            </h2>

            {course.lessons.map((lesson) => (
              <div
                key={lesson.id}
                className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center gap-4">
                  <PlayCircle className="text-indigo-600" />
                  <div>
                    <p className="font-semibold">
                      {lesson.position}. {lesson.title}
                    </p>
                    <p className="text-sm text-slate-500">
                      {lesson.description}
                    </p>
                  </div>
                </div>

                <span className="text-sm text-slate-500">
                  {Math.round(lesson.duration / 60)} min
                </span>
              </div>
            ))}
          </section>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-3xl font-bold">
              Free
            </h2>

            {enrolled ? (
              <Link
                href={`/learn/${courseId}`}
                className="block rounded-xl bg-indigo-600 px-5 py-3 text-center font-semibold text-white"
              >
                Continue Learning
              </Link>
            ) : (
              <button
                onClick={handleEnroll}
                disabled={busy || authLoading}
                className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Enrolling..." : "Enroll Now"}
              </button>
            )}

            {error && (
              <p className="mt-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="mt-6 space-y-3 text-slate-600">
              {[
                "Full course access",
                "Interactive quizzes",
                "Progress tracking",
                "Learn at your own pace",
              ].map((feature) => (
                <p
                  key={feature}
                  className="flex items-center gap-2"
                >
                  <CheckCircle
                    size={18}
                    className="text-green-600"
                  />
                  {feature}
                </p>
              ))}
            </div>
          </aside>
        </div>
        <SimilarCourses courseId={courseId} />
      </main>

      <Footer />
    </>
  );
}
export default function CourseDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center">
          Loading course...
        </div>
      }
    >
      <CourseDetailContent />
    </Suspense>
  );
}
