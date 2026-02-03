import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

import { AuthGuard } from "../components/auth/AuthGuard";
import { ActiveShowProvider } from "../components/shows/ActiveShowProvider";
import { ShowBootstrapper } from "../components/shows/ShowBootstrapper";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kitzap",
  description: "Minimal Next.js app base for Kitzap",
};

const navLinks = [
  { href: "/shows", label: "Shows" },
  { href: "/scan", label: "Scan" },
  { href: "/ins-outs", label: "Ins & Outs" },
  { href: "/kits", label: "Kits" },
  { href: "/items", label: "Items" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ActiveShowProvider>
          <AuthGuard />
          <ShowBootstrapper />
          <nav>
            <ul>
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <main>{children}</main>
        </ActiveShowProvider>
      </body>
    </html>
  );
}
