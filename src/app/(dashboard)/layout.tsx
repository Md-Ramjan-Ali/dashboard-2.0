import React from "react";
import Sidebar from "@/components/layout/sidebar";
import Navbar from "@/components/layout/navbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-row flex-nowrap h-screen overflow-hidden bg-surface-main print:h-auto print:overflow-visible print:bg-white">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0 print:overflow-visible print:h-auto print:block">
        {/* Navbar */}
        <Navbar />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 bg-surface-main overscroll-y-contain [webkit-overflow-scrolling:touch] print:p-0 print:m-0 print:overflow-visible print:bg-white print:h-auto print:block">
          <div className="animate-in fade-in duration-300 print:animate-none">{children}</div>
        </main>
      </div>
    </div>
  );
}
