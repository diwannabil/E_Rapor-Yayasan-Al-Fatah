import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Download } from "lucide-react";
import { RaporPreview, downloadRaporPdf } from "@/components/rapor-preview";

export const Route = createFileRoute("/_authenticated/wali/rapor")({
  component: () => <RoleGate allow={["wali_murid"]}><Page /></RoleGate>,
});

function Page() {
  const [anak, setAnak] = useState<any[]>([]);
  const [sem, setSem] = useState<any[]>([]);
  const [siswaId, setSiswaId] = useState("");
  const [semId, setSemId] = useState("");

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
      const [a, s] = await Promise.all([
        supabase.from("siswa").select("id, nama, nisn, kelas:kelas_id(nama)").eq("wali_user_id", user.id),
        supabase.from("semester").select("*, tahun:tahun_ajaran_id(nama)").order("aktif", { ascending: false }),
      ]);
      setAnak(a.data ?? []); setSem(s.data ?? []);
      if (a.data?.length) setSiswaId(a.data[0].id);
      if (s.data?.length) setSemId(s.data[0].id);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Rapor Anak" description="Lihat dan unduh rapor anak Anda." />
      {anak.length === 0 ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">Akun Anda belum terhubung dengan data siswa. Silakan hubungi administrator sekolah.</CardContent></Card>
      ) : (
        <>
          <Card><CardContent className="p-4 grid gap-3 sm:grid-cols-3 items-end">
            <div className="space-y-1"><Label>Anak</Label>
              <Select value={siswaId} onValueChange={setSiswaId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{anak.map((a) => <SelectItem key={a.id} value={a.id}>{a.nama} — {a.kelas?.nama ?? "—"}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Semester</Label>
              <Select value={semId} onValueChange={setSemId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{sem.map((s) => <SelectItem key={s.id} value={s.id}>{s.tahun?.nama} — {s.nama}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button onClick={() => downloadRaporPdf("rapor-preview", "Rapor-Anak.pdf")}><Download className="mr-2 h-4 w-4" />Unduh PDF</Button>
          </CardContent></Card>
          {siswaId && semId && <Card><CardContent className="p-4"><RaporPreview siswaId={siswaId} semesterId={semId} /></CardContent></Card>}
        </>
      )}
    </div>
  );
}
