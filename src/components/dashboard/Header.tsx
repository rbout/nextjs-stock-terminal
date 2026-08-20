import { Search } from "lucide-react";

export default function Header() {
  return (
    <header className="flex items-center justify-between gap-6 px-6 py-5 mt-5 md:px-10">
      <div className="font-serif text-4xl font-semibold">
        <span className="text-accent">Next.js</span>{" "}
        <span className="text-primary">Stock Terminal</span>
      </div>

      <div className="relative w-full max-w-xs">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          placeholder="Search..."
          aria-label="Search"
          className="w-full rounded-lg border border-card-border bg-card py-2.5 pl-10 pr-4 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        />
      </div>
    </header>
  );
}
