import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  MapPin, LayoutDashboard, Package, Truck, ClipboardList,
  LogOut, ChevronLeft, ChevronRight, Menu, X
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'

const NAV_BY_ROLE = {
  'collection-point': [
    { to: '/dashboard/collection',  label: 'Dashboard',   Icon: LayoutDashboard },
    { to: '/inventory',             label: 'Inventory',   Icon: Package },
    { to: '/pickups',               label: 'Pickups',     Icon: Truck },
  ],
  'volunteer': [
    { to: '/dashboard/volunteer',   label: 'Dashboard',   Icon: LayoutDashboard },
    { to: '/inventory',             label: 'Inventory',   Icon: Package },
    { to: '/pickups',               label: 'My Pickups',  Icon: Truck },
  ],
  'shelter': [
    { to: '/dashboard/shelter',     label: 'Dashboard',   Icon: LayoutDashboard },
    { to: '/pickups',               label: 'Pickups',     Icon: Truck },
    { to: '/inventory',             label: 'Inventory',   Icon: Package },
  ],
}

function NavItem({ to, label, Icon, collapsed }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
         ${isActive
           ? 'bg-forest-600 text-white shadow-sm'
           : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
         }`
      }
      title={collapsed ? label : undefined}
    >
      <Icon className="w-4.5 h-4.5 flex-shrink-0 w-5 h-5" />
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  )
}

export function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const navItems = user ? (NAV_BY_ROLE[user.role] || []) : []

  function handleLogout() {
    logout()
    navigate('/')
  }

  const ROLE_LABEL = {
    'collection-point': 'Collection Point',
    'volunteer': 'Volunteer',
    'shelter': 'Shelter',
  }

  const SidebarContent = (
    <div className={`flex flex-col h-full ${collapsed ? 'w-16' : 'w-60'} transition-all duration-200`}>
      {/* Logo */}
      <div className={`flex items-center gap-2.5 px-3 py-5 ${collapsed ? 'justify-center' : ''}`}>
        <div className="w-8 h-8 rounded-lg bg-forest-600 flex items-center justify-center flex-shrink-0">
          <MapPin className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <span className="text-base font-bold text-gray-900">KindRoute</span>
        )}
      </div>

      {/* User pill */}
      {user && !collapsed && (
        <div className="mx-3 mb-5 px-3 py-2.5 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-forest-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
              {user.avatar}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800 truncate">{user.name}</p>
              <p className="text-xs text-gray-500 truncate">{ROLE_LABEL[user.role]}</p>
            </div>
          </div>
        </div>
      )}
      {user && collapsed && (
        <div className="flex justify-center mb-4">
          <div className="w-8 h-8 rounded-full bg-forest-600 text-white flex items-center justify-center text-xs font-bold">
            {user.avatar}
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map(item => (
          <NavItem key={item.to} {...item} collapsed={collapsed} />
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-3 pb-5 space-y-1">
        <button
          onClick={handleLogout}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors ${collapsed ? 'justify-center' : ''}`}
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && 'Logout'}
        </button>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-gray-400 hover:bg-gray-100 transition-colors ${collapsed ? 'justify-center' : ''}`}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col bg-white border-r border-gray-100 shadow-sm min-h-screen sticky top-0">
        {SidebarContent}
      </aside>

      {/* Mobile: hamburger button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-xl shadow-md border border-gray-100"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5 text-gray-700" />
      </button>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="lg:hidden fixed left-0 top-0 bottom-0 z-50 bg-white shadow-xl flex flex-col w-64">
            <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-forest-600 flex items-center justify-center">
                  <MapPin className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="font-bold text-gray-900">KindRoute</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map(item => (
                <NavItem key={item.to} {...item} collapsed={false} />
              ))}
            </div>
            <div className="px-3 pb-4 border-t border-gray-100 pt-3">
              <button
                onClick={() => { handleLogout(); setMobileOpen(false) }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                Logout
              </button>
            </div>
          </aside>
        </>
      )}
    </>
  )
}
