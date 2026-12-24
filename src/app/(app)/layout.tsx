import { cookies } from "next/headers";

import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import { requireUser } from "@/lib/session";
import { SIDEBAR_COLLAPSED_COOKIE } from "@/lib/sidebar";

export default async function AppLayout({children}: Readonly<{children: React.ReactNode}>) {
  const [cookieStore, user] = await Promise.all([cookies(), requireUser()]);
  const isSidebarCollapsed = cookieStore.get(SIDEBAR_COLLAPSED_COOKIE)?.value === "true";

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar
        initialCollapsed={isSidebarCollapsed}
        userName={user.name}
        userEmail={user.email}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        {children}
      </div>
    </div>
  );
}
