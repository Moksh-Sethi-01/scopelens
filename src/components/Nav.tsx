"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav() {
  const path = usePathname();
  const item = (href: string, label: string) => <Link href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>;
  return (
    <header className="nav">
      <Link href="/" className="brand" aria-label="ScopeLens home">
        <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true"><circle cx="28" cy="28" r="16" fill="none" stroke="#2b3fd8" strokeWidth="7" /><path d="M41 41l13 13" stroke="#e0452a" strokeWidth="8" strokeLinecap="round" /><circle cx="28" cy="28" r="5" fill="#f5a800" /></svg>
        ScopeLens
      </Link>
      <nav aria-label="Main">{item("/freelancer", "Freelancer")}{item("/client", "Client")}</nav>
    </header>
  );
}
