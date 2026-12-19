import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { MapPin, Package, Truck, Building2, ArrowRight, CheckCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { Button } from '../components/ui/Button.jsx'

const ROLES = [
  {
    id: 'collection-point',
    label: 'Collection Point',
    description: 'Manage donated items, update inventory, and track outgoing donations.',
    icon: Package,
    color: 'border-forest-200 hover:border-forest-400 hover:bg-forest-50',
    selectedColor: 'border-forest-500 bg-forest-50 ring-2 ring-forest-200',
    iconBg: 'bg-forest-100 text-forest-700',
    demo: 'Ramesh Kumar · Community Collection Center, Bhimavaram',
  },
  {
    id: 'volunteer',
    label: 'Volunteer',
    description: 'Browse available donations, claim pickups, and deliver to shelters.',
    icon: Truck,
    color: 'border-teal-200 hover:border-teal-400 hover:bg-teal-50',
    selectedColor: 'border-teal-500 bg-teal-50 ring-2 ring-teal-200',
    iconBg: 'bg-teal-100 text-teal-700',
    demo: 'Anjali Nair · Hyderabad, Telangana',
  },
  {
    id: 'shelter',
    label: 'Shelter',
    description: 'Post requirements, track fulfilment, and receive donations from volunteers.',
    icon: Building2,
    color: 'border-navy-200 hover:border-navy-400 hover:bg-navy-50',
    selectedColor: 'border-navy-500 bg-navy-50 ring-2 ring-navy-200',
    iconBg: 'bg-navy-100 text-navy-700',
    demo: 'Shelter A – New Life Home · Bhimavaram',
  },
]

const REDIRECT = {
  'collection-point': '/dashboard/collection',
  'volunteer':        '/dashboard/volunteer',
  'shelter':          '/dashboard/shelter',
}

export function LoginPage() {
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleLogin() {
    if (!selected) return
    setLoading(true)
    await new Promise(r => setTimeout(r, 600)) // simulate latency
    login(selected)
    navigate(REDIRECT[selected])
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-forest-50/20 to-teal-50/20 flex flex-col">
      {/* Header */}
      <div className="px-6 py-5">
        <Link to="/" className="inline-flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-forest-600 flex items-center justify-center">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-gray-900 group-hover:text-forest-700 transition-colors">KindRoute</span>
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 pb-10">
        <div className="w-full max-w-lg">
          {/* Card */}
          <div className="card-md p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome back</h1>
              <p className="text-gray-500 text-sm">
                Select your role to access your dashboard. This is a demo — no password required.
              </p>
            </div>

            <div className="space-y-3 mb-7">
              {ROLES.map(role => (
                <button
                  key={role.id}
                  onClick={() => setSelected(role.id)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-150 ${
                    selected === role.id ? role.selectedColor : role.color
                  } border`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${role.iconBg}`}>
                      <role.icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-900 text-sm">{role.label}</span>
                        {selected === role.id && (
                          <CheckCircle className="w-4 h-4 text-forest-600 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 leading-snug">{role.description}</p>
                      <p className="text-xs text-gray-400 mt-1 font-medium">Demo: {role.demo}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <Button
              className="w-full"
              disabled={!selected}
              loading={loading}
              onClick={handleLogin}
            >
              Enter Dashboard
              <ArrowRight className="w-4 h-4" />
            </Button>

            <p className="text-center text-xs text-gray-400 mt-5">
              Demo mode — data persists in your browser's localStorage.{' '}
              <Link to="/" className="text-forest-600 hover:underline">Back to home</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
