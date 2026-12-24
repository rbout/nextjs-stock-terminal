import StockSearch from "@/components/dashboard/StockSearch";

export default function Header() {
  return (
    <header className="flex flex-col gap-4 px-6 pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6 md:mt-5 md:px-10 md:py-5">
      <div className="font-serif text-3xl md:text-4xl font-semibold">
        <span className="text-accent">Next.js</span>{" "}
        <span className="text-primary">Stock Terminal</span>
      </div>

      <StockSearch />
    </header>
  );
}
