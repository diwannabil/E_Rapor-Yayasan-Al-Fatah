import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { generateBackup } from "@/lib/backup.functions";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Database, Download } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/backup")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

function Page() {
  const [logs, setLogs] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const gen = useServerFn(generateBackup);

  async function load() {
    const { data } = await supabase.from("backup_log").select("*, profile:dibuat_oleh(nama)").order("dibuat_at", { ascending: false });
    setLogs(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function runBackup() {
    setBusy(true);
    try {
      const res: any = await gen({});
      const blob = new Blob([res.sql], { type: "application/sql;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = res.nama_file; a.click(); URL.revokeObjectURL(url);
      toast.success("Backup berhasil dibuat");
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Backup Data" description="Cadangkan seluruh data akademik ke file SQL." />
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-base font-semibold">Buat Cadangan Sekarang</div>
            <div className="text-sm text-muted-foreground">File .sql akan diunduh langsung dan tercatat dalam riwayat di bawah.</div>
          </div>
          <Button size="lg" onClick={runBackup} disabled={busy}><Database className="mr-2 h-4 w-4" />{busy ? "Membuat..." : "Backup Sekarang"}</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Riwayat Backup</CardTitle></CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Nama File</TableHead><TableHead>Ukuran</TableHead><TableHead>Dibuat Oleh</TableHead><TableHead>Tanggal</TableHead><TableHead>Catatan</TableHead></TableRow></TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs">{l.nama_file}</TableCell>
                    <TableCell>{((l.ukuran_bytes ?? 0) / 1024).toFixed(1)} KB</TableCell>
                    <TableCell>{l.profile?.nama ?? "—"}</TableCell>
                    <TableCell>{new Date(l.dibuat_at).toLocaleString("id-ID")}</TableCell>
                    <TableCell className="text-muted-foreground">{l.catatan ?? "—"}</TableCell>
                  </TableRow>
                ))}
                {logs.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">Belum ada backup.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
