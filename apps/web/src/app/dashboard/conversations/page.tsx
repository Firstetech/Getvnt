"use client";
export const dynamic = 'force-dynamic';
import { useState, useEffect } from "react";
import { MessageCircle, Phone, Mail, Shield, Zap, Filter } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api-client";

interface Conversation {
  id: string;
  channel: "website" | "email" | "whatsapp" | "instagram" | "facebook" | "sms" | "phone";
  status: "open" | "pending" | "closed" | "archived";
  priority: string;
  aiHandled: boolean;
  lastMessageAt: string | null;
  createdAt: string;
  lead: { id: string; fullName: string; email: string } | null;
  contact: { id: string; firstName: string; lastName: string; email: string | null } | null;
  assignedTo: { id: string; firstName: string | null; lastName: string | null; email: string } | null;
}

const CHANNEL_LABELS: Record<string, string> = {
  website: "Website",
  email: "Email",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  sms: "SMS",
  phone: "Phone",
};

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  pending: "Pending",
  closed: "Closed",
  archived: "Archived",
};

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("open");
  const [filterChannel, setFilterChannel] = useState<string>("all");

  useEffect(() => {
    api<{ conversations: Conversation[] }>("/api/conversations?pageSize=100")
      .then((data) => setConversations(data.conversations))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredConversations = conversations.filter((c) => {
    const statusMatch = filterStatus === "all" || c.status === filterStatus;
    const channelMatch = filterChannel === "all" || c.channel === filterChannel;
    return statusMatch && channelMatch;
  });

  const openCount = conversations.filter((c) => c.status === "open").length;
  const pendingCount = conversations.filter((c) => c.status === "pending").length;
  const totalWithMessages = conversations.filter((c) => c.lastMessageAt).length;

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case "whatsapp": return <MessageCircle className="h-4 w-4" />;
      case "email": return <Mail className="h-4 w-4" />;
      case "phone": return <Phone className="h-4 w-4" />;
      case "website": return <Shield className="h-4 w-4" />;
      case "instagram":
      case "facebook": return <Zap className="h-4 w-4" />;
      default: return <MessageCircle className="h-4 w-4" />;
    }
  };

  const getParticipantName = (c: Conversation) => {
    return c.contact ? `${c.contact.firstName || ""} ${c.contact.lastName || ""}`.trim() || c.contact.email || "Unknown"
      : c.lead ? c.lead.fullName
      : "Unknown";
  };

  const formatTime = (dateString: string | null) => {
    if (!dateString) return "Never";
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Conversations.{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Engaged.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Manage all your customer conversations in one place
          </p>
        </div>
        <Link href="/dashboard/conversations/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm">
          <MessageCircle className="h-4 w-4 mr-2" />
          New Conversation
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{openCount}</div>
          <p className="text-xs text-muted-foreground">Open Conversations</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-warning">{pendingCount}</div>
          <p className="text-xs text-muted-foreground">Pending</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-success">{totalWithMessages}</div>
          <p className="text-xs text-muted-foreground">Last Message</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-input rounded-lg px-3 py-2 bg-background text-foreground text-sm"
        >
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="closed">Closed</option>
        </select>
        <select
          value={filterChannel}
          onChange={(e) => setFilterChannel(e.target.value)}
          className="border border-input rounded-lg px-3 py-2 bg-background text-foreground text-sm"
        >
          <option value="all">All Channels</option>
          <option value="website">Website</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="email">Email</option>
          <option value="instagram">Instagram</option>
          <option value="facebook">Facebook</option>
        </select>
      </div>

      {/* Conversations List */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">All Conversations</h2>
          <p className="text-xs text-muted-foreground">{filteredConversations.length} conversations</p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-12">
              <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No conversations found</h3>
              <p className="text-muted-foreground mb-4">
                {filterStatus !== "all" || filterChannel !== "all"
                  ? "Try adjusting your filters"
                  : "No conversations yet. Customer interactions will appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredConversations.map((conversation) => (
                <Link
                  key={conversation.id}
                  href={`/dashboard/conversations/${conversation.id}`}
                  className="block border border-input rounded-lg p-4 hover:bg-accent/30 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                          {getChannelIcon(conversation.channel)}
                        </div>
                        <h3 className="font-semibold text-foreground">{getParticipantName(conversation)}</h3>
                        <span className="text-xs text-muted-foreground">
                          {CHANNEL_LABELS[conversation.channel] || conversation.channel}
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {conversation.assignedTo && (
                          <span>Assigned to: {conversation.assignedTo.firstName} {conversation.assignedTo.lastName}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">
                        {formatTime(conversation.lastMessageAt)}
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium mt-1 ${
                          conversation.status === "open"
                            ? "bg-success/15 text-success"
                            : conversation.status === "pending"
                            ? "bg-warning/15 text-warning"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {STATUS_LABELS[conversation.status] || conversation.status}
                      </span>
                      {conversation.aiHandled && (
                        <div className="text-xs text-muted-foreground mt-1">AI assisted</div>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}