import DashboardSidebar from "./dashboard-sidebar";

/** Account and admin shell: the page list beside the content, folded behind a button on phones. */
const DashboardLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="grid w-full gap-5 py-6 lg:gap-8 lg:py-8 lg:grid-cols-[240px_1fr]">
    <DashboardSidebar />
    <div className="flex min-w-0 flex-col gap-5">{children}</div>
  </div>
);

export default DashboardLayout;
