import moment from "moment";
import "moment/locale/es";
import { ConfirmationModalHost } from "@/components/ui/modal/ConfirmationModalHost";
import { Sidebar } from "@/components/ui/sidebar/Sidebar";
import { TopMenu } from "@/components/ui/top-menu/TopMenu";

export default function SixLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  moment.locale("es");
  return (
    <main className="flex h-screen flex-col overflow-hidden bg-six-paper font-display text-six-ink">
      <TopMenu />
      <Sidebar />
      <div className="h-[calc(100vh-4.5rem)] min-h-0">{children}</div>
      <ConfirmationModalHost />
    </main>
  );
}
