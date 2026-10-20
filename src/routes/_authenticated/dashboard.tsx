import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, GraduationCap, School, BookOpen, Database, Printer, BarChart3, UserCog, Upload, CheckCircle2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { role, nama } = useAuth();
  if (role === "guru") return <GuruDashboard nama={nama} />;
  if (role === "wali_murid") return <WaliDashboard nama={nama} />;
  return <AdminDashboard nama={nama} />;
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={`grid h-12 w-12 place-items-center rounded-lg ${color}`}><Icon className="h-6 w-6" /></div>
        <div>
          <div className="text-xs text-muted-foreground">{title}</div>
          <div className="text-2xl font-bold leading-tight">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminDashboard({ nama }: { nama: string | null }) {
  const [stats, setStats] = useState({ siswa: 0, guru: 0, kelas: 0, mapel: 0 });
  const [activities, setActivities] = useState<any[]>([]);
  const [lastBackup, setLastBackup] = useState<any>(null);
  const [rekap, setRekap] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const [s, g, k, m, a, b, n] = await Promise.all([
        supabase.from("siswa").select("id", { count: "exact", head: true }),
        supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "guru"),
        supabase.from("kelas").select("id", { count: "exact", head: true }),
        supabase.from("mata_pelajaran").select("id", { count: "exact", head: true }),
        supabase.from("activity_log").select("*").order("waktu", { ascending: false }).limit(5),
        supabase.from("backup_log").select("*").order("dibuat_at", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("nilai").select("nilai_akhir, siswa:siswa_id(kelas:kelas_id(nama, tingkat))"),
      ]);
      setStats({ siswa: s.count ?? 0, guru: g.count ?? 0, kelas: k.count ?? 0, mapel: m.count ?? 0 });
      setActivities(a.data ?? []);
      setLastBackup(b.data);
      // group nilai by kelas
      const map = new Map<string, { total: number; count: number }>();
      (n.data ?? []).forEach((r: any) => {
        const nama = r.siswa?.kelas?.nama ?? "—";
        const e = map.get(nama) ?? { total: 0, count: 0 };
        e.total += Number(r.nilai_akhir ?? 0); e.count += 1; map.set(nama, e);
      });
      setRekap(Array.from(map.entries()).map(([k, v]) => ({ kelas: k, rata: Math.round(v.total / Math.max(v.count, 1)) })));
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Selamat datang, {nama ?? "Admin"}. Berikut ringkasan informasi sistem.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Siswa" value={stats.siswa} icon={GraduationCap} color="bg-primary/10 text-primary" />
        <StatCard title="Total Guru" value={stats.guru} icon={Users} color="bg-chart-2/15 text-chart-2" />
        <StatCard title="Total Kelas" value={stats.kelas} icon={School} color="bg-chart-3/15 text-chart-3" />
        <StatCard title="Total Mata Pelajaran" value={stats.mapel} icon={BookOpen} color="bg-chart-4/20 text-chart-4" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Rekap Nilai Rata-rata per Kelas</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rekap.length ? rekap : [{ kelas: "Belum ada data", rata: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="kelas" stroke="currentColor" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="currentColor" fontSize={12} />
                <Tooltip />
                <Bar dataKey="rata" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Aksi Cepat</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <QuickAction icon={UserCog} label="Kelola Pengguna" to="/admin/pengguna" />
            <QuickAction icon={GraduationCap} label="Data Akademik" to="/admin/siswa" />
            <QuickAction icon={BarChart3} label="Rekap Nilai" to="/admin/rekap-nilai" />
            <QuickAction icon={Printer} label="Cetak Rapor" to="/admin/cetak-rapor" />
            <QuickAction icon={Database} label="Backup Data" to="/admin/backup" />
            <QuickAction icon={Upload} label="Restore Data" to="/admin/restore" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Aktivitas Terbaru</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {activities.length === 0 && <div className="text-sm text-muted-foreground">Belum ada aktivitas.</div>}
            {activities.map((a) => (
              <div key={a.id} className="flex items-start gap-3 rounded-md border p-3">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"><CheckCircle2 className="h-4 w-4" /></div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{a.aksi}</div>
                  <div className="text-xs text-muted-foreground truncate">{a.target ?? "—"}</div>
                </div>
                <div className="shrink-0 text-xs text-muted-foreground">{new Date(a.waktu).toLocaleString("id-ID")}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Ringkasan Backup</CardTitle></CardHeader>
          <CardContent>
            {lastBackup ? (
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <div className="text-sm font-medium">Backup Terakhir Berhasil</div>
                  <div className="text-xs text-muted-foreground">{new Date(lastBackup.dibuat_at).toLocaleString("id-ID")}</div>
                  <div className="mt-2 text-xs">Ukuran: <b>{((lastBackup.ukuran_bytes ?? 0) / 1024).toFixed(1)} KB</b></div>
                </div>
                <Button onClick={() => navigate({ to: "/admin/backup" })}><Database className="mr-2 h-4 w-4" />Backup Sekarang</Button>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Belum ada backup. <Link to="/admin/backup" className="text-primary underline">Buat backup pertama</Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function QuickAction({ icon: Icon, label, to }: any) {
  return (
    <Link to={to} className="group flex flex-col items-center gap-2 rounded-lg border p-3 text-center hover:bg-accent hover:border-primary/40 transition">
      <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition">
        <Icon className="h-5 w-5" />
      </div>
      <div className="text-xs font-medium">{label}</div>
    </Link>
  );
}

function GuruDashboard({ nama }: { nama: string | null }) {
  const [counts, setCounts] = useState({ kelas: 0, mapel: 0, siswa: 0 });
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: gm } = await supabase.from("guru_mengajar").select("kelas_id, mapel_id").eq("guru_id", user.id);
      const kelasIds = new Set((gm ?? []).map((g: any) => g.kelas_id));
      const mapelIds = new Set((gm ?? []).map((g: any) => g.mapel_id));
      const { count } = await supabase.from("siswa").select("id", { count: "exact", head: true }).in("kelas_id", Array.from(kelasIds).length ? Array.from(kelasIds) : ["00000000-0000-0000-0000-000000000000"]);
      setCounts({ kelas: kelasIds.size, mapel: mapelIds.size, siswa: count ?? 0 });
    })();
  }, []);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard Guru</h1>
        <p className="text-sm text-muted-foreground">Selamat datang, {nama ?? "Guru"}.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Kelas yang Diajar" value={counts.kelas} icon={School} color="bg-primary/10 text-primary" />
        <StatCard title="Mata Pelajaran" value={counts.mapel} icon={BookOpen} color="bg-chart-2/15 text-chart-2" />
        <StatCard title="Total Siswa" value={counts.siswa} icon={GraduationCap} color="bg-chart-3/15 text-chart-3" />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Aksi Cepat</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <QuickAction icon={GraduationCap} label="Data Siswa" to="/guru/siswa" />
          <QuickAction icon={BarChart3} label="Input Nilai" to="/guru/input-nilai" />
        </CardContent>
      </Card>
    </div>
  );
}

function WaliDashboard({ nama }: { nama: string | null }) {
  const [anakCount, setAnakCount] = useState(0);
  const [noAdmin, setNoAdmin] = useState(false);
  const { refresh } = useAuth();
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ count }, { count: adminCount }] = await Promise.all([
        supabase.from("siswa").select("id", { count: "exact", head: true }).eq("wali_user_id", user.id),
        supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin"),
      ]);
      setAnakCount(count ?? 0);
      setNoAdmin((adminCount ?? 0) === 0);
    })();
  }, []);

  async function claimAdmin() {
    const { data, error } = await supabase.rpc("claim_admin_if_none");
    if (error) return alert(error.message);
    if (data) { await refresh(); window.location.reload(); }
    else alert("Sudah ada admin di sistem. Aksi tidak diizinkan.");
  }

  return (
    <div className="space-y-6">
      {noAdmin && (
        <Card className="border-warning/40 bg-warning/10">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="text-sm"><b>Inisialisasi sistem:</b> belum ada admin terdaftar. Anda dapat mengklaim peran administrator untuk akun ini.</div>
            <Button size="sm" variant="default" onClick={claimAdmin}>Klaim Peran Admin</Button>
          </CardContent>
        </Card>
      )}
      <div>
        <h1 className="text-2xl font-bold">Dashboard Wali Murid</h1>
        <p className="text-sm text-muted-foreground">Selamat datang, {nama ?? "Wali Murid"}.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard title="Anak Terdaftar" value={anakCount} icon={GraduationCap} color="bg-primary/10 text-primary" />
        <Card>
          <CardContent className="p-5">
            <div className="text-sm font-medium mb-2">Akses Cepat</div>
            <div className="flex flex-wrap gap-2">
              <Link to="/wali/rapor"><Button variant="outline" size="sm"><Printer className="mr-2 h-4 w-4" />Lihat Rapor</Button></Link>
              <Link to="/wali/grafik"><Button variant="outline" size="sm"><BarChart3 className="mr-2 h-4 w-4" />Grafik Nilai</Button></Link>
            </div>
          </CardContent>
        </Card>
      </div>
      {anakCount === 0 && (
        <Card>
          <CardContent className="p-5 text-sm text-muted-foreground">
            Akun Anda belum terhubung dengan data siswa. Silakan hubungi administrator sekolah untuk mengaitkan akun Anda dengan data anak.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
