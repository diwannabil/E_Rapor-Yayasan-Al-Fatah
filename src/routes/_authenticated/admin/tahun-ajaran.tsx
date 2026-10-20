import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/tahun-ajaran")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

function Page() {
  const [ta, setTa] = useState<any[]>([]);
  const [sem, setSem] = useState<any[]>([]);
  const [taOpen, setTaOpen] = useState(false);
  const [taEdit, setTaEdit] = useState<any>(null);
  const [semOpen, setSemOpen] = useState(false);
  const [semEdit, setSemEdit] = useState<any>(null);

  async function load() {
    const [a, b] = await Promise.all([
      supabase.from("tahun_ajaran").select("*").order("nama", { ascending: false }),
      supabase.from("semester").select("*, tahun:tahun_ajaran_id(nama)").order("nama"),
    ]);
    setTa(a.data ?? []); setSem(b.data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function saveTa(row: any) {
    if (row.aktif) await supabase.from("tahun_ajaran").update({ aktif: false }).neq("id", row.id ?? "00000000-0000-0000-0000-000000000000");
    const payload = { nama: row.nama, aktif: row.aktif };
    const { error } = row.id ? await supabase.from("tahun_ajaran").update(payload).eq("id", row.id) : await supabase.from("tahun_ajaran").insert(payload);
    if (error) toast.error(error.message); else { toast.success("Tersimpan"); setTaOpen(false); load(); }
  }
  async function saveSem(row: any) {
    if (row.aktif) await supabase.from("semester").update({ aktif: false }).neq("id", row.id ?? "00000000-0000-0000-0000-000000000000");
    const payload = { tahun_ajaran_id: row.tahun_ajaran_id, nama: row.nama, aktif: row.aktif };
    const { error } = row.id ? await supabase.from("semester").update(payload).eq("id", row.id) : await supabase.from("semester").insert(payload);
    if (error) toast.error(error.message); else { toast.success("Tersimpan"); setSemOpen(false); load(); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Tahun Ajaran & Semester" description="Kelola periode akademik." />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Tahun Ajaran</CardTitle>
          <Button size="sm" onClick={() => { setTaEdit({ nama: "", aktif: false }); setTaOpen(true); }}><Plus className="mr-2 h-4 w-4" />Tambah</Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
              <TableBody>
                {ta.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.nama}</TableCell>
                    <TableCell>{r.aktif ? <Badge>Aktif</Badge> : <Badge variant="secondary">Tidak aktif</Badge>}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="outline" size="icon" onClick={() => { setTaEdit({ ...r }); setTaOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" onClick={async () => { if (!confirm("Hapus?")) return; const { error } = await supabase.from("tahun_ajaran").delete().eq("id", r.id); if (error) toast.error(error.message); else load(); }}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
                {ta.length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-sm text-muted-foreground py-6">Belum ada.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Semester</CardTitle>
          <Button size="sm" onClick={() => { setSemEdit({ nama: "Ganjil", aktif: false, tahun_ajaran_id: ta[0]?.id ?? "" }); setSemOpen(true); }}><Plus className="mr-2 h-4 w-4" />Tambah</Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Tahun Ajaran</TableHead><TableHead>Semester</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
              <TableBody>
                {sem.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.tahun?.nama ?? "—"}</TableCell>
                    <TableCell className="font-medium">{r.nama}</TableCell>
                    <TableCell>{r.aktif ? <Badge>Aktif</Badge> : <Badge variant="secondary">Tidak aktif</Badge>}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="outline" size="icon" onClick={() => { setSemEdit({ ...r }); setSemOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" onClick={async () => { if (!confirm("Hapus?")) return; const { error } = await supabase.from("semester").delete().eq("id", r.id); if (error) toast.error(error.message); else load(); }}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
                {sem.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-6">Belum ada.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={taOpen} onOpenChange={setTaOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{taEdit?.id ? "Edit" : "Tambah"} Tahun Ajaran</DialogTitle></DialogHeader>
          {taEdit && (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); saveTa(taEdit); }}>
              <div className="space-y-1"><Label>Nama (mis. 2024/2025)</Label><Input required value={taEdit.nama} onChange={(e) => setTaEdit({ ...taEdit, nama: e.target.value })} /></div>
              <div className="flex items-center gap-2"><Switch checked={taEdit.aktif} onCheckedChange={(v) => setTaEdit({ ...taEdit, aktif: v })} /><Label>Tahun ajaran aktif</Label></div>
              <DialogFooter><Button type="submit">Simpan</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={semOpen} onOpenChange={setSemOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{semEdit?.id ? "Edit" : "Tambah"} Semester</DialogTitle></DialogHeader>
          {semEdit && (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); saveSem(semEdit); }}>
              <div className="space-y-1"><Label>Tahun Ajaran</Label>
                <Select value={semEdit.tahun_ajaran_id} onValueChange={(v) => setSemEdit({ ...semEdit, tahun_ajaran_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Pilih" /></SelectTrigger>
                  <SelectContent>{ta.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.nama}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Semester</Label>
                <Select value={semEdit.nama} onValueChange={(v) => setSemEdit({ ...semEdit, nama: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="Ganjil">Ganjil</SelectItem><SelectItem value="Genap">Genap</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2"><Switch checked={semEdit.aktif} onCheckedChange={(v) => setSemEdit({ ...semEdit, aktif: v })} /><Label>Semester aktif</Label></div>
              <DialogFooter><Button type="submit">Simpan</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
