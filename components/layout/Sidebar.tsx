'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Wallet, PiggyBank, ArrowLeftRight,
  Flame, TrendingUp, Gamepad2, Settings, Flame as Logo,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/',               label: 'Overview',      icon: LayoutDashboard },
  { href: '/budget',         label: 'Budget',        icon: Wallet },
  { href: '/savings',        label: 'Savings',       icon: PiggyBank },
  { href: '/transactions',   label: 'Transactions',  icon: ArrowLeftRight },
  { href: '/progress',       label: 'Progress',      icon: TrendingUp },
  { href: '/roast',          label: 'Roast',         icon: Flame },
  { href: '/games',          label: 'Games',         icon: Gamepad2 },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="hidden lg:flex flex-col fixed left-0 top-0 h-full w-[240px] bg-[var(--bg-surface)] border-r border-[var(--border)] z-30">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 h-[60px] border-b border-[var(--border)] shrink-0">
        <div className="w-8 h-8 rounded-[8px] bg-[var(--accent-orange)] flex items-center justify-center">
          <Logo className="w-4 h-4 text-white" />
        </div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">Roast My Budget</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-[8px] text-sm transition-all duration-150',
                active
                  ? 'bg-[rgba(249,115,22,0.12)] text-[var(--accent-orange)] font-medium'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Settings */}
      <div className="px-3 pb-4 border-t border-[var(--border)] pt-3">
        <Link
          href="/settings"
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-[8px] text-sm transition-all duration-150',
            pathname === '/settings'
              ? 'bg-[rgba(249,115,22,0.12)] text-[var(--accent-orange)] font-medium'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
          )}
        >
          <Settings className="w-4 h-4 shrink-0" />
          Settings
        </Link>
      </div>
    </aside>
  )
}
