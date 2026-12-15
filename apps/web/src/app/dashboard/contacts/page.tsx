"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { useState, useEffect } from "react";
import { Users, Mail, Phone, Filter, Search, Plus } from "lucide-react";
import { api } from "@/lib/api-client";

interface Contact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  companyLabel: string | null;
  jobTitle: string | null;
  status: string;
  createdAt: string;
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    api<{ contacts: Contact[] }>("/api/contacts?pageSize=200")
      .then((data) => setContacts(data.contacts))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredContacts = contacts.filter((contact) =>
    contact.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.companyLabel?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Your Customer{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Universe.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Manage your customer relationships in one centralized hub
          </p>
        </div>
        <Link href="/dashboard/contacts/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Contact
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{contacts.length}</div>
          <p className="text-xs text-muted-foreground">Total Contacts</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-success">
            {contacts.filter((c) => c.status === "customer").length}
          </div>
          <p className="text-xs text-muted-foreground">Customers</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-warning">
            {contacts.filter((c) => c.status === "prospect").length}
          </div>
          <p className="text-xs text-muted-foreground">Prospects</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {contacts.filter((c) => c.status === "inactive").length}
          </div>
          <p className="text-xs text-muted-foreground">Inactive</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search contacts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          />
        </div>
        <button className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-6 py-2.5">
          <Filter className="h-4 w-4 mr-2" />
          Filter
        </button>
      </div>

      {/* Contacts List */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">All Contacts</h2>
          <p className="text-xs text-muted-foreground">{filteredContacts.length} contacts</p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No contacts found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm ? "Try adjusting your search terms" : "Get started by adding your first contact"}
              </p>
              <Link
                href="/dashboard/contacts/new"
                className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-6 py-2.5"
              >
                Add Contact
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredContacts.map((contact) => (
                <Link
                  key={contact.id}
                  href={`/dashboard/contacts/${contact.id}`}
                  className="flex items-center justify-between p-4 border border-input rounded-lg hover:bg-accent/30 transition-colors"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-foreground">{contact.name}</h3>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            contact.status === "customer"
                              ? "bg-success/15 text-success"
                              : contact.status === "prospect"
                              ? "bg-warning/15 text-warning"
                              : "border border-input bg-background text-muted-foreground"
                          }`}
                        >
                          {contact.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        {contact.email && <span>{contact.email}</span>}
                        {contact.phone && <span>{contact.phone}</span>}
                        {contact.companyLabel && <span>{contact.companyLabel}</span>}
                      </div>
                      {contact.jobTitle && (
                        <p className="text-xs text-muted-foreground">{contact.jobTitle}</p>
                      )}
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      {new Date(contact.createdAt).toLocaleDateString()}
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