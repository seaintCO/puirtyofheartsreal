import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, MessageCircle } from "lucide-react";
import { SUSAN_BOOKING_URL } from "@/lib/booking/susan";

export const metadata = { title: "Talk with Susan" };

export default function BookSusanPage() {
  return (
    <section className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-semibold tracking-[-0.055em] sm:text-5xl">Talk with Susan</h1>
      <div className="liquid-glass-dark mt-7 rounded-[2rem] p-6 sm:p-9">
        <span className="inline-flex rounded-full bg-[#CCB074]/15 p-4 text-[#CCB074]"><CalendarDays size={28}/></span>
        <h2 className="mt-5 text-2xl font-semibold">Schedule a conversation</h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">Choose an available time in Susan's calendar to discuss coaching, mentorship, or your next steps.</p>
        <p className="mt-5 flex items-center gap-2 text-sm text-[#CCB074]"><Clock3 size={16}/> 30 minutes</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href={SUSAN_BOOKING_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#CCB074] px-6 py-3 text-sm font-semibold text-[#1B3C57]">Book with Susan <ArrowUpRight size={16}/></a>
          <Link href="/consultation" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm text-white"><MessageCircle size={16}/> Send an inquiry</Link>
        </div>
        <p className="mt-4 text-xs text-white/45">Calendly opens in a new tab and manages the availability and booking confirmation.</p>
      </div>
    </section>
  );
}
