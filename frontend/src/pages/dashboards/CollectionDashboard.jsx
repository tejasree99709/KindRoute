import React, { useState, useEffect, useCallback } from 'react'
import { Package, Archive, TruckIcon, PlusCircle, AlertCircle } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx'
import { StatCard } from '../../components/ui/StatCard.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { StatusBadge } from '../../components/ui/StatusBadge.jsx'
import { DataTable } from '../../components/ui/DataTable.jsx'
import { PageLoader } from '../../components/ui/LoadingSpinner.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useNotification } from '../../context/NotificationContext.jsx'
import { getAllInventory, addDonation } from '../../services/inventoryService.js'
import { getAllPickups } from '../../services/pickupService.js'

function AddDonationModal({ open, onClose, onSuccess, collectionPoint }) {
  const [form, setForm] = useState({ itemType: 'blanket', quantity: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const { addNotification } = useNotification()

  function validate() {
    const e = {}
    if (!form.itemType) e.itemType = 'Select an item type'
    const qty = Number(form.quantity)
    if (!form.quantity) e.quantity = 'Quantity is required'
    else if (isNaN(qty) || qty <= 0) e.quantity = 'Must be a positive number'
    else if (!Number.isInteger(qty)) e.quantity = 'Must be a whole number'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      await addDonation({
        itemType: form.itemType,
        quantity: Number(form.quantity),
        collectionPointId:   collectionPoint.collectionPointId,
        collectionPointName: collectionPoint.collectionPointName,
        location:            collectionPoint.location,
        addedBy:             collectionPoint.name,
      })
      addNotification(`Successfully added ${form.quantity} ${form.itemType}(s) to inventory.`, 'success')
      setForm({ itemType: 'blanket', quantity: '', notes: '' })
      setErrors({})
      onSuccess()
      onClose()
    } catch (err) {
      addNotification(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  function set(key, val) {
    setForm(f => ({ ...f, [key]: val }))
    setErrors(e => ({ ...e, [key]: undefined }))
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Donation" size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Item Type</label>
          <select className="input-field" value={form.itemType} onChange={e => set('itemType', e.target.value)}>
            <option value="blanket">Blanket</option>
            <option value="jacket">Jacket</option>
          </select>
          {errors.itemType && <p className="text-xs text-red-500 mt-1">{errors.itemType}</p>}
        </div>
        <div>
          <label className="label">Quantity</label>
          <input
            type="number"
            min="1"
            className="input-field"
            placeholder="e.g. 20"
            value={form.quantity}
            onChange={e => set('quantity', e.target.value)}
          />
          {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity}</p>}
        </div>
        <div>
          <label className="label">Collection Point</label>
          <input type="text" className="input-field bg-gray-50" value={collectionPoint.collectionPointName} disabled />
        </div>
        <div>
          <label className="label">Location</label>
          <input type="text" className="input-field bg-gray-50" value={collectionPoint.location} disabled />
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button type="submit" className="flex-1" loading={loading}>Add Donation</Button>
        </div>
      </form>
    </Modal>
  )
}

export function CollectionDashboard() {
  const { user } = useAuth()
  const [inventory, setInventory] = useState([])
  const [pickups, setPickups] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [inv, picks] = await Promise.all([getAllInventory(), getAllPickups()])
    // Show only this collection point's inventory
    setInventory(inv.filter(i => i.collectionPointId === user.collectionPointId))
    setPickups(picks)
    setLoading(false)
  }, [user.collectionPointId])

  useEffect(() => { load() }, [load])

  const totalItems    = inventory.reduce((s, i) => s + i.totalQuantity, 0)
  const available     = inventory.reduce((s, i) => s + i.availableQuantity, 0)
  const distributed   = totalItems - available
  const blankets      = inventory.filter(i => i.itemType === 'blanket').reduce((s, i) => s + i.availableQuantity, 0)
  const jackets       = inventory.filter(i => i.itemType === 'jacket').reduce((s, i) => s + i.availableQuantity, 0)

  const recentActivity = pickups
    .filter(p => p.collectionPointName === user.collectionPointName)
    .slice().sort((a, b) => new Date(b.claimedAt) - new Date(a.claimedAt))
    .slice(0, 5)

  const invColumns = [
    { key: 'itemType', header: 'Item', render: v => <StatusBadge status={v} /> },
    { key: 'totalQuantity',     header: 'Total' },
    { key: 'availableQuantity', header: 'Available' },
    { key: 'createdAt', header: 'Added', render: v => new Date(v).toLocaleDateString('en-IN') },
  ]

  const activityColumns = [
    { key: 'volunteerName',  header: 'Volunteer' },
    { key: 'shelterName',    header: 'Shelter', render: v => <span className="truncate max-w-[140px] block">{v}</span> },
    { key: 'quantity',       header: 'Qty' },
    { key: 'itemType',       header: 'Item', render: v => <StatusBadge status={v} /> },
    { key: 'status',         header: 'Status', render: v => <StatusBadge status={v} /> },
  ]

  return (
    <DashboardLayout>
      {loading ? <PageLoader /> : (
        <div className="space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Collection Point Dashboard</h1>
              <p className="text-sm text-gray-500 mt-0.5">{user.collectionPointName} · {user.location}</p>
            </div>
            <Button onClick={() => setModalOpen(true)}>
              <PlusCircle className="w-4 h-4" />
              Add Donation
            </Button>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Package}    label="Total Donations"    value={totalItems}  color="forest" />
            <StatCard icon={Archive}    label="Available Items"    value={available}   color="teal"   />
            <StatCard icon={TruckIcon}  label="Distributed"        value={distributed} color="navy"   />
            <StatCard icon={AlertCircle} label="In Transit"        value={recentActivity.filter(p => p.status === 'PICKED_UP').length} color="amber" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Item breakdown */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Inventory Breakdown</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-xl">
                  <span className="text-sm font-medium text-indigo-700">Blankets</span>
                  <span className="text-lg font-bold text-indigo-800">{blankets}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-xl">
                  <span className="text-sm font-medium text-purple-700">Jackets</span>
                  <span className="text-lg font-bold text-purple-800">{jackets}</span>
                </div>
              </div>
            </div>

            {/* Recent activity */}
            <div className="card p-5 lg:col-span-2">
              <h3 className="font-semibold text-gray-900 mb-4">Recent Pickup Activity</h3>
              <DataTable
                columns={activityColumns}
                rows={recentActivity}
                emptyTitle="No pickups yet"
                emptyMessage="Pickups from this collection point will appear here."
                rowKey="id"
              />
            </div>
          </div>

          {/* Full inventory table */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">My Inventory</h3>
            <DataTable
              columns={invColumns}
              rows={inventory}
              emptyTitle="No inventory yet"
              emptyMessage="Use the Add Donation button to record your first donation."
              rowKey="id"
            />
          </div>
        </div>
      )}

      <AddDonationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={load}
        collectionPoint={user}
      />
    </DashboardLayout>
  )
}
