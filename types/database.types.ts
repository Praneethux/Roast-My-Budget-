export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      badges: {
        Row: {
          badge_emoji: string
          badge_key: string
          badge_name: string
          earned_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          badge_emoji: string
          badge_key: string
          badge_name: string
          earned_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          badge_emoji?: string
          badge_key?: string
          badge_name?: string
          earned_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      budget_categories: {
        Row: {
          actual_amount: number
          budget_id: string
          category_type: string
          created_at: string
          emoji: string
          id: string
          name: string
          planned_amount: number
          user_id: string
        }
        Insert: {
          actual_amount?: number
          budget_id: string
          category_type?: string
          created_at?: string
          emoji?: string
          id?: string
          name: string
          planned_amount?: number
          user_id: string
        }
        Update: {
          actual_amount?: number
          budget_id?: string
          category_type?: string
          created_at?: string
          emoji?: string
          id?: string
          name?: string
          planned_amount?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'budget_categories_budget_id_fkey'
            columns: ['budget_id']
            isOneToOne: false
            referencedRelation: 'budgets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'budget_categories_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      budgets: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          month: string
          name: string
          total_income: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          month: string
          name: string
          total_income?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          month?: string
          name?: string
          total_income?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'budgets_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          message: string
          read: boolean | null
          type: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          message: string
          read?: boolean | null
          type?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          message?: string
          read?: boolean | null
          type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          currency: string
          display_name: string | null
          id: string
          monthly_income: number | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          currency?: string
          display_name?: string | null
          id: string
          monthly_income?: number | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          currency?: string
          display_name?: string | null
          id?: string
          monthly_income?: number | null
          username?: string | null
        }
        Relationships: []
      }
      roast_sessions: {
        Row: {
          ai_model: string | null
          budget_id: string | null
          created_at: string
          id: string
          roast_text: string | null
          score: number | null
          user_id: string
        }
        Insert: {
          ai_model?: string | null
          budget_id?: string | null
          created_at?: string
          id?: string
          roast_text?: string | null
          score?: number | null
          user_id: string
        }
        Update: {
          ai_model?: string | null
          budget_id?: string | null
          created_at?: string
          id?: string
          roast_text?: string | null
          score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'roast_sessions_budget_id_fkey'
            columns: ['budget_id']
            isOneToOne: false
            referencedRelation: 'budgets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'roast_sessions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      savings_deposits: {
        Row: {
          amount: number
          deposited_at: string
          goal_id: string
          id: string
          note: string | null
          user_id: string
        }
        Insert: {
          amount: number
          deposited_at?: string
          goal_id: string
          id?: string
          note?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          deposited_at?: string
          goal_id?: string
          id?: string
          note?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'savings_deposits_goal_id_fkey'
            columns: ['goal_id']
            isOneToOne: false
            referencedRelation: 'savings_goals'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'savings_deposits_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      savings_goals: {
        Row: {
          colour: string
          created_at: string
          current_amount: number
          emoji: string
          id: string
          status: string
          target_amount: number
          target_date: string | null
          title: string
          user_id: string
        }
        Insert: {
          colour?: string
          created_at?: string
          current_amount?: number
          emoji?: string
          id?: string
          status?: string
          target_amount: number
          target_date?: string | null
          title: string
          user_id: string
        }
        Update: {
          colour?: string
          created_at?: string
          current_amount?: number
          emoji?: string
          id?: string
          status?: string
          target_amount?: number
          target_date?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'savings_goals_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      streaks: {
        Row: {
          current_streak: number
          id: string
          last_activity_date: string | null
          longest_streak: number
          total_days: number
          user_id: string
        }
        Insert: {
          current_streak?: number
          id?: string
          last_activity_date?: string | null
          longest_streak?: number
          total_days?: number
          user_id: string
        }
        Update: {
          current_streak?: number
          id?: string
          last_activity_date?: string | null
          longest_streak?: number
          total_days?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'streaks_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      transactions: {
        Row: {
          amount: number
          budget_id: string | null
          category: string
          category_id: string | null
          created_at: string | null
          description: string | null
          id: string
          is_recurring: boolean
          mood: string
          note: string | null
          source: string
          transaction_date: string
          user_id: string
        }
        Insert: {
          amount: number
          budget_id?: string | null
          category: string
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_recurring?: boolean
          mood: string
          note?: string | null
          source?: string
          transaction_date?: string
          user_id: string
        }
        Update: {
          amount?: number
          budget_id?: string | null
          category?: string
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_recurring?: boolean
          mood?: string
          note?: string | null
          source?: string
          transaction_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'transactions_budget_id_fkey'
            columns: ['budget_id']
            isOneToOne: false
            referencedRelation: 'budgets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'transactions_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'budget_categories'
            referencedColumns: ['id']
          }
        ]
      }
      user_settings: {
        Row: {
          notifications_enabled: boolean
          onboarding_complete: boolean
          theme: string
          user_id: string
          weekly_summary_email: boolean
        }
        Insert: {
          notifications_enabled?: boolean
          onboarding_complete?: boolean
          theme?: string
          user_id: string
          weekly_summary_email?: boolean
        }
        Update: {
          notifications_enabled?: boolean
          onboarding_complete?: boolean
          theme?: string
          user_id?: string
          weekly_summary_email?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'user_settings_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      bank_connections: {
        Row: {
          id: string
          user_id: string
          institution_id: string
          institution_name: string
          institution_logo: string | null
          requisition_id: string
          account_id: string
          account_name: string | null
          iban: string | null
          status: string
          last_synced_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          institution_id: string
          institution_name: string
          institution_logo?: string | null
          requisition_id: string
          account_id: string
          account_name?: string | null
          iban?: string | null
          status?: string
          last_synced_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          institution_id?: string
          institution_name?: string
          institution_logo?: string | null
          requisition_id?: string
          account_id?: string
          account_name?: string | null
          iban?: string | null
          status?: string
          last_synced_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
      gocardless_tokens: {
        Row: {
          id: number
          access_token: string
          refresh_token: string
          access_expires: string
          refresh_expires: string
          updated_at: string
        }
        Insert: {
          id?: number
          access_token: string
          refresh_token: string
          access_expires: string
          refresh_expires: string
          updated_at?: string
        }
        Update: {
          id?: number
          access_token?: string
          refresh_token?: string
          access_expires?: string
          refresh_expires?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<never, never>
    Functions: {
      record_activity: {
        Args: { p_user_id: string }
        Returns: undefined
      }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']
export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']
