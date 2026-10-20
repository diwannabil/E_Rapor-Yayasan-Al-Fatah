import { type ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";
import type { AppRole } from "@/hooks/use-auth";

export function RoleGate({ allow, children }: { allow: AppRole[]; children: ReactNode }) {
  const { role, loading } = useAuth();
  if (loading) return <div className="text-sm text-muted-foreground">Memuat...</div>;
  if (!role || !allow.includes(role)) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <ShieldAlert className="h-10 w-10 text-destructive" />
          <div className="font-semibold">Akses Ditolak</div>
          <div className="text-sm text-muted-foreground">Anda tidak memiliki hak akses ke halaman ini.</div>
        </CardContent>
      </Card>
    );
  }
  return <>{children}</>;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
