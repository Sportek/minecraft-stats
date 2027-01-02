import DashboardSidebar from "./dashboard-sidebar";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="grid w-full gap-5 pt-6 pb-10 sm:pb-6 lg:gap-8 lg:py-8 lg:grid-cols-[240px_1fr]">
    <DashboardSidebar />
    <div className="flex min-w-0 flex-col gap-5">{children}</div>
  </div>
);

export default DashboardLayout;
