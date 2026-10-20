import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Download, Printer } from "lucide-react";
import { RaporPreview, downloadRaporPdf } from "@/components/rapor-preview";

export const Route = createFileRoute("/_authenticated/admin/cetak-rapor")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

function Page() {
  const [semList, setSemList] = useState<any[]>([]);
  const [siswaList, setSiswaList] = useState<any[]>([]);
  const [semId, setSemId] = useState("");
  const [siswaId, setSiswaId] = useState("");

  useEffect(() => {
    supabase.from("semester").select("*, tahun:tahun_ajaran_id(nama)").order("aktif", { ascending: false }).then(({ data }) => { setSemList(data ?? []); if (data?.length) setSemId(data[0].id); });
    supabase.from("siswa").select("id, nama, nisn, kelas:kelas_id(nama)").order("nama").then(({ data }) => setSiswaList(data ?? []));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Cetak Rapor" description="Pilih siswa & semester, lalu unduh PDF." />
      <Card><CardContent className="p-4 grid gap-3 sm:grid-cols-3 items-end">
        <div className="space-y-1"><Label>Siswa</Label>
          <Select value={siswaId} onValueChange={setSiswaId}>
            <SelectTrigger><SelectValue placeholder="Pilih siswa" /></SelectTrigger>
            <SelectContent className="max-h-72">{siswaList.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.nama} — {s.kelas?.nama ?? "—"}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1"><Label>Semester</Label>
          <Select value={semId} onValueChange={setSemId}>
            <SelectTrigger><SelectValue placeholder="Pilih semester" /></SelectTrigger>
            <SelectContent>{semList.map((s) => <SelectItem key={s.id} value={s.id}>{s.tahun?.nama} — {s.nama}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => window.print()} variant="outline"><Printer className="mr-2 h-4 w-4" />Print</Button>
          <Button onClick={() => downloadRaporPdf("rapor-preview", `Rapor.pdf`)} disabled={!siswaId || !semId}><Download className="mr-2 h-4 w-4" />Unduh PDF</Button>
        </div>
      </CardContent></Card>

      {siswaId && semId && (
        <Card><CardHeader><CardTitle className="text-base">Pratinjau</CardTitle></CardHeader>
          <CardContent><RaporPreview siswaId={siswaId} semesterId={semId} /></CardContent>
        </Card>
      )}
    </div>
  );
}
