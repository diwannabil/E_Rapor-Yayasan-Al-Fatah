import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export const Route = createFileRoute("/_authenticated/admin/rekap-nilai")({
  component: () => <RoleGate allow={["admin", "guru"]}><Page /></RoleGate>,
});

function Page() {
  const [semList, setSemList] = useState<any[]>([]);
  const [semId, setSemId] = useState<string>("");
  const [nilai, setNilai] = useState<any[]>([]);

  useEffect(() => {
    supabase.from("semester").select("*, tahun:tahun_ajaran_id(nama)").order("aktif", { ascending: false }).then(({ data }) => {
      setSemList(data ?? []); if (data?.length) setSemId(data[0].id);
    });
  }, []);
  useEffect(() => {
    if (!semId) return;
    supabase.from("nilai").select("nilai_akhir, mapel:mapel_id(nama), siswa:siswa_id(nama, kelas:kelas_id(nama))").eq("semester_id", semId).then(({ data }) => setNilai(data ?? []));
  }, [semId]);

  const perKelas = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    nilai.forEach((r) => { const k = r.siswa?.kelas?.nama ?? "—"; const e = map.get(k) ?? { total: 0, count: 0 }; e.total += Number(r.nilai_akhir ?? 0); e.count++; map.set(k, e); });
    return Array.from(map.entries()).map(([kelas, v]) => ({ kelas, rata: Math.round(v.total / Math.max(v.count, 1)) }));
  }, [nilai]);
  const perMapel = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    nilai.forEach((r) => { const k = r.mapel?.nama ?? "—"; const e = map.get(k) ?? { total: 0, count: 0 }; e.total += Number(r.nilai_akhir ?? 0); e.count++; map.set(k, e); });
    return Array.from(map.entries()).map(([mapel, v]) => ({ mapel, rata: Math.round(v.total / Math.max(v.count, 1)) }));
  }, [nilai]);

  return (
    <div className="space-y-6">
      <PageHeader title="Rekap Nilai" description="Ringkasan rata-rata nilai siswa." />
      <Card><CardContent className="p-4 flex items-end gap-3">
        <div className="space-y-1"><Label>Semester</Label>
          <Select value={semId} onValueChange={setSemId}>
            <SelectTrigger className="w-80"><SelectValue placeholder="Pilih semester" /></SelectTrigger>
            <SelectContent>{semList.map((s) => <SelectItem key={s.id} value={s.id}>{s.tahun?.nama} — {s.nama}{s.aktif ? " (aktif)" : ""}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </CardContent></Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">Rata-rata per Kelas</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perKelas}>
                <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="kelas" fontSize={12} /><YAxis domain={[0, 100]} fontSize={12} /><Tooltip />
                <Bar dataKey="rata" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card><CardHeader><CardTitle className="text-base">Rata-rata per Mata Pelajaran</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perMapel}>
                <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="mapel" fontSize={11} /><YAxis domain={[0, 100]} fontSize={12} /><Tooltip />
                <Bar dataKey="rata" fill="var(--color-chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card><CardHeader><CardTitle className="text-base">Detail Nilai ({nilai.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto max-h-96">
            <Table>
              <TableHeader><TableRow><TableHead>Siswa</TableHead><TableHead>Kelas</TableHead><TableHead>Mata Pelajaran</TableHead><TableHead>Nilai Akhir</TableHead></TableRow></TableHeader>
              <TableBody>
                {nilai.map((r, i) => (
                  <TableRow key={i}><TableCell>{r.siswa?.nama}</TableCell><TableCell>{r.siswa?.kelas?.nama}</TableCell><TableCell>{r.mapel?.nama}</TableCell><TableCell className="font-medium">{Number(r.nilai_akhir).toFixed(1)}</TableCell></TableRow>
                ))}
                {nilai.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-6">Tidak ada nilai pada semester ini.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
