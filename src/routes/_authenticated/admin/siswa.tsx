import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/siswa")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

interface Row { id?: string; nisn: string; nama: string; jk: "L" | "P"; tempat_lahir: string; tanggal_lahir: string; alamat: string; kelas_id: string | null; wali_user_id: string | null }

function emptyRow(): Row { return { nisn: "", nama: "", jk: "L", tempat_lahir: "", tanggal_lahir: "", alamat: "", kelas_id: null, wali_user_id: null }; }

function Page() {
  const [data, setData] = useState<any[]>([]);
  const [kelas, setKelas] = useState<any[]>([]);
  const [wali, setWali] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Row | null>(null);
  const [q, setQ] = useState("");

  async function load() {
    const [s, k, w] = await Promise.all([
      supabase.from("siswa").select("*, kelas:kelas_id(nama), wali:wali_user_id(nama)").order("nama"),
      supabase.from("kelas").select("id, nama").order("nama"),
      supabase.from("profiles").select("id, nama, user_roles!inner(role)").eq("user_roles.role", "wali_murid"),
    ]);
    setData(s.data ?? []); setKelas(k.data ?? []); setWali(w.data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function save(row: Row) {
    const payload = { ...row, tanggal_lahir: row.tanggal_lahir || null, kelas_id: row.kelas_id || null, wali_user_id: row.wali_user_id || null };
    const { error } = row.id ? await supabase.from("siswa").update(payload).eq("id", row.id) : await supabase.from("siswa").insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success("Tersimpan"); setOpen(false); setEdit(null); load();
  }
  async function remove(id: string) {
    if (!confirm("Hapus siswa ini?")) return;
    const { error } = await supabase.from("siswa").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Dihapus"); load(); }
  }

  const filtered = data.filter((d) => (d.nama + d.nisn).toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader title="Data Siswa" description="Kelola seluruh data siswa."
        action={<Button onClick={() => { setEdit(emptyRow()); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />Tambah Siswa</Button>} />
      <Card><CardContent className="p-4 space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Cari nama / NISN..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>NISN</TableHead><TableHead>Nama</TableHead><TableHead>JK</TableHead>
              <TableHead>Kelas</TableHead><TableHead>Wali</TableHead><TableHead className="text-right">Aksi</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{s.nisn}</TableCell>
                  <TableCell className="font-medium">{s.nama}</TableCell>
                  <TableCell>{s.jk}</TableCell>
                  <TableCell>{s.kelas?.nama ?? "—"}</TableCell>
                  <TableCell>{s.wali?.nama ?? "—"}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="icon" onClick={() => { setEdit({ ...s, tanggal_lahir: s.tanggal_lahir ?? "" }); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" onClick={() => remove(s.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">Tidak ada data.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </CardContent></Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{edit?.id ? "Edit" : "Tambah"} Siswa</DialogTitle></DialogHeader>
          {edit && <SiswaForm row={edit} setRow={setEdit} kelas={kelas} wali={wali} onSubmit={save} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SiswaForm({ row, setRow, kelas, wali, onSubmit }: any) {
  return (
    <form className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); onSubmit(row); }}>
      <div className="space-y-1"><Label>NISN</Label><Input required value={row.nisn} onChange={(e) => setRow({ ...row, nisn: e.target.value })} /></div>
      <div className="space-y-1"><Label>Nama</Label><Input required value={row.nama} onChange={(e) => setRow({ ...row, nama: e.target.value })} /></div>
      <div className="space-y-1"><Label>JK</Label>
        <Select value={row.jk} onValueChange={(v) => setRow({ ...row, jk: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="L">Laki-laki</SelectItem><SelectItem value="P">Perempuan</SelectItem></SelectContent>
        </Select>
      </div>
      <div className="space-y-1"><Label>Tanggal Lahir</Label><Input type="date" value={row.tanggal_lahir ?? ""} onChange={(e) => setRow({ ...row, tanggal_lahir: e.target.value })} /></div>
      <div className="space-y-1 col-span-2"><Label>Tempat Lahir</Label><Input value={row.tempat_lahir ?? ""} onChange={(e) => setRow({ ...row, tempat_lahir: e.target.value })} /></div>
      <div className="space-y-1 col-span-2"><Label>Alamat</Label><Input value={row.alamat ?? ""} onChange={(e) => setRow({ ...row, alamat: e.target.value })} /></div>
      <div className="space-y-1"><Label>Kelas</Label>
        <Select value={row.kelas_id ?? "none"} onValueChange={(v) => setRow({ ...row, kelas_id: v === "none" ? null : v })}>
          <SelectTrigger><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">— Belum ada —</SelectItem>
            {kelas.map((k: any) => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1"><Label>Wali (akun terdaftar)</Label>
        <Select value={row.wali_user_id ?? "none"} onValueChange={(v) => setRow({ ...row, wali_user_id: v === "none" ? null : v })}>
          <SelectTrigger><SelectValue placeholder="Pilih wali" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">— Belum ada —</SelectItem>
            {wali.map((w: any) => <SelectItem key={w.id} value={w.id}>{w.nama}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <DialogFooter className="col-span-2"><Button type="submit">Simpan</Button></DialogFooter>
    </form>
  );
}
