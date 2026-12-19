import React, { useState, useEffect } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import {
  MapPin, Package, Truck, Building2,
  Eye, EyeOff, ArrowRight, CheckCircle, UserPlus, LogIn,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { Button } from '../components/ui/Button.jsx'

// ── Role config ──────────────────────────────────────────────────────────────

const ROLES = [
  {
    id:    'collection-point',
    label: 'Collection Point',
    desc:  'Manage donated items and track outgoing inventory.',
    Icon:  Package,
    ring:  'ring-forest-400',
    sel:   'border-forest-500 bg-forest-50',
    idle:  'border-gray-200 hover:border-forest-300 hover:bg-forest-50/40',
    iconBg:'bg-forest-100 text-forest-700',
  },
  {
    id:    'volunteer',
    label: 'Volunteer',
    desc:  'Claim pickups and deliver donations to shelters.',
    Icon:  Truck,
    ring:  'ring-teal-400',
    sel:   'border-teal-500 bg-teal-50',
    idle:  'border-gray-200 hover:border-teal-300 hover:bg-teal-50/40',
    iconBg:'bg-teal-100 text-teal-700',
  },
  {
    id:    'shelter',
    label: 'Shelter',
    desc:  'Post requirements and receive donated items.',
    Icon:  Building2,
    ring:  'ring-navy-400',
    sel:   'border-navy-500 bg-navy-50',
    idle:  'border-gray-200 hover:border-navy-300 hover:bg-navy-50/40',
    iconBg:'bg-navy-100 text-navy-700',
  },
]

const REDIRECT = {
  'collection-point': '/dashboard/collection',
  'volunteer':        '/dashboard/volunteer',
  'shelter':          '/dashboard/shelter',
}

// ── Small helpers ────────────────────────────────────────────────────────────

function PasswordInput({ value, onChange, placeholder = 'Password', name }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={name === 'password' ? 'current-password' : 'new-password'}
        className="input-field pr-10"
      />
      <button
        type="button"
        onClick={() => setShow(s => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        tabIndex={-1}
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  )
}

function FieldError({ msg }) {
  if (!msg) return null
  return <p className="text-xs text-red-500 mt-1">{msg}</p>
}

// ── Sign In form ─────────────────────────────────────────────────────────────

function SignInForm({ onSwitch }) {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const [form, setForm]     = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [globalErr, setGlobalErr] = useState('')

  function set(k, v) {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: '' }))
    setGlobalErr('')
  }

  function validate() {
    const e = {}
    if (!form.email.trim())    e.email    = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email'
    if (!form.password)        e.password = 'Password is required'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setLoading(true)
    try {
      const user = login(form.email, form.password)
      navigate(REDIRECT[user.role])
    } catch (err) {
      setGlobalErr(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label className="label">Email address</label>
        <input
          type="email" placeholder="you@example.com" autoComplete="email"
          className="input-field"
          value={form.email} onChange={e => set('email', e.target.value)}
        />
        <FieldError msg={errors.email} />
      </div>

      <div>
        <label className="label">Password</label>
        <PasswordInput
          name="password" value={form.password}
          onChange={e => set('password', e.target.value)}
        />
        <FieldError msg={errors.password} />
      </div>

      {globalErr && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">
          {globalErr}
        </div>
      )}

      <Button type="submit" className="w-full" loading={loading}>
        Sign In <ArrowRight className="w-4 h-4" />
      </Button>

      <p className="text-center text-sm text-gray-500">
        Don't have an account?{' '}
        <button type="button" onClick={onSwitch} className="text-forest-600 font-semibold hover:underline">
          Create one
        </button>
      </p>
    </form>
  )
}

// ── Sign Up form ─────────────────────────────────────────────────────────────

const EMPTY_SIGNUP = {
  name: '', email: '', password: '', confirm: '',
  role: '',
  // collection-point
  collectionPointName: '', location: '',
  // shelter
  shelterName: '',
}

function SignUpForm({ onSwitch }) {
  const { register } = useAuth()
  const navigate     = useNavigate()
  const [form, setForm]     = useState(EMPTY_SIGNUP)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [globalErr, setGlobalErr] = useState('')

  function set(k, v) {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: '' }))
    setGlobalErr('')
  }

  function validate() {
    const e = {}
    if (!form.name.trim())     e.name     = 'Full name is required'
    if (!form.email.trim())    e.email    = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email'
    if (!form.password)        e.password = 'Password is required'
    else if (form.password.length < 6) e.password = 'At least 6 characters'
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match'
    if (!form.role)            e.role     = 'Select a role'
    if (form.role === 'collection-point' && !form.collectionPointName.trim())
      e.collectionPointName = 'Collection point name is required'
    if (form.role === 'shelter' && !form.shelterName.trim())
      e.shelterName = 'Shelter name is required'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setLoading(true)
    try {
      const user = register({
        name:                form.name,
        email:               form.email,
        password:            form.password,
        role:                form.role,
        collectionPointName: form.collectionPointName,
        shelterName:         form.shelterName,
        location:            form.location,
      })
      navigate(REDIRECT[user.role])
    } catch (err) {
      setGlobalErr(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>

      {/* Role selector */}
      <div>
        <label className="label">I am a…</label>
        <div className="grid grid-cols-3 gap-2">
          {ROLES.map(r => (
            <button
              key={r.id} type="button"
              onClick={() => set('role', r.id)}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-center
                ${form.role === r.id
                  ? `${r.sel} ring-2 ${r.ring}`
                  : r.idle
                }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${r.iconBg}`}>
                <r.Icon className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-gray-800 leading-tight">{r.label}</span>
              {form.role === r.id && <CheckCircle className="w-3.5 h-3.5 text-forest-600" />}
            </button>
          ))}
        </div>
        <FieldError msg={errors.role} />
      </div>

      {/* Common fields */}
      <div>
        <label className="label">Full name</label>
        <input type="text" placeholder="Your full name" autoComplete="name"
          className="input-field" value={form.name}
          onChange={e => set('name', e.target.value)} />
        <FieldError msg={errors.name} />
      </div>

      <div>
        <label className="label">Email address</label>
        <input type="email" placeholder="you@example.com" autoComplete="email"
          className="input-field" value={form.email}
          onChange={e => set('email', e.target.value)} />
        <FieldError msg={errors.email} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Password</label>
          <PasswordInput name="new-password" value={form.password}
            onChange={e => set('password', e.target.value)} />
          <FieldError msg={errors.password} />
        </div>
        <div>
          <label className="label">Confirm</label>
          <PasswordInput name="confirm-password" value={form.confirm}
            placeholder="Repeat password"
            onChange={e => set('confirm', e.target.value)} />
          <FieldError msg={errors.confirm} />
        </div>
      </div>

      {/* Role-specific fields */}
      {form.role === 'collection-point' && (
        <>
          <div>
            <label className="label">Collection Point Name</label>
            <input type="text" placeholder="e.g. Community Collection Center"
              className="input-field" value={form.collectionPointName}
              onChange={e => set('collectionPointName', e.target.value)} />
            <FieldError msg={errors.collectionPointName} />
          </div>
          <div>
            <label className="label">City / Location</label>
            <input type="text" placeholder="e.g. Bhimavaram, Andhra Pradesh"
              className="input-field" value={form.location}
              onChange={e => set('location', e.target.value)} />
          </div>
        </>
      )}

      {form.role === 'volunteer' && (
        <div>
          <label className="label">Your City / Location</label>
          <input type="text" placeholder="e.g. Hyderabad, Telangana"
            className="input-field" value={form.location}
            onChange={e => set('location', e.target.value)} />
        </div>
      )}

      {form.role === 'shelter' && (
        <>
          <div>
            <label className="label">Shelter Name</label>
            <input type="text" placeholder="e.g. New Life Home"
              className="input-field" value={form.shelterName}
              onChange={e => set('shelterName', e.target.value)} />
            <FieldError msg={errors.shelterName} />
          </div>
          <div>
            <label className="label">City / Location</label>
            <input type="text" placeholder="e.g. Vijayawada, Andhra Pradesh"
              className="input-field" value={form.location}
              onChange={e => set('location', e.target.value)} />
          </div>
        </>
      )}

      {globalErr && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">
          {globalErr}
        </div>
      )}

      <Button type="submit" className="w-full" loading={loading}>
        Create Account <UserPlus className="w-4 h-4" />
      </Button>

      <p className="text-center text-sm text-gray-500">
        Already have an account?{' '}
        <button type="button" onClick={onSwitch} className="text-forest-600 font-semibold hover:underline">
          Sign in
        </button>
      </p>
    </form>
  )
}

// ── Page shell ───────────────────────────────────────────────────────────────

const DASHBOARD = {
  'collection-point': '/dashboard/collection',
  'volunteer':        '/dashboard/volunteer',
  'shelter':          '/dashboard/shelter',
}

export function LoginPage() {
  const location  = useLocation()
  const navigate  = useNavigate()
  const { user, logout } = useAuth()

  // Open the signup tab when the user arrives via /signup
  const [mode, setMode] = useState(
    location.pathname === '/signup' ? 'signup' : 'signin'
  )

  // If a session is already active show a "you are logged in" banner instead
  // of silently redirecting — this lets users choose to stay or switch account.
  if (user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-forest-50/20 to-teal-50/20 flex flex-col">
        <div className="px-6 py-5">
          <Link to="/" className="inline-flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-forest-600 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900 group-hover:text-forest-700 transition-colors">KindRoute</span>
          </Link>
        </div>
        <div className="flex-1 flex items-center justify-center px-4 pb-10">
          <div className="w-full max-w-md card-md p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-forest-100 flex items-center justify-center mx-auto text-xl font-bold text-forest-700">
              {user.avatar}
            </div>
            <div>
              <p className="text-lg font-semibold text-gray-900">You're already signed in</p>
              <p className="text-sm text-gray-500 mt-1">Signed in as <strong>{user.name}</strong></p>
            </div>
            <div className="flex flex-col gap-3">
              <Button onClick={() => navigate(DASHBOARD[user.role] || '/')}>
                Go to my Dashboard <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="secondary" onClick={() => { logout() }}>
                Sign out and use a different account
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-forest-50/20 to-teal-50/20 flex flex-col">
      {/* Top bar */}
      <div className="px-6 py-5">
        <Link to="/" className="inline-flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-forest-600 flex items-center justify-center">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-gray-900 group-hover:text-forest-700 transition-colors">
            KindRoute
          </span>
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 pb-10">
        <div className="w-full max-w-md">
          <div className="card-md p-8">

            {/* Tab switcher */}
            <div className="flex rounded-xl bg-gray-100 p-1 mb-7">
              {[
                { key: 'signin', label: 'Sign In',  Icon: LogIn   },
                { key: 'signup', label: 'Sign Up',  Icon: UserPlus },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMode(tab.key)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all duration-150
                    ${mode === tab.key
                      ? 'bg-white text-forest-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <tab.Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Heading */}
            <div className="mb-6">
              <h1 className="text-xl font-bold text-gray-900">
                {mode === 'signin' ? 'Welcome back' : 'Create your account'}
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {mode === 'signin'
                  ? 'Sign in to access your KindRoute dashboard.'
                  : 'Join KindRoute and start making a difference.'}
              </p>
            </div>

            {mode === 'signin'
              ? <SignInForm onSwitch={() => setMode('signup')} />
              : <SignUpForm onSwitch={() => setMode('signin')} />
            }
          </div>

          <p className="text-center text-xs text-gray-400 mt-5">
            Accounts are stored in your browser.{' '}
            <Link to="/" className="text-forest-600 hover:underline">Back to home</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
