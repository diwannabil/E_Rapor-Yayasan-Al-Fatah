export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          aksi: string
          detail: Json | null
          id: string
          target: string | null
          user_id: string | null
          waktu: string
        }
        Insert: {
          aksi: string
          detail?: Json | null
          id?: string
          target?: string | null
          user_id?: string | null
          waktu?: string
        }
        Update: {
          aksi?: string
          detail?: Json | null
          id?: string
          target?: string | null
          user_id?: string | null
          waktu?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_log: {
        Row: {
          catatan: string | null
          dibuat_at: string
          dibuat_oleh: string | null
          id: string
          nama_file: string
          ukuran_bytes: number | null
        }
        Insert: {
          catatan?: string | null
          dibuat_at?: string
          dibuat_oleh?: string | null
          id?: string
          nama_file: string
          ukuran_bytes?: number | null
        }
        Update: {
          catatan?: string | null
          dibuat_at?: string
          dibuat_oleh?: string | null
          id?: string
          nama_file?: string
          ukuran_bytes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "backup_log_dibuat_oleh_fkey"
            columns: ["dibuat_oleh"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      guru_mengajar: {
        Row: {
          created_at: string
          guru_id: string
          id: string
          kelas_id: string
          mapel_id: string
        }
        Insert: {
          created_at?: string
          guru_id: string
          id?: string
          kelas_id: string
          mapel_id: string
        }
        Update: {
          created_at?: string
          guru_id?: string
          id?: string
          kelas_id?: string
          mapel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guru_mengajar_guru_id_fkey"
            columns: ["guru_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guru_mengajar_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guru_mengajar_mapel_id_fkey"
            columns: ["mapel_id"]
            isOneToOne: false
            referencedRelation: "mata_pelajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      kelas: {
        Row: {
          created_at: string
          id: string
          nama: string
          tahun_ajaran_id: string | null
          tingkat: string
          wali_kelas_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          nama: string
          tahun_ajaran_id?: string | null
          tingkat: string
          wali_kelas_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          nama?: string
          tahun_ajaran_id?: string | null
          tingkat?: string
          wali_kelas_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kelas_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kelas_wali_kelas_id_fkey"
            columns: ["wali_kelas_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mata_pelajaran: {
        Row: {
          created_at: string
          id: string
          kkm: number
          kode: string
          nama: string
        }
        Insert: {
          created_at?: string
          id?: string
          kkm?: number
          kode: string
          nama: string
        }
        Update: {
          created_at?: string
          id?: string
          kkm?: number
          kode?: string
          nama?: string
        }
        Relationships: []
      }
      nilai: {
        Row: {
          catatan: string | null
          created_at: string
          guru_id: string | null
          id: string
          mapel_id: string
          nilai_akhir: number | null
          nilai_tugas: number | null
          nilai_uas: number | null
          nilai_uts: number | null
          predikat: string | null
          semester_id: string
          siswa_id: string
          updated_at: string
        }
        Insert: {
          catatan?: string | null
          created_at?: string
          guru_id?: string | null
          id?: string
          mapel_id: string
          nilai_akhir?: number | null
          nilai_tugas?: number | null
          nilai_uas?: number | null
          nilai_uts?: number | null
          predikat?: string | null
          semester_id: string
          siswa_id: string
          updated_at?: string
        }
        Update: {
          catatan?: string | null
          created_at?: string
          guru_id?: string | null
          id?: string
          mapel_id?: string
          nilai_akhir?: number | null
          nilai_tugas?: number | null
          nilai_uas?: number | null
          nilai_uts?: number | null
          predikat?: string | null
          semester_id?: string
          siswa_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nilai_guru_id_fkey"
            columns: ["guru_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nilai_mapel_id_fkey"
            columns: ["mapel_id"]
            isOneToOne: false
            referencedRelation: "mata_pelajaran"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nilai_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semester"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nilai_siswa_id_fkey"
            columns: ["siswa_id"]
            isOneToOne: false
            referencedRelation: "siswa"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          foto_url: string | null
          id: string
          nama: string
          no_hp: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          foto_url?: string | null
          id: string
          nama: string
          no_hp?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          foto_url?: string | null
          id?: string
          nama?: string
          no_hp?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      semester: {
        Row: {
          aktif: boolean
          created_at: string
          id: string
          nama: Database["public"]["Enums"]["semester_nama"]
          tahun_ajaran_id: string
        }
        Insert: {
          aktif?: boolean
          created_at?: string
          id?: string
          nama: Database["public"]["Enums"]["semester_nama"]
          tahun_ajaran_id: string
        }
        Update: {
          aktif?: boolean
          created_at?: string
          id?: string
          nama?: Database["public"]["Enums"]["semester_nama"]
          tahun_ajaran_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "semester_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      siswa: {
        Row: {
          alamat: string | null
          created_at: string
          foto_url: string | null
          id: string
          jk: Database["public"]["Enums"]["jenis_kelamin"]
          kelas_id: string | null
          nama: string
          nisn: string
          tanggal_lahir: string | null
          tempat_lahir: string | null
          wali_user_id: string | null
        }
        Insert: {
          alamat?: string | null
          created_at?: string
          foto_url?: string | null
          id?: string
          jk: Database["public"]["Enums"]["jenis_kelamin"]
          kelas_id?: string | null
          nama: string
          nisn: string
          tanggal_lahir?: string | null
          tempat_lahir?: string | null
          wali_user_id?: string | null
        }
        Update: {
          alamat?: string | null
          created_at?: string
          foto_url?: string | null
          id?: string
          jk?: Database["public"]["Enums"]["jenis_kelamin"]
          kelas_id?: string | null
          nama?: string
          nisn?: string
          tanggal_lahir?: string | null
          tempat_lahir?: string | null
          wali_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "siswa_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "siswa_wali_user_id_fkey"
            columns: ["wali_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tahun_ajaran: {
        Row: {
          aktif: boolean
          created_at: string
          id: string
          nama: string
        }
        Insert: {
          aktif?: boolean
          created_at?: string
          id?: string
          nama: string
        }
        Update: {
          aktif?: boolean
          created_at?: string
          id?: string
          nama?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_admin_if_none: { Args: never; Returns: boolean }
      current_user_role: {
        Args: never
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "guru" | "wali_murid"
      jenis_kelamin: "L" | "P"
      semester_nama: "Ganjil" | "Genap"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "guru", "wali_murid"],
      jenis_kelamin: ["L", "P"],
      semester_nama: ["Ganjil", "Genap"],
    },
  },
} as const
