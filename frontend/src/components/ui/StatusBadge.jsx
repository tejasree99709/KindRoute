import React from 'react'

const STATUS_CONFIG = {
  OPEN:       { label: 'Open',       classes: 'bg-blue-50 text-blue-700 border-blue-200' },
  CLAIMED:    { label: 'Claimed',    classes: 'bg-amber-50 text-amber-700 border-amber-200' },
  PICKED_UP:  { label: 'Picked Up',  classes: 'bg-teal-50 text-teal-700 border-teal-200' },
  DELIVERED:  { label: 'Delivered',  classes: 'bg-green-50 text-green-700 border-green-200' },
  FULFILLED:  { label: 'Fulfilled',  classes: 'bg-green-50 text-green-700 border-green-200' },
  CANCELLED:  { label: 'Cancelled',  classes: 'bg-red-50 text-red-700 border-red-200' },
  PENDING:    { label: 'Pending',    classes: 'bg-orange-50 text-orange-700 border-orange-200' },
  blanket:    { label: 'Blanket',    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  jacket:     { label: 'Jacket',     classes: 'bg-purple-50 text-purple-700 border-purple-200' },
}

export function StatusBadge({ status, className = '' }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    classes: 'bg-gray-50 text-gray-700 border-gray-200',
  }
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.classes} ${className}`}
    >
      {cfg.label}
    </span>
  )
}
