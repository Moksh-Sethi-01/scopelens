import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource-variable/geist";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import { Backdrop } from "@/components/Backdrop";
import { Curtain } from "@/components/Curtain";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: { default: "ScopeLens: vague request in, clear brief out", template: "%s | ScopeLens" },
  description: "Paste a client’s message and get an editable brief, a checklist and the right questions. Or let the client build the brief on a real website.",
};
export const viewport: Viewport = { themeColor: "#08070f" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" data-look="1" suppressHydrationWarning>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Backdrop />
        <Nav />
        <main id="main">{children}</main>
        <footer className="foot">
          <p>ScopeLens by Team Solomancer (Moksh Sethi), for the CodeOfDuty Hackathon by We Code Coders.</p>
          <p>A draft brief is not a contract or a price quote. <Link href="/#privacy">How your text is handled</Link></p>
        </footer>
        <Curtain />
      </body>
    </html>
  );
}
