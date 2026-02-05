import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppNav } from "../components/AppNav";
import { ActiveShowProvider } from "../components/shows/ActiveShowProvider";
import { ShowBootstrapper } from "../components/shows/ShowBootstrapper";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kitzap",
  description: "Minimal Next.js app base for Kitzap",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ActiveShowProvider>
          <ShowBootstrapper />
          <AppNav />
          <main>{children}</main>
        </ActiveShowProvider>
      </body>
    </html>
  );
}
