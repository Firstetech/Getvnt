"use client";

import { useState, useEffect } from "react";
import { Plus, Target, TrendingUp, Flag, Loader2, MoreVertical, Edit, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/Progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths } from "date-fns";

interface Goal {
  id: string;
  name: string;
  description: string | null;
  targetValue: number;
  currentValue: number;
  unit: string;
  period: "weekly" | "monthly" | "quarterly" | "yearly";
  startDate: string;
  endDate: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

interface GoalFormData {
  name: string;
  description: string;
  targetValue: number;
  unit: string;
  period: "weekly" | "monthly" | "quarterly" | "yearly";
  startDate: string;
  endDate: string;
}

const PERIOD_LABELS: Record<string, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

const UNIT_OPTIONS = [
  { value: "leads", label: "Leads" },
  { value: "deals", label: "Deals" },
  { value: "revenue", label: "Revenue ($)" },
  { value: "calls", label: "Calls" },
  { value: "meetings", label: "Meetings" },
  { value: "emails", label: "Emails" },
  { value: "tasks", label: "Tasks Completed" },
];

export function GoalProgress() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState<"weekly" | "monthly" | "quarterly" | "yearly">("monthly");
  
  // Form state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [formData, setFormData] = useState<GoalFormData>({
    name: "",
    description: "",
    targetValue: 0,
    unit: "leads",
    period: "monthly",
    startDate: format(new Date(), "yyyy-MM-dd"),
    endDate: format(addMonths(new Date(), 1), "yyyy-MM-dd"),
  });
  const [formLoading, setFormLoading] = useState(false);

  const fetchGoals = async () => {
    try {
      const data = await api<{ goals: Goal[] }>("/api/goals");
      setGoals(data.goals || []);
    } catch (error) {
      console.error("Failed to fetch goals:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (editingGoal) {
        await api(`/api/goals/${editingGoal.id}`, {
          method: "PUT",
          body: JSON.stringify(formData),
        });
      } else {
        await api("/api/goals", {
          method: "POST",
          body: JSON.stringify(formData),
        });
      }
      fetchGoals();
      closeForm();
    } catch (error) {
      console.error("Failed to save goal:", error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this goal?")) return;
    try {
      await api(`/api/goals/${id}`, { method: "DELETE" });
      fetchGoals();
    } catch (error) {
      console.error("Failed to delete goal:", error);
    }
  };

  const openCreateForm = () => {
    setEditingGoal(null);
    setFormData({
      name: "",
      description: "",
      targetValue: 0,
      unit: "leads",
      period: "monthly",
      startDate: format(new Date(), "yyyy-MM-dd"),
      endDate: format(addMonths(new Date(), 1), "yyyy-MM-dd"),
    });
    setIsCreateOpen(true);
  };

  const openEditForm = (goal: Goal) => {
    setEditingGoal(goal);
    setFormData({
      name: goal.name,
      description: goal.description || "",
      targetValue: goal.targetValue,
      unit: goal.unit,
      period: goal.period,
      startDate: goal.startDate.split("T")[0],
      endDate: goal.endDate.split("T")[0],
    });
    setIsCreateOpen(true);
  };

  const closeForm = () => {
    setIsCreateOpen(false);
    setEditingGoal(null);
  };

  const filteredGoals = goals.filter((goal) =>
    goal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    goal.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const periodGoals = filteredGoals.filter((goal) => goal.period === selectedPeriod);

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return "bg-success";
    if (percentage >= 75) return "bg-primary";
    if (percentage >= 50) return "bg-warning";
    return "bg-destructive";
  };

  const getStatusBadge = (percentage: number) => {
    if (percentage >= 100) return <Badge variant="success">Achieved</Badge>;
    if (percentage >= 75) return <Badge variant="default">On Track</Badge>;
    if (percentage >= 50) return <Badge variant="secondary">In Progress</Badge>;
    return <Badge variant="destructive">Behind</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Your Goal{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Tracker.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Set targets, track progress, and achieve your sales objectives
          </p>
        </div>
        <Button onClick={openCreateForm} className="gap-2">
          <Plus className="h-4 w-4" />
          New Goal
        </Button>
      </div>

      {/* Period Filter */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Label className="text-sm font-medium">Period:</Label>
          <Select value={selectedPeriod} onValueChange={(value: string) => setSelectedPeriod(value as "weekly" | "monthly" | "quarterly" | "yearly")}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 max-w-md">
          <Input
            placeholder="Search goals..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
      </div>

      {/* Goals Grid */}
      {periodGoals.length === 0 ? (
        <Card className="py-12 text-center">
          <CardContent>
            <Target className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">No goals found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? "Try adjusting your search" : "Create your first goal to start tracking progress"}
            </p>
            {!searchTerm && (
              <Button onClick={openCreateForm} className="gap-2">
                <Plus className="h-4 w-4" />
                Create Goal
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {periodGoals.map((goal) => {
            const percentage = goal.targetValue > 0 ? Math.min((goal.currentValue / goal.targetValue) * 100, 100) : 0;
            const progressColor = getProgressColor(percentage);
            const isOverdue = new Date(goal.endDate) < new Date() && percentage < 100;

            return (
              <Card key={goal.id} className="relative overflow-hidden">
                <div className={`absolute top-0 left-0 right-0 h-1 ${progressColor}`} style={{ width: `${percentage}%` }} />
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{goal.name}</CardTitle>
                      <CardDescription className="mt-1">{goal.description}</CardDescription>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditForm(goal)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(goal.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{goal.currentValue.toLocaleString()} / {goal.targetValue.toLocaleString()} {goal.unit}</span>
                      <span className="font-bold text-primary">{percentage.toFixed(1)}%</span>
                    </div>
                    <Progress value={percentage} max={100} className="h-3" />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{format(new Date(goal.startDate), "MMM d")} – {format(new Date(goal.endDate), "MMM d")}</span>
                      {isOverdue && <span className="text-destructive">Overdue</span>}
                    </div>
                  </div>

                  {/* Status & Meta */}
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(percentage)}
                    <Badge variant="outline" className="gap-1">
                      <Flag className="h-3 w-3" />
                      {PERIOD_LABELS[goal.period]}
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <Target className="h-3 w-3" />
                      {UNIT_OPTIONS.find(u => u.value === goal.unit)?.label || goal.unit}
                    </Badge>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-3 gap-3 pt-2 border-t">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-foreground">{goal.currentValue.toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">Current</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-foreground">{goal.targetValue.toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">Target</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{Math.max(0, goal.targetValue - goal.currentValue).toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">Remaining</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingGoal ? "Edit Goal" : "Create New Goal"}</DialogTitle>
            <DialogDescription>
              {editingGoal
                ? "Update your goal details and target values"
                : "Set a new target to track your progress"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <DialogContent className="grid gap-4 py-4">
              <div className="grid gap-2">
                <label htmlFor="name" className="text-sm font-medium">Goal Name *</label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Q1 Lead Generation Target"
                  required
                />
              </div>
              <div className="grid gap-2">
                <label htmlFor="description" className="text-sm font-medium">Description</label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of this goal"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <label htmlFor="targetValue" className="text-sm font-medium">Target Value *</label>
                  <Input
                    id="targetValue"
                    type="number"
                    value={formData.targetValue}
                    onChange={(e) => setFormData({ ...formData, targetValue: Number(e.target.value) })}
                    min="1"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <label htmlFor="unit" className="text-sm font-medium">Unit *</label>
                  <Select value={formData.unit} onValueChange={(v) => setFormData({ ...formData, unit: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {UNIT_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <label htmlFor="period" className="text-sm font-medium">Period *</label>
                  <Select value={formData.period} onValueChange={(v) => setFormData({ ...formData, period: v as GoalFormData["period"] })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select period" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <label htmlFor="startDate" className="text-sm font-medium">Start Date *</label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <label htmlFor="endDate" className="text-sm font-medium">End Date *</label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    required
                  />
                </div>
              </div>
            </DialogContent>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeForm}>
                Cancel
              </Button>
              <Button type="submit" disabled={formLoading}>
                {formLoading ? "Saving..." : editingGoal ? "Update Goal" : "Create Goal"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}