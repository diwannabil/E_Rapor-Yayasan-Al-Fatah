import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { restoreBackup } from "@/lib/backup.functions";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Upload, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/restore")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

function Page() {
  const [file, setFile] = useState<File | null>(null);
  const [wipe, setWipe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const restore = useServerFn(restoreBackup);

  async function run() {
    if (!file) { toast.error("Pilih file backup .sql"); return; }
    if (!confirm(`KONFIRMASI: ${wipe ? "Data akademik saat ini akan DIHAPUS dan diganti dengan isi file. " : ""}Lanjutkan restore?`)) return;
    setBusy(true);
    try {
      const sql = await file.text();
      const res: any = await restore({ data: { sql, wipe } });
      setSummary(res.summary);
      toast.success("Restore berhasil");
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Restore Data" description="Pulihkan data dari file backup .sql." />
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-start gap-3 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-warning" />
            <div>Operasi restore akan menimpa data akademik yang ada. Pastikan Anda memiliki backup terbaru sebelum melanjutkan. Akun pengguna (auth) tidak ikut ter-restore.</div>
          </div>
          <div className="space-y-2">
            <Label>File Backup (.sql)</Label>
            <input type="file" accept=".sql,text/sql,text/plain" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full rounded-md border bg-background p-2 text-sm" />
          </div>
          <div className="flex items-center gap-2"><Switch checked={wipe} onCheckedChange={setWipe} /><Label>Hapus semua data akademik sebelum restore (rekomendasi)</Label></div>
          <Button onClick={run} disabled={busy || !file}><Upload className="mr-2 h-4 w-4" />{busy ? "Memproses..." : "Mulai Restore"}</Button>

          {summary && (
            <div className="rounded-md border p-3 text-sm">
              <div className="mb-2 font-medium">Ringkasan Restore</div>
              <ul className="space-y-1">
                {Object.entries(summary).map(([k, v]: any) => <li key={k} className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="font-mono">{v} baris</span></li>)}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
