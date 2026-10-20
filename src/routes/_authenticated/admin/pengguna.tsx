import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { adminCreateUser, adminDeleteUser, adminSetRole, adminResetPassword } from "@/lib/admin-users.functions";
import { RoleGate, PageHeader } from "@/components/role-gate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, KeyRound, Search } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/pengguna")({
  component: () => <RoleGate allow={["admin"]}><Page /></RoleGate>,
});

function Page() {
  const [users, setUsers] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState<string | null>(null);
  const create = useServerFn(adminCreateUser);
  const del = useServerFn(adminDeleteUser);
  const setRole = useServerFn(adminSetRole);
  const resetPw = useServerFn(adminResetPassword);

  async function load() {
    const { data } = await supabase.from("profiles").select("id, nama, email, no_hp, created_at, user_roles(role)").order("created_at", { ascending: false });
    setUsers(data ?? []);
  }
  useEffect(() => { load(); }, []);

  const filtered = users.filter((u) => (u.nama + " " + u.email).toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader title="Data Pengguna" description="Kelola akun admin, guru, dan wali murid."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />Tambah Pengguna</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Tambah Pengguna Baru</DialogTitle></DialogHeader>
              <CreateForm onDone={() => { setOpen(false); load(); }} create={create as any} />
            </DialogContent>
          </Dialog>
        } />

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Cari nama / email..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>No HP</TableHead>
                  <TableHead>Peran</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((u) => {
                  const role = u.user_roles?.[0]?.role ?? "—";
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.nama}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>{u.no_hp ?? "—"}</TableCell>
                      <TableCell>
                        <Select value={role} onValueChange={async (v) => {
                          try { await setRole({ data: { user_id: u.id, role: v as any } }); toast.success("Peran diperbarui"); load(); }
                          catch (e: any) { toast.error(e.message); }
                        }}>
                          <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="guru">Guru</SelectItem>
                            <SelectItem value="wali_murid">Wali Murid</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="outline" size="icon" onClick={() => setPwOpen(u.id)} title="Reset Password"><KeyRound className="h-4 w-4" /></Button>
                        <Button variant="outline" size="icon" onClick={async () => {
                          if (!confirm("Hapus pengguna ini?")) return;
                          try { await del({ data: { user_id: u.id } }); toast.success("Pengguna dihapus"); load(); }
                          catch (e: any) { toast.error(e.message); }
                        }} title="Hapus"><Trash2 className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">Tidak ada data.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!pwOpen} onOpenChange={(o) => !o && setPwOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reset Password</DialogTitle></DialogHeader>
          <ResetForm onDone={() => setPwOpen(null)} userId={pwOpen!} reset={resetPw as any} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CreateForm({ onDone, create }: any) {
  const [f, setF] = useState({ nama: "", email: "", password: "", role: "guru" as any, no_hp: "" });
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true);
      try { await create({ data: f }); toast.success("Pengguna dibuat"); onDone(); }
      catch (err: any) { toast.error(err.message); }
      finally { setBusy(false); }
    }}>
      <div className="space-y-1"><Label>Nama</Label><Input required value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></div>
      <div className="space-y-1"><Label>Email</Label><Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
      <div className="space-y-1"><Label>Password</Label><Input type="password" minLength={6} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
      <div className="space-y-1"><Label>No HP (opsional)</Label><Input value={f.no_hp} onChange={(e) => setF({ ...f, no_hp: e.target.value })} /></div>
      <div className="space-y-1"><Label>Peran</Label>
        <Select value={f.role} onValueChange={(v) => setF({ ...f, role: v as any })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="guru">Guru</SelectItem>
            <SelectItem value="wali_murid">Wali Murid</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <DialogFooter><Button type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</Button></DialogFooter>
    </form>
  );
}

function ResetForm({ onDone, userId, reset }: any) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true);
      try { await reset({ data: { user_id: userId, password: pw } }); toast.success("Password direset"); onDone(); }
      catch (err: any) { toast.error(err.message); }
      finally { setBusy(false); }
    }}>
      <div className="space-y-1"><Label>Password Baru</Label><Input type="password" minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
      <DialogFooter><Button type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Reset"}</Button></DialogFooter>
    </form>
  );
}
