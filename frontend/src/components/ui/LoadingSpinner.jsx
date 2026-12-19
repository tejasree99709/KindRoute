import React from 'react'

const SIZES = {
  sm: 'w-4 h-4 border-2',
  md: 'w-6 h-6 border-2',
  lg: 'w-10 h-10 border-3',
}

export function LoadingSpinner({ size = 'md', color = 'forest', className = '' }) {
  const sz = SIZES[size] || SIZES.md
  const colorClass = color === 'current'
    ? 'border-current border-t-transparent'
    : 'border-forest-200 border-t-forest-600'

  return (
    <span
      className={`inline-block ${sz} rounded-full border-solid animate-spin ${colorClass} ${className}`}
      role="status"
      aria-label="Loading"
    />
  )
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <div className="text-center">
        <LoadingSpinner size="lg" />
        <p className="mt-3 text-sm text-gray-500">Loading…</p>
      </div>
    </div>
  )
}
