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
      achievements: {
        Row: {
          achievement_name: string
          achievement_type: string
          description: string | null
          id: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_name: string
          achievement_type: string
          description?: string | null
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_name?: string
          achievement_type?: string
          description?: string | null
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      coach_messages: {
        Row: {
          attachment: Json | null
          content: string
          created_at: string
          id: string
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachment?: Json | null
          content: string
          created_at?: string
          id?: string
          role: string
          thread_id: string
          user_id: string
        }
        Update: {
          attachment?: Json | null
          content?: string
          created_at?: string
          id?: string
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "coach_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_threads: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          attachment: Json | null
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment?: Json | null
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          attachment?: Json | null
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "direct_messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "direct_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "direct_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
        }
        Relationships: []
      }
      holdings: {
        Row: {
          average_cost: number
          company_name: string
          created_at: string
          id: string
          quantity: number
          ticker: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          average_cost: number
          company_name: string
          created_at?: string
          id?: string
          quantity: number
          ticker: string
          updated_at?: string
          user_id: string
        }
        Update: {
          average_cost?: number
          company_name?: string
          created_at?: string
          id?: string
          quantity?: number
          ticker?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      league_holdings: {
        Row: {
          average_cost: number
          company_name: string
          id: string
          league_id: string
          quantity: number
          ticker: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          average_cost: number
          company_name: string
          id?: string
          league_id: string
          quantity: number
          ticker: string
          user_id: string
        }
        Update: {
          average_cost?: number
          company_name?: string
          id?: string
          league_id?: string
          quantity?: number
          ticker?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_holdings_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      league_members: {
        Row: {
          cash_balance: number
          id: string
          joined_at: string
          league_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cash_balance?: number
          id?: string
          joined_at?: string
          league_id: string
          user_id: string
        }
        Update: {
          cash_balance?: number
          id?: string
          joined_at?: string
          league_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_members_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      league_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          league_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          league_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          league_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_messages_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      league_transactions: {
        Row: {
          created_at: string
          id: string
          league_id: string
          price_per_share: number
          quantity: number
          ticker: string
          total_amount: number
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          league_id: string
          price_per_share: number
          quantity: number
          ticker: string
          total_amount: number
          transaction_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          league_id?: string
          price_per_share?: number
          quantity?: number
          ticker?: string
          total_amount?: number
          transaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_transactions_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      leagues: {
        Row: {
          created_at: string
          description: string | null
          id: string
          invite_code: string
          is_public: boolean
          name: string
          owner_id: string | null
          starting_cash: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          invite_code?: string
          is_public?: boolean
          name: string
          owner_id?: string | null
          starting_cash?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          invite_code?: string
          is_public?: boolean
          name?: string
          owner_id?: string | null
          starting_cash?: number
        }
        Relationships: []
      }
      options: {
        Row: {
          company_name: string
          created_at: string
          entry_price: number | null
          expiration_date: string
          id: string
          option_type: string
          premium: number
          purchase_price: number
          quantity: number
          sold_price: number | null
          status: string
          strike_price: number
          ticker: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string
          entry_price?: number | null
          expiration_date: string
          id?: string
          option_type: string
          premium: number
          purchase_price: number
          quantity?: number
          sold_price?: number | null
          status?: string
          strike_price: number
          ticker: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company_name?: string
          created_at?: string
          entry_price?: number | null
          expiration_date?: string
          id?: string
          option_type?: string
          premium?: number
          purchase_price?: number
          quantity?: number
          sold_price?: number | null
          status?: string
          strike_price?: number
          ticker?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      player_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      player_follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      player_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          reason: string
          reported_id: string
          reporter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          reason: string
          reported_id: string
          reporter_id: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reported_id?: string
          reporter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_reports_reported_id_fkey"
            columns: ["reported_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_reports_reported_id_fkey"
            columns: ["reported_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          cash_balance: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          cash_balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          cash_balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          company_name: string
          created_at: string
          id: string
          price_per_share: number
          quantity: number
          ticker: string
          total_amount: number
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string
          id?: string
          price_per_share: number
          quantity: number
          ticker: string
          total_amount: number
          transaction_type: string
          user_id: string
        }
        Update: {
          company_name?: string
          created_at?: string
          id?: string
          price_per_share?: number
          quantity?: number
          ticker?: string
          total_amount?: number
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      trophies: {
        Row: {
          created_at: string
          id: string
          kind: string
          period_start: string
          place: number
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          period_start: string
          place: number
          user_id: string
          xp: number
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          period_start?: string
          place?: number
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      watchlist: {
        Row: {
          company_name: string
          created_at: string
          id: string
          ticker: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string
          id?: string
          ticker: string
          user_id: string
        }
        Update: {
          company_name?: string
          created_at?: string
          id?: string
          ticker?: string
          user_id?: string
        }
        Relationships: []
      }
      xp_events: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      leaderboard_profiles: {
        Row: {
          avatar_url: string | null
          cash_balance: number | null
          created_at: string | null
          id: string | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          cash_balance?: number | null
          created_at?: string | null
          id?: string | null
          user_id?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          cash_balance?: number | null
          created_at?: string | null
          id?: string | null
          user_id?: string | null
          username?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      achievement_xp: { Args: { _type: string }; Returns: number }
      can_direct_message: { Args: { _other: string }; Returns: boolean }
      claim_trophies: { Args: Record<PropertyKey, never>; Returns: undefined }
      create_league: {
        Args: { _description: string; _is_public: boolean; _name: string }
        Returns: string
      }
      get_leaderboard_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          cash_balance: number
          created_at: string
          id: string
          user_id: string
          username: string
        }[]
      }
      get_league_by_code: {
        Args: { _code: string }
        Returns: {
          description: string
          id: string
          name: string
        }[]
      }
      get_player_profiles: {
        Args: { _search?: string; _user_ids?: string[] }
        Returns: {
          avatar_url: string
          user_id: string
          username: string
        }[]
      }
      is_league_member: {
        Args: { _league_id: string; _user_id: string }
        Returns: boolean
      }
      join_league: {
        Args: { _code: string; _league_id: string }
        Returns: string
      }
      leaderboard_account_values: {
        Args: { _prices: Json }
        Returns: {
          avatar_url: string
          cash_balance: number
          created_at: string
          holdings_value: number
          options_value: number
          total_value: number
          user_id: string
          username: string
          value_complete: boolean
        }[]
      }
      league_trade: {
        Args: {
          _company: string
          _league_id: string
          _price: number
          _qty: number
          _side: string
          _ticker: string
        }
        Returns: number
      }
      leave_league: { Args: { _league_id: string }; Returns: undefined }
      mark_conversation_read: { Args: { _other: string }; Returns: undefined }
      my_message_inbox: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          body: string
          created_at: string
          other_id: string
          sender_id: string
          username: string
        }[]
      }
      my_unread_messages: {
        Args: Record<PropertyKey, never>
        Returns: {
          other_id: string
          unread: number
        }[]
      }
      profit_xp: {
        Args: { _profit: number; _user: string }
        Returns: undefined
      }
      srv_league_trade: {
        Args: {
          _company: string
          _league_id: string
          _price: number
          _qty: number
          _side: string
          _ticker: string
          _user: string
        }
        Returns: number
      }
      srv_option_buy: {
        Args: {
          _company: string
          _expires: string
          _premium: number
          _qty: number
          _strike: number
          _ticker: string
          _type: string
          _user: string
        }
        Returns: number
      }
      srv_option_buy_v2: {
        Args: {
          _company: string
          _entry_price: number
          _expires: string
          _premium: number
          _qty: number
          _strike: number
          _ticker: string
          _type: string
          _user: string
        }
        Returns: number
      }
      srv_option_close: {
        Args: { _id: string; _status: string; _user: string; _value: number }
        Returns: number
      }
      srv_stock_trade: {
        Args: {
          _company: string
          _price: number
          _qty: number
          _side: string
          _ticker: string
          _user: string
        }
        Returns: number
      }
      valid_chat_attachment: {
        Args: { _attachment: Json; _owner: string; _recipient?: string }
        Returns: boolean
      }
      xp_rankings: {
        Args: { _friends_only: boolean; _period: string }
        Returns: {
          avatar_url: string
          user_id: string
          username: string
          xp: number
        }[]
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
