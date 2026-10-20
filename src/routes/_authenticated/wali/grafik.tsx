import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export const Route = createFileRoute("/_authenticated/wali/grafik")({
  component: () => <RoleGate allow={["wali_murid"]}><Page /></RoleGate>,
});

function Page() {
  const [anak, setAnak] = useState<any[]>([]);
  const [siswaId, setSiswaId] = useState("");
  const [nilai, setNilai] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
      const { data } = await supabase.from("siswa").select("id, nama").eq("wali_user_id", user.id);
      setAnak(data ?? []); if (data?.length) setSiswaId(data[0].id);
    })();
  }, []);
  useEffect(() => {
    if (!siswaId) return;
    supabase.from("nilai").select("nilai_akhir, mapel:mapel_id(nama), semester:semester_id(nama, tahun:tahun_ajaran_id(nama))").eq("siswa_id", siswaId).then(({ data }) => setNilai(data ?? []));
  }, [siswaId]);

  const chartData = useMemo(() => {
    // pivot: x = "Tahun - Semester", series = mapel
    const periodSet = new Set<string>();
    const mapelSet = new Set<string>();
    const grid: Record<string, Record<string, number>> = {};
    nilai.forEach((n) => {
      const p = `${n.semester?.tahun?.nama ?? "—"} ${n.semester?.nama ?? ""}`;
      const m = n.mapel?.nama ?? "—";
      periodSet.add(p); mapelSet.add(m);
      grid[p] = grid[p] ?? {}; grid[p][m] = Number(n.nilai_akhir);
    });
    return { rows: Array.from(periodSet).map((p) => ({ periode: p, ...grid[p] })), keys: Array.from(mapelSet) };
  }, [nilai]);

  const colors = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];

  return (
    <div className="space-y-6">
      <PageHeader title="Grafik Perkembangan Nilai" description="Tren nilai per mata pelajaran lintas semester." />
      <Card><CardContent className="p-4 space-y-4">
        <div className="space-y-1 max-w-sm"><Label>Anak</Label>
          <Select value={siswaId} onValueChange={setSiswaId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{anak.map((a) => <SelectItem key={a.id} value={a.id}>{a.nama}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData.rows}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="periode" fontSize={12} />
              <YAxis domain={[0, 100]} fontSize={12} />
              <Tooltip />
              <Legend />
              {chartData.keys.map((k, i) => <Line key={k} type="monotone" dataKey={k} stroke={colors[i % colors.length]} strokeWidth={2} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
        {chartData.rows.length === 0 && <div className="text-center text-sm text-muted-foreground">Belum ada data nilai.</div>}
      </CardContent></Card>
    </div>
  );
}
