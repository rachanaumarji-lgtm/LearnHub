
"use client";

import {
    Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle,
  Circle,
  BookOpen,
  Trophy,
} from "lucide-react";

import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import {
  learningApi,
  quizzesApi,
  interactionsApi,
} from "@/lib/api";

import type {
  LearningCourse,
  LearningQuiz,
  QuizResult,
} from "@/types";

function LearningContent() {
  const { courseId } =
    useParams<{ courseId: string }>();

  const { user, loading: authLoading } = useAuth();

  const [course, setCourse] =
    useState<LearningCourse | null>(null);

  const [selectedId, setSelectedId] = useState("");
  const [quiz, setQuiz] =
    useState<LearningQuiz | null>(null);

  const [answers, setAnswers] =
    useState<Record<string, number>>({});

  const [result, setResult] =
    useState<QuizResult | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setLoading(false);
      return;
    }

    learningApi
      .getCourse(courseId)
      .then((data) => {
        setCourse(data);

        const firstIncomplete = data.lessons.find(
          (lesson) =>
            !lesson.progress?.some((p) => p.completed),
        );

        setSelectedId(
          firstIncomplete?.id ||
            data.lessons[0]?.id ||
            "",
        );
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [courseId, user, authLoading]);

  useEffect(() => {
    if (selectedId && user) {
      interactionsApi
        .record(
          "START_LESSON",
          courseId,
          selectedId,
        )
        .catch(() => {});
    }
  }, [selectedId, courseId, user]);

  const lesson = course?.lessons.find(
    (item) => item.id === selectedId,
  );

  async function refreshCourse() {
    const updated =
      await learningApi.getCourse(courseId);

    setCourse(updated);
  }

  function selectLesson(id: string) {
    setSelectedId(id);
    setQuiz(null);
    setAnswers({});
    setResult(null);
    setError("");
  }

  async function saveVideoProgress() {
    const video = videoRef.current;

    if (!video || !lesson) return;

    try {
      const position = Math.floor(video.currentTime);

      const watched = Array.from(
        { length: video.played.length },
        (_, i) =>
          video.played.end(i) - video.played.start(i),
      ).reduce((sum, duration) => sum + duration, 0);

      const previous = lesson.progress?.[0]?.watchTime ?? 0;

      await learningApi.updateProgress(lesson.id, {
        watchTime: Math.min(
          lesson.duration || Number.MAX_SAFE_INTEGER,
          Math.max(previous, Math.floor(watched)),
        ),
        lastPosition: Math.min(
          lesson.duration || Number.MAX_SAFE_INTEGER,
          position,
        ),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save progress",
      );
    }
  }

  async function completeLesson() {
    if (!lesson) return;

    try {
      setBusy(true);
      setError("");

      await learningApi.completeLesson(lesson.id);
      await refreshCourse();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not complete lesson",
      );
    } finally {
      setBusy(false);
    }
  }

  async function openQuiz() {
    if (!lesson?.quiz) return;

    try {
      setBusy(true);
      setError("");

      const data = await quizzesApi.getQuiz(
        lesson.quiz.id,
      );

      setQuiz(data);
      setAnswers({});
      setResult(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load quiz",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitQuiz() {
    if (!quiz) return;

    if (
      quiz.questions.some(
        (question) => answers[question.id] === undefined,
      )
    ) {
      setError("Please answer all questions.");
      return;
    }

    try {
      setBusy(true);
      setError("");

      const data = await quizzesApi.submit(
        quiz.id,
        quiz.questions.map((question) => ({
          questionId: question.id,
          selectedOption: answers[question.id],
        })),
      );

      setResult(data);

      if (data.passed) {
        await refreshCourse();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Quiz submission failed",
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading || authLoading) {
    return (
      <div className="p-12 text-center">
        Loading learning player...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-12 text-center">
        <p className="mb-4">
          Sign in to access your courses.
        </p>
        <Link
          href="/login"
          className="text-indigo-600"
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="p-12 text-center">
        <p>{error || "Course unavailable"}</p>
        <Link
          href={`/courses/${courseId}`}
          className="text-indigo-600"
        >
          Back to course
        </Link>
      </div>
    );
  }

  const completed =
    lesson?.progress?.some((p) => p.completed) ??
    false;

  return (
    <>
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Link
          href={`/courses/${courseId}`}
          className="mb-5 flex items-center gap-2 text-indigo-600"
        >
          <ArrowLeft size={18} />
          Course details
        </Link>

        <h1 className="mb-5 text-3xl font-bold">
          {course.title}
        </h1>

        <div className="mb-8 rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex justify-between">
            <span className="font-semibold">
              Course Progress
            </span>
            <span>
              {course.progressPercentage}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{
                width: `${course.progressPercentage}%`,
              }}
            />
          </div>

          <p className="mt-3 text-sm text-slate-500">
            {course.completedLessons} of{" "}
            {course.totalLessons} lessons completed
          </p>
        </div>

        {course.progressPercentage === 100 && (
          <div className="mb-6 flex items-center gap-3 rounded-xl bg-green-50 p-5 text-green-800">
            <Trophy />
            Congratulations! You completed this course.
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-4">
          <aside className="h-fit rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-4 font-bold">
              Course Lessons
            </h2>

            {course.lessons.map((item) => {
              const done = item.progress?.some(
                (p) => p.completed,
              );

              return (
                <button
                  key={item.id}
                  onClick={() => selectLesson(item.id)}
                  className={`mb-2 flex w-full items-center gap-3 rounded-lg p-3 text-left text-sm ${
                    selectedId === item.id
                      ? "bg-indigo-100 text-indigo-700"
                      : "hover:bg-slate-100"
                  }`}
                >
                  {done ? (
                    <CheckCircle
                      size={20}
                      className="shrink-0 text-green-600"
                    />
                  ) : (
                    <Circle
                      size={20}
                      className="shrink-0"
                    />
                  )}

                  {item.title}
                </button>
              );
            })}
          </aside>

          <section className="rounded-xl border border-slate-200 bg-white p-7 lg:col-span-3">
            {lesson && (
              <>
                <h2 className="mb-5 text-2xl font-bold">
                  {lesson.title}
                </h2>

                {lesson.videoUrl ? (
                  <video
                    key={lesson.id}
                    ref={videoRef}
                    src={lesson.videoUrl}
                    controls
                    className="mb-6 w-full rounded-xl bg-black"
                    onLoadedMetadata={(event) => {
                      const position =
                        lesson.progress?.[0]
                          ?.lastPosition ?? 0;

                      if (
                        position > 0 &&
                        position <
                          event.currentTarget.duration
                      ) {
                        event.currentTarget.currentTime =
                          position;
                      }
                    }}
                    onPause={saveVideoProgress}
                    onEnded={saveVideoProgress}
                  />
                ) : (
                  <div className="mb-6 flex h-40 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <BookOpen size={48} />
                  </div>
                )}

                <p className="mb-4 text-slate-600">
                  {lesson.description}
                </p>

                <div className="mb-8 whitespace-pre-wrap leading-relaxed text-slate-800">
                  {lesson.content ||
                    "Study the available lesson materials."}
                </div>

                {lesson.resourceUrl && (
                  <a
                    href={lesson.resourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mb-5 block text-indigo-600"
                  >
                    Open lesson resources
                  </a>
                )}

                <div className="flex flex-wrap gap-3">
                  {completed ? (
                    <span className="flex items-center gap-2 text-green-600">
                      <CheckCircle size={20} />
                      Lesson completed
                    </span>
                  ) : lesson.quiz ? (
                    <button
                      onClick={openQuiz}
                      disabled={busy}
                      className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
                    >
                      Take Quiz
                    </button>
                  ) : (
                    <button
                      onClick={completeLesson}
                      disabled={busy}
                      className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
                    >
                      Mark as Completed
                    </button>
                  )}
                </div>
              </>
            )}

            {error && (
              <p className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}

            {quiz && (
              <div className="mt-8 border-t border-slate-200 pt-8">
                <h2 className="text-2xl font-bold">
                  {quiz.title}
                </h2>

                <p className="mb-6 text-sm text-slate-500">
                  Passing score: {quiz.passingScore}%
                </p>

                {quiz.questions.map((question, index) => (
                  <div
                    key={question.id}
                    className="mb-6 rounded-xl border border-slate-200 p-5"
                  >
                    <h3 className="mb-4 font-semibold">
                      {index + 1}. {question.question}
                    </h3>

                    {question.options.map(
                      (option, optionIndex) => (
                        <label
                          key={optionIndex}
                          className={`mb-2 flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${
                            answers[question.id] ===
                            optionIndex
                              ? "border-indigo-600 bg-indigo-50"
                              : "border-slate-200"
                          }`}
                        >
                          <input
                            type="radio"
                            name={question.id}
                            checked={
                              answers[question.id] ===
                              optionIndex
                            }
                            disabled={!!result || busy}
                            onChange={() =>
                              setAnswers((previous) => ({
                                ...previous,
                                [question.id]: optionIndex,
                              }))
                            }
                          />

                          {option}
                        </label>
                      ),
                    )}
                  </div>
                ))}

                {!result && (
                  <button
                    onClick={submitQuiz}
                    disabled={busy}
                    className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
                  >
                    {busy
                      ? "Submitting..."
                      : "Submit Quiz"}
                  </button>
                )}

                {result && (
                  <div
                    className={`rounded-xl p-6 ${
                      result.passed
                        ? "bg-green-50 text-green-800"
                        : "bg-red-50 text-red-800"
                    }`}
                  >
                    <h3 className="text-2xl font-bold">
                      {result.passed
                        ? "Quiz Passed!"
                        : "Try Again"}
                    </h3>

                    <p className="my-3 text-4xl font-bold">
                      {result.score}%
                    </p>

                    <p>
                      {result.correctAnswers} out of{" "}
                      {result.totalQuestions} correct
                    </p>

                    <p className="mt-2">
                      {result.message}
                    </p>

                    {!result.passed && (
                      <button
                        onClick={() => {
                          setResult(null);
                          setAnswers({});
                          setError("");
                        }}
                        className="mt-5 rounded-lg bg-indigo-600 px-5 py-3 text-white"
                      >
                        Retry Quiz
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
export default function LearningPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center">
          Loading learning player...
        </div>
      }
    >
      <LearningContent />
    </Suspense>
  );
}
