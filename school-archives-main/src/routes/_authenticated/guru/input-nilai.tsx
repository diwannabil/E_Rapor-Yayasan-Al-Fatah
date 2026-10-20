import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Save } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/guru/input-nilai")({
  component: () => <RoleGate allow={["guru"]}><Page /></RoleGate>,
});

function hitung(t: number, uts: number, uas: number) {
  return Math.round((0.3 * t + 0.3 * uts + 0.4 * uas) * 10) / 10;
}
function predikat(n: number) {
  if (n >= 90) return "A"; if (n >= 80) return "B"; if (n >= 70) return "C"; if (n >= 60) return "D"; return "E";
}

function Page() {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [selectedKelas, setSelectedKelas] = useState("");
  const [selectedMapel, setSelectedMapel] = useState("");
  const [semList, setSemList] = useState<any[]>([]);
  const [semId, setSemId] = useState("");
  const [siswa, setSiswa] = useState<any[]>([]);
  const [rows, setRows] = useState<Record<string, { tugas: string; uts: string; uas: string; catatan: string; id?: string }>>({});
  const [busy, setBusy] = useState(false);
  const [userId, setUserId] = useState<string>("");

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser(); if (!user) return; setUserId(user.id);
      const { data } = await supabase.from("guru_mengajar").select("*, mapel:mapel_id(id, nama, kkm), kelas:kelas_id(id, nama)").eq("guru_id", user.id);
      setAssignments(data ?? []);
      supabase.from("semester").select("*, tahun:tahun_ajaran_id(nama)").order("aktif", { ascending: false }).then(({ data }) => { setSemList(data ?? []); if (data?.length) setSemId(data[0].id); });
    })();
  }, []);

  const kelasOpts = useMemo(() => {
    const m = new Map<string, any>(); assignments.forEach((a) => a.kelas && m.set(a.kelas.id, a.kelas)); return Array.from(m.values());
  }, [assignments]);
  const mapelOpts = useMemo(() => {
    const m = new Map<string, any>(); assignments.filter((a) => a.kelas?.id === selectedKelas).forEach((a) => a.mapel && m.set(a.mapel.id, a.mapel)); return Array.from(m.values());
  }, [assignments, selectedKelas]);

  useEffect(() => {
    if (!selectedKelas || !selectedMapel || !semId) { setSiswa([]); return; }
    (async () => {
      const { data: list } = await supabase.from("siswa").select("id, nama, nisn").eq("kelas_id", selectedKelas).order("nama");
      setSiswa(list ?? []);
      const { data: existing } = await supabase.from("nilai").select("*").eq("mapel_id", selectedMapel).eq("semester_id", semId).in("siswa_id", (list ?? []).map((s) => s.id));
      const map: any = {};
      (list ?? []).forEach((s) => {
        const e = existing?.find((n: any) => n.siswa_id === s.id);
        map[s.id] = { id: e?.id, tugas: String(e?.nilai_tugas ?? ""), uts: String(e?.nilai_uts ?? ""), uas: String(e?.nilai_uas ?? ""), catatan: e?.catatan ?? "" };
      });
      setRows(map);
    })();
  }, [selectedKelas, selectedMapel, semId]);

  async function simpan() {
    setBusy(true);
    try {
      const payload = siswa.map((s) => {
        const r = rows[s.id];
        const t = Number(r?.tugas) || 0, u = Number(r?.uts) || 0, a = Number(r?.uas) || 0;
        const na = hitung(t, u, a);
        return { id: r?.id, siswa_id: s.id, mapel_id: selectedMapel, semester_id: semId, nilai_tugas: t, nilai_uts: u, nilai_uas: a, nilai_akhir: na, predikat: predikat(na), catatan: r?.catatan || null, guru_id: userId };
      });
      const { error } = await supabase.from("nilai").upsert(payload, { onConflict: "siswa_id,mapel_id,semester_id" });
      if (error) throw error;
      toast.success("Nilai tersimpan");
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Input Nilai" description="Pilih kelas, mata pelajaran, dan semester." />
      <Card><CardContent className="p-4 grid gap-3 sm:grid-cols-3">
        <div className="space-y-1"><Label>Kelas</Label>
          <Select value={selectedKelas} onValueChange={(v) => { setSelectedKelas(v); setSelectedMapel(""); }}>
            <SelectTrigger><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
            <SelectContent>{kelasOpts.map((k) => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1"><Label>Mata Pelajaran</Label>
          <Select value={selectedMapel} onValueChange={setSelectedMapel}>
            <SelectTrigger><SelectValue placeholder="Pilih mapel" /></SelectTrigger>
            <SelectContent>{mapelOpts.map((m) => <SelectItem key={m.id} value={m.id}>{m.nama}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1"><Label>Semester</Label>
          <Select value={semId} onValueChange={setSemId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{semList.map((s) => <SelectItem key={s.id} value={s.id}>{s.tahun?.nama} — {s.nama}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </CardContent></Card>

      {selectedKelas && selectedMapel && semId && (
        <Card><CardContent className="p-4 space-y-3">
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>NISN</TableHead><TableHead>Nama</TableHead><TableHead className="w-24">Tugas</TableHead><TableHead className="w-24">UTS</TableHead><TableHead className="w-24">UAS</TableHead><TableHead className="w-24">Akhir</TableHead><TableHead>Catatan</TableHead></TableRow></TableHeader>
              <TableBody>
                {siswa.map((s) => {
                  const r = rows[s.id] ?? { tugas: "", uts: "", uas: "", catatan: "" };
                  const na = hitung(Number(r.tugas) || 0, Number(r.uts) || 0, Number(r.uas) || 0);
                  return (
                    <TableRow key={s.id}>
                      <TableCell>{s.nisn}</TableCell>
                      <TableCell className="font-medium">{s.nama}</TableCell>
                      <TableCell><Input type="number" min={0} max={100} value={r.tugas} onChange={(e) => setRows({ ...rows, [s.id]: { ...r, tugas: e.target.value } })} /></TableCell>
                      <TableCell><Input type="number" min={0} max={100} value={r.uts} onChange={(e) => setRows({ ...rows, [s.id]: { ...r, uts: e.target.value } })} /></TableCell>
                      <TableCell><Input type="number" min={0} max={100} value={r.uas} onChange={(e) => setRows({ ...rows, [s.id]: { ...r, uas: e.target.value } })} /></TableCell>
                      <TableCell className="font-semibold">{na.toFixed(1)} <span className="text-xs text-muted-foreground">({predikat(na)})</span></TableCell>
                      <TableCell><Input value={r.catatan} onChange={(e) => setRows({ ...rows, [s.id]: { ...r, catatan: e.target.value } })} /></TableCell>
                    </TableRow>
                  );
                })}
                {siswa.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-6">Tidak ada siswa.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
          <div className="text-right"><Button onClick={simpan} disabled={busy || siswa.length === 0}><Save className="mr-2 h-4 w-4" />{busy ? "Menyimpan..." : "Simpan Semua"}</Button></div>
          <p className="text-xs text-muted-foreground">Rumus nilai akhir: 0.3 × Tugas + 0.3 × UTS + 0.4 × UAS</p>
        </CardContent></Card>
      )}
    </div>
  );
}
