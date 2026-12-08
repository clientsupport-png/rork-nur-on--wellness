/* eslint-disable */
// AUTO-GENERATED — DO NOT EDIT
// Run migrations to regenerate.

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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      cms_activity: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          id: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          id?: string
          subject: string
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          id?: string
          subject?: string
        }
        Relationships: []
      }
      cms_admins: {
        Row: {
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
        }
        Update: {
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      cms_documents: {
        Row: {
          created_at: string
          draft: NonNullable<Json>
          id: string
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draft: NonNullable<Json>
          id?: string
          key: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          draft?: NonNullable<Json>
          id?: string
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      cms_media: {
        Row: {
          byte_size: number | null
          created_at: string
          deleting: boolean
          id: string
          mime_type: string
          name: string
          path: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          byte_size?: number | null
          created_at?: string
          deleting?: boolean
          id?: string
          mime_type: string
          name: string
          path?: string | null
          url: string
        }
        Update: {
          byte_size?: number | null
          created_at?: string
          deleting?: boolean
          id?: string
          mime_type?: string
          name?: string
          path?: string | null
          url?: string
        }
        Relationships: []
      }
      cms_published: {
        Row: {
          content: NonNullable<Json>
          id: string
          key: string
          published_at: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          id?: string
          key: string
          published_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          id?: string
          key?: string
          published_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cms_published_key_fkey"
            columns: ["key"]
            isOneToOne: true
            referencedRelation: "cms_documents"
            referencedColumns: ["key"]
          },
        ]
      }
      consultation_requests: {
        Row: {
          created_at: string
          email: string | null
          email_error: string | null
          emailed_at: string | null
          id: string
          interest: string | null
          kind: string
          message: string | null
          name: string
          page: string | null
          phone: string
          status: string
          time_preference: string | null
          whatsapp_updates: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          email_error?: string | null
          emailed_at?: string | null
          id?: string
          interest?: string | null
          kind?: string
          message?: string | null
          name: string
          page?: string | null
          phone: string
          status?: string
          time_preference?: string | null
          whatsapp_updates?: boolean
        }
        Update: {
          created_at?: string
          email?: string | null
          email_error?: string | null
          emailed_at?: string | null
          id?: string
          interest?: string | null
          kind?: string
          message?: string | null
          name?: string
          page?: string | null
          phone?: string
          status?: string
          time_preference?: string | null
          whatsapp_updates?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cms_delete_media: {
        Args: { p_finish: boolean; p_id: string }
        Returns: undefined
      }
      cms_discard: {
        Args: { p_expected: string; p_key: string }
        Returns: undefined
      }
      cms_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      cms_live_asset: { Args: { p_path: string }; Returns: boolean }
      cms_references: {
        Args: { payload: Json; target: string }
        Returns: boolean
      }
      cms_save: {
        Args: {
          p_content: Json
          p_expected: string
          p_key: string
          p_publish: boolean
        }
        Returns: string
      }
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
