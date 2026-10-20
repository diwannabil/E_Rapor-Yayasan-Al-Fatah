import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/kelas")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

function Page() {
  const [data, setData] = useState<any[]>([]);
  const [ta, setTa] = useState<any[]>([]);
  const [guru, setGuru] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);

  async function load() {
    const [k, t, g] = await Promise.all([
      supabase.from("kelas").select("*, tahun:tahun_ajaran_id(nama), wali:wali_kelas_id(nama)").order("tingkat"),
      supabase.from("tahun_ajaran").select("*").order("nama"),
      supabase.from("profiles").select("id, nama, user_roles!inner(role)").eq("user_roles.role", "guru"),
    ]);
    setData(k.data ?? []); setTa(t.data ?? []); setGuru(g.data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function save(row: any) {
    const payload = { nama: row.nama, tingkat: row.tingkat, tahun_ajaran_id: row.tahun_ajaran_id || null, wali_kelas_id: row.wali_kelas_id || null };
    const { error } = row.id ? await supabase.from("kelas").update(payload).eq("id", row.id) : await supabase.from("kelas").insert(payload);
    if (error) toast.error(error.message); else { toast.success("Tersimpan"); setOpen(false); load(); }
  }

  return (
    <div>
      <PageHeader title="Data Kelas" description="Kelola kelas dan wali kelas."
        action={<Button onClick={() => { setEdit({ nama: "", tingkat: "", tahun_ajaran_id: "", wali_kelas_id: "" }); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />Tambah Kelas</Button>} />
      <Card><CardContent className="p-4">
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead>Tingkat</TableHead><TableHead>Tahun Ajaran</TableHead><TableHead>Wali Kelas</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map((k) => (
                <TableRow key={k.id}>
                  <TableCell className="font-medium">{k.nama}</TableCell>
                  <TableCell>{k.tingkat}</TableCell>
                  <TableCell>{k.tahun?.nama ?? "—"}</TableCell>
                  <TableCell>{k.wali?.nama ?? "—"}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="icon" onClick={() => { setEdit({ ...k }); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" onClick={async () => { if (!confirm("Hapus?")) return; const { error } = await supabase.from("kelas").delete().eq("id", k.id); if (error) toast.error(error.message); else { toast.success("Dihapus"); load(); } }}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">Tidak ada data.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </CardContent></Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? "Edit" : "Tambah"} Kelas</DialogTitle></DialogHeader>
          {edit && (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(edit); }}>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Nama</Label><Input required value={edit.nama} onChange={(e) => setEdit({ ...edit, nama: e.target.value })} /></div>
                <div className="space-y-1"><Label>Tingkat</Label><Input required value={edit.tingkat} onChange={(e) => setEdit({ ...edit, tingkat: e.target.value })} /></div>
              </div>
              <div className="space-y-1"><Label>Tahun Ajaran</Label>
                <Select value={edit.tahun_ajaran_id || "none"} onValueChange={(v) => setEdit({ ...edit, tahun_ajaran_id: v === "none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="Pilih" /></SelectTrigger>
                  <SelectContent><SelectItem value="none">— Tidak ada —</SelectItem>{ta.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.nama}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Wali Kelas</Label>
                <Select value={edit.wali_kelas_id || "none"} onValueChange={(v) => setEdit({ ...edit, wali_kelas_id: v === "none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="Pilih" /></SelectTrigger>
                  <SelectContent><SelectItem value="none">— Tidak ada —</SelectItem>{guru.map((g: any) => <SelectItem key={g.id} value={g.id}>{g.nama}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <DialogFooter><Button type="submit">Simpan</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
