
"use client";

import { useEffect, useState } from "react";
import { Sparkles, Target } from "lucide-react";

import CourseCard from "@/components/CourseCard";
import { goalsApi } from "@/lib/api";

import type {
  LearningGoal,
  SkillGapCourse,
} from "@/types";

export default function SkillGapRecommendations({
  goal,
}: {
  goal: LearningGoal;
}) {
  const [courses, setCourses] = useState<
    SkillGapCourse[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    goalsApi
      .getRecommendations(goal.id)
      .then((data) => {
        if (active) {
          setCourses(data.recommendations);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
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
  }, [goal.id]);

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="text-indigo-600" />

        <h2 className="text-2xl font-bold">
          Recommended for Your Goal
        </h2>
      </div>

      <p className="mb-5 text-slate-500">
        {goal.title}
      </p>

      <div className="mb-6 rounded-xl bg-indigo-50 p-4">
        <div className="mb-3 flex items-center gap-2 font-semibold text-indigo-700">
          <Target size={20} />
          Skills You Still Need
        </div>

        <div className="flex flex-wrap gap-2">
          {goal.missingSkills.map((skill) => (
            <span
              key={skill.id}
              className="rounded-full bg-white px-3 py-1 text-sm text-indigo-700"
            >
              {skill.name}
            </span>
          ))}
        </div>
      </div>

      {loading && (
        <p>Finding courses that match your skills...</p>
      )}

      {error && (
        <p className="text-red-600">{error}</p>
      )}

      {!loading && !error && courses.length === 0 && (
        <p className="rounded-lg bg-slate-50 p-5 text-slate-600">
          No available courses cover your remaining
          skills yet. Try exploring the course catalog.
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <div
            key={course.id}
            className="overflow-hidden rounded-xl border border-slate-200"
          >
            <div className="bg-indigo-50 p-4">
              <div className="mb-2 flex justify-between text-sm">
                <span className="font-semibold text-indigo-700">
                  Skill Coverage
                </span>

                <strong>
                  {course.skillCoverage}%
                </strong>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-indigo-100">
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{
                    width: `${course.skillCoverage}%`,
                  }}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                {goal.missingSkills
                  .filter((skill) =>
                    course.matchedSkillIds.includes(
                      skill.id,
                    ),
                  )
                  .map((skill) => (
                    <span
                      key={skill.id}
                      className="rounded-full bg-white px-2 py-1 text-xs text-indigo-700"
                    >
                      {skill.name}
                    </span>
                  ))}
              </div>
            </div>

            <CourseCard
              course={course}
              reason={course.reason}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
