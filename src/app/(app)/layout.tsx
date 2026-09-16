import { cookies } from "next/headers";

import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import { SIDEBAR_COLLAPSED_COOKIE } from "@/lib/sidebar";

export default async function AppLayout({children}: Readonly<{children: React.ReactNode}>) {
  const cookieStore = await cookies();
  const isSidebarCollapsed = cookieStore.get(SIDEBAR_COLLAPSED_COOKIE)?.value === "true";

  return (
    <div className="flex min-h-screen">
      <Sidebar initialCollapsed={isSidebarCollapsed} />

      <div className="flex flex-1 flex-col">
        <Header />
        {children}
      </div>
    </div>
  );
}
