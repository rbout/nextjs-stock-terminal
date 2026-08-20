import DashboardOverview from "@/components/dashboard/DashboardOverview";
import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";

export default async function HomePage() {
  const userId = await getCurrentUserId();
  const account = userId
    ? await prisma.account.findUnique({ where: { userId } })
    : null;
  const cashBalance = Number(account?.cashBalance ?? 0);

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        <Header />

        <main className="flex-1 px-6 py-10 md:px-10">
          <DashboardOverview initialCashBalance={cashBalance} />
        </main>
      </div>
    </div>
  );
}
