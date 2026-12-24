import type { Metadata } from "next";
import Link from "next/link";

import Card from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Disclaimer | Stock Terminal",
};

const SECTIONS = [
  {
    heading: "Not a real brokerage",
    body: "Stock Terminal is a demo project built for portfolio purposes. It isn't a broker, bank, or financial adviser, and it can't place orders on any market.",
  },
  {
    heading: "All money is simulated",
    body: "Deposits, balances, trades, and gains are made up. No real money changes hands, and nothing in your account has any cash value.",
  },
  {
    heading: "Market data may be wrong",
    body: "Prices come from third-party providers and can be delayed, incomplete, or inaccurate. Some content, including the news on stock pages, is sample data.",
  },
  {
    heading: "Not financial advice",
    body: "Nothing here is a recommendation to buy or sell anything. Don't base real investment decisions on it.",
  },
  {
    heading: "Your account",
    body: "Feel free to sign up with a fake email. Don't reuse a password from another site.",
  },
];

export default function DisclaimerPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <Link href="/" className="text-sm text-accent hover:underline">
        Back to Stock Terminal
      </Link>

      <h1 className="mt-6 font-serif text-3xl font-semibold text-primary">
        Disclaimer
      </h1>

      <Card className="mt-6 space-y-6 p-6">
        {SECTIONS.map(({ heading, body }) => (
          <section key={heading}>
            <h2 className="font-serif text-xl font-semibold text-primary">
              {heading}
            </h2>
            <p className="mt-2 text-sm text-secondary">{body}</p>
          </section>
        ))}
      </Card>
    </main>
  );
}
