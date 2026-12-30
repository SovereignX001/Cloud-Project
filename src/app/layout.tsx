import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { APP_METADATA } from "@/config/cloudwise.config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_METADATA.appName} — ${APP_METADATA.subtitle}`,
  description:
    "Cloud service-model advisor, cost estimator, elasticity simulator, and 36-month break-even analyzer for startups using the ABES Cloud rate card.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <div>
              <span className="font-semibold text-slate-700">
                {APP_METADATA.appName}
              </span>{" "}
              · {APP_METADATA.hackathon}
            </div>
            <div>
              Built by {APP_METADATA.studentName} ({APP_METADATA.rollNo}) · All
              prices in INR (₹) · Stateless architecture
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
