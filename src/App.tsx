import SearchResults from './pages/SearchResults'
import Login from './pages/Login'
import Register from './pages/Register'
import ReceiverDashboard from './pages/ReceiverDashboard'
import DonorDashboard from './pages/DonorDashboard'
import HospitalDashboard from './pages/HospitalDashboard'
import BloodBankDashboard from './pages/BloodBankDashboard'
import AdminDashboard from './pages/AdminDashboard'
import { useState, useEffect, type FormEvent } from 'react'
import { supabase } from './lib/supabase'
import type { BloodRequest } from './pages/ReceiverDashboard'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Droplet,
  HeartHandshake,
  Hospital,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'

function App() {
  
  const [showRegister, setShowRegister] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [showDonorDashboard, setShowDonorDashboard] = useState(false)
  const [showReceiverDashboard, setShowReceiverDashboard] = useState(false)
  const [showHospitalDashboard, setShowHospitalDashboard] = useState(false)
  const [showBloodBankDashboard, setShowBloodBankDashboard] = useState(false)
  const [showAdminDashboard, setShowAdminDashboard] = useState(false)
  const [bloodRequests, setBloodRequests] = useState<BloodRequest[]>([])
  const [showResults, setShowResults] = useState(false)
  const [searchBloodGroup, setSearchBloodGroup] = useState('O+')
  const [searchDistrict, setSearchDistrict] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [bloodGroup, setBloodGroup] = useState('All Blood Groups')
  const [location, setLocation] = useState('')
  const [checkingSession, setCheckingSession] = useState(true)
  const openDashboard = (role: string) => {
  setShowLogin(false)
  setShowRegister(false)
  setShowResults(false)

  setShowDonorDashboard(role === 'Donor')
  setShowReceiverDashboard(role === 'Receiver')
  setShowHospitalDashboard(role === 'Hospital')
  setShowBloodBankDashboard(role === 'Blood Bank')
  setShowAdminDashboard(role === 'Admin')
}

const resetDashboard = () => {
  setShowDonorDashboard(false)
  setShowReceiverDashboard(false)
  setShowHospitalDashboard(false)
  setShowBloodBankDashboard(false)
  setShowAdminDashboard(false)
}

const handleLogout = async () => {
  const { error } = await supabase.auth.signOut()

  if (error) {
    alert(error.message)
    return
  }

  resetDashboard()
  setShowLogin(false)
  setShowRegister(false)
  setShowResults(false)
}
useEffect(() => {
  let active = true

  const restoreSession = async () => {
    const { data, error } = await supabase.auth.getSession()

    if (!active) return

    if (error || !data.session) {
      setCheckingSession(false)
      return
    }

    // Supabase password recovery links establish a temporary recovery session.
    // Keep the user on Login so the password update form can be displayed.
    if (window.location.hash.includes('type=recovery')) {
      setShowLogin(true)
      setCheckingSession(false)
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, is_suspended')
      .eq('id', data.session.user.id)
      .single()

    if (!active) return

    if (profileError || !profile) {
      await supabase.auth.signOut()
      if (active) setCheckingSession(false)
      return
    }

    if (profile.is_suspended) {
      await supabase.auth.signOut()
      if (active) {
        setCheckingSession(false)
        alert('Your account has been suspended. Please contact LIFE LINK support.')
      }
      return
    }

    const validRoles = [
      'Donor',
      'Receiver',
      'Hospital',
      'Blood Bank',
      'Admin',
    ]

    if (!validRoles.includes(profile.role)) {
      await supabase.auth.signOut()
      if (active) setCheckingSession(false)
      return
    }

    openDashboard(profile.role)
    setCheckingSession(false)
  }

  void restoreSession()

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && active) {
      resetDashboard()
      setShowLogin(false)
      setShowRegister(false)
      setShowResults(false)
    }
  })

  return () => {
    active = false
    subscription.unsubscribe()
  }
}, [])

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  setSearchBloodGroup(bloodGroup)
  setSearchDistrict(location)
  setShowResults(true)
}

  const navLinks = [
    { name: 'Home', href: '#home' },
    { name: 'About Us', href: '#about' },
    { name: 'Find Blood', href: '#find-blood' },
    { name: 'Become a Donor', href: '#donate' },
  ]
  if (checkingSession) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <Droplet
          size={45}
          className="mx-auto mb-3 text-red-600 animate-pulse"
          fill="currentColor"
        />
        <p className="font-semibold text-slate-700">
          Loading LIFE LINK...
        </p>
      </div>
    </div>
  )
}
 if (showResults) {
  return (
    <SearchResults
      bloodGroup={searchBloodGroup}
      district={searchDistrict}
      onBack={() => setShowResults(false)}
    />
  )
}

if (showDonorDashboard) {
  return (
    <DonorDashboard
      onLogout={handleLogout}
      requests={bloodRequests}
      setRequests={setBloodRequests}
    />
  )
}
if (showAdminDashboard) {
  return (
    <AdminDashboard
      onLogout={handleLogout}
      requests={bloodRequests}
      setRequests={setBloodRequests}
    />
  )
}

if (showLogin) {
  return (
    <Login
      onBack={() => setShowLogin(false)}
      onRegister={() => {
        setShowLogin(false)
        setShowRegister(true)
      }}
      onDonorLogin={() => {
        openDashboard('Donor')
      }}
      onReceiverLogin={() => {
      openDashboard('Receiver') 
      }}
      onHospitalLogin={() => {
        openDashboard('Hospital')
      }}  
      onBloodBankLogin={() => {
  openDashboard('Blood Bank')
}}
onAdminLogin={() => {
  openDashboard('Admin')
  
}}
    />
  )
}


if (showRegister) {
  return (
    <Register
      onBack={() => setShowRegister(false)}
      onLogin={() => {
        setShowRegister(false)
        setShowLogin(true)
      }}
    />
  )
}
if (showReceiverDashboard) {
  return (
    <ReceiverDashboard
      onLogout={handleLogout}
      requests={bloodRequests}
      setRequests={setBloodRequests}
    />
  )
}
if (showHospitalDashboard) {
  return (
    <HospitalDashboard
      onLogout={handleLogout}
      requests={bloodRequests}
      setRequests={setBloodRequests}
    />
  )
}
if (showBloodBankDashboard) {
  return (
    <BloodBankDashboard
      onLogout={handleLogout}
      requests={bloodRequests}
      setRequests={setBloodRequests}
    />
  )
}
  return (
    <div className="min-h-screen bg-white text-slate-800">

      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">

          <a href="#home" className="flex items-center gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-600 text-white">
              <Droplet size={27} fill="white" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                LIFE <span className="text-red-600">LINK</span>
              </h1>
              <p className="text-[9px] font-semibold tracking-[2px] text-slate-500">
                CONNECTING LIVES
              </p>
            </div>
          </a>

          <div className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="text-sm font-semibold text-slate-600 transition hover:text-red-600"
              >
                {link.name}
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button
  onClick={() => setShowLogin(true)}
  className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
>
  Login
</button>
            <button
  onClick={() => setShowLogin(true)}
  className="rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-200 transition hover:bg-red-700"
>
  Emergency SOS
</button>
          </div>

          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className="rounded-lg p-2 text-slate-700 md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileMenu ? <X size={25} /> : <Menu size={25} />}
          </button>
        </nav>

        {mobileMenu && (
          <div className="border-t border-slate-100 bg-white px-5 py-4 md:hidden">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenu(false)}
                className="block border-b border-slate-100 py-3 font-semibold text-slate-700"
              >
                {link.name}
              </a>
            ))}
            <a
              href="#request"
              onClick={() => setMobileMenu(false)}
              className="mt-4 block rounded-lg bg-red-600 p-3 text-center font-bold text-white"
            >
              Emergency SOS
            </a>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <main>
        <section id="home" className="relative overflow-hidden bg-gradient-to-br from-red-50 via-white to-rose-50">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-red-100/60 blur-3xl" />
          <div className="absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-rose-100/70 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">

            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-red-100 bg-white px-4 py-2 text-sm font-semibold text-red-600 shadow-sm">
                <HeartHandshake size={17} />
                A community-powered blood network
              </div>

              <h2 className="max-w-2xl text-5xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-6xl">
                Every Drop Can
                <span className="block text-red-600">Save a Life.</span>
              </h2>

              <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
                Connecting voluntary blood donors, patients, hospitals and
                blood banks through one trusted digital platform.
                Because finding blood should never be a struggle.
              </p>

              <div className="mt-9 flex flex-col gap-4 sm:flex-row">
                <button
  onClick={() => setShowLogin(true)}
  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-7 py-4 font-bold text-white shadow-xl shadow-red-200 transition hover:-translate-y-1 hover:bg-red-700"
>
  <Droplet size={20} />
  Request Blood
  <ArrowRight size={18} />
</button>

<button
  onClick={() => setShowRegister(true)}
  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-7 py-4 font-bold text-slate-800 transition hover:border-red-300 hover:text-red-600"
>
  Become a Donor
  <HeartHandshake size={20} />
</button>
              </div>

              <div className="mt-10 flex flex-wrap gap-6 text-sm font-medium text-slate-500">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-green-600" />
                  Verified institutions
                </span>
                <span className="flex items-center gap-2">
                  <Clock3 size={18} className="text-red-600" />
                  Emergency coordination
                </span>
              </div>
            </div>

            {/* HERO VISUAL */}
            <div className="relative mx-auto w-full max-w-lg">
              <div className="rounded-[2rem] border border-white bg-white p-5 shadow-2xl shadow-red-100 sm:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">
                      LIFE LINK NETWORK
                    </p>
                    <h3 className="mt-1 text-2xl font-extrabold text-slate-900">
                      Together, We Save Lives
                    </h3>
                  </div>
                  <div className="rounded-2xl bg-red-50 p-3 text-red-600">
                    <HeartHandshake size={30} />
                  </div>
                </div>

                <div className="my-8 flex justify-center">
                  <div className="relative flex h-52 w-52 items-center justify-center rounded-full bg-red-50">
                    <div className="absolute h-40 w-40 rounded-full border-2 border-dashed border-red-200" />
                    <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-red-600 text-white shadow-xl shadow-red-200">
                      <Droplet size={65} fill="white" />
                    </div>
                    <div className="absolute left-0 top-7 rounded-xl bg-white p-3 shadow-lg">
                      <Users className="text-red-600" size={24} />
                    </div>
                    <div className="absolute right-0 top-12 rounded-xl bg-white p-3 shadow-lg">
                      <Hospital className="text-red-600" size={24} />
                    </div>
                    <div className="absolute bottom-2 left-5 rounded-xl bg-white p-3 shadow-lg">
                      <HeartHandshake className="text-red-600" size={24} />
                    </div>
                    <div className="absolute bottom-1 right-5 rounded-xl bg-white p-3 shadow-lg">
                      <ShieldCheck className="text-red-600" size={24} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-red-50 p-4">
                    <Users className="mb-2 text-red-600" size={23} />
                    <p className="font-bold text-slate-900">Donors</p>
                    <p className="text-xs text-slate-500">Volunteer network</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <Hospital className="mb-2 text-red-600" size={23} />
                    <p className="font-bold text-slate-900">Hospitals</p>
                    <p className="text-xs text-slate-500">Verified institutions</p>
                  </div>
                </div>
              </div>

              <div className="absolute -right-3 top-24 hidden rounded-xl bg-white px-4 py-3 shadow-xl sm:block">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="text-green-600" size={20} />
                  <span className="text-sm font-bold text-slate-800">
                    One connected network
                  </span>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* BLOOD SEARCH */}
        <section id="find-blood" className="relative z-10 mx-auto -mt-2 max-w-6xl px-5 py-12">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xl shadow-slate-200/60 md:p-9">
            <div className="mb-6">
              <h3 className="text-2xl font-extrabold text-slate-900">
                Find Blood Availability
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Start by selecting a blood group and your location.
              </p>
            </div>

            <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Blood Group
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 outline-none focus:border-red-500"
                >
                  <option>All Blood Groups</option>
                  <option>A+</option>
                  <option>A-</option>
                  <option>B+</option>
                  <option>B-</option>
                  <option>AB+</option>
                  <option>AB-</option>
                  <option>O+</option>
                  <option>O-</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Your Location
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 focus-within:border-red-500">
                  <MapPin size={19} className="text-red-600" />
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Enter city or district"
                    className="w-full bg-transparent px-3 py-4 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-4 font-bold text-white transition hover:bg-red-600"
                >
                  <Search size={19} />
                  Search Availability
                </button>
              </div>
            </form>
            
          
          </div>
        </section>

        {/* ABOUT */}
        <section id="about" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-bold uppercase tracking-[3px] text-red-600">
              About LIFE LINK
            </p>
            <h2 className="mt-4 text-4xl font-extrabold text-slate-900">
              Connecting People. <span className="text-red-600">Saving Lives.</span>
            </h2>
            <p className="mt-6 text-lg leading-8 text-slate-500">
              LIFE LINK aims to make emergency blood coordination simpler by
              bringing voluntary donors, receivers, hospitals and licensed
              blood banks together on a common digital platform.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 p-8 transition hover:-translate-y-1 hover:shadow-xl">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <Users size={29} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">For Donors</h3>
              <p className="mt-3 leading-7 text-slate-500">
                Register voluntarily, manage your availability and receive
                relevant emergency donation alerts.
              </p>
              <a href="#donate" className="mt-5 inline-flex items-center gap-2 font-bold text-red-600">
                Become a donor <ArrowRight size={17} />
              </a>
            </div>

            <div className="rounded-2xl border border-slate-100 p-8 transition hover:-translate-y-1 hover:shadow-xl">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <HeartHandshake size={29} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">For Receivers</h3>
              <p className="mt-3 leading-7 text-slate-500">
                Submit emergency blood requests, discover participating blood
                banks and track request progress.
              </p>
              <a href="#request" className="mt-5 inline-flex items-center gap-2 font-bold text-red-600">
                Request blood <ArrowRight size={17} />
              </a>
            </div>

            <div className="rounded-2xl border border-slate-100 p-8 transition hover:-translate-y-1 hover:shadow-xl">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <Hospital size={29} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">For Institutions</h3>
              <p className="mt-3 leading-7 text-slate-500">
                Help coordinate verified requests and maintain reliable blood
                stock information.
              </p>
              <a href="#institutions" className="mt-5 inline-flex items-center gap-2 font-bold text-red-600">
                Learn more <ArrowRight size={17} />
              </a>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="bg-slate-50 py-20">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="text-center">
              <p className="font-bold uppercase tracking-[3px] text-red-600">
                Simple Process
              </p>
              <h2 className="mt-4 text-4xl font-extrabold text-slate-900">
                How LIFE LINK Works
              </h2>
              <p className="mt-4 text-slate-500">
                A connected process for faster emergency coordination.
              </p>
            </div>

            <div className="mt-14 grid gap-8 md:grid-cols-4">
              {[
                { number: '01', title: 'Register', desc: 'Donors and institutions join the network.', icon: Users },
                { number: '02', title: 'Request', desc: 'Receiver submits an emergency blood request.', icon: Droplet },
                { number: '03', title: 'Connect', desc: 'System checks verified stock and matching donors.', icon: Activity },
                { number: '04', title: 'Coordinate', desc: 'Authorized facilities coordinate blood collection and issue.', icon: Hospital },
              ].map((step) => {
                const Icon = step.icon
                return (
                  <div key={step.number} className="relative rounded-2xl bg-white p-7 shadow-sm">
                    <span className="text-4xl font-extrabold text-red-100">
                      {step.number}
                    </span>
                    <div className="my-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                      <Icon size={27} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">{step.title}</h3>
                    <p className="mt-3 leading-7 text-slate-500">{step.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* DONOR CTA */}
        <section id="donate" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-red-600 px-7 py-14 text-center text-white md:px-16">
            <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full border-[35px] border-white/10" />
            <div className="absolute -bottom-32 -left-16 h-72 w-72 rounded-full border-[35px] border-white/10" />
            <div className="relative">
              <HeartHandshake className="mx-auto mb-5" size={48} />
              <h2 className="text-3xl font-extrabold md:text-4xl">
                Be Someone's Lifeline
              </h2>
              <p className="mx-auto mt-5 max-w-2xl leading-8 text-red-100">
                A voluntary blood donation can make a meaningful difference.
                Join our community and help connect people who need support.
              </p>
              <button
  onClick={() => setShowRegister(true)}
  className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-red-600 transition hover:bg-red-50"
>
  Register as a Donor
  <ArrowRight size={19} />
</button>
            </div>
          </div>
        </section>

        {/* REQUEST CTA */}
        <section id="request" className="mx-auto max-w-4xl px-5 pb-20 text-center">
          <div className="rounded-2xl border border-red-100 bg-red-50 p-8 md:p-12">
            <Droplet className="mx-auto text-red-600" size={40} />
            <h2 className="mt-4 text-3xl font-extrabold text-slate-900">
              Need Blood Urgently?
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Submit an emergency request through LIFE LINK. Participating
              hospitals and blood banks will be the primary source for
              verified blood availability.
            </p>
            <button
  onClick={() => setShowLogin(true)}
  className="mt-7 inline-flex items-center gap-2 rounded-xl bg-red-600 px-7 py-4 font-bold text-white hover:bg-red-700"
>
  Continue to Request
  <ArrowRight size={18} />
</button>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="bg-slate-950 px-5 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3 lg:px-8">

          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-red-600 p-2">
                <Droplet size={25} fill="white" />
              </div>
              <h2 className="text-2xl font-extrabold">
                LIFE <span className="text-red-500">LINK</span>
              </h2>
            </div>
            <p className="mt-5 max-w-sm leading-7 text-slate-400">
              One Network. Every Donor. Every Life.
              Building a connected community for emergency blood coordination.
            </p>
          </div>

          <div>
            <h3 className="mb-5 font-bold">Quick Links</h3>
            <div className="flex flex-col gap-3 text-sm text-slate-400">
              <a href="#home" className="hover:text-white">Home</a>
              <a href="#about" className="hover:text-white">About Us</a>
              <a href="#find-blood" className="hover:text-white">Find Blood</a>
              <a href="#donate" className="hover:text-white">Become a Donor</a>
            </div>
          </div>

          <div>
            <h3 className="mb-5 font-bold">Our Mission</h3>
            <p className="leading-7 text-slate-400">
              Making blood availability information and emergency donor
              coordination easier through technology and community participation.
            </p>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-7xl border-t border-slate-800 pt-6 text-center text-sm text-slate-500 lg:px-8">
          © {new Date().getFullYear()} LIFE LINK. A community-driven project.
          <p className="mt-2">
            LIFE LINK is a coordination platform, not a blood bank or medical service.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
