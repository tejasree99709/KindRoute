import React, { useState, useEffect, useCallback } from 'react'
import { Truck, Package, Building2, CheckCircle, MapPin, AlertCircle } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx'
import { StatCard } from '../../components/ui/StatCard.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { StatusBadge } from '../../components/ui/StatusBadge.jsx'
import { EmptyState } from '../../components/ui/EmptyState.jsx'
import { PageLoader } from '../../components/ui/LoadingSpinner.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useNotification } from '../../context/NotificationContext.jsx'
import { getAllInventory } from '../../services/inventoryService.js'
import { getOpenRequests } from '../../services/shelterService.js'
import { claimPickup, getPickupsByVolunteer, updatePickupStatus } from '../../services/pickupService.js'

// ---- Claim Pickup Modal ------------------------------------------------
function ClaimModal({ open, onClose, inventory, requests, volunteer, onSuccess }) {
  const [form, setForm] = useState({ inventoryId: '', requestId: '', quantity: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const { addNotification } = useNotification()

  const selectedInv = inventory.find(i => i.id === form.inventoryId)
  const selectedReq = requests.find(r => r.id === form.requestId)

  // Filter requests matching selected inventory item type
  const matchingRequests = form.inventoryId && selectedInv
    ? requests.filter(r => r.itemType === selectedInv.itemType && r.status === 'OPEN')
    : requests.filter(r => r.status === 'OPEN')

  function validate() {
    const e = {}
    if (!form.inventoryId) e.inventoryId = 'Select an inventory item'
    if (!form.requestId)   e.requestId   = 'Select a shelter request'
    const qty = Number(form.quantity)
    if (!form.quantity)    e.quantity = 'Quantity is required'
    else if (isNaN(qty) || qty <= 0) e.quantity = 'Must be positive'
    else if (!Number.isInteger(qty)) e.quantity = 'Whole numbers only'
    else {
      if (selectedInv && qty > selectedInv.availableQuantity)
        e.quantity = `Max available: ${selectedInv.availableQuantity}`
      if (selectedReq && qty > selectedReq.remainingQuantity)
        e.quantity = `Exceeds shelter need: ${selectedReq.remainingQuantity}`
    }
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      await claimPickup({
        volunteerId:             volunteer.id,
        volunteerName:           volunteer.name,
        inventoryId:             form.inventoryId,
        requestId:               form.requestId,
        itemType:                selectedInv.itemType,
        quantity:                Number(form.quantity),
        collectionPointName:     selectedInv.collectionPointName,
        collectionPointLocation: selectedInv.location,
        shelterName:             selectedReq.shelterName,
        shelterLocation:         selectedReq.location,
      })
      addNotification('Pickup claimed successfully!', 'success')
      setForm({ inventoryId: '', requestId: '', quantity: '' })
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
    setForm(f => ({ ...f, [key]: val, ...(key === 'inventoryId' ? { requestId: '', quantity: '' } : {}) }))
    setErrors(e => ({ ...e, [key]: undefined }))
  }

  return (
    <Modal open={open} onClose={onClose} title="Claim Pickup" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Info box */}
        <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
          <strong>How claiming works:</strong> your quantity will be deducted from inventory and
          credited to the shelter's requirement in one step.
        </div>

        <div>
          <label className="label">Select Inventory Item</label>
          <select className="input-field" value={form.inventoryId} onChange={e => set('inventoryId', e.target.value)}>
            <option value="">— choose —</option>
            {inventory.filter(i => i.availableQuantity > 0).map(i => (
              <option key={i.id} value={i.id}>
                {i.itemType} · {i.collectionPointName} ({i.availableQuantity} available)
              </option>
            ))}
          </select>
          {errors.inventoryId && <p className="text-xs text-red-500 mt-1">{errors.inventoryId}</p>}
          {selectedInv && (
            <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {selectedInv.location}
            </p>
          )}
        </div>

        <div>
          <label className="label">Select Shelter Request</label>
          <select className="input-field" value={form.requestId} onChange={e => set('requestId', e.target.value)}>
            <option value="">— choose —</option>
            {matchingRequests.map(r => (
              <option key={r.id} value={r.id}>
                {r.shelterName} – {r.remainingQuantity} {r.itemType}(s) needed
              </option>
            ))}
          </select>
          {errors.requestId && <p className="text-xs text-red-500 mt-1">{errors.requestId}</p>}
          {selectedReq && (
            <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {selectedReq.location}
            </p>
          )}
        </div>

        <div>
          <label className="label">Quantity to Claim</label>
          <input
            type="number" min="1"
            className="input-field"
            placeholder="Enter quantity"
            value={form.quantity}
            onChange={e => set('quantity', e.target.value)}
          />
          {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity}</p>}
          {selectedInv && selectedReq && !errors.quantity && (
            <p className="text-xs text-gray-400 mt-1">
              Max claimable: {Math.min(selectedInv.availableQuantity, selectedReq.remainingQuantity)}
            </p>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button type="submit" className="flex-1" loading={loading}>Claim Pickup</Button>
        </div>
      </form>
    </Modal>
  )
}

// ---- My Pickups Card --------------------------------------------------
function PickupCard({ pickup, onUpdateStatus }) {
  const nextStatus = { CLAIMED: 'PICKED_UP', PICKED_UP: 'DELIVERED' }[pickup.status]
  const nextLabel  = { CLAIMED: 'Mark Picked Up', PICKED_UP: 'Mark Delivered' }[pickup.status]

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-sm text-gray-900">{pickup.shelterName}</p>
          <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
            <MapPin className="w-3 h-3" /> {pickup.shelterLocation}
          </p>
        </div>
        <StatusBadge status={pickup.status} />
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
        <div><span className="text-gray-400">From:</span> {pickup.collectionPointName}</div>
        <div><span className="text-gray-400">Item:</span> <StatusBadge status={pickup.itemType} /></div>
        <div><span className="text-gray-400">Qty:</span> {pickup.quantity}</div>
        <div><span className="text-gray-400">Claimed:</span> {new Date(pickup.claimedAt).toLocaleDateString('en-IN')}</div>
      </div>
      {nextStatus && (
        <Button size="sm" variant="teal" className="w-full" onClick={() => onUpdateStatus(pickup.id, nextStatus)}>
          {nextLabel}
        </Button>
      )}
      {pickup.status === 'DELIVERED' && (
        <div className="flex items-center gap-1.5 text-green-600 text-xs font-medium">
          <CheckCircle className="w-4 h-4" /> Delivered
        </div>
      )}
    </div>
  )
}

// ---- Donation Card ---------------------------------------------------
function DonationCard({ item }) {
  return (
    <div className="card p-4 space-y-2">
      <div className="flex items-center justify-between">
        <StatusBadge status={item.itemType} />
        <span className="text-lg font-bold text-gray-900">{item.availableQuantity}</span>
      </div>
      <p className="font-medium text-sm text-gray-800">{item.collectionPointName}</p>
      <p className="text-xs text-gray-500 flex items-center gap-1">
        <MapPin className="w-3 h-3" /> {item.location}
      </p>
    </div>
  )
}

// ---- Request Card ----------------------------------------------------
function RequestCard({ req }) {
  const pct = Math.round((req.fulfilledQuantity / req.requestedQuantity) * 100)
  return (
    <div className="card p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-sm text-gray-900 leading-snug">{req.shelterName}</p>
        <StatusBadge status={req.status} />
      </div>
      <p className="text-xs text-gray-500 flex items-center gap-1">
        <MapPin className="w-3 h-3" /> {req.location}
      </p>
      <div className="text-xs text-gray-600 flex items-center justify-between">
        <span><StatusBadge status={req.itemType} /> ×{req.remainingQuantity} needed</span>
        <span className="text-gray-400">{pct}% fulfilled</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-1.5">
        <div className="bg-teal-500 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

// ---- Page ------------------------------------------------------------
export function VolunteerDashboard() {
  const { user } = useAuth()
  const { addNotification } = useNotification()
  const [inventory, setInventory] = useState([])
  const [requests, setRequests] = useState([])
  const [myPickups, setMyPickups] = useState([])
  const [loading, setLoading] = useState(true)
  const [claimOpen, setClaimOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [inv, reqs, picks] = await Promise.all([
      getAllInventory(),
      getOpenRequests(),
      getPickupsByVolunteer(user.id),
    ])
    setInventory(inv.filter(i => i.availableQuantity > 0))
    setRequests(reqs)
    setMyPickups(picks.sort((a, b) => new Date(b.claimedAt) - new Date(a.claimedAt)))
    setLoading(false)
  }, [user.id])

  useEffect(() => { load() }, [load])

  async function handleUpdateStatus(pickupId, newStatus) {
    try {
      await updatePickupStatus(pickupId, newStatus)
      addNotification(`Status updated to ${newStatus.replace('_', ' ')}`, 'success')
      load()
    } catch (err) {
      addNotification(err.message, 'error')
    }
  }

  const activePickups    = myPickups.filter(p => p.status !== 'DELIVERED')
  const completedPickups = myPickups.filter(p => p.status === 'DELIVERED')

  return (
    <DashboardLayout>
      {loading ? <PageLoader /> : (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Volunteer Dashboard</h1>
              <p className="text-sm text-gray-500 mt-0.5">{user.name} · {user.location}</p>
            </div>
            <Button onClick={() => setClaimOpen(true)} disabled={inventory.length === 0 || requests.length === 0}>
              <Truck className="w-4 h-4" />
              Claim Pickup
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Package}   label="Available Donations"  value={inventory.length}         color="forest" />
            <StatCard icon={Building2} label="Open Requests"         value={requests.length}          color="teal"   />
            <StatCard icon={Truck}     label="Active Pickups"        value={activePickups.length}     color="amber"  />
            <StatCard icon={CheckCircle} label="Completed"           value={completedPickups.length}  color="navy"   />
          </div>

          {/* Available donations */}
          <section>
            <h2 className="text-base font-semibold text-gray-800 mb-4">Available Donations</h2>
            {inventory.length === 0
              ? <EmptyState title="No donations available" message="Check back soon." />
              : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {inventory.map(item => <DonationCard key={item.id} item={item} />)}
                </div>
              )
            }
          </section>

          {/* Shelter requests */}
          <section>
            <h2 className="text-base font-semibold text-gray-800 mb-4">Open Shelter Requests</h2>
            {requests.length === 0
              ? <EmptyState title="No open requests" message="All shelter needs are met." />
              : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {requests.map(r => <RequestCard key={r.id} req={r} />)}
                </div>
              )
            }
          </section>

          {/* My active pickups */}
          <section>
            <h2 className="text-base font-semibold text-gray-800 mb-4">My Active Pickups</h2>
            {activePickups.length === 0
              ? <EmptyState icon={Truck} title="No active pickups" message="Claim a pickup above to get started." />
              : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activePickups.map(p => (
                    <PickupCard key={p.id} pickup={p} onUpdateStatus={handleUpdateStatus} />
                  ))}
                </div>
              )
            }
          </section>

          {/* Completed pickups */}
          {completedPickups.length > 0 && (
            <section>
              <h2 className="text-base font-semibold text-gray-800 mb-4">Completed Pickups</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedPickups.map(p => (
                  <PickupCard key={p.id} pickup={p} onUpdateStatus={handleUpdateStatus} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <ClaimModal
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        inventory={inventory}
        requests={requests}
        volunteer={user}
        onSuccess={load}
      />
    </DashboardLayout>
  )
}
