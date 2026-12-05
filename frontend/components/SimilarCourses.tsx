
"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import CourseCard from "@/components/CourseCard";
import { recommendationsApi } from "@/lib/api";
import type { RecommendedCourse } from "@/types";

export default function SimilarCourses({
  courseId,
}: {
  courseId: string;
}) {
  const [courses, setCourses] = useState<
    RecommendedCourse[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setCourses([]);

    recommendationsApi
      .getSimilar(courseId, 3)
      .then((data) => {
        if (active) {
          setCourses(data.recommendations);
        }
      })
      .catch(() => {
        if (active) {
          setError(
            "Similar courses are temporarily unavailable.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  return (
    <section className="mt-12 border-t border-slate-200 pt-8">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="text-indigo-600" />

        <h2 className="text-2xl font-bold">
          Similar Courses
        </h2>
      </div>

      <p className="mb-6 text-slate-500">
        Explore related courses based on content and skills.
      </p>

      {loading && <p>Finding similar courses...</p>}

      {error && (
        <p className="text-slate-500">{error}</p>
      )}

      {!loading && !error && courses.length === 0 && (
        <p className="text-slate-500">
          No similar courses are available yet.
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            reason={course.reason}
          />
        ))}
      </div>
    </section>
  );
}
