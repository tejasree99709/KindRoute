import React from 'react'

export function StatCard({ icon: Icon, label, value, sub, color = 'forest', trend }) {
  const colorMap = {
    forest: { bg: 'bg-forest-50', icon: 'text-forest-600', ring: 'ring-forest-100' },
    teal:   { bg: 'bg-teal-50',   icon: 'text-teal-600',   ring: 'ring-teal-100' },
    navy:   { bg: 'bg-navy-50',   icon: 'text-navy-600',   ring: 'ring-navy-100' },
    amber:  { bg: 'bg-amber-50',  icon: 'text-amber-600',  ring: 'ring-amber-100' },
    purple: { bg: 'bg-purple-50', icon: 'text-purple-600', ring: 'ring-purple-100' },
    blue:   { bg: 'bg-blue-50',   icon: 'text-blue-600',   ring: 'ring-blue-100' },
  }
  const c = colorMap[color] || colorMap.forest

  return (
    <div className="card p-5 flex items-start gap-4">
      {Icon && (
        <div className={`flex-shrink-0 w-11 h-11 rounded-xl ${c.bg} ring-1 ${c.ring} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${c.icon}`} />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide truncate">{label}</p>
        <p className="text-2xl font-bold text-gray-900 leading-tight mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5 truncate">{sub}</p>}
        {trend && (
          <p className={`text-xs font-medium mt-1 ${trend.up ? 'text-green-600' : 'text-red-500'}`}>
            {trend.up ? '▲' : '▼'} {trend.text}
          </p>
        )}
      </div>
    </div>
  )
}
