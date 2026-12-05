
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";

import {
  Target,
  Plus,
  CheckCircle,
  Circle,
  Trash2,
  X,
  Trophy,
} from "lucide-react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SkillGapRecommendations from "@/components/SkillGapRecommendations";

import { useAuth } from "@/context/AuthContext";
import { goalsApi } from "@/lib/api";

import type {
  Skill,
  LearningGoal,
} from "@/types";

export default function GoalsPage() {
  const { user, loading: authLoading } = useAuth();

  const [goals, setGoals] = useState<
    LearningGoal[]
  >([]);

  const [skills, setSkills] = useState<Skill[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [selectedSkills, setSelectedSkills] =
    useState<string[]>([]);

  const [activeGoalId, setActiveGoalId] =
    useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    let active = true;

    if (!user) {
      setGoals([]);
      setSkills([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    Promise.all([
      goalsApi.getAll(),
      goalsApi.getSkills(),
    ])
      .then(([goalData, skillData]) => {
        if (active) {
          setGoals(goalData);
          setSkills(skillData);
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
  }, [user, authLoading]);

  async function refreshGoals() {
    const data = await goalsApi.getAll();
    setGoals(data);
  }

  function toggleSkill(skillId: string) {
    setSelectedSkills((previous) =>
      previous.includes(skillId)
        ? previous.filter((id) => id !== skillId)
        : previous.length < 20
          ? [...previous, skillId]
          : previous,
    );
  }

  async function createGoal(event: FormEvent) {
    event.preventDefault();

    if (
      title.trim().length < 3 ||
      selectedSkills.length === 0
    ) {
      setError(
        "Enter a goal title and select at least one skill.",
      );
      return;
    }

    try {
      setBusy(true);
      setError("");

      await goalsApi.create({
        title: title.trim(),
        description: description.trim(),
        skillIds: selectedSkills,
      });

      await refreshGoals();

      setTitle("");
      setDescription("");
      setSelectedSkills([]);
      setShowForm(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create goal",
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteGoal(goalId: string) {
    if (!window.confirm("Delete this learning goal?")) {
      return;
    }

    try {
      setBusy(true);
      setError("");

      await goalsApi.remove(goalId);

      if (activeGoalId === goalId) {
        setActiveGoalId(null);
      }

      await refreshGoals();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete goal",
      );
    } finally {
      setBusy(false);
    }
  }

  const completedGoals = goals.filter(
    (goal) => goal.progressPercentage === 100,
  ).length;

  const activeGoal = goals.find(
    (goal) => goal.id === activeGoalId,
  );

  return (
    <>
      <Navbar />

      <main className="mx-auto min-h-screen max-w-6xl px-6 py-10">
        <div className="mb-8 rounded-3xl bg-indigo-950 p-8 text-white">
          <div className="mb-3 flex items-center gap-3">
            <Target size={32} />

            <h1 className="text-3xl font-bold">
              Learning Goals
            </h1>
          </div>

          <p className="max-w-2xl text-indigo-100">
            Set your learning targets, identify missing
            skills and discover courses that help you
            achieve your goals.
          </p>
        </div>

        {authLoading || loading ? (
          <p className="py-10 text-center">
            Loading your goals...
          </p>
        ) : !user ? (
          <div className="rounded-xl bg-white p-10 text-center">
            <p className="mb-4">
              Sign in to create your learning goals.
            </p>

            <Link
              href="/login"
              className="text-indigo-600"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8 grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Total Goals",
                  value: goals.length,
                },
                {
                  label: "In Progress",
                  value: goals.length - completedGoals,
                },
                {
                  label: "Achieved Goals",
                  value: completedGoals,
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

            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold">
                My Goals
              </h2>

              <button
                onClick={() => setShowForm(!showForm)}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-white"
              >
                {showForm ? (
                  <X size={18} />
                ) : (
                  <Plus size={18} />
                )}

                {showForm ? "Cancel" : "Create Goal"}
              </button>
            </div>

            {error && (
              <p className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
                {error}
              </p>
            )}

            {showForm && (
              <form
                onSubmit={createGoal}
                className="mb-8 rounded-2xl border border-slate-200 bg-white p-6"
              >
                <h3 className="mb-5 text-xl font-bold">
                  Create a Learning Goal
                </h3>

                <label className="mb-2 block font-medium">
                  Goal Title
                </label>

                <input
                  value={title}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                  placeholder="Become a Web Developer"
                  maxLength={150}
                  required
                  className="mb-5 w-full rounded-lg border border-slate-300 p-3"
                />

                <label className="mb-2 block font-medium">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  maxLength={1000}
                  rows={3}
                  placeholder="What would you like to achieve?"
                  className="mb-5 w-full rounded-lg border border-slate-300 p-3"
                />

                <p className="mb-3 font-medium">
                  Select Target Skills
                </p>

                <div className="mb-6 flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <button
                      key={skill.id}
                      type="button"
                      aria-pressed={selectedSkills.includes(
                        skill.id,
                      )}
                      onClick={() =>
                        toggleSkill(skill.id)
                      }
                      className={`rounded-full border px-4 py-2 text-sm ${
                        selectedSkills.includes(skill.id)
                          ? "border-indigo-600 bg-indigo-100 text-indigo-700"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {skill.name}
                    </button>
                  ))}
                </div>

                <p className="mb-4 text-sm text-slate-500">
                  {selectedSkills.length} skills selected
                </p>

                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
                >
                  {busy ? "Saving..." : "Save Goal"}
                </button>
              </form>
            )}

            {goals.length === 0 && (
              <div className="rounded-xl bg-white p-10 text-center">
                <Target
                  size={40}
                  className="mx-auto mb-4 text-indigo-600"
                />

                <p>
                  Create your first goal to receive
                  skill-based recommendations.
                </p>
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {goals.map((goal) => (
                <article
                  key={goal.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <h3 className="text-xl font-bold">
                      {goal.title}
                    </h3>

                    <button
                      onClick={() =>
                        deleteGoal(goal.id)
                      }
                      disabled={busy}
                      aria-label="Delete goal"
                      className="text-red-500"
                    >
                      <Trash2 size={19} />
                    </button>
                  </div>

                  <p className="mb-5 text-sm text-slate-500">
                    {goal.description}
                  </p>

                  <div className="mb-2 flex justify-between text-sm">
                    <span>Skill Progress</span>
                    <strong>
                      {goal.progressPercentage}%
                    </strong>
                  </div>

                  <div className="mb-5 h-3 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{
                        width: `${goal.progressPercentage}%`,
                      }}
                    />
                  </div>

                  <div className="mb-5 space-y-2">
                    {goal.acquiredSkills.map((skill) => (
                      <p
                        key={skill.id}
                        className="flex items-center gap-2 text-green-700"
                      >
                        <CheckCircle size={18} />
                        {skill.name}
                      </p>
                    ))}

                    {goal.missingSkills.map((skill) => (
                      <p
                        key={skill.id}
                        className="flex items-center gap-2 text-slate-500"
                      >
                        <Circle size={18} />
                        {skill.name}
                      </p>
                    ))}
                  </div>

                  {goal.progressPercentage === 100 ? (
                    <div className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-green-700">
                      <Trophy size={20} />
                      Goal Achieved!
                    </div>
                  ) : (
                    <button
                      onClick={() =>
                        setActiveGoalId(
                          activeGoalId === goal.id
                            ? null
                            : goal.id,
                        )
                      }
                      className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white"
                    >
                      {activeGoalId === goal.id
                        ? "Hide Recommendations"
                        : "Find Recommended Courses"}
                    </button>
                  )}
                </article>
              ))}
            </div>

            {activeGoal && (
              <SkillGapRecommendations
                key={activeGoal.id}
                goal={activeGoal}
              />
            )}
          </>
        )}
      </main>

      <Footer />
    </>
  );
}
