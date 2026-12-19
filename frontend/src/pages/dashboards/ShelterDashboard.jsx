import React, { useState, useEffect, useCallback } from 'react'
import { Building2, Package, CheckCircle, Clock, PlusCircle, MapPin } from 'lucide-react'
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx'
import { StatCard } from '../../components/ui/StatCard.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { StatusBadge } from '../../components/ui/StatusBadge.jsx'
import { EmptyState } from '../../components/ui/EmptyState.jsx'
import { PageLoader } from '../../components/ui/LoadingSpinner.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useNotification } from '../../context/NotificationContext.jsx'
import { getRequestsByShelterId, createRequest } from '../../services/shelterService.js'

// ---- Create Request Modal --------------------------------------------
function CreateRequestModal({ open, onClose, onSuccess, shelter }) {
  const [form, setForm] = useState({ itemType: 'blanket', quantity: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const { addNotification } = useNotification()

  function validate() {
    const e = {}
    if (!form.itemType) e.itemType = 'Select an item type'
    const qty = Number(form.quantity)
    if (!form.quantity)         e.quantity = 'Quantity is required'
    else if (isNaN(qty) || qty <= 0) e.quantity = 'Must be positive'
    else if (!Number.isInteger(qty)) e.quantity = 'Whole numbers only'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      await createRequest({
        shelterId:         shelter.shelterId,
        shelterName:       shelter.name,
        location:          shelter.location,
        itemType:          form.itemType,
        requestedQuantity: Number(form.quantity),
        notes:             form.notes,
      })
      addNotification(`Request for ${form.quantity} ${form.itemType}(s) created.`, 'success')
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
    <Modal open={open} onClose={onClose} title="Create Shelter Request" size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Item Type Needed</label>
          <select className="input-field" value={form.itemType} onChange={e => set('itemType', e.target.value)}>
            <option value="blanket">Blanket</option>
            <option value="jacket">Jacket</option>
          </select>
        </div>
        <div>
          <label className="label">Quantity Required</label>
          <input
            type="number" min="1" className="input-field" placeholder="e.g. 15"
            value={form.quantity} onChange={e => set('quantity', e.target.value)}
          />
          {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity}</p>}
        </div>
        <div>
          <label className="label">Shelter</label>
          <input type="text" className="input-field bg-gray-50" value={shelter.name} disabled />
        </div>
        <div>
          <label className="label">Notes (optional)</label>
          <textarea
            className="input-field resize-none" rows={2}
            placeholder="e.g. Urgent – winter camp"
            value={form.notes} onChange={e => set('notes', e.target.value)}
          />
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button type="submit" className="flex-1" loading={loading}>Create Request</Button>
        </div>
      </form>
    </Modal>
  )
}

// ---- Request Card ---------------------------------------------------
function RequestCard({ req }) {
  const pct = req.requestedQuantity > 0
    ? Math.round((req.fulfilledQuantity / req.requestedQuantity) * 100)
    : 0

  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <StatusBadge status={req.itemType} />
            <StatusBadge status={req.status} />
          </div>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
            <MapPin className="w-3 h-3" /> {req.location}
          </p>
        </div>
        <span className="text-2xl font-bold text-gray-900">{req.remainingQuantity}</span>
      </div>

      <div className="text-xs text-gray-500 grid grid-cols-3 gap-2">
        <div className="text-center bg-gray-50 rounded-lg p-2">
          <div className="font-semibold text-gray-800">{req.requestedQuantity}</div>
          <div>Requested</div>
        </div>
        <div className="text-center bg-green-50 rounded-lg p-2">
          <div className="font-semibold text-green-700">{req.fulfilledQuantity}</div>
          <div>Fulfilled</div>
        </div>
        <div className="text-center bg-amber-50 rounded-lg p-2">
          <div className="font-semibold text-amber-700">{req.remainingQuantity}</div>
          <div>Remaining</div>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Fulfilment progress</span>
          <span>{pct}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${pct === 100 ? 'bg-green-500' : 'bg-teal-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {req.notes && (
        <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2 leading-relaxed">{req.notes}</p>
      )}

      <p className="text-xs text-gray-400">
        Created: {new Date(req.createdAt).toLocaleDateString('en-IN')}
      </p>
    </div>
  )
}

// ---- Page -----------------------------------------------------------
export function ShelterDashboard() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const reqs = await getRequestsByShelterId(user.shelterId)
    setRequests(reqs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))
    setLoading(false)
  }, [user.shelterId])

  useEffect(() => { load() }, [load])

  const totalRequested  = requests.reduce((s, r) => s + r.requestedQuantity, 0)
  const totalFulfilled  = requests.reduce((s, r) => s + r.fulfilledQuantity, 0)
  const totalPending    = requests.reduce((s, r) => s + r.remainingQuantity, 0)
  const openCount       = requests.filter(r => r.status === 'OPEN').length
  const fulfilledCount  = requests.filter(r => r.status === 'FULFILLED').length

  return (
    <DashboardLayout>
      {loading ? <PageLoader /> : (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Shelter Dashboard</h1>
              <p className="text-sm text-gray-500 mt-0.5">{user.name} · {user.location}</p>
            </div>
            <Button onClick={() => setModalOpen(true)}>
              <PlusCircle className="w-4 h-4" />
              Create Request
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Package}      label="Total Requested"   value={totalRequested}  color="forest" />
            <StatCard icon={CheckCircle}  label="Fulfilled"         value={totalFulfilled}  color="teal"   />
            <StatCard icon={Clock}        label="Pending"           value={totalPending}    color="amber"  />
            <StatCard icon={Building2}    label="Open Requests"     value={openCount}       color="blue"   />
          </div>

          {/* Requests */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-800">My Requests</h2>
              {fulfilledCount > 0 && (
                <span className="text-xs text-green-600 font-medium bg-green-50 px-2.5 py-1 rounded-full border border-green-100">
                  {fulfilledCount} fully fulfilled
                </span>
              )}
            </div>
            {requests.length === 0
              ? (
                <EmptyState
                  title="No requests yet"
                  message="Create your first shelter request to start receiving donations."
                  action={<Button size="sm" onClick={() => setModalOpen(true)}>Create Request</Button>}
                />
              )
              : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {requests.map(r => <RequestCard key={r.id} req={r} />)}
                </div>
              )
            }
          </section>
        </div>
      )}

      <CreateRequestModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={load}
        shelter={user}
      />
    </DashboardLayout>
  )
}
