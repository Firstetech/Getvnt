"use client";
export const dynamic = 'force-dynamic';

import { ActivityCalendar } from "@/components/dashboard/ActivityCalendar";

export default function CalendarPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Calendar</h1>
      <ActivityCalendar />
    </div>
  );
}
