import type { Tables } from './database.types'

// Convenience re-exports
export type Profile = Tables<'profiles'>
export type Budget = Tables<'budgets'>
export type BudgetCategory = Tables<'budget_categories'>
export type Transaction = Tables<'transactions'>
export type SavingsGoal = Tables<'savings_goals'>
export type SavingsDeposit = Tables<'savings_deposits'>
export type Streak = Tables<'streaks'>
export type RoastSession = Tables<'roast_sessions'>
export type UserSettings = Tables<'user_settings'>

// Extended / joined types
export type BudgetWithCategories = Budget & {
  budget_categories: BudgetCategory[]
}

export type SavingsGoalWithDeposits = SavingsGoal & {
  savings_deposits: SavingsDeposit[]
}

export type CategoryType = 'needs' | 'wants' | 'savings' | 'debt'
export type GoalStatus = 'active' | 'completed' | 'paused'
export type TransactionSource = 'manual' | 'csv' | 'gocardless'
export type BankConnection = Tables<'bank_connections'>

// Budget computation helpers
export type BudgetSummary = {
  totalPlanned: number
  totalActual: number
  remaining: number
  savingsRate: number
  byType: Record<CategoryType, { planned: number; actual: number }>
}

// Roast score (rule-based for Series 1)
export type RoastScore = {
  score: number        // 0–100 (lower = more brutal)
  grade: 'S' | 'A' | 'B' | 'C' | 'D' | 'F'
  label: string
  message: string
}

// Nav item
export type NavItem = {
  href: string
  label: string
  icon: string
  badge?: number
}
