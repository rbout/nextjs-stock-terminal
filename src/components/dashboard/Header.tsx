import StockSearch from "@/components/dashboard/StockSearch";

export default function Header() {
  return (
    <header className="flex items-center justify-between gap-6 px-6 py-5 mt-5 md:px-10">
      <div className="font-serif text-4xl font-semibold">
        <span className="text-accent">Next.js</span>{" "}
        <span className="text-primary">Stock Terminal</span>
      </div>

      <StockSearch />
    </header>
  );
}
