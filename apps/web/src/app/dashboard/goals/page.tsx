"use client";
export const dynamic = 'force-dynamic';

import { GoalProgress } from "@/components/dashboard/GoalProgress";

export default function GoalsPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Goals</h1>
      <GoalProgress />
    </div>
  );
}
