import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { NotificationProvider } from './context/NotificationContext.jsx'
import { NotificationContainer } from './components/ui/Notification.jsx'
import { seedIfNeeded } from './services/seedService.js'

// Seed data synchronously before any component reads localStorage.
// This runs once at module evaluation time, before AuthProvider initializes.
seedIfNeeded()

import { LandingPage }          from './pages/LandingPage.jsx'
import { LoginPage }            from './pages/LoginPage.jsx'
import { CollectionDashboard }  from './pages/dashboards/CollectionDashboard.jsx'
import { VolunteerDashboard }   from './pages/dashboards/VolunteerDashboard.jsx'
import { ShelterDashboard }     from './pages/dashboards/ShelterDashboard.jsx'
import { InventoryPage }        from './pages/InventoryPage.jsx'
import { PickupManagementPage } from './pages/PickupManagementPage.jsx'

// Guard: redirect to /login if not authenticated.
// Guard: redirect away from /login if already authenticated.
function RequireAuth({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}

function RequireGuest({ children }) {
  const { user } = useAuth()
  if (user) {
    const dest = {
      'collection-point': '/dashboard/collection',
      'volunteer':        '/dashboard/volunteer',
      'shelter':          '/dashboard/shelter',
    }[user.role] || '/'
    return <Navigate to={dest} replace />
  }
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/"       element={<LandingPage />} />
      <Route path="/login"  element={<RequireGuest><LoginPage /></RequireGuest>} />

      <Route path="/dashboard/collection" element={<RequireAuth><CollectionDashboard /></RequireAuth>} />
      <Route path="/dashboard/volunteer"  element={<RequireAuth><VolunteerDashboard /></RequireAuth>}  />
      <Route path="/dashboard/shelter"    element={<RequireAuth><ShelterDashboard /></RequireAuth>}    />
      <Route path="/inventory"            element={<RequireAuth><InventoryPage /></RequireAuth>}        />
      <Route path="/pickups"              element={<RequireAuth><PickupManagementPage /></RequireAuth>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <AppRoutes />
          <NotificationContainer />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
