
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  BarChart3,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

import { useAuth } from "@/context/AuthContext";
import { analyticsApi } from "@/lib/api";

import type {
  AnalyticsOverview,
  PopularCourseAnalytics,
  AnalyticsHistory,
  JobExecution,
} from "@/types";

export default function AnalyticsPage() {
  const { user, loading: authLoading } = useAuth();

  const [overview, setOverview] =
    useState<AnalyticsOverview | null>(null);

  const [courses, setCourses] =
    useState<PopularCourseAnalytics[]>([]);

  const [history, setHistory] =
    useState<AnalyticsHistory[]>([]);

  const [jobs, setJobs] =
    useState<JobExecution[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (user?.role !== "ADMIN") {
      setOverview(null);
      setCourses([]);
      setHistory([]);
      setJobs([]);
      setLoading(false);
      return;
    }

    let active = true;

    setLoading(true);

    Promise.all([
      analyticsApi.getOverview(),
      analyticsApi.getPopularCourses(),
      analyticsApi.getHistory(),
      analyticsApi.getJobs(),
    ])
      .then(([overview, courses, history, jobs]) => {
        if (!active) return;

        setOverview(overview);
        setCourses(courses);
        setHistory(history);
        setJobs(jobs);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, authLoading]);

  async function refreshDashboard() {
    try {
      setBusy(true);
      setError("");

      await analyticsApi.createSnapshot();

      const [overview, courses, history, jobs] =
        await Promise.all([
          analyticsApi.getOverview(),
          analyticsApi.getPopularCourses(),
          analyticsApi.getHistory(),
          analyticsApi.getJobs(),
        ]);

      setOverview(overview);
      setCourses(courses);
      setHistory(history);
      setJobs(jobs);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh analytics",
      );
    } finally {
      setBusy(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="p-12 text-center">
        Loading analytics...
      </div>
    );
  }

  if (user?.role !== "ADMIN") {
    return (
      <>
        <Navbar />

        <main className="p-12 text-center">
          <ShieldCheck
            size={48}
            className="mx-auto mb-4 text-indigo-600"
          />

          <h1 className="text-2xl font-bold">
            Admin Access Required
          </h1>

          <p className="my-4 text-slate-500">
            You do not have permission to view analytics.
          </p>

          <Link href="/" className="text-indigo-600">
            Return Home
          </Link>
        </main>
      </>
    );
  }

  const metrics = overview
    ? [
        {
          label: "Total Students",
          value: overview.totalStudents,
        },
        {
          label: "Published Courses",
          value: overview.totalCourses,
        },
        {
          label: "Active Learners (30 Days)",
          value: overview.activeLearners,
        },
        {
          label: "Total Enrollments",
          value: overview.totalEnrollments,
        },
        {
          label: "Course Completion Rate",
          value: `${overview.completionRate}%`,
        },
        {
          label: "Quiz Pass Rate",
          value: `${overview.quizPassRate}%`,
        },
        {
          label: "Average Quiz Score",
          value: `${overview.averageQuizScore}%`,
        },
        {
          label: "Average Course Rating",
          value: `${overview.averageRating}/5`,
        },
        {
          label: "Recommendation CTR",
          value: `${overview.recommendationCTR}%`,
        },
      ]
    : [];

  return (
    <>
      <Navbar />

      <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <BarChart3
                size={32}
                className="text-indigo-600"
              />

              <h1 className="text-3xl font-bold">
                Admin Analytics
              </h1>
            </div>

            <p className="mt-2 text-slate-500">
              Monitor LearnHub performance and activity.
            </p>
          </div>

          <button
            onClick={refreshDashboard}
            disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-white disabled:opacity-50"
          >
            <RefreshCw size={18} />

            {busy ? "Refreshing..." : "Refresh Analytics"}
          </button>
        </div>

        {error && (
          <p className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((metric) => (
            <article
              key={metric.label}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <p className="text-sm text-slate-500">
                {metric.label}
              </p>

              <p className="mt-3 text-3xl font-bold text-indigo-700">
                {metric.value}
              </p>
            </article>
          ))}
        </div>

        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="mb-5 text-xl font-bold">
              Course Performance
            </h2>

            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={courses.map((course, index) => ({
                  ...course,
                  label: `Course ${index + 1}`,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="label" />

                <YAxis allowDecimals={false} />

                <Tooltip />

                <Legend />

                <Bar
                  dataKey="enrollmentCount"
                  name="Enrollments"
                  fill="#4f46e5"
                />

                <Bar
                  dataKey="completedCount"
                  name="Completed"
                  fill="#16a34a"
                />
              </BarChart>
            </ResponsiveContainer>

            {courses.map((course, index) => (
              <p
                key={course.id}
                className="mt-2 text-xs text-slate-500"
              >
                Course {index + 1}: {course.title}
              </p>
            ))}
          </section>

          <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="mb-5 text-xl font-bold">
              Learning Performance History
            </h2>

            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={history.map((item) => ({
                  ...item,
                  day: item.date.slice(0, 10),
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="day" />

                <YAxis domain={[0, 100]} />

                <Tooltip />

                <Legend />

                <Line
                  type="monotone"
                  dataKey="completionRate"
                  name="Completion Rate"
                  stroke="#4f46e5"
                  strokeWidth={3}
                />

                <Line
                  type="monotone"
                  dataKey="quizPassRate"
                  name="Quiz Pass Rate"
                  stroke="#16a34a"
                  strokeWidth={3}
                />
              </LineChart>
            </ResponsiveContainer>
          </section>
        </div>

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-5 text-xl font-bold">
            Popular Courses
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-3">Course</th>
                  <th className="p-3">Enrollments</th>
                  <th className="p-3">Completed</th>
                  <th className="p-3">Completion</th>
                  <th className="p-3">Rating</th>
                </tr>
              </thead>

              <tbody>
                {courses.map((course) => (
                  <tr
                    key={course.id}
                    className="border-b border-slate-100"
                  >
                    <td className="p-3">{course.title}</td>
                    <td className="p-3">
                      {course.enrollmentCount}
                    </td>
                    <td className="p-3">
                      {course.completedCount}
                    </td>
                    <td className="p-3">
                      {course.completionRate}%
                    </td>
                    <td className="p-3">
                      {course.averageRating}/5
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-5 text-xl font-bold">
            Background Job History
          </h2>

          {jobs.length === 0 && (
            <p className="text-slate-500">
              No background jobs recorded yet.
            </p>
          )}

          {jobs.map((job) => (
            <div
              key={job.id}
              className="mb-3 rounded-lg border border-slate-200 p-4"
            >
              <div className="flex justify-between gap-3">
                <strong>{job.jobName}</strong>

                <span
                  className={
                    job.status === "SUCCESS"
                      ? "text-green-600"
                      : job.status === "FAILED"
                        ? "text-red-600"
                        : "text-amber-600"
                  }
                >
                  {job.status}
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                Started: {job.startedAt}
              </p>

              {job.error && (
                <p className="mt-2 text-sm text-red-600">
                  {job.error}
                </p>
              )}
            </div>
          ))}
        </section>
      </main>

      <Footer />
    </>
  );
}
