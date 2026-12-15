"use client";

import { useState, useEffect, useMemo } from "react";
import { ChevronLeft, ChevronRight, Plus, Calendar, Clock, Users, Phone, Mail } from "lucide-react";
import { api } from "@/lib/api-client";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameDay, isSameMonth, isToday, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Activity {
  id: string;
  type: "call" | "email" | "meeting" | "task" | "note";
  subject: string;
  description: string | null;
  dueDate: string | null;
  completedAt: string | null;
  status: string;
  relatedContactId: string | null;
  relatedLeadId: string | null;
  relatedDealId: string | null;
  contact?: { name: string; email: string | null };
  lead?: { name: string; email: string | null };
  deal?: { name: string };
  assignee?: { firstName: string | null; lastName: string | null };
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: string;
  status: string;
  relatedContactId: string | null;
  relatedLeadId: string | null;
  relatedDealId: string | null;
}

export function ActivityCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activities, setActivities] = useState<Activity[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedItems, setSelectedItems] = useState<{ activities: Activity[]; tasks: Task[] }>({
    activities: [],
    tasks: [],
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState<"activity" | "task">("activity");

  useEffect(() => {
    fetchData();
  }, [currentDate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const weekStart = startOfWeek(monthStart);
      const weekEnd = endOfWeek(monthEnd);

      const [activitiesRes, tasksRes] = await Promise.all([
        api<{ activities: Activity[] }>(
          `/api/activities?from=${weekStart.toISOString()}&to=${weekEnd.toISOString()}&pageSize=500`
        ).catch(() => ({ activities: [] })),
        api<{ tasks: Task[] }>(
          `/api/tasks?from=${weekStart.toISOString()}&to=${weekEnd.toISOString()}&pageSize=500`
        ).catch(() => ({ tasks: [] })),
      ]);

      setActivities(activitiesRes.activities || []);
      setTasks(tasksRes.tasks || []);
    } catch (error) {
      console.error("Failed to fetch calendar data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    const dayActivities = activities.filter((a) => a.dueDate && isSameDay(parseISO(a.dueDate), date));
    const dayTasks = tasks.filter((t) => t.dueDate && isSameDay(parseISO(t.dueDate), date));
    setSelectedItems({ activities: dayActivities, tasks: dayTasks });
  };

  const daysInMonth = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);
    
    const days: Date[] = [];
    let day = calendarStart;
    while (day <= calendarEnd) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [currentDate]);

  const getDayItems = (date: Date) => {
    const dayActivities = activities.filter((a) => a.dueDate && isSameDay(parseISO(a.dueDate), date));
    const dayTasks = tasks.filter((t) => t.dueDate && isSameDay(parseISO(t.dueDate), date));
    return { activities: dayActivities, tasks: dayTasks };
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "call": return <Phone className="h-3 w-3" />;
      case "email": return <Mail className="h-3 w-3" />;
      case "meeting": return <Users className="h-3 w-3" />;
      case "task": return <Calendar className="h-3 w-3" />;
      default: return <Clock className="h-3 w-3" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "call": return "bg-blue-500";
      case "email": return "bg-green-500";
      case "meeting": return "bg-purple-500";
      case "task": return "bg-orange-500";
      default: return "bg-gray-500";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-500";
      case "medium": return "bg-yellow-500";
      case "low": return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Activity{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Calendar
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            View and manage your activities and tasks
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setCurrentDate(new Date())} className="hidden sm:flex">
            Today
          </Button>
          <Button onClick={() => { setCreateType("activity"); setShowCreateModal(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Activity
          </Button>
        </div>
      </div>

      {/* Calendar Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-2xl font-semibold text-center flex-1">
          {format(currentDate, "MMMM yyyy")}
        </h2>
        <Button variant="ghost" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-0.5 border border-input rounded-lg overflow-hidden bg-card">
        {/* Weekday Headers */}
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div key={day} className="p-2 text-center text-xs font-medium text-muted-foreground bg-muted/50">
            {day}
          </div>
        ))}

        {/* Calendar Days */}
        {daysInMonth.map((day) => {
          const isCurrentMonth = isSameMonth(day, currentDate);
          const isSelected = selectedDate && isSameDay(day, selectedDate);
          const isTodayDate = isToday(day);
          const { activities: dayActivities, tasks: dayTasks } = getDayItems(day);
          const totalItems = dayActivities.length + dayTasks.length;

          return (
            <button
              key={day.toISOString()}
              onClick={() => handleDateClick(day)}
              className={`
                relative min-h-[100px] p-2 w-full text-left transition-all
                ${!isCurrentMonth ? "text-muted-foreground/50 bg-muted/30" : "bg-card hover:bg-muted/50"}
                ${isSelected ? "ring-2 ring-primary" : ""}
                ${isTodayDate && !isSelected ? "bg-primary/10" : ""}
              `}
            >
              <span className={`
                text-sm font-medium ${isTodayDate ? "text-primary" : "text-foreground"}
                ${isSelected ? "bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center" : ""}
              `}>
                {format(day, "d")}
              </span>

              {totalItems > 0 && (
                <div className="mt-1 space-y-1 max-h-[70px] overflow-y-auto">
                  {dayActivities.slice(0, 3).map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-center gap-1.5 text-xs truncate"
                      style={{ borderLeft: `3px solid ${getActivityColor(activity.type).replace("bg-", "")}` }}
                    >
                      <span className={`${getActivityColor(activity.type)} w-1.5 h-1.5 rounded-full flex-shrink-0`} />
                      <span className="truncate font-medium">{activity.subject}</span>
                    </div>
                  ))}
                  {dayTasks.slice(0, 3).map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center gap-1.5 text-xs truncate"
                      style={{ borderLeft: `3px solid ${getPriorityColor(task.priority).replace("bg-", "")}` }}
                    >
                      <span className={`${getPriorityColor(task.priority)} w-1.5 h-1.5 rounded-full flex-shrink-0`} />
                      <span className="truncate font-medium">{task.title}</span>
                    </div>
                  ))}
                  {(dayActivities.length + dayTasks.length > 6) && (
                    <div className="text-xs text-muted-foreground text-center">
                      +{dayActivities.length + dayTasks.length - 6} more
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Details */}
      {selectedDate && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">
              {format(selectedDate, "EEEE, MMMM d, yyyy")}
              {isToday(selectedDate) && <Badge variant="secondary" className="ml-2">Today</Badge>}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => { setCreateType("activity"); setShowCreateModal(true); }}>
                <Plus className="h-4 w-4 mr-1" />
                Activity
              </Button>
              <Button size="sm" variant="outline" onClick={() => { setCreateType("task"); setShowCreateModal(true); }}>
                <Plus className="h-4 w-4 mr-1" />
                Task
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : selectedItems.activities.length === 0 && selectedItems.tasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No activities or tasks scheduled for this day</p>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedItems.activities.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">Activities</h3>
                    <div className="space-y-2">
                      {selectedItems.activities.map((activity) => (
                        <div
                          key={activity.id}
                          className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg border border-input"
                        >
                          <div className={`${getActivityColor(activity.type)} p-2 rounded-lg`}>
                            {getActivityIcon(activity.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium">{activity.subject}</p>
                            {activity.description && <p className="text-sm text-muted-foreground">{activity.description}</p>}
                            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                              {activity.contact && (
                                <span className="flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {activity.contact.name}
                                </span>
                              )}
                              {activity.lead && (
                                <span className="flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {activity.lead.name}
                                </span>
                              )}
                              {activity.deal && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {activity.deal.name}
                                </span>
                              )}
                              {activity.assignee && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {activity.assignee.firstName} {activity.assignee.lastName}
                                </span>
                              )}
                            </div>
                          </div>
                          <Badge variant={activity.status === "completed" ? "success" : "default"}>
                            {activity.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedItems.tasks.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">Tasks</h3>
                    <div className="space-y-2">
                      {selectedItems.tasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg border border-input"
                        >
                          <div className={`${getPriorityColor(task.priority)} p-2 rounded-lg`}>
                            <Calendar className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium">{task.title}</p>
                            {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
                            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                              {task.dueDate && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  Due: {format(parseISO(task.dueDate), "MMM d, h:mm a")}
                                </span>
                              )}
                            </div>
                          </div>
                          <Badge variant={task.status === "completed" ? "success" : task.status === "in_progress" ? "default" : "outline"}>
                            {task.status.replace("_", " ")}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-input">
              <h2 className="text-xl font-semibold">
                Create New {createType === "activity" ? "Activity" : "Task"}
              </h2>
            </div>
            <form className="p-6 space-y-4" onSubmit={(e) => { e.preventDefault(); setShowCreateModal(false); }}>
              <div>
                <label className="block text-sm font-medium mb-1">Subject / Title</label>
                <input type="text" className="w-full px-3 py-2 border border-input rounded-lg bg-background" required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea className="w-full px-3 py-2 border border-input rounded-lg bg-background" rows={3} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date & Time</label>
                <input type="datetime-local" className="w-full px-3 py-2 border border-input rounded-lg bg-background" />
              </div>
              {createType === "activity" && (
                <div>
                  <label className="block text-sm font-medium mb-1">Type</label>
                  <select className="w-full px-3 py-2 border border-input rounded-lg bg-background">
                    <option value="call">Call</option>
                    <option value="email">Email</option>
                    <option value="meeting">Meeting</option>
                    <option value="task">Task</option>
                    <option value="note">Note</option>
                  </select>
                </div>
              )}
              {createType === "task" && (
                <div>
                  <label className="block text-sm font-medium mb-1">Priority</label>
                  <select className="w-full px-3 py-2 border border-input rounded-lg bg-background">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                <Button type="submit">Create</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}