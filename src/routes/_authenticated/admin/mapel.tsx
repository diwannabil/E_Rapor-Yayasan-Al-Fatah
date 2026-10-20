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
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/mapel")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

function Page() {
  const [data, setData] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  async function load() { const { data } = await supabase.from("mata_pelajaran").select("*").order("nama"); setData(data ?? []); }
  useEffect(() => { load(); }, []);
  async function save(row: any) {
    const payload = { kode: row.kode, nama: row.nama, kkm: Number(row.kkm) };
    const { error } = row.id ? await supabase.from("mata_pelajaran").update(payload).eq("id", row.id) : await supabase.from("mata_pelajaran").insert(payload);
    if (error) toast.error(error.message); else { toast.success("Tersimpan"); setOpen(false); load(); }
  }
  return (
    <div>
      <PageHeader title="Mata Pelajaran" action={<Button onClick={() => { setEdit({ kode: "", nama: "", kkm: 70 }); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />Tambah</Button>} />
      <Card><CardContent className="p-4">
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Kode</TableHead><TableHead>Nama</TableHead><TableHead>KKM</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono">{r.kode}</TableCell>
                  <TableCell className="font-medium">{r.nama}</TableCell>
                  <TableCell>{r.kkm}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="icon" onClick={() => { setEdit({ ...r }); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" onClick={async () => { if (!confirm("Hapus?")) return; const { error } = await supabase.from("mata_pelajaran").delete().eq("id", r.id); if (error) toast.error(error.message); else { toast.success("Dihapus"); load(); } }}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">Tidak ada data.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </CardContent></Card>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? "Edit" : "Tambah"} Mata Pelajaran</DialogTitle></DialogHeader>
          {edit && (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(edit); }}>
              <div className="space-y-1"><Label>Kode</Label><Input required value={edit.kode} onChange={(e) => setEdit({ ...edit, kode: e.target.value })} /></div>
              <div className="space-y-1"><Label>Nama</Label><Input required value={edit.nama} onChange={(e) => setEdit({ ...edit, nama: e.target.value })} /></div>
              <div className="space-y-1"><Label>KKM</Label><Input type="number" min={0} max={100} required value={edit.kkm} onChange={(e) => setEdit({ ...edit, kkm: e.target.value })} /></div>
              <DialogFooter><Button type="submit">Simpan</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
