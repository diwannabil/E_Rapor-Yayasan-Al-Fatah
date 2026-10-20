import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Users, GraduationCap, School, BookOpen, CalendarRange,
  BarChart3, Printer, Database, Upload, Settings, LogOut, FileText, TrendingUp, UserCog,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/use-auth";

interface Item { title: string; url: string; icon: any }

const adminMaster: Item[] = [
  { title: "Data Pengguna", url: "/admin/pengguna", icon: UserCog },
  { title: "Data Siswa", url: "/admin/siswa", icon: GraduationCap },
  { title: "Data Guru", url: "/admin/guru", icon: Users },
  { title: "Data Kelas", url: "/admin/kelas", icon: School },
  { title: "Mata Pelajaran", url: "/admin/mapel", icon: BookOpen },
  { title: "Tahun Ajaran", url: "/admin/tahun-ajaran", icon: CalendarRange },
];
const adminRapor: Item[] = [
  { title: "Lihat Rekap Nilai", url: "/admin/rekap-nilai", icon: BarChart3 },
  { title: "Cetak Rapor", url: "/admin/cetak-rapor", icon: Printer },
];
const adminSystem: Item[] = [
  { title: "Backup Data", url: "/admin/backup", icon: Database },
  { title: "Restore Data", url: "/admin/restore", icon: Upload },
  { title: "Pengaturan", url: "/admin/pengaturan", icon: Settings },
];
const guruItems: Item[] = [
  { title: "Data Siswa", url: "/guru/siswa", icon: GraduationCap },
  { title: "Input Nilai", url: "/guru/input-nilai", icon: FileText },
];
const waliItems: Item[] = [
  { title: "Lihat Rapor", url: "/wali/rapor", icon: FileText },
  { title: "Grafik Perkembangan", url: "/wali/grafik", icon: TrendingUp },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const { role, signOut, nama } = useAuth();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const isActive = (url: string) => pathname === url || pathname.startsWith(url + "/");

  const renderGroup = (label: string, items: Item[]) => (
    <SidebarGroup>
      {!collapsed && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.url}>
              <SidebarMenuButton asChild isActive={isActive(item.url)}>
                <Link to={item.url} className="flex items-center gap-2">
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b">
        <div className="flex items-center gap-2 px-2 py-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground font-bold">BR</div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold leading-tight">SISTEM BACK-UP RAPOR</div>
              <div className="truncate text-xs text-muted-foreground">Yayasan Pesantren Al-Fatah</div>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive("/dashboard")}>
                  <Link to="/dashboard" className="flex items-center gap-2">
                    <LayoutDashboard className="h-4 w-4 shrink-0" />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {role === "admin" && (
          <>
            {renderGroup("Data Master", adminMaster)}
            {renderGroup("Rapor & Nilai", adminRapor)}
            {renderGroup("Sistem", adminSystem)}
          </>
        )}
        {role === "guru" && renderGroup("Guru", guruItems)}
        {role === "wali_murid" && renderGroup("Wali Murid", waliItems)}
      </SidebarContent>

      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => signOut()}>
              <LogOut className="h-4 w-4" />
              <span>Keluar{nama ? ` — ${nama}` : ""}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
