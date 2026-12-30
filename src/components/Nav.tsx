"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav() {
  const path = usePathname();
  const item = (href: string, label: React.ReactNode) => <Link href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>;
  return (
    <header className="nav">
      <Link href="/" className="brand" aria-label="ScopeLens home">
        <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true"><path d="M8 6h36a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12H26L8 60z" fill="#1b1340" /><circle cx="31" cy="27" r="9" fill="none" stroke="#fff" strokeWidth="5.5" /><path d="M38 34l8 8" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></svg>
        ScopeLens
      </Link>
      <nav aria-label="Main">{item("/client", <><span>I’m a </span>client</>)}{item("/freelancer", <><span>I’m a </span>freelancer</>)}</nav>
    </header>
  );
}
