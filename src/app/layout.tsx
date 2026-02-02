import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Kitzap",
  description: "Minimal Next.js app base for Kitzap",
};

const navLinks = [
  { href: "/scan", label: "Scan" },
  { href: "/ins-outs", label: "Ins & Outs" },
  { href: "/kits", label: "Kits" },
  { href: "/items", label: "Items" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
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
      </body>
    </html>
  );
}
