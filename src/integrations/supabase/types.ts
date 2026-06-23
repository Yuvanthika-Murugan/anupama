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
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity: string | null
          entity_id: string | null
          id: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity?: string | null
          entity_id?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity?: string | null
          entity_id?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      collections: {
        Row: {
          amount: number
          collected_by: string | null
          collection_date: string
          created_at: string
          id: string
          loan_id: string
          receipt_no: string
          remarks: string | null
          type: Database["public"]["Enums"]["collection_type"]
        }
        Insert: {
          amount: number
          collected_by?: string | null
          collection_date?: string
          created_at?: string
          id?: string
          loan_id: string
          receipt_no?: string
          remarks?: string | null
          type?: Database["public"]["Enums"]["collection_type"]
        }
        Update: {
          amount?: number
          collected_by?: string | null
          collection_date?: string
          created_at?: string
          id?: string
          loan_id?: string
          receipt_no?: string
          remarks?: string | null
          type?: Database["public"]["Enums"]["collection_type"]
        }
        Relationships: [
          {
            foreignKeyName: "collections_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "loan_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          aadhaar: string | null
          address: string | null
          alt_mobile: string | null
          city: string | null
          created_at: string
          created_by: string | null
          customer_code: string
          date_of_birth: string | null
          district: string | null
          father_husband_name: string | null
          full_name: string
          gender: string | null
          id: string
          mobile: string
          pan: string | null
          photo_url: string | null
          pincode: string | null
          state: string | null
          updated_at: string
        }
        Insert: {
          aadhaar?: string | null
          address?: string | null
          alt_mobile?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          customer_code?: string
          date_of_birth?: string | null
          district?: string | null
          father_husband_name?: string | null
          full_name: string
          gender?: string | null
          id?: string
          mobile: string
          pan?: string | null
          photo_url?: string | null
          pincode?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          aadhaar?: string | null
          address?: string | null
          alt_mobile?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          customer_code?: string
          date_of_birth?: string | null
          district?: string | null
          father_husband_name?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          mobile?: string
          pan?: string | null
          photo_url?: string | null
          pincode?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      daybook_entries: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          entry_date: string
          id: string
          type: Database["public"]["Enums"]["daybook_type"]
        }
        Insert: {
          amount: number
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          entry_date?: string
          id?: string
          type: Database["public"]["Enums"]["daybook_type"]
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          entry_date?: string
          id?: string
          type?: Database["public"]["Enums"]["daybook_type"]
        }
        Relationships: []
      }
      gold_items: {
        Row: {
          application_id: string
          created_at: string
          description: string | null
          eligible_value: number | null
          gold_rate: number | null
          gross_weight: number
          id: string
          net_weight: number
          ornament_type: string
          photos: Json | null
          purity: number | null
          quantity: number
        }
        Insert: {
          application_id: string
          created_at?: string
          description?: string | null
          eligible_value?: number | null
          gold_rate?: number | null
          gross_weight?: number
          id?: string
          net_weight?: number
          ornament_type: string
          photos?: Json | null
          purity?: number | null
          quantity?: number
        }
        Update: {
          application_id?: string
          created_at?: string
          description?: string | null
          eligible_value?: number | null
          gold_rate?: number | null
          gross_weight?: number
          id?: string
          net_weight?: number
          ornament_type?: string
          photos?: Json | null
          purity?: number | null
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "gold_items_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "loan_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_applications: {
        Row: {
          application_no: string
          appraiser_fee: number
          approved_at: string | null
          approved_by: string | null
          closed_at: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          emi_type: string | null
          id: string
          interest_rate: number
          loan_amount: number
          loan_date: string
          loan_no: string | null
          maturity_date: string | null
          outstanding: number | null
          processing_fee: number
          status: Database["public"]["Enums"]["loan_status"]
          tenure_months: number
          total_gross_weight: number | null
          total_net_weight: number | null
          updated_at: string
        }
        Insert: {
          application_no?: string
          appraiser_fee?: number
          approved_at?: string | null
          approved_by?: string | null
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_id: string
          emi_type?: string | null
          id?: string
          interest_rate?: number
          loan_amount?: number
          loan_date?: string
          loan_no?: string | null
          maturity_date?: string | null
          outstanding?: number | null
          processing_fee?: number
          status?: Database["public"]["Enums"]["loan_status"]
          tenure_months?: number
          total_gross_weight?: number | null
          total_net_weight?: number | null
          updated_at?: string
        }
        Update: {
          application_no?: string
          appraiser_fee?: number
          approved_at?: string | null
          approved_by?: string | null
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string
          emi_type?: string | null
          id?: string
          interest_rate?: number
          loan_amount?: number
          loan_date?: string
          loan_no?: string | null
          maturity_date?: string | null
          outstanding?: number | null
          processing_fee?: number
          status?: Database["public"]["Enums"]["loan_status"]
          tenure_months?: number
          total_gross_weight?: number | null
          total_net_weight?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_applications_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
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
      approve_loan: { Args: { _application_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "staff"
      collection_type: "interest" | "principal" | "closure" | "penalty"
      daybook_type: "income" | "expense"
      loan_status:
        | "draft"
        | "pending"
        | "approved"
        | "active"
        | "due"
        | "overdue"
        | "closed"
        | "rejected"
        | "auction"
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
      app_role: ["admin", "staff"],
      collection_type: ["interest", "principal", "closure", "penalty"],
      daybook_type: ["income", "expense"],
      loan_status: [
        "draft",
        "pending",
        "approved",
        "active",
        "due",
        "overdue",
        "closed",
        "rejected",
        "auction",
      ],
    },
  },
} as const
