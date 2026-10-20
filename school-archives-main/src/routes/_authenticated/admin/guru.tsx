import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/guru")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

function Page() {
  const [guru, setGuru] = useState<any[]>([]);
  const [mengajar, setMengajar] = useState<any[]>([]);
  const [mapel, setMapel] = useState<any[]>([]);
  const [kelas, setKelas] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ guru_id: "", mapel_id: "", kelas_id: "" });

  async function load() {
    const [g, m, mp, k] = await Promise.all([
      supabase.from("profiles").select("id, nama, email, user_roles!inner(role)").eq("user_roles.role", "guru").order("nama"),
      supabase.from("guru_mengajar").select("*, guru:guru_id(nama), mapel:mapel_id(nama, kode), kelas:kelas_id(nama)"),
      supabase.from("mata_pelajaran").select("id, nama, kode").order("nama"),
      supabase.from("kelas").select("id, nama").order("nama"),
    ]);
    setGuru(g.data ?? []); setMengajar(m.data ?? []); setMapel(mp.data ?? []); setKelas(k.data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function tambah() {
    const { error } = await supabase.from("guru_mengajar").insert(form);
    if (error) toast.error(error.message); else { toast.success("Ditambahkan"); setOpen(false); load(); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Data Guru" description="Daftar guru dan kelas/mata pelajaran yang diajar." />

      <Card>
        <CardHeader><CardTitle className="text-base">Daftar Guru</CardTitle></CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead>Email</TableHead><TableHead>Total Mengajar</TableHead></TableRow></TableHeader>
              <TableBody>
                {guru.map((g) => {
                  const cnt = mengajar.filter((m) => m.guru_id === g.id).length;
                  return <TableRow key={g.id}><TableCell className="font-medium">{g.nama}</TableCell><TableCell>{g.email}</TableCell><TableCell><Badge variant="secondary">{cnt}</Badge></TableCell></TableRow>;
                })}
                {guru.length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-sm text-muted-foreground py-6">Belum ada guru. Buat akun di menu Data Pengguna.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Penugasan Mengajar</CardTitle>
          <Button size="sm" onClick={() => { setForm({ guru_id: guru[0]?.id ?? "", mapel_id: mapel[0]?.id ?? "", kelas_id: kelas[0]?.id ?? "" }); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />Tambah</Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Guru</TableHead><TableHead>Mata Pelajaran</TableHead><TableHead>Kelas</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
              <TableBody>
                {mengajar.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.guru?.nama}</TableCell>
                    <TableCell>{m.mapel?.kode} — {m.mapel?.nama}</TableCell>
                    <TableCell>{m.kelas?.nama}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="icon" onClick={async () => { if (!confirm("Hapus?")) return; const { error } = await supabase.from("guru_mengajar").delete().eq("id", m.id); if (error) toast.error(error.message); else load(); }}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
                {mengajar.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-6">Belum ada penugasan.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Tambah Penugasan</DialogTitle></DialogHeader>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); tambah(); }}>
            <div className="space-y-1"><Label>Guru</Label>
              <Select value={form.guru_id} onValueChange={(v) => setForm({ ...form, guru_id: v })}>
                <SelectTrigger><SelectValue placeholder="Pilih guru" /></SelectTrigger>
                <SelectContent>{guru.map((g: any) => <SelectItem key={g.id} value={g.id}>{g.nama}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Mata Pelajaran</Label>
              <Select value={form.mapel_id} onValueChange={(v) => setForm({ ...form, mapel_id: v })}>
                <SelectTrigger><SelectValue placeholder="Pilih mapel" /></SelectTrigger>
                <SelectContent>{mapel.map((m: any) => <SelectItem key={m.id} value={m.id}>{m.nama}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Kelas</Label>
              <Select value={form.kelas_id} onValueChange={(v) => setForm({ ...form, kelas_id: v })}>
                <SelectTrigger><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
                <SelectContent>{kelas.map((k: any) => <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <DialogFooter><Button type="submit">Simpan</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
