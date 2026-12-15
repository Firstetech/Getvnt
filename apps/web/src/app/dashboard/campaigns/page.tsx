import { PageShell } from "@/components/landing/PageShell";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata = {
  title: { default: "Lead Discovery Campaigns" },
};

export default function CampaignsPage() {
  return (
    <PageShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Lead Discovery Campaigns</h1>
          <p className="text-slate-600">Create campaigns to discover prospects using SearXNG + Crawl4AI</p>
        </div>
        <Card>
          <CardTitle>Create Campaign</CardTitle>
          <CardDescription>Start a new lead discovery campaign for your target market.</CardDescription>
        </Card>
      </div>
    </PageShell>
  );
}
