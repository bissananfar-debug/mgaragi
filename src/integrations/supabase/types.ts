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
      ai_feature_state: {
        Row: {
          denied: boolean
          id: string
          message: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          denied?: boolean
          id: string
          message?: string | null
          updated_at?: string
        }
        Update: {
          denied?: boolean
          id?: string
          message?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      invoices: {
        Row: { buyer: Json; extras: number; id: string; issued_at: string; lines: Json; number: string; order_id: string; seller: Json; sent_at: string | null; subtotal: number; token: string; total: number; vat_rate: number; vendor_id: string }
        ComputedFields: never
        Insert: { buyer: Json; extras?: number; id?: string; issued_at?: string; lines: Json; number: string; order_id: string; seller: Json; sent_at?: string | null; subtotal: number; token?: string; total: number; vat_rate?: number; vendor_id: string }
        Update: { buyer?: Json; extras?: number; id?: string; issued_at?: string; lines?: Json; number?: string; order_id?: string; seller?: Json; sent_at?: string | null; subtotal?: number; token?: string; total?: number; vat_rate?: number; vendor_id?: string }
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          name: string
          oem: string
          order_id: string
          product_id: string
          qty: number
          unit_price: number
          vendor_id: string | null
          vendor_note: string | null
          vendor_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          oem?: string
          order_id: string
          product_id: string
          qty: number
          unit_price: number
          vendor_id?: string | null
          vendor_note?: string | null
          vendor_status?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          oem?: string
          order_id?: string
          product_id?: string
          qty?: number
          unit_price?: number
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string | null
          buyer_email: string
          buyer_name: string
          carrier: string | null
          city: string
          code: string
          created_at: string
          delivery_mode: string
          garage_id: string | null
          id: string
          install_fee: number
          payment_method: string
          phone: string
          region: string
          shipping: number
          status: string
          subtotal: number
          total: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          buyer_email: string
          buyer_name: string
          carrier?: string | null
          city: string
          code: string
          created_at?: string
          delivery_mode: string
          garage_id?: string | null
          id?: string
          install_fee?: number
          payment_method: string
          phone: string
          region: string
          shipping: number
          status?: string
          subtotal: number
          total: number
          user_id?: string | null
        }
        Update: {
          address?: string | null
          buyer_email?: string
          buyer_name?: string
          carrier?: string | null
          city?: string
          code?: string
          created_at?: string
          delivery_mode?: string
          garage_id?: string | null
          id?: string
          install_fee?: number
          payment_method?: string
          phone?: string
          region?: string
          shipping?: number
          status?: string
          subtotal?: number
          total?: number
          user_id?: string | null
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          id: string
          settings: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          id?: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      product_costs: {
        Row: { cost_price: number; product_id: string; updated_at: string; vendor_id: string }
        ComputedFields: never
        Insert: { cost_price: number; product_id: string; updated_at?: string; vendor_id: string }
        Update: { cost_price?: number; product_id?: string; updated_at?: string; vendor_id?: string }
        Relationships: []
      }
      social_posts: {
        Row: { created_at: string; error: string | null; platform: string; post_id: string | null; product_id: string; status: string }
        ComputedFields: never
        Insert: { created_at?: string; error?: string | null; platform: string; post_id?: string | null; product_id: string; status: string }
        Update: { created_at?: string; error?: string | null; platform?: string; post_id?: string | null; product_id?: string; status?: string }
        Relationships: []
      }
      visit_days: {
        Row: { day: string; views: number; visitors: number }
        ComputedFields: never
        Insert: { day: string; views?: number; visitors?: number }
        Update: { day?: string; views?: number; visitors?: number }
        Relationships: []
      }
      visit_pages: {
        Row: { day: string; page: string; views: number }
        ComputedFields: never
        Insert: { day: string; page: string; views?: number }
        Update: { day?: string; page?: string; views?: number }
        Relationships: []
      }
      support_messages: {
        Row: { body: string; contact: string; created_at: string; from_admin: boolean; id: string; name: string; read_by_admin: boolean; thread_id: string; user_id: string | null }
        ComputedFields: never
        Insert: { body: string; contact?: string; created_at?: string; from_admin?: boolean; id?: string; name?: string; read_by_admin?: boolean; thread_id: string; user_id?: string | null }
        Update: { body?: string; contact?: string; created_at?: string; from_admin?: boolean; id?: string; name?: string; read_by_admin?: boolean; thread_id?: string; user_id?: string | null }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          brand: string
          category: string
          condition: string
          created_at: string
          fits: string[]
          id: string
          image_url: string | null
          name_ar: string | null
          name_fr: string
          oem: string
          old_price: number | null
          price: number
          specs: NonNullable<Json>
          stock: number
          vehicle_type: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand?: string
          category: string
          condition: string
          created_at?: string
          fits?: string[]
          id?: string
          image_url?: string | null
          name_ar?: string | null
          name_fr: string
          oem?: string
          old_price?: number | null
          price: number
          specs?: NonNullable<Json>
          stock?: number
          vehicle_type?: string
          vendor_id: string
        }
        Update: {
          active?: boolean
          brand?: string
          category?: string
          condition?: string
          created_at?: string
          fits?: string[]
          id?: string
          image_url?: string | null
          name_ar?: string | null
          name_fr?: string
          oem?: string
          old_price?: number | null
          price?: number
          specs?: NonNullable<Json>
          stock?: number
          vehicle_type?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          region: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          region?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          region?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      return_requests: {
        Row: {
          created_at: string
          details: string
          id: string
          order_id: string
          reason: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          order_id: string
          reason: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          order_id?: string
          reason?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "return_requests_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_vehicles: {
        Row: {
          created_at: string
          engine: string
          id: string
          make: string
          model: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          engine: string
          id?: string
          make: string
          model: string
          user_id: string
          year: number
        }
        Update: {
          created_at?: string
          engine?: string
          id?: string
          make?: string
          model?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendor_verifications: {
        Row: {
          admin_note: string | null
          created_at: string
          document_path: string
          ice: string
          id: string
          legal_name: string
          owner_id: string
          phone: string
          rc_city: string
          rc_number: string
          reviewed_at: string | null
          status: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          document_path: string
          ice: string
          id?: string
          legal_name: string
          owner_id: string
          phone: string
          rc_city: string
          rc_number: string
          reviewed_at?: string | null
          status?: string
          vendor_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          document_path?: string
          ice?: string
          id?: string
          legal_name?: string
          owner_id?: string
          phone?: string
          rc_city?: string
          rc_number?: string
          reviewed_at?: string | null
          status?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_verifications_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          avatar_url: string | null
          city: string
          cover_url: string | null
          created_at: string
          description: string | null
          id: string
          managed_by_admin: boolean
          name: string
          owner_id: string
          phone: string | null
          verified: boolean
          verified_at: string | null
          verified_ice: string | null
          verified_legal_name: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          city: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          managed_by_admin?: boolean
          name: string
          owner_id: string
          phone?: string | null
          verified?: boolean
          verified_at?: string | null
          verified_ice?: string | null
          verified_legal_name?: string | null
          whatsapp?: string | null
        }
        Update: {
          avatar_url?: string | null
          city?: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          managed_by_admin?: boolean
          name?: string
          owner_id?: string
          phone?: string | null
          verified?: boolean
          verified_at?: string | null
          verified_ice?: string | null
          verified_legal_name?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      vin_cache: {
        Row: {
          engine: string | null
          fetched_at: string
          make: string
          model: string
          source: string
          vin_hash: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          engine?: string | null
          fetched_at?: string
          make: string
          model: string
          source?: string
          vin_hash: string
          year?: number | null
        }
        Update: {
          engine?: string | null
          fetched_at?: string
          make?: string
          model?: string
          source?: string
          vin_hash?: string
          year?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      track_visit: { Args: { _page: string; _visitor: string }; Returns: undefined }
      track_search: { Args: { _kind: string; _label: string }; Returns: undefined }
      vendor_insights: { Args: Record<PropertyKey, never>; Returns: Json }
      vendor_issue_invoice: { Args: { _order_id: string; _vat_rate?: number }; Returns: string }
      get_invoice: { Args: { _token: string }; Returns: Json }
      vendor_mark_invoice_sent: { Args: { _invoice_id: string }; Returns: undefined }
      support_send: { Args: { _body: string; _contact: string; _name: string; _thread: string }; Returns: undefined }
      support_reply: { Args: { _body: string; _thread: string }; Returns: undefined }
      support_thread: { Args: { _thread: string }; Returns: { body: string; created_at: string; from_admin: boolean; id: string }[] }
      vendor_update_order_item: {
        Args: { _item_id: string; _note?: string; _status: string }
        Returns: string
      }
      admin_add_product: {
        Args: {
          _brand: string
          _category: string
          _condition: string
          _description: string
          _fits: string[]
          _images: Json
          _name_ar: string
          _name_fr: string
          _oem: string
          _old_price: number
          _price: number
          _publish: boolean
          _stock: number
          _store_city: string
          _store_name: string
          _store_phone: string
          _vehicle_type: string
          _vendor_id: string
        }
        Returns: string
      }
      admin_import_fb_product: {
        Args: {
          _description: string
          _image: string
          _phone: string
          _price: number
          _publish: boolean
          _source_url: string
          _title: string
        }
        Returns: string
      }
      checkout_atomic: {
        Args: { buyer_id: string; demo_lines: Json; payload: Json }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_order_vendor: {
        Args: { _order_id: string; _user_id: string }
        Returns: boolean
      }
      owns_vendor: {
        Args: { _user_id: string; _vendor_id: string }
        Returns: boolean
      }
      review_vendor_verification: {
        Args: { _approve: boolean; _id: string; _note: string }
        Returns: undefined
      }
      revoke_vendor_verification: {
        Args: { _vendor_id: string }
        Returns: undefined
      }
      vendor_has_active_products: {
        Args: { _vendor_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "vendor" | "buyer"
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
    Enums: {
      app_role: ["admin", "vendor", "buyer"],
    },
  },
} as const
