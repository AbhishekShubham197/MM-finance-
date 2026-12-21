import React from 'react';

export const SkeletonBlock = ({ className = '' }) => (
  <div className={`bg-slate-200/80 rounded-lg animate-pulse ${className}`} />
);

export const DashboardSkeleton = () => (
  <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading dashboard">
    {/* Header + Filter Pills */}
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
      <div className="space-y-2">
        <div className="h-6 w-64 bg-slate-200/80 rounded-lg" />
        <div className="h-3.5 w-80 max-w-full bg-slate-200/70 rounded-md" />
      </div>
      <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl w-fit">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-7 w-16 bg-slate-200/80 rounded-lg" />
        ))}
      </div>
    </div>

    {/* KPI Cards Grid */}
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="clean-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-3 w-24 bg-slate-200/80 rounded" />
            <div className="h-8 w-8 bg-slate-200/70 rounded-xl" />
          </div>
          <div className="h-7 w-28 bg-slate-200/90 rounded-lg" />
          <div className="h-3 w-32 bg-slate-200/60 rounded" />
        </div>
      ))}
    </div>

    {/* Today's Collection Schedule Card */}
    <div className="clean-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-4 w-48 bg-slate-200/80 rounded" />
          <div className="h-3 w-64 max-w-full bg-slate-200/60 rounded" />
        </div>
        <div className="h-6 w-24 bg-slate-200/80 rounded-full" />
      </div>
      <div className="divide-y divide-slate-100">
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-slate-200/80 shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 bg-slate-200/80 rounded" />
                  <div className="h-3 w-40 bg-slate-200/60 rounded" />
                </div>
              </div>
              <div className="h-5 w-14 bg-slate-200/80 rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50/70 border border-slate-100">
              <div className="space-y-1.5">
                <div className="h-2.5 w-16 bg-slate-200/70 rounded" />
                <div className="h-3.5 w-14 bg-slate-200/90 rounded" />
              </div>
              <div className="space-y-1.5">
                <div className="h-2.5 w-24 bg-slate-200/70 rounded" />
                <div className="h-3.5 w-20 bg-slate-200/90 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const DashboardShellSkeleton = () => (
  <div className="min-h-screen bg-slate-50 flex">
    {/* Desktop Sidebar Skeleton */}
    <aside className="hidden lg:flex lg:flex-col lg:w-64 border-r border-slate-200 bg-white p-4 space-y-4 animate-pulse">
      <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
        <div className="w-9 h-9 rounded-xl bg-slate-200/80" />
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-28 bg-slate-200/80 rounded" />
          <div className="h-2.5 w-20 bg-slate-200/60 rounded" />
        </div>
      </div>
      <div className="space-y-2 pt-2">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="h-9 w-full bg-slate-200/70 rounded-xl" />
        ))}
      </div>
    </aside>

    {/* Main Area */}
    <div className="flex-1 flex flex-col min-w-0">
      {/* Top Navbar Skeleton */}
      <header className="h-14 border-b border-slate-200 bg-white px-4 flex items-center justify-between animate-pulse">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-slate-200/80 lg:hidden" />
          <div className="h-4 w-40 bg-slate-200/80 rounded" />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-slate-200/80" />
          <div className="w-8 h-8 rounded-lg bg-slate-200/80" />
          <div className="w-8 h-8 rounded-full bg-slate-200/80" />
        </div>
      </header>
      <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
        <DashboardSkeleton />
      </main>
    </div>
  </div>
);

export const ListSkeleton = ({ rows = 6 }) => (
  <div className="animate-pulse" aria-busy="true" aria-label="Loading list">
    {/* Mobile Card View Skeleton */}
    <div className="md:hidden divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-200/80 shrink-0" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-32 bg-slate-200/80 rounded" />
                <div className="h-3 w-24 bg-slate-200/60 rounded" />
              </div>
            </div>
            <div className="h-5 w-16 bg-slate-200/80 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="h-8 bg-slate-100 rounded-lg" />
            <div className="h-8 bg-slate-100 rounded-lg" />
          </div>
        </div>
      ))}
    </div>

    {/* Desktop Table View Skeleton */}
    <div className="hidden md:block divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-slate-200/80 shrink-0" />
            <div className="space-y-1.5 flex-1 max-w-xs">
              <div className="h-3.5 w-36 bg-slate-200/80 rounded" />
              <div className="h-2.5 w-24 bg-slate-200/60 rounded" />
            </div>
          </div>
          <div className="h-3.5 w-24 bg-slate-200/70 rounded" />
          <div className="h-3.5 w-20 bg-slate-200/70 rounded" />
          <div className="h-6 w-16 bg-slate-200/80 rounded-full" />
          <div className="h-7 w-20 bg-slate-200/70 rounded-lg" />
        </div>
      ))}
    </div>
  </div>
);

export const TableRowSkeleton = ({ cols = 7, rows = 6 }) => (
  <>
    {Array.from({ length: rows }).map((_, rIdx) => (
      <tr key={rIdx} className="animate-pulse">
        {Array.from({ length: cols }).map((__, cIdx) => (
          <td key={cIdx} className="py-3.5 px-4">
            <div
              className={`h-3.5 bg-slate-200/70 rounded ${
                cIdx === 0 ? 'w-28' : cIdx === cols - 1 ? 'w-16 ml-auto' : 'w-20'
              }`}
            />
          </td>
        ))}
      </tr>
    ))}
  </>
);

export const DetailSkeleton = () => (
  <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading details">
    <div className="clean-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-200/80 shrink-0" />
        <div className="space-y-2">
          <div className="h-5 w-44 bg-slate-200/90 rounded-lg" />
          <div className="h-3.5 w-56 bg-slate-200/70 rounded" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="h-9 w-24 bg-slate-200/80 rounded-xl" />
        <div className="h-9 w-28 bg-slate-200/80 rounded-xl" />
      </div>
    </div>

    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="clean-card p-4 space-y-2.5">
          <div className="h-3 w-24 bg-slate-200/70 rounded" />
          <div className="h-6 w-28 bg-slate-200/90 rounded-lg" />
        </div>
      ))}
    </div>

    <div className="clean-card p-5 space-y-4">
      <div className="h-4 w-40 bg-slate-200/80 rounded" />
      <ListSkeleton rows={4} />
    </div>
  </div>
);
