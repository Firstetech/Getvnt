"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { useState, useEffect } from "react";
import { Calendar, Bell, Mail, Phone, FileText, Plus, Clock } from "lucide-react";
import { api } from "@/lib/api-client";

interface Activity {
  id: string;
  type: string;
  subject: string;
  description: string | null;
  relatedContactId: string | null;
  relatedLeadId: string | null;
  relatedDealId: string | null;
  scheduledAt: string | null;
  completedAt: string | null;
  duration: number | null;
  priority: string;
  status: string;
  createdAt: string;
}

const TYPE_ICONS: Record<string, React.ElementType> = {
  call: Phone,
  email: Mail,
  meeting: Calendar,
  task: FileText,
  note: FileText,
};

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ activities: Activity[] }>("/api/activities?pageSize=100&sort=-createdAt")
      .then((data) => setActivities(data.activities))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getActivityIcon = (type: string, completed: boolean) => {
    const Icon = TYPE_ICONS[type] ?? Bell;
    const iconClass = `h-4 w-4 ${completed ? "text-muted-foreground" : "text-primary"}`;
    return <Icon className={iconClass} />;
  };

  const getTypeLabel = (type: string) =>
    type.charAt(0).toUpperCase() + type.slice(1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Track. Plan. Close.{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Every Interaction.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Track all interactions with your contacts and leads
          </p>
        </div>
        <Link href="/dashboard/activities/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm">
          <Plus className="h-4 w-4 mr-2" />
          Log Activity
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {activities.filter((a) => a.status === "completed").length}
          </div>
          <p className="text-xs text-muted-foreground">Completed</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {activities.filter((a) => a.status === "pending").length}
          </div>
          <p className="text-xs text-muted-foreground">Pending</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {activities.filter((a) => a.completedAt && new Date(a.completedAt) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length}
          </div>
          <p className="text-xs text-muted-foreground">This Week</p>
        </div>
      </div>

      {/* Activity List */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">Recent Activities</h2>
          <p className="text-xs text-muted-foreground">Latest logged activities</p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No activities found</h3>
              <p className="text-muted-foreground mb-4">
                Start logging activities to track your sales process
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => (
                <div
                  key={activity.id}
                  className="border border-input rounded-lg p-4 hover:bg-accent/30 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="mt-0.5">
                      {getActivityIcon(activity.type, activity.status === "completed")}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-foreground">{activity.subject}</h3>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            activity.status === "completed"
                              ? "bg-success/15 text-success"
                              : activity.status === "pending"
                              ? "bg-warning/15 text-warning"
                              : "border border-input bg-background text-muted-foreground"
                          }`}
                        >
                          {activity.status}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {activity.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{getTypeLabel(activity.type)}</span>
                        {activity.scheduledAt && (
                          <span>
                            {new Date(activity.scheduledAt).toLocaleString()}
                          </span>
                        )}
                        {activity.duration && (
                          <span>{activity.duration} min</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}