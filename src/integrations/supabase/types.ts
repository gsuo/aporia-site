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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      articles: {
        Row: {
          body_html: string
          body_json: Json
          category: string | null
          cover_alt: string
          cover_path: string | null
          cover_url: string | null
          created_at: string
          excerpt: string
          featured: boolean
          id: string
          is_placeholder: boolean
          lang: string
          published_at: string | null
          reading_minutes: number
          search: unknown
          series: string | null
          series_order: number | null
          slug: string
          standfirst: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          body_html?: string
          body_json?: Json
          category?: string | null
          cover_alt?: string
          cover_path?: string | null
          cover_url?: string | null
          created_at?: string
          excerpt?: string
          featured?: boolean
          id?: string
          is_placeholder?: boolean
          lang?: string
          published_at?: string | null
          reading_minutes?: number
          search?: unknown
          series?: string | null
          series_order?: number | null
          slug: string
          standfirst?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          body_json?: Json
          category?: string | null
          cover_alt?: string
          cover_path?: string | null
          cover_url?: string | null
          created_at?: string
          excerpt?: string
          featured?: boolean
          id?: string
          is_placeholder?: boolean
          lang?: string
          published_at?: string | null
          reading_minutes?: number
          search?: unknown
          series?: string | null
          series_order?: number | null
          slug?: string
          standfirst?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "articles_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "articles_series_fkey"
            columns: ["series"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["slug"]
          },
        ]
      }
      books: {
        Row: {
          allow_download: boolean
          author: string
          cover_path: string | null
          cover_url: string | null
          created_at: string
          file_size: number | null
          id: string
          is_placeholder: boolean
          kind: string
          lang: string
          pages: number | null
          pdf_path: string | null
          pdf_url: string | null
          published_at: string | null
          slug: string
          sort_order: number
          status: string
          title: string
          tone: string
          updated_at: string
        }
        Insert: {
          allow_download?: boolean
          author?: string
          cover_path?: string | null
          cover_url?: string | null
          created_at?: string
          file_size?: number | null
          id?: string
          is_placeholder?: boolean
          kind?: string
          lang?: string
          pages?: number | null
          pdf_path?: string | null
          pdf_url?: string | null
          published_at?: string | null
          slug: string
          sort_order?: number
          status?: string
          title?: string
          tone?: string
          updated_at?: string
        }
        Update: {
          allow_download?: boolean
          author?: string
          cover_path?: string | null
          cover_url?: string | null
          created_at?: string
          file_size?: number | null
          id?: string
          is_placeholder?: boolean
          kind?: string
          lang?: string
          pages?: number | null
          pdf_path?: string | null
          pdf_url?: string | null
          published_at?: string | null
          slug?: string
          sort_order?: number
          status?: string
          title?: string
          tone?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description_ar: string
          description_en: string
          id: string
          is_placeholder: boolean
          name_ar: string
          name_en: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          is_placeholder?: boolean
          name_ar?: string
          name_en?: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          is_placeholder?: boolean
          name_ar?: string
          name_en?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      practices: {
        Row: {
          body_html: string
          body_json: Json
          created_at: string
          description_json: Json
          duration_minutes: number | null
          id: string
          is_placeholder: boolean
          lang: string
          media: Json
          published_at: string | null
          slug: string
          sort_order: number
          status: string
          steps: Json
          summary: string
          title: string
          updated_at: string
        }
        Insert: {
          body_html?: string
          body_json?: Json
          created_at?: string
          description_json?: Json
          duration_minutes?: number | null
          id?: string
          is_placeholder?: boolean
          lang?: string
          media?: Json
          published_at?: string | null
          slug: string
          sort_order?: number
          status?: string
          steps?: Json
          summary?: string
          title?: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          body_json?: Json
          created_at?: string
          description_json?: Json
          duration_minutes?: number | null
          id?: string
          is_placeholder?: boolean
          lang?: string
          media?: Json
          published_at?: string | null
          slug?: string
          sort_order?: number
          status?: string
          steps?: Json
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      series: {
        Row: {
          created_at: string
          description_ar: string
          description_en: string
          id: string
          is_placeholder: boolean
          slug: string
          sort_order: number
          status: string
          title_ar: string
          title_en: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          is_placeholder?: boolean
          slug: string
          sort_order?: number
          status?: string
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          is_placeholder?: boolean
          slug?: string
          sort_order?: number
          status?: string
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: number
          settings: Json
          updated_at: string
        }
        Insert: {
          id?: number
          settings?: Json
          updated_at?: string
        }
        Update: {
          id?: number
          settings?: Json
          updated_at?: string
        }
        Relationships: []
      }
      thoughts: {
        Row: {
          body_html: string
          body_json: Json
          category: string | null
          cover_path: string | null
          created_at: string
          excerpt: string
          id: string
          is_placeholder: boolean
          lang: string
          media: Json
          published_at: string | null
          search: unknown
          slug: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          body_html?: string
          body_json?: Json
          category?: string | null
          cover_path?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          is_placeholder?: boolean
          lang?: string
          media?: Json
          published_at?: string | null
          search?: unknown
          slug: string
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          body_json?: Json
          category?: string | null
          cover_path?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          is_placeholder?: boolean
          lang?: string
          media?: Json
          published_at?: string | null
          search?: unknown
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "thoughts_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["slug"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aporia_admin_identity: {
        Args: { _confirmed: boolean; _email: string }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
