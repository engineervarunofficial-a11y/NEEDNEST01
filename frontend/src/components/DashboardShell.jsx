import React from 'react';
import { Link } from 'react-router-dom';

export default function DashboardShell({
  eyebrow,
  title,
  subtitle,
  actions = null,
  sidebarItems = [],
  activeTab,
  onTabChange,
  sidebarFooter = null,
  children,
}) {
  return (
    <div className="bg-cream/40 min-h-[calc(100vh-5rem)]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Header */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-line bg-paper p-6 shadow-card sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
              {eyebrow}
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-medium text-darkgreen">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-xs text-ink/70">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>

        {/* Main Sidebar + Content Grid */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[248px_1fr] lg:items-start">
          {/* Sidebar */}
          <aside className="rounded-2xl border border-line bg-paper p-3 shadow-card lg:sticky lg:top-24">
            <nav aria-label="Dashboard sections" className="flex gap-1.5 overflow-x-auto lg:flex-col">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
                      active
                        ? 'bg-forest text-white shadow-sm'
                        : 'text-ink/75 hover:bg-cream hover:text-forest'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {Icon && <Icon className={`h-4 w-4 ${active ? 'text-orange' : 'text-forest'}`} />}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active ? 'bg-white/20 text-white' : 'bg-mint text-darkgreen'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {sidebarFooter && (
              <div className="mt-4 hidden border-t border-line pt-4 lg:block">
                {sidebarFooter}
              </div>
            )}
          </aside>

          {/* Content */}
          <div className="min-w-0 space-y-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
