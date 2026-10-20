import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function RaporPreview({ siswaId, semesterId }: { siswaId: string; semesterId: string }) {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    (async () => {
      const [s, sem, n] = await Promise.all([
        supabase.from("siswa").select("*, kelas:kelas_id(nama, tingkat, wali:wali_kelas_id(nama))").eq("id", siswaId).maybeSingle(),
        supabase.from("semester").select("*, tahun:tahun_ajaran_id(nama)").eq("id", semesterId).maybeSingle(),
        supabase.from("nilai").select("*, mapel:mapel_id(kode, nama, kkm)").eq("siswa_id", siswaId).eq("semester_id", semesterId),
      ]);
      setData({ siswa: s.data, sem: sem.data, nilai: n.data ?? [] });
    })();
  }, [siswaId, semesterId]);

  if (!data?.siswa) return <div className="text-sm text-muted-foreground">Memuat...</div>;
  const { siswa, sem, nilai } = data;
  const rata = nilai.length ? nilai.reduce((a: number, b: any) => a + Number(b.nilai_akhir ?? 0), 0) / nilai.length : 0;

  return (
    <div id="rapor-preview" className="bg-white text-black mx-auto" style={{ width: "210mm", minHeight: "297mm", padding: "20mm" }}>
      <div className="text-center border-b-2 border-black pb-4 mb-6">
        <div className="text-sm">YAYASAN PESANTREN AL-FATAH</div>
        <div className="text-xl font-bold">LAPORAN HASIL BELAJAR SISWA</div>
        <div className="text-sm">Desakolot, Tasikmalaya</div>
      </div>
      <table className="w-full text-sm mb-6">
        <tbody>
          <tr><td className="py-1 w-40">Nama Siswa</td><td className="py-1">: <b>{siswa.nama}</b></td><td className="py-1 w-40">Tahun Ajaran</td><td className="py-1">: {sem?.tahun?.nama}</td></tr>
          <tr><td className="py-1">NISN</td><td className="py-1">: {siswa.nisn}</td><td className="py-1">Semester</td><td className="py-1">: {sem?.nama}</td></tr>
          <tr><td className="py-1">Kelas</td><td className="py-1">: {siswa.kelas?.nama ?? "—"}</td><td className="py-1">Wali Kelas</td><td className="py-1">: {siswa.kelas?.wali?.nama ?? "—"}</td></tr>
        </tbody>
      </table>
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-200">
            <th className="border border-black px-2 py-1 text-left">No</th>
            <th className="border border-black px-2 py-1 text-left">Mata Pelajaran</th>
            <th className="border border-black px-2 py-1">KKM</th>
            <th className="border border-black px-2 py-1">Tugas</th>
            <th className="border border-black px-2 py-1">UTS</th>
            <th className="border border-black px-2 py-1">UAS</th>
            <th className="border border-black px-2 py-1">Nilai Akhir</th>
            <th className="border border-black px-2 py-1">Predikat</th>
          </tr>
        </thead>
        <tbody>
          {nilai.map((n: any, i: number) => (
            <tr key={n.id}>
              <td className="border border-black px-2 py-1">{i + 1}</td>
              <td className="border border-black px-2 py-1">{n.mapel?.nama}</td>
              <td className="border border-black px-2 py-1 text-center">{n.mapel?.kkm}</td>
              <td className="border border-black px-2 py-1 text-center">{Number(n.nilai_tugas).toFixed(0)}</td>
              <td className="border border-black px-2 py-1 text-center">{Number(n.nilai_uts).toFixed(0)}</td>
              <td className="border border-black px-2 py-1 text-center">{Number(n.nilai_uas).toFixed(0)}</td>
              <td className="border border-black px-2 py-1 text-center font-bold">{Number(n.nilai_akhir).toFixed(1)}</td>
              <td className="border border-black px-2 py-1 text-center">{n.predikat ?? predikat(Number(n.nilai_akhir))}</td>
            </tr>
          ))}
          {nilai.length === 0 && <tr><td colSpan={8} className="border border-black px-2 py-4 text-center">Belum ada nilai.</td></tr>}
        </tbody>
        {nilai.length > 0 && (
          <tfoot>
            <tr className="font-bold"><td colSpan={6} className="border border-black px-2 py-1 text-right">Rata-rata</td><td className="border border-black px-2 py-1 text-center">{rata.toFixed(1)}</td><td className="border border-black px-2 py-1 text-center">{predikat(rata)}</td></tr>
          </tfoot>
        )}
      </table>

      <div className="grid grid-cols-2 mt-16 text-sm">
        <div className="text-center">
          <div>Mengetahui,</div><div>Orang Tua / Wali</div>
          <div className="h-20" />
          <div>(........................)</div>
        </div>
        <div className="text-center">
          <div>Tasikmalaya, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</div>
          <div>Wali Kelas</div>
          <div className="h-20" />
          <div>({siswa.kelas?.wali?.nama ?? "........................"})</div>
        </div>
      </div>
    </div>
  );
}

function predikat(n: number): string {
  if (n >= 90) return "A";
  if (n >= 80) return "B";
  if (n >= 70) return "C";
  if (n >= 60) return "D";
  return "E";
}

export async function downloadRaporPdf(elId: string, filename: string) {
  const el = document.getElementById(elId);
  if (!el) return;
  const html2canvas = (await import("html2canvas")).default;
  const { default: jsPDF } = await import("jspdf");
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: "#ffffff" });
  const img = canvas.toDataURL("image/png");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const w = pdf.internal.pageSize.getWidth();
  const h = (canvas.height * w) / canvas.width;
  pdf.addImage(img, "PNG", 0, 0, w, h);
  pdf.save(filename);
}
