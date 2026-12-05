
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BookOpen,
  Menu,
  X,
  LogOut,
  UserCircle,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white shadow-sm">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

        <Link
          href="/"
          className="flex items-center gap-2 text-indigo-600"
        >
          <BookOpen size={30} />
          <span className="text-2xl font-bold">
            LearnHub
          </span>
        </Link>

        
<div className="hidden items-center gap-8 md:flex">
  <Link
    href="/"
    className="font-medium hover:text-indigo-600"
  >
    Home
  </Link>

  <Link
    href="/#courses"
    className="font-medium hover:text-indigo-600"
  >
    Explore Courses
  </Link>

  <Link
    href="/#recommendations"
    className="font-medium hover:text-indigo-600"
  >
    Recommendations
  </Link>

  
{user && (
  <>
    <Link
      href="/learn"
      className="font-medium hover:text-indigo-600"
    >
      My Learning
    </Link>

    <Link
      href="/goals"
      className="font-medium hover:text-indigo-600"
    >
      Learning Goals
    </Link>
  </>
)}
{user?.role === "ADMIN" && (
  <Link
    href="/admin/analytics"
    className="font-medium hover:text-indigo-600"
  >
    Analytics
  </Link>
)}

</div>


        <div className="hidden items-center gap-4 md:flex">
          {!loading && (
            user ? (
              <>
                <div className="flex items-center gap-2 text-slate-700">
                  <UserCircle size={24} />
                  <span className="font-medium">
                    {user.name}
                  </span>
                </div>

                <button
                  onClick={logout}
                  className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-100"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="font-medium text-indigo-600"
                >
                  Sign in
                </Link>

                <Link
                  href="/register"
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700"
                >
                  Get started
                </Link>
              </>
            )
          )}
        </div>

        <button
          className="md:hidden"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

      </nav>

      {menuOpen && (
        <div className="space-y-4 border-t border-slate-200 bg-white px-6 py-4 md:hidden">

          <Link href="/" onClick={() => setMenuOpen(false)} className="block">
            Home
          </Link>

          <Link href="/#courses" onClick={() => setMenuOpen(false)} className="block">
            Explore Courses
          </Link>

          <Link href="/#recommendations" onClick={() => setMenuOpen(false)} className="block">
            Recommendations
          </Link>

          {!loading && (
            user ? (
              <>
                <p className="font-semibold text-indigo-600">
                  {user.name}
                </p>

                <button
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                  }}
                  className="text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMenuOpen(false)} className="block">
                  Sign in
                </Link>

                <Link href="/register" onClick={() => setMenuOpen(false)} className="block text-indigo-600">
                  Create account
                </Link>
              </>
            )
          )}
        </div>
      )}
    </header>
  );
}
