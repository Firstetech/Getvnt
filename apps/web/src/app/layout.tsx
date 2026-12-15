import "../styles/globals.css";

export const metadata = {
  title: {
    default: "GETVNT - AI-Powered CRM & Lead Capture",
    description: "One Platform. Every Customer Relationship. More Opportunities.",
  },
  generator: "GETVNT MVP",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head />
      <body className="min-h-screen bg-background text-foreground transition-colors">
        {children}
      </body>
    </html>
  );
}