import type { Metadata } from "next";
import type { ReactNode } from "react";
import Header from "@/components/Header";
import Toast from "@/components/Toast";
import { AppProvider } from "@/state/AppContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bidz — person-to-person offers",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:wght@400;600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AppProvider>
          <div className="min-h-screen">
            <Header />

            <div className="border-b border-line bg-sand text-[11px] text-muted">
              <div className="max-w-[1340px] mx-auto px-4 sm:px-6 py-1.5 flex items-center gap-2">
                <span className="inline-block w-1.5 h-1.5 bg-emerald shrink-0" />
                <span>
                  <strong>How it works:</strong> Bidz does not process payments. Buyers stake{" "}
                  <span className="tabular-nums font-medium text-ink">1 credit</span> per offer, refunded if the offer is declined or withdrawn.
                </span>
              </div>
            </div>

            <main className="max-w-[1340px] mx-auto px-4 sm:px-6 py-8">{children}</main>
            <Toast />
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
