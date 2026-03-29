'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Wallet, PiggyBank, ArrowLeftRight, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { href: '/',             label: 'Home',    icon: LayoutDashboard },
  { href: '/budget',       label: 'Budget',  icon: Wallet },
  { href: '/savings',      label: 'Savings', icon: PiggyBank },
  { href: '/transactions', label: 'Spend',   icon: ArrowLeftRight },
  { href: '/progress',     label: 'Progress',icon: TrendingUp },
]

export function MobileNav() {
  const pathname = usePathname()

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--bg-surface)] border-t border-[var(--border)] pb-safe">
      <div className="flex items-center justify-around h-16 px-2">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-2 rounded-[8px] transition-colors min-w-0',
                active
                  ? 'text-[var(--accent-orange)]'
                  : 'text-[var(--text-muted)]'
              )}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[10px] font-medium truncate">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
