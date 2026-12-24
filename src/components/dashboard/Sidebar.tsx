"use client";

import { ChevronDown, Home, LineChart, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";

import { SIDEBAR_COLLAPSED_COOKIE } from "@/lib/sidebar";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "home", icon: Home },
  { href: "/market", label: "market", icon: LineChart },
];

type SidebarProps = {
  initialCollapsed: boolean;
  userName: string;
  userEmail: string;
};

// Below `md` this is a top bar.
export default function Sidebar({initialCollapsed, userName, userEmail}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  // Seeded from a cookie read server-side, so first paint is already correct.
  const [isCollapsed, setIsCollapsed] = useState(initialCollapsed);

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

  function toggleCollapsed() {
    const next = !isCollapsed;
    setIsCollapsed(next);
    // 1 year, matches a typical "remember my UI preference" lifetime.
    document.cookie = `${SIDEBAR_COLLAPSED_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    setMenuOpen(false);
  }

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
    <aside
      className={`flex shrink-0 items-center border-b border-card-border bg-card transition-[width] duration-200 md:flex-col md:items-stretch md:border-r md:border-b-0 ${
        isCollapsed ? "md:w-16" : "md:w-52"
      }`}
    >
      <div ref={menuRef} className="relative md:border-b md:border-card-border">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label="Account menu"
          title={isCollapsed ? userName : undefined}
          className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left md:py-4 hover:bg-background"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent">
            {initials}
          </div>
          <div
            className={`hidden min-w-0 flex-1 items-center gap-2 overflow-hidden md:flex transition-all duration-200 ${
              isCollapsed ? "max-w-0 opacity-0" : "max-w-[180px] opacity-100 delay-100"
            }`}
          >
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
          </div>
        </button>

        {menuOpen && (
          <div
            className={`absolute top-full left-3 z-20 mt-1 w-40 overflow-hidden rounded-lg border border-card-border bg-card shadow-md ${
              isCollapsed ? "md:left-full md:ml-2" : "md:right-3 md:w-auto"
            }`}
          >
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

      <nav className="flex flex-1 gap-1 px-3 md:flex-col md:py-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              title={isCollapsed ? label : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive
                  ? "bg-accent/15 font-medium text-accent"
                  : "text-secondary hover:bg-card hover:text-primary"
              }`}
            >
              <Icon size={16} className="shrink-0" />
              <span
                className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
                  isCollapsed ? "md:max-w-0 md:opacity-0" : "md:max-w-[120px] md:opacity-100 md:delay-100"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={toggleCollapsed}
        title={isCollapsed ? "Expand" : undefined}
        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="hidden cursor-pointer items-center gap-2 border-t border-card-border px-4 py-4 text-sm text-secondary transition-colors hover:text-primary md:flex"
      >
        {isCollapsed ? <PanelLeftOpen size={16} className="shrink-0" /> : <PanelLeftClose size={16} className="shrink-0" />}
        <span
          className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
            isCollapsed ? "max-w-0 opacity-0" : "max-w-[100px] opacity-100 delay-100"
          }`}
        >
          collapse
        </span>
      </button>
    </aside>
  );
}
