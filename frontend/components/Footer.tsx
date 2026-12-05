
import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-auto bg-slate-900 text-slate-300">

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-3">

        <div>
          <Link href="/" className="mb-4 flex items-center gap-2 text-white">
            <BookOpen size={28} />
            <span className="text-2xl font-bold">
              LearnHub
            </span>
          </Link>

          <p className="max-w-sm text-sm leading-relaxed">
            A smart learning platform that helps you
            discover courses, develop new skills and
            achieve your learning goals through
            personalized recommendations.
          </p>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-white">
            Quick Links
          </h3>

          <div className="space-y-3 text-sm">
            <Link href="/" className="block hover:text-white">
              Home
            </Link>

            <Link href="/#courses" className="block hover:text-white">
              Explore Courses
            </Link>

            <Link href="/#recommendations" className="block hover:text-white">
              Recommendations
            </Link>
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-white">
            Start Learning
          </h3>

          <div className="space-y-3 text-sm">
            <Link href="/login" className="block hover:text-white">
              Sign in
            </Link>

            <Link href="/register" className="block hover:text-white">
              Create an account
            </Link>
          </div>
        </div>

      </div>

      <div className="border-t border-slate-700 px-6 py-5 text-center text-sm">
        © 2026 LearnHub.
        All rights reserved.
      </div>

    </footer>
  );
}
