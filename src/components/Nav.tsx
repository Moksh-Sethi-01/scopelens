"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav() {
  const path = usePathname();
  const item = (href: string, label: React.ReactNode) => <Link href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>;
  return (
    <header className="nav">
      <Link href="/" className="brand" aria-label="ScopeLens home">
        <svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="17" fill="var(--acc)" /><circle cx="28" cy="28" r="11" fill="none" stroke="#fff" strokeWidth="6" /><path d="M37 37l11 11" stroke="#fff" strokeWidth="7" strokeLinecap="round" /></svg>
        ScopeLens
      </Link>
      <nav aria-label="Main">{item("/client", <><span>I’m a </span>client</>)}{item("/freelancer", <><span>I’m a </span>freelancer</>)}</nav>
    </header>
  );
}
