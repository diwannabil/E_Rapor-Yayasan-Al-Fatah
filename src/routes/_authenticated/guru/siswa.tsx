import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/guru/siswa")({
  component: () => <RoleGate allow={["guru"]}><Page /></RoleGate>,
});

function Page() {
  const [kelasList, setKelasList] = useState<any[]>([]);
  const [kelasId, setKelasId] = useState<string>("");
  const [siswa, setSiswa] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: gm } = await supabase.from("guru_mengajar").select("kelas:kelas_id(id, nama)").eq("guru_id", user.id);
      const uniq = new Map<string, any>();
      (gm ?? []).forEach((g: any) => g.kelas && uniq.set(g.kelas.id, g.kelas));
      const list = Array.from(uniq.values()); setKelasList(list);
      if (list.length) setKelasId(list[0].id);
    })();
  }, []);
  useEffect(() => {
    if (!kelasId) return;
    supabase.from("siswa").select("*").eq("kelas_id", kelasId).order("nama").then(({ data }) => setSiswa(data ?? []));
  }, [kelasId]);

  return (
    <div className="space-y-6">
      <PageHeader title="Data Siswa" description="Siswa pada kelas yang Anda ajar." />
      <Card><CardContent className="p-4 space-y-4">
        <div className="space-y-1 max-w-sm"><Label>Kelas</Label>
          <Select value={kelasId} onValueChange={setKelasId}>
            <SelectTrigger><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
            <SelectContent>{kelasList.map((k) => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>NISN</TableHead><TableHead>Nama</TableHead><TableHead>JK</TableHead><TableHead>Tempat/Tgl Lahir</TableHead></TableRow></TableHeader>
            <TableBody>
              {siswa.map((s) => <TableRow key={s.id}><TableCell>{s.nisn}</TableCell><TableCell className="font-medium">{s.nama}</TableCell><TableCell>{s.jk}</TableCell><TableCell>{s.tempat_lahir ?? "—"}{s.tanggal_lahir ? `, ${new Date(s.tanggal_lahir).toLocaleDateString("id-ID")}` : ""}</TableCell></TableRow>)}
              {siswa.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-6">{kelasList.length === 0 ? "Anda belum ditugaskan mengajar di kelas mana pun." : "Tidak ada siswa."}</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </CardContent></Card>
    </div>
  );
}
