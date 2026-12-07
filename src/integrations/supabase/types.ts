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
      account_shop_items: {
        Row: {
          account_id: string
          item_slug: string
          purchased_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          item_slug: string
          purchased_at?: string
        }
        Update: {
          account_id?: string
          item_slug?: string
          purchased_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_shop_items_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      account_traits: {
        Row: {
          account_id: string
          acquired_at: string
          copies: number
          trait_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          acquired_at?: string
          copies?: number
          trait_id: string
        }
        Update: {
          account_id?: string
          acquired_at?: string
          copies?: number
          trait_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_traits_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_traits_trait_id_fkey"
            columns: ["trait_id"]
            isOneToOne: false
            referencedRelation: "club_traits"
            referencedColumns: ["id"]
          },
        ]
      }
      club_accounts: {
        Row: {
          created_at: string
          display_name: string
          handle: string
          id: string
          last_visit_day: string | null
          points: number
          referral_code: string
          referred_by: string | null
          sparks: number
          sparks_day: string | null
          streak_days: number
          telegram_user_id: string
          ton_address: string | null
          ton_chain: string | null
          updated_at: string
          weekly_points: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          handle?: string
          id?: string
          last_visit_day?: string | null
          points?: number
          referral_code?: string
          referred_by?: string | null
          sparks?: number
          sparks_day?: string | null
          streak_days?: number
          telegram_user_id: string
          ton_address?: string | null
          ton_chain?: string | null
          updated_at?: string
          weekly_points?: number
        }
        Update: {
          created_at?: string
          display_name?: string
          handle?: string
          id?: string
          last_visit_day?: string | null
          points?: number
          referral_code?: string
          referred_by?: string | null
          sparks?: number
          sparks_day?: string | null
          streak_days?: number
          telegram_user_id?: string
          ton_address?: string | null
          ton_chain?: string | null
          updated_at?: string
          weekly_points?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_accounts_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      club_traits: {
        Row: {
          category: string
          id: string
          is_starter: boolean
          name: string
          prompt: string
          rarity: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category: string
          id?: string
          is_starter?: boolean
          name: string
          prompt: string
          rarity: string
          slug: string
          sort_order?: number
        }
        Update: {
          category?: string
          id?: string
          is_starter?: boolean
          name?: string
          prompt?: string
          rarity?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      community_renders: {
        Row: {
          account_id: string
          caption: string
          created_at: string
          display_name: string
          handle: string
          image_path: string
          rarity: string
          render_id: string
          vote_count: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          caption?: string
          created_at?: string
          display_name: string
          handle?: string
          image_path: string
          rarity: string
          render_id: string
          vote_count?: number
        }
        Update: {
          account_id?: string
          caption?: string
          created_at?: string
          display_name?: string
          handle?: string
          image_path?: string
          rarity?: string
          render_id?: string
          vote_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "community_renders_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_renders_render_id_fkey"
            columns: ["render_id"]
            isOneToOne: true
            referencedRelation: "crafted_putyas"
            referencedColumns: ["id"]
          },
        ]
      }
      crafted_putyas: {
        Row: {
          account_id: string
          caption: string
          completed_at: string | null
          created_at: string
          id: string
          image_path: string | null
          is_public: boolean
          prompt: string
          rarity: string
          recipe: NonNullable<Json>
          refusal_reason: string | null
          request_id: string
          status: string
          vote_count: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          caption?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          image_path?: string | null
          is_public?: boolean
          prompt?: string
          rarity: string
          recipe: NonNullable<Json>
          refusal_reason?: string | null
          request_id: string
          status?: string
          vote_count?: number
        }
        Update: {
          account_id?: string
          caption?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          image_path?: string | null
          is_public?: boolean
          prompt?: string
          rarity?: string
          recipe?: NonNullable<Json>
          refusal_reason?: string | null
          request_id?: string
          status?: string
          vote_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "crafted_putyas_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_challenges: {
        Row: {
          created_at: string
          day_index: number
          id: string
          is_active: boolean
          prompt: string
          slug: string
          sponsor_name: string | null
          sponsor_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_index: number
          id?: string
          is_active?: boolean
          prompt: string
          slug: string
          sponsor_name?: string | null
          sponsor_url?: string | null
          title: string
        }
        Update: {
          created_at?: string
          day_index?: number
          id?: string
          is_active?: boolean
          prompt?: string
          slug?: string
          sponsor_name?: string | null
          sponsor_url?: string | null
          title?: string
        }
        Relationships: []
      }
      leaderboard_players: {
        Row: {
          created_at: string
          display_name: string
          handle: string
          id: string
          is_preview: boolean
          points: number
          rank_title: string
          streak_days: number
          weekly_points: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          handle: string
          id?: string
          is_preview?: boolean
          points?: number
          rank_title?: string
          streak_days?: number
          weekly_points?: number
        }
        Update: {
          created_at?: string
          display_name?: string
          handle?: string
          id?: string
          is_preview?: boolean
          points?: number
          rank_title?: string
          streak_days?: number
          weekly_points?: number
        }
        Relationships: []
      }
      point_events: {
        Row: {
          account_id: string
          action: string
          created_at: string
          id: number
          points: number
          reference: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          action: string
          created_at?: string
          id?: never
          points: number
          reference: string
        }
        Update: {
          account_id?: string
          action?: string
          created_at?: string
          id?: never
          points?: number
          reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_wallets: {
        Row: {
          id: string
          label: string
          public_note: string
          putya_balance: number
          status: string
          ton_balance: number
          updated_at: string
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          label: string
          public_note: string
          putya_balance?: number
          status: string
          ton_balance?: number
          updated_at?: string
          wallet_address?: string | null
        }
        Update: {
          id?: string
          label?: string
          public_note?: string
          putya_balance?: number
          status?: string
          ton_balance?: number
          updated_at?: string
          wallet_address?: string | null
        }
        Relationships: []
      }
      seasons: {
        Row: {
          created_at: string
          description: string
          ends_at: string | null
          id: string
          name: string
          slug: string
          starts_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          ends_at?: string | null
          id?: string
          name: string
          slug: string
          starts_at?: string | null
          status: string
        }
        Update: {
          created_at?: string
          description?: string
          ends_at?: string | null
          id?: string
          name?: string
          slug?: string
          starts_at?: string | null
          status?: string
        }
        Relationships: []
      }
      shop_items: {
        Row: {
          badge: string | null
          category: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          is_nft: boolean
          name: string
          slug: string
          sort_order: number
          stars_price: number
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          category: string
          created_at?: string
          description: string
          id?: string
          is_active?: boolean
          is_nft?: boolean
          name: string
          slug: string
          sort_order?: number
          stars_price: number
        }
        Update: {
          badge?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          is_nft?: boolean
          name?: string
          slug?: string
          sort_order?: number
          stars_price?: number
        }
        Relationships: []
      }
      spark_events: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          id: number
          kind: string
          reference: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          id?: never
          kind: string
          reference: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          id?: never
          kind?: string
          reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "spark_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      stars_purchases: {
        Row: {
          account_id: string
          created_at: string
          id: string
          kind: string
          paid_at: string | null
          provider_payment_charge_id: string | null
          reference: string
          spark_amount: number
          stars_amount: number
          status: string
          telegram_payment_charge_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          kind: string
          paid_at?: string | null
          provider_payment_charge_id?: string | null
          reference: string
          spark_amount?: number
          stars_amount: number
          status?: string
          telegram_payment_charge_id?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          kind?: string
          paid_at?: string | null
          provider_payment_charge_id?: string | null
          reference?: string
          spark_amount?: number
          stars_amount?: number
          status?: string
          telegram_payment_charge_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stars_purchases_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_challenges: {
        Row: {
          account_id: string
          created_at: string
          expires_at: string
          payload: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          expires_at: string
          payload: string
          used_at?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          expires_at?: string
          payload?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wallet_challenges_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "club_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      begin_putya_forge: {
        Args: {
          p_account: string
          p_caption: string
          p_chaos: boolean
          p_request: string
          p_trait_ids: string[]
        }
        Returns: Json
      }
      complete_daily_drama: { Args: { p_account: string }; Returns: Json }
      fail_putya_forge: {
        Args: {
          p_account: string
          p_reason: string
          p_refused?: boolean
          p_request: string
        }
        Returns: undefined
      }
      fulfill_stars_purchase: {
        Args: {
          p_amount: number
          p_provider_charge: string
          p_purchase: string
          p_telegram_charge: string
        }
        Returns: boolean
      }
      fuse_account_trait: {
        Args: { p_account: string; p_trait: string }
        Returns: Json
      }
      grant_account_trait: {
        Args: { p_account: string; p_trait: string }
        Returns: Json
      }
      random_club_trait: {
        Args: { p_category?: string }
        Returns: {
          category: string
          id: string
          is_starter: boolean
          name: string
          prompt: string
          rarity: string
          slug: string
          sort_order: number
        }
        SetofOptions: {
          from: "*"
          to: "club_traits"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      record_daily_share: { Args: { p_account: string }; Returns: boolean }
      set_putya_visibility: {
        Args: { p_account: string; p_public: boolean; p_render: string }
        Returns: undefined
      }
      sync_telegram_account: {
        Args: {
          p_display_name: string
          p_handle: string
          p_referral_code?: string
          p_telegram_user_id: string
        }
        Returns: Json
      }
      vote_for_putya: {
        Args: { p_account: string; p_render: string }
        Returns: boolean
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
