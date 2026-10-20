
-- Enum peran
CREATE TYPE public.app_role AS ENUM ('admin', 'guru', 'wali_murid');
CREATE TYPE public.jenis_kelamin AS ENUM ('L', 'P');
CREATE TYPE public.semester_nama AS ENUM ('Ganjil', 'Genap');

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  email TEXT NOT NULL,
  no_hp TEXT,
  foto_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- has_role function (security definer)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS app_role LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1
$$;

-- Trigger create profile + default wali_murid role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nama, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'wali_murid'));
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Profiles policies
CREATE POLICY "profiles select self or admin" ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'guru'));
CREATE POLICY "profiles update self or admin" ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "profiles insert admin" ON public.profiles FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin') OR id = auth.uid());
CREATE POLICY "profiles delete admin" ON public.profiles FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- user_roles policies
CREATE POLICY "user_roles select self or admin" ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "user_roles admin manage" ON public.user_roles FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ TAHUN AJARAN ============
CREATE TABLE public.tahun_ajaran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL UNIQUE,
  aktif BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tahun_ajaran TO authenticated;
GRANT ALL ON public.tahun_ajaran TO service_role;
ALTER TABLE public.tahun_ajaran ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tahun_ajaran read all auth" ON public.tahun_ajaran FOR SELECT TO authenticated USING (true);
CREATE POLICY "tahun_ajaran admin write" ON public.tahun_ajaran FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ SEMESTER ============
CREATE TABLE public.semester (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_ajaran_id UUID NOT NULL REFERENCES public.tahun_ajaran(id) ON DELETE CASCADE,
  nama semester_nama NOT NULL,
  aktif BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tahun_ajaran_id, nama)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.semester TO authenticated;
GRANT ALL ON public.semester TO service_role;
ALTER TABLE public.semester ENABLE ROW LEVEL SECURITY;
CREATE POLICY "semester read all auth" ON public.semester FOR SELECT TO authenticated USING (true);
CREATE POLICY "semester admin write" ON public.semester FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ KELAS ============
CREATE TABLE public.kelas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  tingkat TEXT NOT NULL,
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id) ON DELETE SET NULL,
  wali_kelas_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kelas TO authenticated;
GRANT ALL ON public.kelas TO service_role;
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "kelas read all auth" ON public.kelas FOR SELECT TO authenticated USING (true);
CREATE POLICY "kelas admin write" ON public.kelas FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ MATA PELAJARAN ============
CREATE TABLE public.mata_pelajaran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  kkm INTEGER NOT NULL DEFAULT 70,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mata_pelajaran TO authenticated;
GRANT ALL ON public.mata_pelajaran TO service_role;
ALTER TABLE public.mata_pelajaran ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mapel read all auth" ON public.mata_pelajaran FOR SELECT TO authenticated USING (true);
CREATE POLICY "mapel admin write" ON public.mata_pelajaran FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ SISWA ============
CREATE TABLE public.siswa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nisn TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  jk jenis_kelamin NOT NULL,
  tempat_lahir TEXT,
  tanggal_lahir DATE,
  alamat TEXT,
  kelas_id UUID REFERENCES public.kelas(id) ON DELETE SET NULL,
  wali_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  foto_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.siswa TO authenticated;
GRANT ALL ON public.siswa TO service_role;
ALTER TABLE public.siswa ENABLE ROW LEVEL SECURITY;
CREATE POLICY "siswa read" ON public.siswa FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'guru')
  OR wali_user_id = auth.uid()
);
CREATE POLICY "siswa admin write" ON public.siswa FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ GURU MENGAJAR ============
CREATE TABLE public.guru_mengajar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guru_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mapel_id UUID NOT NULL REFERENCES public.mata_pelajaran(id) ON DELETE CASCADE,
  kelas_id UUID NOT NULL REFERENCES public.kelas(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (guru_id, mapel_id, kelas_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guru_mengajar TO authenticated;
GRANT ALL ON public.guru_mengajar TO service_role;
ALTER TABLE public.guru_mengajar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "guru_mengajar read" ON public.guru_mengajar FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR guru_id = auth.uid());
CREATE POLICY "guru_mengajar admin write" ON public.guru_mengajar FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ NILAI ============
CREATE TABLE public.nilai (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  siswa_id UUID NOT NULL REFERENCES public.siswa(id) ON DELETE CASCADE,
  mapel_id UUID NOT NULL REFERENCES public.mata_pelajaran(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semester(id) ON DELETE CASCADE,
  nilai_tugas NUMERIC(5,2) DEFAULT 0,
  nilai_uts NUMERIC(5,2) DEFAULT 0,
  nilai_uas NUMERIC(5,2) DEFAULT 0,
  nilai_akhir NUMERIC(5,2) DEFAULT 0,
  predikat TEXT,
  catatan TEXT,
  guru_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (siswa_id, mapel_id, semester_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nilai TO authenticated;
GRANT ALL ON public.nilai TO service_role;
ALTER TABLE public.nilai ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER nilai_set_updated_at BEFORE UPDATE ON public.nilai
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "nilai read" ON public.nilai FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'guru')
  OR EXISTS (SELECT 1 FROM public.siswa s WHERE s.id = nilai.siswa_id AND s.wali_user_id = auth.uid())
);
CREATE POLICY "nilai guru write" ON public.nilai FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR (public.has_role(auth.uid(), 'guru') AND EXISTS (
    SELECT 1 FROM public.guru_mengajar gm
    JOIN public.siswa s ON s.id = nilai.siswa_id
    WHERE gm.guru_id = auth.uid() AND gm.mapel_id = nilai.mapel_id AND gm.kelas_id = s.kelas_id
  ))
);
CREATE POLICY "nilai guru update" ON public.nilai FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR (public.has_role(auth.uid(), 'guru') AND EXISTS (
    SELECT 1 FROM public.guru_mengajar gm
    JOIN public.siswa s ON s.id = nilai.siswa_id
    WHERE gm.guru_id = auth.uid() AND gm.mapel_id = nilai.mapel_id AND gm.kelas_id = s.kelas_id
  ))
);
CREATE POLICY "nilai admin delete" ON public.nilai FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- ============ BACKUP LOG ============
CREATE TABLE public.backup_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_file TEXT NOT NULL,
  ukuran_bytes BIGINT,
  catatan TEXT,
  dibuat_oleh UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  dibuat_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backup_log TO authenticated;
GRANT ALL ON public.backup_log TO service_role;
ALTER TABLE public.backup_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "backup_log admin" ON public.backup_log FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ ACTIVITY LOG ============
CREATE TABLE public.activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  aksi TEXT NOT NULL,
  target TEXT,
  detail JSONB,
  waktu TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.activity_log TO authenticated;
GRANT ALL ON public.activity_log TO service_role;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "activity_log admin read" ON public.activity_log FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR user_id = auth.uid());
CREATE POLICY "activity_log insert auth" ON public.activity_log FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
