import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const TABLES = [
  "tahun_ajaran", "semester", "mata_pelajaran", "kelas",
  "profiles", "user_roles", "siswa", "guru_mengajar", "nilai",
] as const;

async function assertAdmin(ctx: { supabase: any; userId: string }) {
  const { data, error } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden");
}

function sqlEscape(v: any): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return String(v);
  if (v instanceof Date) return `'${v.toISOString()}'`;
  if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
}

export const generateBackup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const lines: string[] = [];
    lines.push("-- BACKUP SISTEM BACK-UP RAPOR");
    lines.push(`-- DIBUAT: ${new Date().toISOString()}`);
    lines.push("-- Format: pasangan komentar -- DATA: <json> sebelum INSERT untuk restore");
    lines.push("");
    const payload: Record<string, any[]> = {};
    for (const t of TABLES) {
      const { data, error } = await supabaseAdmin.from(t).select("*");
      if (error) throw new Error(`Gagal baca ${t}: ${error.message}`);
      payload[t] = data ?? [];
      lines.push(`-- TABLE: ${t}`);
      lines.push(`-- DATA: ${JSON.stringify(data ?? [])}`);
      if (data && data.length) {
        const cols = Object.keys(data[0]);
        const values = data.map((r: any) => `(${cols.map((c) => sqlEscape(r[c])).join(", ")})`).join(",\n  ");
        lines.push(`INSERT INTO public.${t} (${cols.join(", ")}) VALUES\n  ${values};`);
      } else {
        lines.push(`-- (kosong)`);
      }
      lines.push("");
    }
    const sql = lines.join("\n");
    const nama_file = `backup-rapor-${new Date().toISOString().replace(/[:.]/g, "-")}.sql`;
    const ukuran_bytes = new TextEncoder().encode(sql).length;
    await supabaseAdmin.from("backup_log").insert({
      nama_file, ukuran_bytes, dibuat_oleh: context.userId, catatan: `${TABLES.length} tabel`,
    });
    await supabaseAdmin.from("activity_log").insert({ user_id: context.userId, aksi: "Backup data", target: nama_file, detail: { ukuran_bytes } });
    return { sql, nama_file, ukuran_bytes, summary: Object.fromEntries(TABLES.map((t) => [t, payload[t].length])) };
  });

const restoreSchema = z.object({ sql: z.string().min(10), wipe: z.boolean().default(true) });

export const restoreBackup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => restoreSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Parse "-- TABLE: x" then next "-- DATA: <json>"
    const lines = data.sql.split(/\r?\n/);
    const blocks: { table: string; rows: any[] }[] = [];
    for (let i = 0; i < lines.length; i++) {
      const tm = lines[i].match(/^--\s*TABLE:\s*(\w+)\s*$/);
      if (!tm) continue;
      const table = tm[1];
      if (!TABLES.includes(table as any)) throw new Error(`Tabel tidak diizinkan: ${table}`);
      // find DATA line within next 3 lines
      let dataLine = "";
      for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
        const m = lines[j].match(/^--\s*DATA:\s*(.*)$/);
        if (m) { dataLine = m[1]; break; }
      }
      if (!dataLine) throw new Error(`File backup tidak valid: data untuk tabel ${table} tidak ditemukan`);
      let rows: any[];
      try { rows = JSON.parse(dataLine); } catch { throw new Error(`Data tabel ${table} bukan JSON valid`); }
      blocks.push({ table, rows });
    }
    if (!blocks.length) throw new Error("File backup tidak mengandung data yang dikenali.");

    const summary: Record<string, number> = {};
    if (data.wipe) {
      // delete in reverse order to respect FK
      for (const t of [...TABLES].reverse()) {
        if (t === "profiles" || t === "user_roles") continue; // skip auth-linked
        await supabaseAdmin.from(t).delete().neq("id", "00000000-0000-0000-0000-000000000000");
      }
    }
    // Insert in TABLES order, skip profiles/user_roles to avoid auth.users FK violation
    for (const t of TABLES) {
      const blk = blocks.find((b) => b.table === t);
      if (!blk || blk.rows.length === 0) { summary[t] = 0; continue; }
      if (t === "profiles" || t === "user_roles") {
        // upsert per existing users only
        const { data: existing } = await supabaseAdmin.from("profiles").select("id");
        const ids = new Set((existing ?? []).map((r: any) => r.id));
        const safe = blk.rows.filter((r: any) => ids.has(r.id) || t === "profiles");
        if (safe.length) await supabaseAdmin.from(t).upsert(safe);
        summary[t] = safe.length;
        continue;
      }
      const { error } = await supabaseAdmin.from(t).upsert(blk.rows);
      if (error) throw new Error(`Gagal restore ${t}: ${error.message}`);
      summary[t] = blk.rows.length;
    }
    await supabaseAdmin.from("activity_log").insert({ user_id: context.userId, aksi: "Restore data", target: "backup file", detail: summary });
    return { ok: true, summary };
  });
