import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FolderOpen,
  MessageCircle,
  NotebookPen,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requirePaidUser } from "@/lib/auth/require-paid-user";
import { businessLessons } from "@/data/business-course";
import { SUSAN_BOOKING_URL } from "@/lib/booking/susan";

export default async function DashboardPage() {
  const { user, profile } = await requirePaidUser();
  const supabase = await createClient();
  const [{ data: progress }, { count: journalCount }, { data: attempts }] =
    await Promise.all([
      supabase
        .from("lesson_progress")
        .select("lesson_id, completed, last_viewed_at")
        .eq("user_id", user.id)
        .eq("course_id", "purity-main"),
      supabase
        .from("journal_entries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("quiz_attempts")
        .select("quiz_id, passed")
        .eq("user_id", user.id),
    ]);

  const completedIds = new Set(
    (progress ?? []).filter((item) => item.completed).map((item) => item.lesson_id),
  );
  const completedCount = completedIds.size;
  const progressPercent = Math.round(
    (completedCount / Math.max(businessLessons.length, 1)) * 100,
  );
  const nextLesson =
    businessLessons.find((lesson) => !completedIds.has(lesson.id)) ??
    businessLessons[0];
  const passedQuizzes = new Set(
    (attempts ?? []).filter((attempt) => attempt.passed).map((attempt) => attempt.quiz_id),
  ).size;
  const firstName =
    profile.full_name?.trim().split(/\s+/)[0] ||
    user.email?.split("@")[0] ||
    "Member";

  return (
    <section className="mx-auto max-w-7xl">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#CCB074]">Member home</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.055em] sm:text-5xl">
            Keep going, {firstName}.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/[0.38]">
            A place to continue learning, explore culture, and keep the work that matters together.
          </p>
        </div>
        <Link
          href="/purityos/chat"
          className="liquid-button inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8AB0A9] to-[#8AB0A9] px-5 py-3 text-sm font-semibold text-white"
        >
          <Sparkles size={16} />
          Open ALMA
        </Link>
      </div>

      <article className="liquid-glass-dark mt-8 flex flex-col items-start justify-between gap-4 rounded-[1.6rem] p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4"><span className="rounded-full bg-[#CCB074]/15 p-3 text-[#CCB074]"><CalendarDays size={22}/></span><div><h2 className="text-xl font-semibold tracking-tight">Talk with Susan</h2><p className="mt-2 text-sm leading-6 text-white/60">Schedule a 30-minute conversation at a time that works for you.</p></div></div>
        <a href={SUSAN_BOOKING_URL} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#CCB074] px-5 py-3 text-sm font-semibold text-[#1B3C57]">Book a call <ArrowRight size={16}/></a>
      </article>

      <Link href="/dashboard/culture" className="mt-8 flex flex-col justify-between gap-5 rounded-[1.6rem] border border-[#CCB074]/25 bg-[#8AB0A9] p-6 text-[#1B3C57] sm:flex-row sm:items-center sm:p-8">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em]">New · Culture Studio</p><h2 className="mt-3 text-2xl font-semibold tracking-[-0.045em]">Plan. Reflect. Write.</h2><p className="mt-2 text-sm leading-6">Explore your Culture Calendar, Culture Insights, and Book Writing Guide.</p></div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1B3C57] px-5 py-3 text-xs font-semibold text-white">Open Studio <ArrowRight size={15}/></span>
      </Link>
      <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          [Target, `${progressPercent}%`, "Course progress"],
          [CheckCircle2, `${completedCount}/${businessLessons.length}`, "Lessons complete"],
          [Trophy, String(passedQuizzes), "Quizzes passed"],
          [NotebookPen, String(journalCount ?? 0), "Journal entries"],
        ].map(([Icon, value, label]: any) => (
          <article key={label} className="liquid-glass-dark rounded-[1.65rem] p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#CCB074]/[0.10] text-[#ff91c4]">
              <Icon size={17} />
            </span>
            <p className="mt-6 text-3xl font-semibold tracking-[-0.04em]">{value}</p>
            <p className="mt-2 text-xs text-white/[0.32]">{label}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_.65fr]">
        <article className="liquid-glass-dark relative overflow-hidden rounded-[2rem] p-6 sm:p-8">
          <div className="absolute right-[-10%] top-[-50%] h-72 w-72 rounded-full bg-[#8AB0A9]/[0.18] blur-[85px]" />
          <div className="absolute bottom-[-8rem] left-[35%] h-64 w-64 rounded-full bg-[#8AB0A9]/[0.12] blur-[90px]" />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ff91c4]">Continue learning</p>
            <h2 className="mt-5 max-w-2xl text-2xl font-semibold tracking-[-0.04em] sm:text-4xl">
              {completedCount >= businessLessons.length
                ? "Your course is complete"
                : nextLesson.title}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/[0.38]">
              {completedCount >= businessLessons.length
                ? "Review any lesson or open your certificate."
                : `Module ${nextLesson.module} · Lesson ${nextLesson.lesson} · ${nextLesson.duration}`}
            </p>
            <div className="mt-7 h-1.5 max-w-xl overflow-hidden rounded-full bg-white/[0.10]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8AB0A9] to-[#CCB074]"
                style={{ width: `${Math.max(progressPercent, 2)}%` }}
              />
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/dashboard/lessons"
                className="liquid-button inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#1B3C57]"
              >
                {completedCount >= businessLessons.length ? "Review course" : "Continue lesson"}
                <ArrowRight size={16} />
              </Link>
              {completedCount >= businessLessons.length && (
                <Link
                  href="/dashboard/certificates"
                  className="rounded-full border border-white/[0.10] bg-white/[0.04] px-6 py-3.5 text-sm text-white/[0.52] backdrop-blur-xl"
                >
                  View certificate
                </Link>
              )}
            </div>
          </div>
        </article>

        <article className="liquid-glass-dark rounded-[2rem] p-6 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/[0.28]">Member shortcuts</p>
          <div className="mt-5 space-y-2">
            {[
              [CalendarDays, "Talk with Susan", "/dashboard/book-susan"],
              [NotebookPen, "Open journal", "/dashboard/journal"],
              [FolderOpen, "Resource vault", "/dashboard/resources"],
              [MessageCircle, "Private community", "/dashboard/community"],
              [BookOpen, "Course library", "/dashboard/courses"],
            ].map(([Icon, label, href]: any) => (
              <Link
                key={href}
                href={href}
                className="group flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3.5 text-sm text-white/[0.44] backdrop-blur-xl transition hover:bg-white/[0.07] hover:text-white/[0.78]"
              >
                <span className="flex items-center gap-3">
                  <Icon size={16} className="text-[#CCB074]" />
                  {label}
                </span>
                <ArrowRight size={14} className="transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
