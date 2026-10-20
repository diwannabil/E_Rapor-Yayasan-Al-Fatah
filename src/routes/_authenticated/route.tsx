import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/hooks/use-auth";
import { Bell } from "lucide-react";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  component: AuthLayout,
});

function AuthLayout() {
  const { user, loading, nama, role } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate({ to: "/auth", replace: true });
    }
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
        Memuat...
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-card px-4">
            <div className="flex items-center gap-2">
              <SidebarTrigger />
              <div className="hidden text-sm font-medium md:block">Sistem Back-Up Rapor</div>
            </div>
            <div className="flex items-center gap-3">
              <button className="relative grid h-9 w-9 place-items-center rounded-full border hover:bg-accent" aria-label="Notifikasi">
                <Bell className="h-4 w-4" />
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive" />
              </button>
              <div className="flex items-center gap-2 rounded-full border px-2 py-1">
                <div className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {(nama ?? "?").slice(0, 1).toUpperCase()}
                </div>
                <div className="hidden text-xs sm:block">
                  <div className="font-medium leading-tight">{nama ?? "Pengguna"}</div>
                  <div className="text-muted-foreground leading-tight capitalize">{role?.replace("_", " ") ?? "—"}</div>
                </div>
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-auto p-4 md:p-6">
            <Outlet />
          </main>
          <footer className="border-t bg-card px-4 py-3 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} Sistem Back-Up Rapor — Yayasan Pesantren Al-Fatah, Desakolot, Tasikmalaya
          </footer>
        </div>
      </div>
    </SidebarProvider>
  );
}
