import React, { useState, useEffect, useMemo } from 'react'
import { Package, MapPin, TrendingDown } from 'lucide-react'
import { DashboardLayout } from '../components/layout/DashboardLayout.jsx'
import { SearchBar } from '../components/ui/SearchBar.jsx'
import { FilterDropdown } from '../components/ui/FilterDropdown.jsx'
import { StatusBadge } from '../components/ui/StatusBadge.jsx'
import { EmptyState } from '../components/ui/EmptyState.jsx'
import { PageLoader } from '../components/ui/LoadingSpinner.jsx'
import { getAllInventory } from '../services/inventoryService.js'
import { COLLECTION_POINTS } from '../data/mockData.js'

function InventoryCard({ item }) {
  const pct = item.totalQuantity > 0
    ? Math.round((item.availableQuantity / item.totalQuantity) * 100)
    : 0
  const lowStock = item.availableQuantity < 5

  return (
    <div className="card p-5 space-y-3 hover:shadow-card-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div>
          <StatusBadge status={item.itemType} />
          {lowStock && (
            <span className="ml-2 inline-flex items-center gap-1 text-xs text-red-600 font-medium">
              <TrendingDown className="w-3 h-3" /> Low stock
            </span>
          )}
        </div>
        <span className={`text-2xl font-bold ${lowStock ? 'text-red-600' : 'text-gray-900'}`}>
          {item.availableQuantity}
        </span>
      </div>

      <div>
        <p className="font-semibold text-gray-900 text-sm">{item.collectionPointName}</p>
        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
          <MapPin className="w-3 h-3" /> {item.location}
        </p>
      </div>

      <div className="text-xs text-gray-500 flex justify-between">
        <span>Total donated: {item.totalQuantity}</span>
        <span>Distributed: {item.totalQuantity - item.availableQuantity}</span>
      </div>

      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Available</span>
          <span>{pct}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-1.5">
          <div
            className={`h-1.5 rounded-full transition-all ${lowStock ? 'bg-red-400' : 'bg-forest-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <p className="text-xs text-gray-400">Added by {item.addedBy} · {new Date(item.createdAt).toLocaleDateString('en-IN')}</p>
    </div>
  )
}

export function InventoryPage() {
  const [all, setAll] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [cpFilter, setCpFilter] = useState('')

  useEffect(() => {
    getAllInventory().then(data => { setAll(data); setLoading(false) })
  }, [])

  const filtered = useMemo(() => {
    return all.filter(item => {
      const q = query.toLowerCase()
      const matchQuery = !query ||
        item.collectionPointName.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.itemType.toLowerCase().includes(q)
      const matchType = !typeFilter || item.itemType === typeFilter
      const matchCp   = !cpFilter   || item.collectionPointId === cpFilter
      return matchQuery && matchType && matchCp
    })
  }, [all, query, typeFilter, cpFilter])

  const totals = useMemo(() => ({
    all:      all.reduce((s, i) => s + i.availableQuantity, 0),
    blankets: all.filter(i => i.itemType === 'blanket').reduce((s, i) => s + i.availableQuantity, 0),
    jackets:  all.filter(i => i.itemType === 'jacket').reduce((s, i) => s + i.availableQuantity, 0),
  }), [all])

  const cpOptions = COLLECTION_POINTS.map(cp => ({ value: cp.id, label: cp.name }))

  return (
    <DashboardLayout>
      {loading ? <PageLoader /> : (
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
            <p className="text-sm text-gray-500 mt-0.5">All available donations across collection points</p>
          </div>

          {/* Summary strip */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Available', value: totals.all,      bg: 'bg-forest-50 border-forest-100 text-forest-700' },
              { label: 'Blankets',        value: totals.blankets, bg: 'bg-indigo-50 border-indigo-100 text-indigo-700' },
              { label: 'Jackets',         value: totals.jackets,  bg: 'bg-purple-50 border-purple-100 text-purple-700' },
            ].map(s => (
              <div key={s.label} className={`rounded-xl border p-4 text-center ${s.bg}`}>
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-xs font-medium mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search by name, location or type…"
              className="flex-1"
            />
            <FilterDropdown
              value={typeFilter}
              onChange={setTypeFilter}
              options={[{ value: 'blanket', label: 'Blankets' }, { value: 'jacket', label: 'Jackets' }]}
              placeholder="All Types"
              className="sm:w-44"
            />
            <FilterDropdown
              value={cpFilter}
              onChange={setCpFilter}
              options={cpOptions}
              placeholder="All Collection Points"
              className="sm:w-56"
            />
          </div>

          {/* Results count */}
          <p className="text-xs text-gray-400">
            Showing {filtered.length} of {all.length} items
          </p>

          {/* Grid */}
          {filtered.length === 0
            ? <EmptyState icon={Package} title="No items match your filters" message="Try adjusting your search or filter criteria." />
            : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filtered.map(item => <InventoryCard key={item.id} item={item} />)}
              </div>
            )
          }
        </div>
      )}
    </DashboardLayout>
  )
}
