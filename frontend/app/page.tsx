
"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";

import {
  Search,
  Sparkles,
  BookOpen,
  GraduationCap,
  Target,
  ArrowRight,
  LoaderCircle,
  BrainCircuit,
} from "lucide-react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CourseCard from "@/components/CourseCard";

import { useAuth } from "@/context/AuthContext";

import {
  coursesApi,
  recommendationsApi,
  interactionsApi,
} from "@/lib/api";

import { Course, RecommendedCourse } from "@/types";

export default function HomePage() {
  const {
    user,
    loading: authLoading,
    isAuthenticated,
  } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);

  const [recommendations, setRecommendations] =
    useState<RecommendedCourse[]>([]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");

  const [loading, setLoading] = useState(true);
  const [recoLoading, setRecoLoading] = useState(true);

  const [error, setError] = useState("");
  const [recoError, setRecoError] = useState("");

  useEffect(() => {
    coursesApi
      .getAll()
      .then(setCourses)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (authLoading) return;

    let active = true;

    async function loadRecommendations() {
      setRecoLoading(true);
      setRecoError("");
      setRecommendations([]);

      try {
        const result = isAuthenticated
          ? await recommendationsApi.getForMe(6)
          : await recommendationsApi.getPopular(6);

        if (active) {
          setRecommendations(result.recommendations);
        }
      } catch {
        if (active) {
          setRecoError(
            "Recommendations are temporarily unavailable.",
          );
        }
      } finally {
        if (active) {
          setRecoLoading(false);
        }
      }
    }

    loadRecommendations();

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user?.id]);

  async function handleSearch(
    e: FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const params: Record<string, string> = {
        limit: "100",
      };

      if (query.trim()) params.q = query.trim();
      if (category) params.category = category;
      if (difficulty) params.difficulty = difficulty;

      const result = await coursesApi.search(params);

      setCourses(result.courses);

      if (isAuthenticated && query.trim()) {
        void interactionsApi
          .record("SEARCH", undefined, undefined, {
            query: query.trim(),
          })
          .catch(() => {});
      }

      document
        .getElementById("courses")
        ?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Search failed",
      );
    } finally {
      setLoading(false);
    }
  }

  async function resetFilters() {
    setQuery("");
    setCategory("");
    setDifficulty("");
    setLoading(true);
    setError("");

    try {
      setCourses(await coursesApi.getAll());
    } catch {
      setError("Unable to load courses.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">

      <Navbar />

      {/* Hero Section */}

      <section className="overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-700 to-violet-600 text-white">

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">

          <div>

            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
              <Sparkles size={16} />
              Intelligent Learning Platform
            </div>

            <h1 className="text-4xl font-bold leading-tight md:text-6xl">
              Learn smarter.
              <br />
              Grow faster.
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-indigo-100">
              Discover courses tailored to your interests,
              develop valuable skills and achieve your
              goals with intelligent recommendations.
            </p>

            {user && (
              <p className="mt-4 font-medium text-indigo-100">
                Welcome back, {user.name}!
              </p>
            )}

            <form
              onSubmit={handleSearch}
              className="mt-8 flex items-center gap-2 rounded-xl bg-white p-2 shadow-xl"
            >
              <Search
                size={22}
                className="ml-2 shrink-0 text-slate-400"
              />

              <input
                type="search"
                aria-label="Search courses"
                placeholder="What do you want to learn?"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-w-0 flex-1 px-2 py-3 text-slate-900 outline-none"
              />

              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
              >
                Search
              </button>
            </form>

            <div className="mt-8 flex flex-wrap gap-4">

              <Link
                href="#courses"
                className="flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-indigo-700"
              >
                Explore Courses
                <ArrowRight size={18} />
              </Link>

              {!authLoading && !user && (
                <Link
                  href="/register"
                  className="rounded-lg border border-white/50 px-6 py-3 font-semibold hover:bg-white/10"
                >
                  Join for Free
                </Link>
              )}

            </div>
          </div>

          <div className="hidden justify-center lg:flex">

            <div className="relative flex h-80 w-80 items-center justify-center rounded-full border border-white/20 bg-white/10">

              <BrainCircuit size={150} strokeWidth={1.2} />

              <div className="absolute -left-8 top-8 rounded-2xl bg-white p-5 text-indigo-600 shadow-xl">
                <BookOpen size={36} />
              </div>

              <div className="absolute -right-8 top-16 rounded-2xl bg-white p-5 text-violet-600 shadow-xl">
                <GraduationCap size={36} />
              </div>

              <div className="absolute -bottom-4 right-8 rounded-2xl bg-white p-5 text-indigo-600 shadow-xl">
                <Target size={36} />
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* Platform Features */}

      <section className="border-b border-slate-200 bg-white">

        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 md:grid-cols-3">

          {[
            {
              icon: BookOpen,
              title: "Explore Courses",
              description: "Discover new topics and skills.",
            },
            {
              icon: Sparkles,
              title: "Smart Recommendations",
              description: "Find courses suited to your interests.",
            },
            {
              icon: GraduationCap,
              title: "Learn at Your Pace",
              description: "Build knowledge on your schedule.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="flex items-center gap-4"
            >
              <div className="rounded-xl bg-indigo-50 p-4 text-indigo-600">
                <feature.icon size={28} />
              </div>

              <div>
                <h3 className="font-bold text-slate-900">
                  {feature.title}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}

        </div>
      </section>

      {/* Recommendations */}

      <section
        id="recommendations"
        className="mx-auto w-full max-w-7xl scroll-mt-24 px-6 py-16"
      >

        <div className="mb-8">

          <div className="mb-2 flex items-center gap-2 font-semibold text-indigo-600">
            <Sparkles size={22} />
            Discover Your Next Course
          </div>

          <h2 className="text-3xl font-bold text-slate-900">
            {isAuthenticated
              ? "Recommended for You"
              : "Popular Courses"}
          </h2>

          <p className="mt-2 text-slate-500">
            {isAuthenticated
              ? "Discover courses selected based on your learning activity and interests."
              : "Explore popular courses or sign in for personalized recommendations."}
          </p>

        </div>

        {authLoading || recoLoading ? (
          <div className="flex justify-center py-12 text-indigo-600">
            <LoaderCircle className="animate-spin" size={32} />
          </div>
        ) : recoError ? (
          <p className="rounded-xl bg-red-50 p-4 text-red-600">
            {recoError}
          </p>
        ) : recommendations.length === 0 ? (
          <p className="rounded-xl bg-white p-6 text-slate-500">
            No recommendations available yet.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recommendations.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                reason={course.reason}
              />
            ))}
          </div>
        )}

      </section>

      {/* Course Catalogue */}

      <section
        id="courses"
        className="scroll-mt-24 border-t border-slate-200 bg-slate-100"
      >

        <div className="mx-auto max-w-7xl px-6 py-16">

          <h2 className="text-3xl font-bold text-slate-900">
            Explore All Courses
          </h2>

          <p className="mt-2 text-slate-500">
            Find the right course for your next learning goal.
          </p>

          <form
            onSubmit={handleSearch}
            className="my-8 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4"
          >

            <input
              type="search"
              aria-label="Filter by keyword"
              placeholder="Search courses..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-w-40 flex-1 rounded-lg border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <select
              aria-label="Course category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-3"
            >
              <option value="">All Categories</option>
              <option value="Programming">Programming</option>
              <option value="Web Development">Web Development</option>
              <option value="Data Science">Data Science</option>
              <option value="Design">Design</option>
              <option value="Business">Business</option>
            </select>

            <select
              aria-label="Course difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-3"
            >
              <option value="">All Levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
            >
              Apply Filters
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-slate-300 px-5 py-3 hover:bg-slate-100"
            >
              Reset
            </button>

          </form>

          {loading ? (
            <div className="flex justify-center py-12 text-indigo-600">
              <LoaderCircle className="animate-spin" size={32} />
            </div>
          ) : error ? (
            <p className="rounded-xl bg-red-50 p-4 text-red-600">
              {error}
            </p>
          ) : courses.length === 0 ? (
            <div className="rounded-xl bg-white p-10 text-center text-slate-500">
              No courses found. Try changing your search or filters.
            </div>
          ) : (
            <>
              <p className="mb-5 text-sm text-slate-600">
                Showing {courses.length} courses
              </p>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                  />
                ))}
              </div>
            </>
          )}

        </div>
      </section>

      <Footer />

    </div>
  );
}
