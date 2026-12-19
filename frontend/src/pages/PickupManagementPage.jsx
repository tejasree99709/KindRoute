import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Truck, ChevronDown } from 'lucide-react'
import { DashboardLayout } from '../components/layout/DashboardLayout.jsx'
import { SearchBar } from '../components/ui/SearchBar.jsx'
import { FilterDropdown } from '../components/ui/FilterDropdown.jsx'
import { StatusBadge } from '../components/ui/StatusBadge.jsx'
import { DataTable } from '../components/ui/DataTable.jsx'
import { Button } from '../components/ui/Button.jsx'
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx'
import { PageLoader } from '../components/ui/LoadingSpinner.jsx'
import { useNotification } from '../context/NotificationContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getAllPickups, updatePickupStatus } from '../services/pickupService.js'

const NEXT_STATUS = {
  CLAIMED:   'PICKED_UP',
  PICKED_UP: 'DELIVERED',
}
const NEXT_LABEL = {
  CLAIMED:   'Mark Picked Up',
  PICKED_UP: 'Mark Delivered',
}

function StatusUpdateButton({ pickup, onUpdate }) {
  const next = NEXT_STATUS[pickup.status]
  if (!next) return null
  return (
    <Button
      size="sm"
      variant={next === 'DELIVERED' ? 'primary' : 'teal'}
      onClick={() => onUpdate(pickup, next)}
    >
      {NEXT_LABEL[pickup.status]}
    </Button>
  )
}

export function PickupManagementPage() {
  const { user } = useAuth()
  const { addNotification } = useNotification()
  const [pickups, setPickups] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [confirm, setConfirm] = useState(null) // { pickup, newStatus }

  const load = useCallback(async () => {
    const all = await getAllPickups()
    // Volunteers see only their own; collection points and shelters see all
    const filtered = user.role === 'volunteer'
      ? all.filter(p => p.volunteerId === user.id)
      : all
    setPickups(filtered.sort((a, b) => new Date(b.claimedAt) - new Date(a.claimedAt)))
    setLoading(false)
  }, [user])

  useEffect(() => { load() }, [load])

  const displayed = useMemo(() => {
    const q = query.toLowerCase()
    return pickups.filter(p => {
      const matchQ = !query ||
        p.volunteerName.toLowerCase().includes(q) ||
        p.shelterName.toLowerCase().includes(q) ||
        p.collectionPointName.toLowerCase().includes(q) ||
        p.itemType.toLowerCase().includes(q)
      const matchS = !statusFilter || p.status === statusFilter
      return matchQ && matchS
    })
  }, [pickups, query, statusFilter])

  function requestUpdate(pickup, newStatus) {
    setConfirm({ pickup, newStatus })
  }

  async function confirmUpdate() {
    if (!confirm) return
    try {
      await updatePickupStatus(confirm.pickup.id, confirm.newStatus)
      addNotification(`Pickup updated to ${confirm.newStatus.replace('_', ' ')}`, 'success')
      load()
    } catch (err) {
      addNotification(err.message, 'error')
    } finally {
      setConfirm(null)
    }
  }

  const columns = [
    {
      key: 'volunteerName',
      header: 'Volunteer',
      render: (v) => <span className="font-medium">{v}</span>,
    },
    {
      key: 'collectionPointName',
      header: 'Collection Point',
      render: (v, row) => (
        <div>
          <div className="font-medium text-xs">{v}</div>
          <div className="text-xs text-gray-400">{row.collectionPointLocation}</div>
        </div>
      ),
    },
    {
      key: 'shelterName',
      header: 'Shelter',
      render: (v, row) => (
        <div>
          <div className="font-medium text-xs">{v}</div>
          <div className="text-xs text-gray-400">{row.shelterLocation}</div>
        </div>
      ),
    },
    {
      key: 'itemType',
      header: 'Item',
      render: v => <StatusBadge status={v} />,
    },
    {
      key: 'quantity',
      header: 'Qty',
    },
    {
      key: 'status',
      header: 'Status',
      render: v => <StatusBadge status={v} />,
    },
    {
      key: 'claimedAt',
      header: 'Claimed',
      render: v => new Date(v).toLocaleDateString('en-IN'),
    },
    {
      key: 'id',
      header: 'Action',
      render: (_, row) => <StatusUpdateButton pickup={row} onUpdate={requestUpdate} />,
    },
  ]

  const statusOptions = [
    { value: 'CLAIMED',   label: 'Claimed' },
    { value: 'PICKED_UP', label: 'Picked Up' },
    { value: 'DELIVERED', label: 'Delivered' },
  ]

  // Summary counts
  const counts = {
    CLAIMED:   pickups.filter(p => p.status === 'CLAIMED').length,
    PICKED_UP: pickups.filter(p => p.status === 'PICKED_UP').length,
    DELIVERED: pickups.filter(p => p.status === 'DELIVERED').length,
  }

  return (
    <DashboardLayout>
      {loading ? <PageLoader /> : (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Pickup Management</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Track and update donation pickup records
            </p>
          </div>

          {/* Summary strip */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Claimed',    value: counts.CLAIMED,   bg: 'bg-amber-50 border-amber-100 text-amber-700' },
              { label: 'In Transit', value: counts.PICKED_UP, bg: 'bg-teal-50 border-teal-100 text-teal-700' },
              { label: 'Delivered',  value: counts.DELIVERED, bg: 'bg-green-50 border-green-100 text-green-700' },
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
              placeholder="Search volunteer, shelter, collection point…"
              className="flex-1"
            />
            <FilterDropdown
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              placeholder="All Statuses"
              className="sm:w-44"
            />
          </div>

          <p className="text-xs text-gray-400">
            Showing {displayed.length} of {pickups.length} pickups
          </p>

          <div className="card overflow-hidden p-0">
            <DataTable
              columns={columns}
              rows={displayed}
              emptyTitle="No pickups found"
              emptyMessage="Pickups will appear here once volunteers claim donations."
              rowKey="id"
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={confirmUpdate}
        title="Update Pickup Status"
        message={confirm
          ? `Mark this pickup as "${confirm.newStatus.replace('_', ' ')}"? This action cannot be undone.`
          : ''
        }
        confirmLabel="Update Status"
      />
    </DashboardLayout>
  )
}
