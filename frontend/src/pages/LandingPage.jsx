import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapPin, ArrowRight, Package, Users, Heart, CheckCircle,
  Truck, Building2, Star, TrendingUp, Shield, Zap, Globe
} from 'lucide-react'
import { Navbar } from '../components/layout/Navbar.jsx'
import { Footer } from '../components/layout/Footer.jsx'
import { Button } from '../components/ui/Button.jsx'

function HeroSection({ onGetStarted }) {
  return (
    <section className="relative overflow-hidden pt-28 pb-20 md:pt-36 md:pb-28 bg-gradient-to-br from-white via-forest-50/40 to-teal-50/30">
      {/* Decorative circles */}
      <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-forest-100/40 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-72 h-72 rounded-full bg-teal-100/40 blur-3xl pointer-events-none" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 text-center">
        {/* Pill badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-forest-50 border border-forest-100 text-forest-700 text-sm font-medium mb-6">
          <Star className="w-3.5 h-3.5 text-forest-500" />
          India's donation routing platform
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 leading-[1.1] tracking-tight mb-6">
          Every Donation <br />
          <span className="text-forest-600">Finds Its Way.</span>
        </h1>

        <p className="max-w-2xl mx-auto text-lg text-gray-600 leading-relaxed mb-10">
          KindRoute connects collection points, volunteers, and shelters so winter
          clothing and essentials reach the people who need them — fast,
          transparently, and without waste.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Button size="lg" onClick={onGetStarted} className="shadow-lg shadow-forest-200">
            Get Started
            <ArrowRight className="w-5 h-5" />
          </Button>
          <Button variant="secondary" size="lg" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>
            See How It Works
          </Button>
        </div>

        {/* Hero stats strip */}
        <div id="impact" className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
          {[
            { label: 'Items Donated',      value: '12,400+', icon: Package   },
            { label: 'Active Volunteers',   value: '340+',    icon: Users     },
            { label: 'Shelters Served',     value: '85+',     icon: Building2 },
            { label: 'Cities Covered',      value: '22+',     icon: Globe     },
          ].map(s => (
            <div key={s.label} className="card p-4 flex flex-col items-center gap-1">
              <s.icon className="w-5 h-5 text-forest-500 mb-1" />
              <span className="text-2xl font-bold text-gray-900">{s.value}</span>
              <span className="text-xs text-gray-500 text-center">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function HowItWorksSection() {
  const steps = [
    {
      num: '01',
      icon: Package,
      title: 'Donations Are Collected',
      desc: 'Collection points register donated blankets, jackets, and other essentials into the KindRoute inventory system.',
      color: 'bg-forest-50 text-forest-600',
    },
    {
      num: '02',
      icon: Truck,
      title: 'Volunteers Claim Pickups',
      desc: 'Registered volunteers browse available donations matched against open shelter requests and claim pickup assignments.',
      color: 'bg-teal-50 text-teal-600',
    },
    {
      num: '03',
      icon: Heart,
      title: 'Shelters Receive Support',
      desc: 'Shelters post their requirements and track fulfilment in real time as volunteers complete deliveries.',
      color: 'bg-navy-50 text-navy-600',
    },
  ]

  return (
    <section id="how-it-works" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14">
          <p className="text-sm font-semibold text-teal-600 uppercase tracking-widest mb-2">The Process</p>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Simple. Transparent. Effective.</h2>
          <p className="text-gray-500 max-w-xl mx-auto">Three roles, one seamless flow — from collection point to doorstep in days.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((s, i) => (
            <div key={s.num} className="relative">
              {i < steps.length - 1 && (
                <div className="hidden md:block absolute top-10 left-full w-full h-px bg-gradient-to-r from-gray-200 to-transparent z-10 -translate-x-4" />
              )}
              <div className="card p-7 hover:shadow-card-md transition-shadow duration-200">
                <div className={`w-12 h-12 rounded-2xl ${s.color} flex items-center justify-center mb-5`}>
                  <s.icon className="w-6 h-6" />
                </div>
                <div className="text-xs font-bold text-gray-300 mb-2 tracking-widest">{s.num}</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function FeaturesSection() {
  const features = [
    { icon: TrendingUp, title: 'Real-time Inventory Tracking',  desc: 'Live visibility into what items are available, where, and how much.' },
    { icon: Shield,     title: 'Smart Claim Validation',        desc: 'Business rules prevent over-claiming and double-booking of donations.' },
    { icon: Zap,        title: 'Instant Status Updates',        desc: 'Track every pickup from CLAIMED → PICKED_UP → DELIVERED.' },
    { icon: Users,      title: 'Multi-role Collaboration',      desc: 'Collection points, volunteers, and shelters work in a shared system.' },
    { icon: Globe,      title: 'Localised for India',           desc: 'Sample data and locations across Andhra Pradesh and Telangana.' },
    { icon: CheckCircle, title: 'AWS-ready Architecture',       desc: 'Service layer designed to plug into DynamoDB + Lambda with no refactor.' },
  ]

  return (
    <section id="features" className="py-20 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14">
          <p className="text-sm font-semibold text-teal-600 uppercase tracking-widest mb-2">Platform</p>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Built for Real Impact</h2>
          <p className="text-gray-500 max-w-xl mx-auto">Every feature exists to reduce friction between surplus and need.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(f => (
            <div key={f.title} className="card p-6 hover:shadow-card-md transition-shadow duration-200">
              <div className="w-10 h-10 rounded-xl bg-forest-50 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-forest-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1.5">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CtaSection({ onGetStarted }) {
  return (
    <section className="py-20 bg-gradient-to-br from-forest-700 to-forest-900 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-teal-400 blur-3xl" />
        <div className="absolute bottom-0 left-10 w-48 h-48 rounded-full bg-white blur-3xl" />
      </div>
      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-5">
          Ready to route kindness?
        </h2>
        <p className="text-forest-200 text-lg mb-10">
          Join collection points, volunteers, and shelters across India already using KindRoute.
        </p>
        <Button
          size="lg"
          onClick={onGetStarted}
          className="bg-white text-forest-700 hover:bg-gray-50 shadow-xl"
        >
          Start for Free
          <ArrowRight className="w-5 h-5" />
        </Button>
      </div>
    </section>
  )
}

export function LandingPage() {
  const navigate = useNavigate()
  const goToSignup = () => navigate('/signup')
  const goToLogin  = () => navigate('/login')

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection onGetStarted={goToSignup} />
        <HowItWorksSection />
        <FeaturesSection />
        <CtaSection onGetStarted={goToSignup} />
      </main>
      <Footer />
    </div>
  )
}
