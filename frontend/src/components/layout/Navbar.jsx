import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, Menu, X } from 'lucide-react'
import { Button } from '../ui/Button.jsx'

export function Navbar() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-b border-gray-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-forest-600 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-gray-900 group-hover:text-forest-700 transition-colors">
              KindRoute
            </span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-6">
            <a href="#how-it-works" className="text-sm font-medium text-gray-600 hover:text-forest-700 transition-colors">How It Works</a>
            <a href="#features" className="text-sm font-medium text-gray-600 hover:text-forest-700 transition-colors">Features</a>
            <a href="#impact" className="text-sm font-medium text-gray-600 hover:text-forest-700 transition-colors">Impact</a>
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Sign In</Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/signup')}>Get Started</Button>
          </div>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 pb-5 pt-3 flex flex-col gap-3">
          <a href="#how-it-works" className="text-sm font-medium text-gray-700 py-2" onClick={() => setOpen(false)}>How It Works</a>
          <a href="#features" className="text-sm font-medium text-gray-700 py-2" onClick={() => setOpen(false)}>Features</a>
          <a href="#impact" className="text-sm font-medium text-gray-700 py-2" onClick={() => setOpen(false)}>Impact</a>
          <Button variant="primary" onClick={() => { navigate('/signup'); setOpen(false) }}>Get Started</Button>
        </div>
      )}
    </nav>
  )
}
