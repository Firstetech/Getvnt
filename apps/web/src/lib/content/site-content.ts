export type ContentEntry = {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  body: string[];
};

export function kebabCase(value: string): string {
  return value
    .replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export const blogPosts: ContentEntry[] = [
  {
    slug: "the-future-of-ai-in-crm",
    title: "The Future of AI in CRM",
    date: "Dec 2, 2026",
    excerpt:
      "AI is moving CRM from record-keeping to relationship intelligence. Here is what that means for small sales teams.",
    body: [
      "Customer relationship management has always been about memory: who bought what, when they last heard from you, and what they need next. For decades that memory lived in spreadsheets and endless form fields. AI changes the shape of that work.",
      "The first wave of useful AI in CRM is not autopilot sales. It is triage. Models read an inbound message, classify the intent, summarise the account history, and suggest the next best action. A rep still makes the decision, but they make it with context that used to take ten minutes to assemble.",
      "The second wave is qualification. Rule-based scoring remains the foundation because it is explainable and cheap. AI layers on top to explain why a lead resembles your best customers, and to flag the ambiguous cases where a human should look.",
      "Teams that win with AI in CRM tend to keep humans in the loop, keep data clean, and measure outcomes rather than activity. Tooling should reduce the clicks between a lead arriving and a rep replying — not add a shiny dashboard nobody opens.",
    ],
  },
  {
    slug: "how-automations-save-sales-teams-10-hours-a-week",
    title: "How Automations Save Sales Teams 10 Hours a Week",
    date: "Nov 24, 2026",
    excerpt:
      "The highest-return automations are unglamorous: reminders, lead routing, and follow-up sequences. Here is where to start.",
    body: [
      "When teams audit their week, most of the lost time is not selling. It is remembering. Remembering to follow up, remembering to update the deal stage, remembering which lead came from which campaign.",
      "Start with three automations. First, a new-lead notifier that routes inbound prospects to the right rep within minutes. Second, a follow-up reminder that fires when a deal sits idle for longer than your normal cycle. Third, a task generator that turns every booked meeting into a preparation checklist.",
      "The reason these three work is that they are deterministic. There is no model to trust: a condition is met, an action happens, and the result is logged. You can debug them, and you can turn them off.",
      "Measure the effect by comparing response time and stage velocity before and after. If an automation does not move one of those numbers, remove it. Automation debt is real, and a messy workflow is worse than a manual habit.",
    ],
  },
  {
    slug: "lead-qualification-rules-first-ai-second",
    title: "Lead Qualification: Rules First, AI Second",
    date: "Nov 12, 2026",
    excerpt:
      "A practical architecture for scoring leads that stays explainable, works offline, and improves with AI when available.",
    body: [
      "Qualification is where CRM implementations quietly fail. Teams either score everything and trust nothing, or they score nothing and rely on gut feel. The middle path is a rule engine with an optional AI layer.",
      "Rules cover the basics: company size, industry fit, geography, and engagement signals such as email opens or demo requests. Each rule contributes a weight, and the total is transparent. A rep can see exactly why a lead scored 72.",
      "AI helps at the edges. It can classify a free-text business description into an industry, summarise an account, and explain in plain language why a prospect looks like an ideal customer. It can also flag leads the rules are unsure about.",
      "The critical design constraint is that the system must work without AI. If the model is unavailable, rules still produce a score, the CRM still functions, and the queue keeps moving. AI is an enhancement, never a dependency.",
    ],
  },
  {
    slug: "designing-a-pipeline-your-team-will-actually-use",
    title: "Designing a Pipeline Your Team Will Actually Use",
    date: "Oct 30, 2026",
    excerpt:
      "Most pipelines fail because they mirror the org chart instead of the customer journey. A simpler stage model fixes that.",
    body: [
      "A pipeline is a shared language. If two reps describe the same deal differently, forecasting breaks. The usual cause is too many stages designed to satisfy management reporting rather than the reality of how customers buy.",
      "Start with five stages: New, Qualified, Proposal, Negotiation, and Closed. Each stage needs a single, observable exit criterion. A deal leaves Qualified when there is a confirmed budget and a named decision maker, not when someone feels optimistic.",
      "Once the stages are honest, add automation around them: stale-deal alerts, required fields at stage transitions, and a weekly forecast snapshot. The point is to make the pipeline reflect reality, not to make it prettier.",
      "Finally, review the stage definitions every quarter with the people who actually move deals. A pipeline is a living agreement, and the best teams treat it that way.",
    ],
  },
  {
    slug: "data-privacy-in-modern-crm-platforms",
    title: "Data Privacy in Modern CRM Platforms",
    date: "Oct 18, 2026",
    excerpt:
      "Tenant isolation, export rights, and clear retention rules are the baseline for a trustworthy CRM. Here is what to ask.",
    body: [
      "A CRM holds the most sensitive operational data a business owns: who its customers are, what they are worth, and what they said in confidence. Privacy is not a compliance checkbox; it is a product requirement.",
      "The first question to ask any vendor is how tenant data is isolated. The answer should be structural: separate tenant identifiers enforced at the query layer, not a filter added to a dashboard.",
      "The second question is export. Customers should be able to take their data out in a standard format at any time, without a support ticket. Lock-in through data hostage-taking is a red flag.",
      "The third is retention. Define how long closed deals, bounced emails, and deleted contacts are kept, and make the deletion real. A CRM that forgets on schedule is easier to trust than one that remembers forever.",
    ],
  },
  {
    slug: "from-spreadsheet-to-crm-a-migration-playbook",
    title: "From Spreadsheet to CRM: A Migration Playbook",
    date: "Oct 6, 2026",
    excerpt:
      "A calm, step-by-step path from a messy spreadsheet to a clean CRM without losing a single deal.",
    body: [
      "Every spreadsheet-to-CRM migration starts the same way: a file with inconsistent headers, duplicate companies, and phone numbers stored as text. The temptation is to import everything at once. Resist it.",
      "First, define the schema you want: contacts, companies, deals, and activities. Then map your columns to those fields and decide what to drop. A migration is a good excuse to delete data you never used.",
      "Second, deduplicate before you import. Match on normalised email and company domain, and resolve conflicts by hand. It is slower for an afternoon and saves months of confusion.",
      "Third, import in batches and verify counts after each one. Keep the original file as a read-only archive, and schedule a review two weeks after go-live to catch gaps.",
    ],
  },
];

export const docs: ContentEntry[] = [
  {
    slug: "getting-started",
    title: "Getting Started",
    date: "Updated Dec 2026",
    excerpt: "Create your workspace, invite your team, and import your first contacts in under fifteen minutes.",
    body: [
      "Every GETVNT workspace starts with an owner account. After sign-up you will land in the dashboard, where the setup checklist walks you through the essentials: company profile, team invitations, and your first contact import.",
      "Contacts belong to companies, and deals belong to contacts. That hierarchy keeps reporting clean: revenue rolls up from deals to companies, and activity rolls up from contacts to deals.",
      "When you are ready, connect a lead source. The public lead API accepts form submissions from your website and routes them straight into the qualification queue.",
    ],
  },
  {
    slug: "api-overview",
    title: "API Overview",
    date: "Updated Dec 2026",
    excerpt: "A REST API for contacts, companies, deals, activities, and automations, authenticated with workspace API keys.",
    body: [
      "The GETVNT API is JSON over HTTPS. Every request is scoped to a single workspace, and the workspace is determined by the API key — never by a request parameter.",
      "Resources follow standard REST conventions. List endpoints support pagination with limit and cursor parameters, and every response includes a request id for support.",
      "Write operations return the created or updated resource so clients can update local state without a second request. Validation errors include a field-level message and a stable error code.",
    ],
  },
  {
    slug: "authentication",
    title: "Authentication",
    date: "Updated Dec 2026",
    excerpt: "How workspace API keys, session cookies, and role-based permissions work together.",
    body: [
      "Dashboard sessions use secure, HTTP-only cookies. API clients use workspace API keys passed in the X-Api-Key header.",
      "API keys inherit the permissions of the role that created them. A key created by a member cannot perform admin-only operations such as role changes or billing updates.",
      "Rotate keys on a schedule and revoke them immediately when a team member leaves. Revocation takes effect on the next request; there is no cache window.",
    ],
  },
  {
    slug: "webhooks",
    title: "Webhooks",
    date: "Updated Dec 2026",
    excerpt: "Receive signed event payloads when leads are created, deals change stage, or automations run.",
    body: [
      "Webhooks deliver real-time events to your own systems. Each delivery is signed with a per-endpoint secret so you can verify authenticity before acting on the payload.",
      "Supported events include lead.created, deal.stage_changed, contact.updated, and automation.completed. Payloads are small and include identifiers rather than full records; fetch the resource if you need the latest state.",
      "Deliveries are retried with exponential backoff for up to 24 hours. Endpoints that fail consistently are paused and flagged in the dashboard.",
    ],
  },
  {
    slug: "data-model",
    title: "Data Model",
    date: "Updated Dec 2026",
    excerpt: "The core objects in GETVNT and how they relate: companies, contacts, deals, activities, and leads.",
    body: [
      "A company represents an organisation. A contact represents a person, optionally linked to a company. A deal represents an opportunity and points to a primary contact.",
      "Activities are the timeline: calls, emails, meetings, and notes attached to contacts or deals. Leads are pre-qualification records that can be converted into contacts and deals.",
      "All objects carry a tenant id, created and updated timestamps, and an owner. Tenant isolation is enforced at the query layer, so no API response can cross workspace boundaries.",
    ],
  },
  {
    slug: "rate-limits",
    title: "Rate Limits",
    date: "Updated Dec 2026",
    excerpt: "Fair-use limits, response headers, and how to handle 429 responses gracefully.",
    body: [
      "Rate limits protect the platform for every workspace. Limits are applied per API key and per IP for public endpoints.",
      "Every response includes X-RateLimit-Limit, X-RateLimit-Remaining, and X-RateLimit-Reset headers. When the limit is exceeded the API returns 429 with a Retry-After header.",
      "For bulk imports, use batching and honour Retry-After. Do not retry immediately in a tight loop; exponential backoff is required by the acceptable use policy.",
    ],
  },
];

export const guides: ContentEntry[] = [
  {
    slug: "import-your-first-contacts",
    title: "Import Your First Contacts",
    date: "8 min read",
    excerpt: "Prepare a CSV, map columns, and import contacts without duplicates.",
    body: [
      "Export your existing list to CSV with one row per person. Include at minimum an email address; name, company, and phone are recommended.",
      "In GETVNT, open Contacts and choose Import. Map each CSV column to a field, preview the first ten rows, then run the import. Duplicates are matched on normalised email.",
      "After the import, review the skipped rows. Most skips are blank emails or malformed addresses, and fixing them takes a few minutes.",
    ],
  },
  {
    slug: "set-up-a-sales-pipeline",
    title: "Set Up a Sales Pipeline",
    date: "10 min read",
    excerpt: "Define stages, exit criteria, and required fields for a pipeline your team will trust.",
    body: [
      "Open Pipeline settings and start from the five-stage default: New, Qualified, Proposal, Negotiation, Closed.",
      "For each stage, write one sentence describing what must be true for a deal to enter it. Keep the language observable, not aspirational.",
      "Add required fields at the transitions that matter, such as budget at Proposal. Then invite the team to a fifteen-minute review of the definitions.",
    ],
  },
  {
    slug: "create-your-first-automation",
    title: "Create Your First Automation",
    date: "7 min read",
    excerpt: "Build a new-lead notifier from trigger to action in five steps.",
    body: [
      "Automations have three parts: a trigger, optional conditions, and one or more actions. Start with the trigger New lead created.",
      "Add a condition that matches your ideal customer profile, for example industry equals SaaS. Then add an action that notifies the assigned rep.",
      "Save the automation in draft, submit a test lead, and confirm the notification arrives. Enable it only after the test passes.",
    ],
  },
  {
    slug: "connect-your-email-inbox",
    title: "Connect Your Email Inbox",
    date: "6 min read",
    excerpt: "Link Gmail or Microsoft 365 so replies sync to the contact timeline.",
    body: [
      "Open Settings, then Integrations, and choose your email provider. Authorise read and send permissions for the mailbox you use with customers.",
      "Once connected, outbound emails sent from GETVNT and replies from contacts appear on the timeline automatically.",
      "If you use a shared inbox, connect it once at the workspace level and assign conversations to team members.",
    ],
  },
  {
    slug: "invite-and-manage-your-team",
    title: "Invite and Manage Your Team",
    date: "5 min read",
    excerpt: "Add teammates, assign roles, and keep permissions least-privilege.",
    body: [
      "Go to Team and choose Invite. Enter the teammate's email and select a role: Admin, Manager, or Member.",
      "Admins manage billing, roles, and integrations. Managers run pipelines and reports. Members work their own contacts and deals.",
      "Review roles quarterly. When someone changes function, update their role rather than creating a shared login.",
    ],
  },
  {
    slug: "track-deals-and-forecast-revenue",
    title: "Track Deals and Forecast Revenue",
    date: "9 min read",
    excerpt: "Use stage-weighted forecasting and weekly snapshots to predict revenue honestly.",
    body: [
      "Give every open deal an amount, a close date, and a probability derived from its stage. These three fields power the forecast.",
      "Open Analytics and choose Forecast. The weighted pipeline multiplies amount by stage probability, giving a conservative view of the quarter.",
      "Take a snapshot every Monday and compare it with the previous week. The trend matters more than any single number.",
    ],
  },
];

export const legalEntries: ContentEntry[] = [
  {
    slug: "gdpr",
    title: "GDPR Compliance",
    date: "Updated Dec 2026",
    excerpt: "GETVNT's General Data Protection Regulation compliance information.",
    body: [
      "GETVNT is committed to complying with the General Data Protection Regulation (GDPR) and other applicable data protection laws. We process personal data lawfully, transparently, and only for the purposes described in our privacy policy.",
      "For information you provide directly to GETVNT — such as account and billing details — GETVNT acts as the data controller. When you store your own contacts in a GETVNT workspace, you are the controller and GETVNT acts as a processor under our Data Processing Agreement.",
      "We process account data to perform our contract with you, use aggregated usage data for legitimate interests such as security and product improvement, and rely on consent where required, for example for optional marketing communications.",
      "Individuals can request access, correction, deletion, restriction, portability, and objection. Workspace administrators can export or delete contact data directly from the dashboard. Requests sent to privacy@getvnt.com are answered within one month.",
      "Where personal data is transferred outside the European Economic Area, GETVNT relies on Standard Contractual Clauses and applies supplementary security measures. Current sub-processors are listed in workspace settings and available on request.",
      "We maintain a documented incident response plan. If a personal data breach affects customer data, GETVNT notifies affected controllers without undue delay and provides the information needed to meet regulatory obligations.",
    ],
  },
  {
    slug: "data-processing-agreement",
    title: "Data Processing Agreement",
    date: "Updated Dec 2026",
    excerpt: "The terms under which GETVNT processes personal data on behalf of customers.",
    body: [
      "This Data Processing Agreement applies when a customer uses GETVNT to process personal data belonging to its own contacts. The customer is the controller and GETVNT is the processor.",
      "GETVNT processes personal data only to provide the service, follows documented instructions, and applies appropriate technical and organisational security measures.",
      "Sub-processors are listed in the workspace settings. Customers are notified before any new sub-processor is engaged and may object in writing.",
      "On termination, personal data is deleted or returned according to the retention schedule, except where law requires longer storage.",
    ],
  },
  {
    slug: "security-policy",
    title: "Security Policy",
    date: "Updated Dec 2026",
    excerpt: "How GETVNT protects customer data through encryption, access control, and monitoring.",
    body: [
      "All data is encrypted in transit with TLS 1.2 or higher and at rest with AES-256. Backups are encrypted with the same standard.",
      "Access to production systems is limited to a small on-call group, requires hardware-backed multi-factor authentication, and is fully audited.",
      "Tenant isolation is enforced at the query layer. Application code cannot read or write another workspace's records.",
      "We run dependency scanning, static analysis, and periodic penetration tests. Security incidents are handled under a documented response plan with customer notification commitments.",
    ],
  },
  {
    slug: "compliance",
    title: "Compliance",
    date: "Updated Dec 2026",
    excerpt: "Standards and regulations GETVNT aligns with, and how to request documentation.",
    body: [
      "GETVNT aligns its controls with ISO 27001 and the SOC 2 Trust Services Criteria. Reports and questionnaires are available to customers under NDA.",
      "For GDPR, GETVNT acts as a processor and supports data subject requests through export and deletion tools in the dashboard.",
      "Customers requiring a signed DPA, sub-processor list, or security questionnaire can contact legal@getvnt.com.",
    ],
  },
];

export function findBySlug(entries: ContentEntry[], slug: string): ContentEntry | undefined {
  return entries.find((entry) => entry.slug === slug);
}
