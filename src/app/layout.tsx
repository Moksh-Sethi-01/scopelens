import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource-variable/inter";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: { default: "ScopeLens: vague request in, clear brief out", template: "%s | ScopeLens" },
  description: "Paste a client’s message and get an editable brief, a checklist and the right questions. Every item shows the client’s own words.",
};
export const viewport: Viewport = { themeColor: "#f4f6ff" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Nav />
        <main id="main">{children}</main>
        <footer className="foot">
          <p>ScopeLens by Team Solomancer (Moksh Sethi), for the CodeOfDuty Hackathon by We Code Coders.</p>
          <p>A draft brief is not a contract or a price quote. <Link href="/#privacy">How your text is handled</Link></p>
        </footer>
      </body>
    </html>
  );
}
