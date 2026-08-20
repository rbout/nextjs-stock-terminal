"use client";

import { Briefcase, ChevronDown, Home, LineChart, LogOut, PanelLeftClose } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "home", icon: Home },
  { href: "/portfolio", label: "portfolio", icon: Briefcase },
  { href: "/market", label: "market", icon: LineChart },
];

type SidebarProps = {
  userName?: string;
  userEmail?: string;
};

export default function Sidebar({userName = "Sophie Bennett", userEmail = "sophie.bennett@gmail.com"}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <aside className="flex w-52 shrink-0 flex-col border-r border-card-border bg-card">
      <div ref={menuRef} className="relative border-b border-card-border">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          className="flex w-full cursor-pointer items-center gap-3 px-4 py-4 text-left hover:bg-background"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-primary">
              {userName}
            </p>
            <p className="truncate text-xs text-secondary">{userEmail}</p>
          </div>
          <ChevronDown
            size={16}
            className={`shrink-0 text-secondary transition-transform ${menuOpen ? "rotate-180" : ""}`}
          />
        </button>

        {menuOpen && (
          <div className="absolute inset-x-3 top-full z-10 mt-1 overflow-hidden rounded-lg border border-card-border bg-card shadow-md">
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut size={16} />
              {isLoggingOut ? "Logging out…" : "Log out"}
            </button>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive
                  ? "bg-accent/15 font-medium text-accent"
                  : "text-secondary hover:bg-card hover:text-primary"
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Doesn't actually collapse the sidebar yet — visual only for now. */}
      <button
        type="button"
        className="flex cursor-pointer items-center gap-2 border-t border-card-border px-4 py-4 text-sm text-secondary transition-colors hover:text-primary"
      >
        <PanelLeftClose size={16} />
        collapse
      </button>
    </aside>
  );
}
