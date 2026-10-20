import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/role-gate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/pengaturan")({
  component: Page,
});

function Page() {
  const { user, refresh } = useAuth();
  const [nama, setNama] = useState("");
  const [hp, setHp] = useState("");
  const [pw, setPw] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => { setNama(data?.nama ?? ""); setHp(data?.no_hp ?? ""); });
  }, [user]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("profiles").update({ nama, no_hp: hp }).eq("id", user!.id);
    if (error) toast.error(error.message); else { toast.success("Profil diperbarui"); refresh(); }
  }
  async function savePw(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) toast.error(error.message); else { toast.success("Password diubah"); setPw(""); }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Pengaturan" description="Profil & keamanan akun." />
      <Card>
        <CardHeader><CardTitle className="text-base">Profil</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={saveProfile}>
            <div className="space-y-1"><Label>Email</Label><Input value={user?.email ?? ""} disabled /></div>
            <div className="space-y-1"><Label>Nama</Label><Input value={nama} onChange={(e) => setNama(e.target.value)} /></div>
            <div className="space-y-1"><Label>No HP</Label><Input value={hp} onChange={(e) => setHp(e.target.value)} /></div>
            <Button type="submit">Simpan</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">Ubah Password</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={savePw}>
            <div className="space-y-1"><Label>Password Baru</Label><Input type="password" minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
            <Button type="submit">Ubah Password</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
