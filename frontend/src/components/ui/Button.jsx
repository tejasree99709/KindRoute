import React from 'react'
import { LoadingSpinner } from './LoadingSpinner.jsx'

const VARIANTS = {
  primary:   'btn-primary',
  secondary: 'btn-secondary',
  teal:      'btn-teal',
  danger:    'btn-danger',
  ghost:     'btn-ghost',
}

const SIZES = {
  sm: 'text-xs px-3 py-1.5 gap-1.5',
  md: '',           // default via CSS class
  lg: 'text-base px-6 py-3',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  children,
  className = '',
  ...props
}) {
  const base = VARIANTS[variant] || VARIANTS.primary
  const sz   = SIZES[size] || ''

  return (
    <button
      className={`${base} ${sz} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <LoadingSpinner size="sm" color="current" />}
      {children}
    </button>
  )
}
