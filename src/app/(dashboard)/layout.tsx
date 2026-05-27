import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/config";
import { ChatSidebar } from "@/components/chat/chat-sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <ChatSidebar user={session.user} />
      <main className="flex-1 flex flex-col overflow-hidden">{children}</main>
    </div>
  );
}
