import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { BloodRequest } from './ReceiverDashboard'
import {
  Activity,
  AlertTriangle,
  Boxes,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  Droplet,
  FileBarChart,
  HeartHandshake,
  History,
  LayoutDashboard,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Truck,
  XCircle,
} from 'lucide-react'

type BloodBankDashboardProps = {
  onLogout: () => void
  requests: BloodRequest[]
  setRequests: React.Dispatch<React.SetStateAction<BloodRequest[]>>
}

type InventoryBatch = {
  id: string
  bloodGroup: string
  component: string
  units: number
  collectionDate: string
  expiryDate: string
  screeningStatus: 'Pending' | 'Approved' | 'Rejected'
  source: string
  createdAt: string
}

type DonationRecord = {
  id: string
  donorId: string
  bloodGroup: string
  component: string
  units: number
  donationDate: string
  expiryDate: string
  screeningStatus: 'Pending' | 'Approved' | 'Rejected'
  notes: string
}

type DistributionRecord = {
  id: string
  requestId: string
  hospital: string
  bloodGroup: string
  component: string
  units: number
  district: string
  dispatchedAt: string
  status: 'Dispatched'
}

type Profile = {
  bloodBankName: string
  registrationNumber: string
  contactNumber: string
  email: string
  district: string
  address: string
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const COMPONENTS = ['Whole Blood', 'RBC', 'Platelets', 'Plasma']
const today = () => new Date().toISOString().slice(0, 10)
const dateAfterDays = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}
const makeId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`

const readStorage = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(key)
    return saved ? (JSON.parse(saved) as T) : fallback
  } catch {
    return fallback
  }
}

export default function BloodBankDashboard({
  onLogout,
  requests,
  setRequests,
}: BloodBankDashboardProps) {
  const [activeTab, setActiveTab] = useState('Overview')
  const [requestSearch, setRequestSearch] = useState('')
const [requestStatusFilter, setRequestStatusFilter] = useState('All')
const [requestBloodGroupFilter, setRequestBloodGroupFilter] = useState('All')
  const [profile, setProfile] = useState<Profile>({
    bloodBankName: '',
    registrationNumber: '',
    contactNumber: '',
    email: '',
    district: '',
    address: '',
  })
  const [inventory, setInventory] = useState<InventoryBatch[]>([])
  const [donations, setDonations] = useState<DonationRecord[]>([])
  const [distributions, setDistributions] = useState<DistributionRecord[]>([])
  const [loaded, setLoaded] = useState(false)
  const [profileSaved, setProfileSaved] = useState(false)
const [institutionId, setInstitutionId] = useState<string | null>(null)
const [donationsLoading, setDonationsLoading] = useState(false)
  const [stockGroup, setStockGroup] = useState('O+')
  const [stockComponent, setStockComponent] = useState('Whole Blood')
  const [stockUnits, setStockUnits] = useState('1')
  const [stockCollectionDate, setStockCollectionDate] = useState(today())
  const [stockExpiryDate, setStockExpiryDate] = useState(dateAfterDays(35))
  const [stockScreening, setStockScreening] = useState<'Pending' | 'Approved' | 'Rejected'>('Pending')
  const [stockSource, setStockSource] = useState('Donation')

  const [donorId, setDonorId] = useState('')
  const [donationGroup, setDonationGroup] = useState('O+')
  const [donationComponent, setDonationComponent] = useState('Whole Blood')
  const [donationUnits, setDonationUnits] = useState('1')
  const [donationDate, setDonationDate] = useState(today())
  const [donationExpiry, setDonationExpiry] = useState(dateAfterDays(35))
  const [donationScreening, setDonationScreening] = useState<'Pending' | 'Approved' | 'Rejected'>('Pending')
  const [donationNotes, setDonationNotes] = useState('')

 useEffect(() => {
  let active = true

  const loadBloodBankData = async () => {
    try {
      setProfile(readStorage<Profile>('lifeLinkBloodBankProfile', {
        bloodBankName: '',
        registrationNumber: '',
        contactNumber: '',
        email: '',
        district: '',
        address: '',
      }))

      setInventory(
        readStorage<InventoryBatch[]>('lifeLinkBloodBankInventoryV2', [])
      )

      setDistributions(
        readStorage<DistributionRecord[]>('lifeLinkBloodBankDistributions', [])
      )

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        throw new Error('Please log in again.')
      }

      const { data: institution, error: institutionError } =
        await supabase
          .from('institutions')
          .select('id, name, district')
          .eq('owner_id', user.id)
          .eq('type', 'Blood Bank')
          .eq('verification_status', 'Approved')
          .maybeSingle()

      if (institutionError) throw institutionError

      if (!institution) {
        throw new Error('No approved Blood Bank institution was found for this account.')
      }

      if (!active) return

      setInstitutionId(institution.id)
      console.log('Logged-in Blood Bank user:', user.id)
console.log('Selected institution:', institution)

const { data: requestRecords, error: requestError } =
  await supabase
    .from('blood_requests')
    .select(`
      id,
      blood_group,
      component,
      units,
      district,
      hospital_name,
      urgency,
      status,
      created_at
    `)
    .eq('district', institution.district)
    .order('created_at', { ascending: false })

console.log('Blood Bank request records:', requestRecords)
console.log('Blood Bank request error:', requestError)

if (requestError) throw requestError

const bankRequests: BloodRequest[] = (requestRecords || []).map((item) => {
  const date = item.created_at
    ? new Date(item.created_at).toLocaleString()
    : new Date().toLocaleString()

  return {
    id: item.id,
    bloodGroup: item.blood_group,
    component: item.component,
    units: item.units,
    district: item.district,
    hospital: item.hospital_name,
    urgency: item.urgency || 'Normal',
    status: item.status,
    createdAt: date,
    statusHistory: [
      {
        status: item.status,
        date,
        changedBy: 'System',
      },
    ],
  }
})

setRequests(bankRequests)

      setProfile((previous) => ({
        ...previous,
        bloodBankName: institution.name || previous.bloodBankName,
      }))

      const { data: records, error: donationError } =
        await supabase
          .from('blood_donations')
          .select(`
            id,
            donor_id,
            blood_group,
            component,
            units,
            donation_date,
            expiry_date,
            screening_status,
            notes
          `)
          .eq('institution_id', institution.id)
          .order('donation_date', { ascending: false })

      if (donationError) throw donationError

      if (!active) return

      setDonations(
        (records || []).map((item) => ({
          id: item.id,
          donorId: item.donor_id || '',
          bloodGroup: item.blood_group,
          component: item.component,
          units: item.units,
          donationDate: item.donation_date,
          expiryDate: item.expiry_date || '',
          screeningStatus: item.screening_status as DonationRecord['screeningStatus'],
          notes: item.notes || '',
        }))
      )
    } catch (error) {
      console.error('Blood Bank loading error:', error)
      if (active) {
        alert(error instanceof Error ? error.message : 'Could not load Blood Bank data.')
      }
    } finally {
      if (active) setLoaded(true)
    }
  }

  void loadBloodBankData()

  return () => {
    active = false
  }
}, [])

  useEffect(() => {
  if (!loaded) return

  localStorage.setItem(
    'lifeLinkBloodBankProfile',
    JSON.stringify(profile)
  )

  localStorage.setItem(
    'lifeLinkBloodBankInventoryV2',
    JSON.stringify(inventory)
  )

  localStorage.setItem(
    'lifeLinkBloodBankDistributions',
    JSON.stringify(distributions)
  )
}, [profile, inventory, distributions, loaded])

  const availableInventory = useMemo(
    () => inventory.filter(
      (item) =>
        item.screeningStatus === 'Approved' &&
        item.expiryDate >= today() &&
        item.units > 0,
    ),
    [inventory],
  )

  const totalAvailableUnits = availableInventory.reduce((sum, item) => sum + item.units, 0)
  const totalRecordedUnits = inventory.reduce((sum, item) => sum + item.units, 0)
  const pendingRequests = requests.filter((request) =>
    ['Submitted', 'Pending', 'Under Review'].includes(request.status),
  )
  const filteredRequests = useMemo(() => {
  const search = requestSearch.trim().toLowerCase()

  return requests.filter((request) => {
    const matchesSearch =
      !search ||
      request.hospital.toLowerCase().includes(search) ||
      request.district.toLowerCase().includes(search)

    const matchesStatus =
      requestStatusFilter === 'All' ||
      request.status === requestStatusFilter

    const matchesBloodGroup =
      requestBloodGroupFilter === 'All' ||
      request.bloodGroup === requestBloodGroupFilter

    return matchesSearch && matchesStatus && matchesBloodGroup
  })
}, [requests, requestSearch, requestStatusFilter, requestBloodGroupFilter])
  const expiringBatches = availableInventory.filter((item) => {
    const days = Math.ceil((new Date(`${item.expiryDate}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000)
    return days >= 0 && days <= 7
  })
  const expiredBatches = inventory.filter(
    (item) => item.expiryDate < today() && item.units > 0,
  )
  const lowStockGroups = BLOOD_GROUPS.filter((group) =>
    availableInventory
      .filter((item) => item.bloodGroup === group)
      .reduce((sum, item) => sum + item.units, 0) < 3,
  )

  const stockFor = (group: string, component: string) =>
    availableInventory
      .filter((item) => item.bloodGroup === group && item.component === component)
      .reduce((sum, item) => sum + item.units, 0)

  const handleProfileChange = (field: keyof Profile, value: string) => {
    setProfile((previous) => ({ ...previous, [field]: value }))
    setProfileSaved(false)
  }

  const handleSaveProfile = () => {
    if (!profile.bloodBankName.trim() || !profile.contactNumber.trim()) {
      alert('Please enter at least the blood bank name and contact number.')
      return
    }
    localStorage.setItem('lifeLinkBloodBankProfile', JSON.stringify(profile))
    setProfileSaved(true)
    alert('Blood bank profile saved.')
  }

  const handleAddInventory = () => {
    const quantity = Number(stockUnits)
    if (!Number.isInteger(quantity) || quantity < 1) {
      alert('Enter a valid whole number of units.')
      return
    }
    if (!stockCollectionDate || !stockExpiryDate || stockExpiryDate <= stockCollectionDate) {
      alert('Expiry date must be later than the collection date.')
      return
    }
    const batch: InventoryBatch = {
      id: makeId(),
      bloodGroup: stockGroup,
      component: stockComponent,
      units: quantity,
      collectionDate: stockCollectionDate,
      expiryDate: stockExpiryDate,
      screeningStatus: stockScreening,
      source: stockSource.trim() || 'Manual entry',
      createdAt: new Date().toISOString(),
    }
    setInventory((previous) => [batch, ...previous])
    setStockUnits('1')
    alert(stockScreening === 'Approved'
      ? 'Inventory batch added. Approved, unexpired units are now included in available stock.'
      : 'Inventory batch saved. It will not count as available until screening is approved.')
  }

  const handleScreeningChange = (id: string, status: InventoryBatch['screeningStatus']) => {
    setInventory((previous) =>
      previous.map((item) => item.id === id ? { ...item, screeningStatus: status } : item),
    )
  }

  const handleDeleteBatch = (id: string) => {
    if (!window.confirm('Delete this inventory batch? This action cannot be undone.')) return
    setInventory((previous) => previous.filter((item) => item.id !== id))
  }

  const handleAddDonation = async () => {
  const quantity = Number(donationUnits)

  if (!institutionId) {
    alert('Blood Bank institution is not loaded.')
    return
  }

  if (!donorId.trim()) {
    alert('Enter the donor UUID.')
    return
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(donorId.trim())) {
    alert('Enter a valid donor UUID.')
    return
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    alert('Enter a valid number of units.')
    return
  }

  if (!donationDate || !donationExpiry || donationExpiry <= donationDate) {
    alert('Expiry date must be later than the donation date.')
    return
  }

  setDonationsLoading(true)

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      throw new Error('Please log in again.')
    }

    // Verify that this UUID belongs to a registered donor
    const { data: donor, error: donorError } = await supabase
      .from('profiles')
      .select('id, full_name, blood_group, role')
      .eq('id', donorId.trim())
      .single()

    if (donorError || !donor) {
      throw new Error('Donor not found. Check the donor UUID.')
    }

    if (donor.role !== 'Donor') {
      throw new Error('This user is not registered as a donor.')
    }

    if (donor.blood_group !== donationGroup) {
      throw new Error(
        `Donor blood group is ${donor.blood_group}, not ${donationGroup}.`
      )
    }

    // Save the donation in Supabase
    const { data: savedDonation, error: insertError } =
      await supabase
        .from('blood_donations')
        .insert({
          institution_id: institutionId,
          donor_id: donor.id,
          donor_name: donor.full_name,
          blood_group: donor.blood_group,
          component: donationComponent,
          units: quantity,
          donation_date: donationDate,
          expiry_date: donationExpiry,
          screening_status: donationScreening,
          notes: donationNotes.trim() || null,
          created_by: user.id,
        })
        .select()
        .single()

    if (insertError) throw insertError

    // Add to the screen immediately after successful database insertion
    setDonations((previous) => [
      {
        id: savedDonation.id,
        donorId: savedDonation.donor_id,
        bloodGroup: savedDonation.blood_group,
        component: savedDonation.component,
        units: savedDonation.units,
        donationDate: savedDonation.donation_date,
        expiryDate: savedDonation.expiry_date || '',
        screeningStatus: savedDonation.screening_status,
        notes: savedDonation.notes || '',
      },
      ...previous,
    ])

    setDonorId('')
    setDonationUnits('1')
    setDonationNotes('')

    alert(`Donation successfully recorded for ${donor.full_name}.`)
  } catch (error) {
    console.error('Donation saving error:', error)

    alert(
      error instanceof Error
        ? error.message
        : 'Could not save donation.'
    )
  } finally {
    setDonationsLoading(false)
  }
}

  const handleRequestResponse = (id: string, response: 'Under Review' | 'Accepted' | 'Declined') => {
    const request = requests.find((item) => item.id === id)
    if (!request) return
    if (!['Submitted', 'Pending', 'Under Review'].includes(request.status)) {
      alert('This request has already been processed.')
      return
    }
    if (response === 'Accepted') {
      const quantity = stockFor(request.bloodGroup, request.component)
      if (quantity < request.units) {
        alert(`Insufficient approved stock. Available: ${quantity} unit(s); requested: ${request.units}.`)
        return
      }
    }
    setRequests((previous) => previous.map((item) =>
      item.id === id
        ? {
            ...item,
            status: response,
            statusHistory: [
              ...(item.statusHistory || []),
              {
                status: response,
                date: new Date().toLocaleString(),
                changedBy: 'Blood Bank',
              },
            ],
          }
        : item,
    ))
  }

  const handleDispatch = (request: BloodRequest) => {
    if (request.status !== 'Accepted') {
      alert('Only accepted requests can be dispatched.')
      return
    }
    const matchingBatches = availableInventory
      .filter((item) => item.bloodGroup === request.bloodGroup && item.component === request.component)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
    const available = matchingBatches.reduce((sum, item) => sum + item.units, 0)
    if (available < request.units) {
      alert(`Not enough approved stock to dispatch. Available: ${available}; requested: ${request.units}.`)
      return
    }
    let remaining = request.units
    const updatedInventory = inventory.map((item) => {
      if (
        remaining <= 0 ||
        item.bloodGroup !== request.bloodGroup ||
        item.component !== request.component ||
        item.screeningStatus !== 'Approved' ||
        item.expiryDate < today() ||
        item.units <= 0
      ) return item
      const deduction = Math.min(item.units, remaining)
      remaining -= deduction
      return { ...item, units: item.units - deduction }
    })
    setInventory(updatedInventory)
    const distribution: DistributionRecord = {
      id: makeId(),
      requestId: request.id,
      hospital: request.hospital,
      bloodGroup: request.bloodGroup,
      component: request.component,
      units: request.units,
      district: request.district,
      dispatchedAt: new Date().toISOString(),
      status: 'Dispatched',
    }
    setDistributions((previous) => [distribution, ...previous])
    setRequests((previous) => previous.map((item) =>
      item.id === request.id
        ? {
            ...item,
            status: 'Dispatched',
            statusHistory: [
              ...(item.statusHistory || []),
              {
                status: 'Dispatched',
                date: new Date().toLocaleString(),
                changedBy: 'Blood Bank',
              },
            ],
          }
        : item,
    ))
    alert('Blood units marked as dispatched and inventory reduced.')
  }

  const downloadReport = () => {
    const rows = [
      ['Blood Group', 'Component', 'Units', 'Collection Date', 'Expiry Date', 'Screening', 'Source'],
      ...inventory.map((item) => [
        item.bloodGroup,
        item.component,
        String(item.units),
        item.collectionDate,
        item.expiryDate,
        item.screeningStatus,
        item.source,
      ]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `life-link-blood-inventory-${today()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const navItems = [
    { label: 'Overview', icon: LayoutDashboard },
    { label: 'Inventory', icon: Boxes },
    { label: 'Donations', icon: HeartHandshake },
    { label: 'Requests', icon: ClipboardList },
    { label: 'Distribution', icon: Truck },
    { label: 'Reports', icon: FileBarChart },
    { label: 'Profile', icon: Building2 },
  ]

  const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100'
  const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-700'

  return (
    <div className="h-screen overflow-hidden bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-50 p-2.5"><Droplet className="text-red-600" size={26} /></div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">LIFE LINK</h1>
              <p className="text-xs font-medium text-slate-500">Blood Bank Management</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-semibold text-slate-600 sm:block">{profile.bloodBankName || 'Blood Bank Account'}</span>
            <button onClick={onLogout} className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-100">
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 min-h-0 gap-6 overflow-hidden px-4 py-6 sm:px-6 lg:grid-cols-[230px_1fr]">
        <aside className="h-full min-h-0 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <p className="px-3 pb-3 pt-2 text-xs font-bold uppercase tracking-wider text-slate-400">Workspace</p>
          <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
            {navItems.map(({ label, icon: Icon }) => (
              <button
                key={label}
                onClick={() => setActiveTab(label)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${activeTab === label ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600 hover:bg-red-50 hover:text-red-700'}`}
              >
                <Icon size={18} /> {label}
              </button>
            ))}
          </nav>
          <div className="mt-5 rounded-xl bg-red-50 p-3">
            <div className="flex items-center gap-2 text-sm font-bold text-red-800"><Activity size={17} /> Stock health</div>
            <p className="mt-1 text-xs leading-5 text-red-700">
              {lowStockGroups.length === 8 ? 'All blood groups are below the 3-unit alert threshold.' : `${lowStockGroups.length} blood group(s) currently have fewer than 3 approved units.`}
            </p>
          </div>
        </aside>

        <main className="min-w-0 min-h-0 h-full overflow-y-auto overscroll-contain pr-2">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-red-600">LIFE LINK / {activeTab}</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {activeTab === 'Overview' ? 'Blood Bank Overview' : activeTab}
              </h2>
              <p className="mt-1 text-sm text-slate-500">Manage screened stock, donations and blood distribution.</p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <div className="flex items-center justify-end gap-1"><CalendarDays size={14} /> {new Date().toLocaleDateString()}</div>
              <p className="mt-1">Local preview · Backend connection pending</p>
            </div>
          </div>

          {(activeTab === 'Overview' || activeTab === 'Reports') && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Available Units', value: totalAvailableUnits, icon: Droplet, color: 'text-red-600', bg: 'bg-red-50' },
                  { label: 'Pending Requests', value: pendingRequests.length, icon: ClipboardList, color: 'text-amber-600', bg: 'bg-amber-50' },
                  { label: 'Expiring in 7 Days', value: expiringBatches.reduce((sum, item) => sum + item.units, 0), icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
                  { label: 'Dispatched Units', value: distributions.reduce((sum, item) => sum + item.units, 0), icon: Truck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className={`mb-4 inline-flex rounded-xl p-3 ${stat.bg}`}><stat.icon className={stat.color} size={22} /></div>
                    <p className="text-sm font-semibold text-slate-500">{stat.label}</p>
                    <p className="mt-1 text-3xl font-extrabold">{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <div><h3 className="text-lg font-extrabold">Blood group availability</h3><p className="text-xs text-slate-500">Approved and unexpired stock only</p></div>
                    <button onClick={() => setActiveTab('Inventory')} className="text-sm font-bold text-red-600 hover:underline">Manage stock</button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {BLOOD_GROUPS.map((group) => {
                      const quantity = availableInventory.filter((item) => item.bloodGroup === group).reduce((sum, item) => sum + item.units, 0)
                      return <div key={group} className="rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between"><span className="text-lg font-extrabold">{group}</span><Droplet size={17} className="text-red-500" /></div>
                        <p className="mt-2 text-2xl font-extrabold">{quantity}</p>
                        <p className="text-xs text-slate-500">units available</p>
                        <div className={`mt-2 text-xs font-bold ${quantity < 3 ? 'text-red-600' : 'text-emerald-600'}`}>{quantity < 3 ? 'Low stock' : 'Stock available'}</div>
                      </div>
                    })}
                  </div>
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="text-lg font-extrabold">Attention required</h3>
                  <div className="mt-4 space-y-3">
                    <div className="flex gap-3 rounded-xl bg-amber-50 p-3"><AlertTriangle className="mt-0.5 shrink-0 text-amber-600" size={19} /><div><p className="text-sm font-bold text-amber-900">{lowStockGroups.length} low-stock blood groups</p><p className="text-xs text-amber-800">{lowStockGroups.length ? lowStockGroups.join(', ') : 'All groups meet the alert threshold.'}</p></div></div>
                    <div className="flex gap-3 rounded-xl bg-orange-50 p-3"><CalendarDays className="mt-0.5 shrink-0 text-orange-600" size={19} /><div><p className="text-sm font-bold text-orange-900">{expiringBatches.length} batches expiring soon</p><p className="text-xs text-orange-800">{expiringBatches.reduce((sum, item) => sum + item.units, 0)} unit(s) expire within 7 days.</p></div></div>
                    <div className="flex gap-3 rounded-xl bg-red-50 p-3"><XCircle className="mt-0.5 shrink-0 text-red-600" size={19} /><div><p className="text-sm font-bold text-red-900">{expiredBatches.length} expired batches</p><p className="text-xs text-red-800">Expired stock is excluded from availability.</p></div></div>
                  </div>
                  <button onClick={() => setActiveTab('Inventory')} className="mt-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">Review inventory</button>
                </section>
              </div>

              
<section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
  <div className="mb-4 flex items-center justify-between">
    <div>
      <h3 className="text-lg font-extrabold">Recent requests</h3>
      <p className="text-xs text-slate-500">
        Latest requests visible to this dashboard
      </p>
    </div>
    <button
      onClick={() => setActiveTab('Requests')}
      className="text-sm font-bold text-red-600 hover:underline"
    >
      View all
    </button>
  </div>

  <div className="max-h-[280px] overflow-y-auto overscroll-contain pr-2">
    {requests.length === 0 ? (
      <p className="py-8 text-center text-sm text-slate-500">
        No requests are available yet.
      </p>
    ) : (
      requests.map((request) => (
        <div
          key={request.id}
          className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 py-3"
        >
          <div>
            <p className="font-bold">
              {request.bloodGroup} · {request.component} · {request.units} unit(s)
            </p>
            <p className="text-xs text-slate-500">
              {request.hospital} · {request.district}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            {request.status}
          </span>
        </div>
      ))
    )}
  </div>
</section>

            </>
          )}

          {activeTab === 'Inventory' && (
            <div className="space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-red-50 p-2.5"><Plus className="text-red-600" /></div><div><h3 className="text-lg font-extrabold">Add inventory batch</h3><p className="text-xs text-slate-500">Record the group, component, screening and expiry for each batch.</p></div></div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <label><span className={labelClass}>Blood group</span><select className={inputClass} value={stockGroup} onChange={(e) => setStockGroup(e.target.value)}>{BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}</select></label>
                  <label><span className={labelClass}>Component</span><select className={inputClass} value={stockComponent} onChange={(e) => setStockComponent(e.target.value)}>{COMPONENTS.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label><span className={labelClass}>Units</span><input className={inputClass} type="number" min="1" step="1" value={stockUnits} onChange={(e) => setStockUnits(e.target.value)} /></label>
                  <label><span className={labelClass}>Collection date</span><input className={inputClass} type="date" value={stockCollectionDate} onChange={(e) => setStockCollectionDate(e.target.value)} /></label>
                  <label><span className={labelClass}>Expiry date</span><input className={inputClass} type="date" min={stockCollectionDate} value={stockExpiryDate} onChange={(e) => setStockExpiryDate(e.target.value)} /></label>
                  <label><span className={labelClass}>Screening status</span><select className={inputClass} value={stockScreening} onChange={(e) => setStockScreening(e.target.value as InventoryBatch['screeningStatus'])}><option>Pending</option><option>Approved</option><option>Rejected</option></select></label>
                  <label className="sm:col-span-2 xl:col-span-3"><span className={labelClass}>Source / batch note</span><input className={inputClass} value={stockSource} onChange={(e) => setStockSource(e.target.value)} placeholder="e.g. Donation camp, batch reference" /></label>
                </div>
                <button onClick={handleAddInventory} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700"><Plus size={17} /> Add batch</button>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-lg font-extrabold">Inventory batches</h3><p className="text-xs text-slate-500">{totalRecordedUnits} recorded unit(s) · {totalAvailableUnits} approved and unexpired unit(s) available</p></div><button onClick={downloadReport} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold hover:bg-slate-50"><Download size={16} /> Export CSV</button></div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead><tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><th className="p-3">Group / Component</th><th className="p-3">Units</th><th className="p-3">Collection</th><th className="p-3">Expiry</th><th className="p-3">Screening</th><th className="p-3">Source</th><th className="p-3">Action</th></tr></thead>
                    <tbody>{inventory.length === 0 ? <tr><td colSpan={7} className="p-8 text-center text-slate-500">No inventory batches recorded yet.</td></tr> : inventory.map((item) => <tr key={item.id} className="border-t border-slate-100"><td className="p-3"><p className="font-bold">{item.bloodGroup}</p><p className="text-xs text-slate-500">{item.component}</p></td><td className="p-3 font-bold">{item.units}</td><td className="p-3">{item.collectionDate}</td><td className={`p-3 ${item.expiryDate < today() ? 'font-bold text-red-600' : ''}`}>{item.expiryDate}{item.expiryDate < today() ? ' · Expired' : ''}</td><td className="p-3"><select aria-label={`Screening status for ${item.bloodGroup} batch`} className="rounded-lg border border-slate-300 bg-white p-2 text-xs" value={item.screeningStatus} onChange={(e) => handleScreeningChange(item.id, e.target.value as InventoryBatch['screeningStatus'])}><option>Pending</option><option>Approved</option><option>Rejected</option></select></td><td className="max-w-[170px] truncate p-3 text-slate-600">{item.source}</td><td className="p-3"><button onClick={() => handleDeleteBatch(item.id)} className="inline-flex items-center gap-1 font-bold text-red-600 hover:text-red-800"><Trash2 size={15} /> Delete</button></td></tr>)}</tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-slate-500">Only approved, unexpired batches contribute to available stock. Change screening status only after the required laboratory checks are completed.</p>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-4 text-lg font-extrabold">Component stock summary</h3>
                <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-sm"><thead><tr className="bg-slate-50 text-left text-slate-500"><th className="p-3">Blood group</th>{COMPONENTS.map((component) => <th key={component} className="p-3">{component}</th>)}</tr></thead><tbody>{BLOOD_GROUPS.map((group) => <tr key={group} className="border-t border-slate-100"><td className="p-3 font-extrabold">{group}</td>{COMPONENTS.map((component) => <td key={component} className="p-3">{stockFor(group, component)}</td>)}</tr>)}</tbody></table></div>
              </section>
            </div>
          )}

          {activeTab === 'Donations' && (
            <div className="space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center gap-3"><HeartHandshake className="text-red-600" size={25} /><div><h3 className="text-lg font-extrabold">Record a donation</h3><p className="text-xs text-slate-500">Pending donations are not available for allocation until approved.</p></div></div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <label><span className={labelClass}>Donor ID / reference</span><input className={inputClass} value={donorId} onChange={(e) => setDonorId(e.target.value)} placeholder="Enter donor reference" /></label>
                  <label><span className={labelClass}>Blood group</span><select className={inputClass} value={donationGroup} onChange={(e) => setDonationGroup(e.target.value)}>{BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}</select></label>
                  <label><span className={labelClass}>Component</span><select className={inputClass} value={donationComponent} onChange={(e) => setDonationComponent(e.target.value)}>{COMPONENTS.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label><span className={labelClass}>Units collected</span><input className={inputClass} type="number" min="1" step="1" value={donationUnits} onChange={(e) => setDonationUnits(e.target.value)} /></label>
                  <label><span className={labelClass}>Donation date</span><input className={inputClass} type="date" value={donationDate} onChange={(e) => setDonationDate(e.target.value)} /></label>
                  <label><span className={labelClass}>Expiry date</span><input className={inputClass} type="date" min={donationDate} value={donationExpiry} onChange={(e) => setDonationExpiry(e.target.value)} /></label>
                  <label><span className={labelClass}>Screening status</span><select className={inputClass} value={donationScreening} onChange={(e) => setDonationScreening(e.target.value as DonationRecord['screeningStatus'])}><option>Pending</option><option>Approved</option><option>Rejected</option></select></label>
                  <label className="sm:col-span-2"><span className={labelClass}>Notes</span><input className={inputClass} value={donationNotes} onChange={(e) => setDonationNotes(e.target.value)} placeholder="Optional notes" /></label>
                </div>
                <button
  onClick={handleAddDonation}
  disabled={donationsLoading}
>
  {donationsLoading ? 'Saving...' : 'Save Donation'}
</button>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-4 text-lg font-extrabold">Donation records ({donations.length})</h3>
                <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="bg-slate-50 text-xs uppercase text-slate-500"><th className="p-3">Donor reference</th><th className="p-3">Blood</th><th className="p-3">Units</th><th className="p-3">Donation date</th><th className="p-3">Expiry</th><th className="p-3">Screening</th></tr></thead><tbody>{donations.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-slate-500">No donations recorded yet.</td></tr> : donations.map((item) => <tr key={item.id} className="border-t border-slate-100"><td className="p-3 font-semibold">{item.donorId}</td><td className="p-3">{item.bloodGroup} · {item.component}</td><td className="p-3">{item.units}</td><td className="p-3">{item.donationDate}</td><td className="p-3">{item.expiryDate}</td><td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.screeningStatus === 'Approved' ? 'bg-emerald-100 text-emerald-800' : item.screeningStatus === 'Rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{item.screeningStatus}</span></td></tr>)}</tbody></table></div>
              </section>
            </div>
          )}

          {activeTab === 'Requests' && (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

    {/* Header */}
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="text-lg font-extrabold">Blood requests</h3>
        <p className="text-xs text-slate-500">
          Search, filter and review requests received by your Blood Bank.
        </p>
      </div>

      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
        {pendingRequests.length} pending
      </span>
    </div>

    {/* Search and filters */}
    <div className="mb-5 grid gap-3 sm:grid-cols-3">

      <input
        type="text"
        value={requestSearch}
        onChange={(e) => setRequestSearch(e.target.value)}
        placeholder="Search hospital or district..."
        className={inputClass}
      />

      <select
        value={requestBloodGroupFilter}
        onChange={(e) => setRequestBloodGroupFilter(e.target.value)}
        className={inputClass}
      >
        <option value="All">All blood groups</option>
        {BLOOD_GROUPS.map((group) => (
          <option key={group} value={group}>{group}</option>
        ))}
      </select>

      <select
        value={requestStatusFilter}
        onChange={(e) => setRequestStatusFilter(e.target.value)}
        className={inputClass}
      >
        <option value="All">All statuses</option>
        <option value="Submitted">Submitted</option>
        <option value="Pending">Pending</option>
        <option value="Under Review">Under Review</option>
        <option value="Accepted">Accepted</option>
        <option value="Declined">Declined</option>
        <option value="Dispatched">Dispatched</option>
      </select>

    </div>

    {/* Request count */}
    <div className="mb-3 flex items-center justify-between">
      <p className="text-sm font-bold text-slate-700">
        Showing {filteredRequests.length} of {requests.length} requests
      </p>

      <button
        onClick={() => {
          setRequestSearch('')
          setRequestStatusFilter('All')
          setRequestBloodGroupFilter('All')
        }}
        className="text-xs font-bold text-red-600 hover:underline"
      >
        Clear filters
      </button>
    </div>

    {/* Fixed-height scrollable request area */}
    <div className="max-h-[650px] space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 pr-2">

      {filteredRequests.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">
          No matching blood requests found.
        </p>
      ) : (
        filteredRequests.map((request) => {
          const quantity = stockFor(request.bloodGroup, request.component)

          const actionable = [
            'Submitted',
            'Pending',
            'Under Review',
          ].includes(request.status)

          return (
            <article
              key={request.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="text-lg font-extrabold">
                    {request.bloodGroup} · {request.component}
                  </h4>

                  <p className="mt-1 text-sm text-slate-600">
                    {request.hospital} · {request.district}
                  </p>
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">
                  {request.status}
                </span>
              </div>

              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                <p>
                  <span className="text-slate-500">Requested:</span>{' '}
                  <b>{request.units} unit(s)</b>
                </p>

                <p>
                  <span className="text-slate-500">Approved stock:</span>{' '}
                  <b className={quantity < request.units ? 'text-red-600' : 'text-emerald-700'}>
                    {quantity} unit(s)
                  </b>
                </p>

                <p>
                  <span className="text-slate-500">Urgency:</span>{' '}
                  <b>{request.urgency}</b>
                </p>
              </div>

              {actionable && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => handleRequestResponse(request.id, 'Under Review')}
                    disabled={request.status === 'Under Review'}
                    className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Under Review
                  </button>

                  <button
                    onClick={() => handleRequestResponse(request.id, 'Accepted')}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    Accept
                  </button>

                  <button
                    onClick={() => handleRequestResponse(request.id, 'Declined')}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
                  >
                    Decline
                  </button>
                </div>
              )}

              {request.status === 'Accepted' && (
                <button
                  onClick={() => handleDispatch(request)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  <Truck size={16} /> Dispatch blood
                </button>
              )}

              {request.statusHistory?.length > 0 && (
                <details className="mt-4 border-t border-slate-100 pt-3">
                  <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-slate-500">
                    View status history
                  </summary>

                  <div className="mt-3">
                    {request.statusHistory.map((history, index) => (
                      <div
                        key={`${request.id}-${index}`}
                        className="mb-2 border-l-2 border-red-300 pl-3"
                      >
                        <p className="text-sm font-semibold">
                          {history.status}
                        </p>
                        <p className="text-xs text-slate-500">
                          {history.date} · {history.changedBy}
                        </p>
                      </div>
                    ))}
                  </div>
                </details>
              )}

            </article>
          )
        })
      )}

    </div>
  </section>
)}
          {activeTab === 'Distribution' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-3"><Truck className="text-emerald-600" size={24} /><div><h3 className="text-lg font-extrabold">Distribution history</h3><p className="text-xs text-slate-500">Blood units dispatched against accepted requests.</p></div></div>
              <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="bg-slate-50 text-xs uppercase text-slate-500"><th className="p-3">Date</th><th className="p-3">Hospital</th><th className="p-3">Blood</th><th className="p-3">Units</th><th className="p-3">District</th><th className="p-3">Request ID</th><th className="p-3">Status</th></tr></thead><tbody>{distributions.length === 0 ? <tr><td colSpan={7} className="p-8 text-center text-slate-500">No blood has been dispatched yet.</td></tr> : distributions.map((item) => <tr key={item.id} className="border-t border-slate-100"><td className="p-3">{new Date(item.dispatchedAt).toLocaleString()}</td><td className="p-3 font-semibold">{item.hospital}</td><td className="p-3">{item.bloodGroup} · {item.component}</td><td className="p-3 font-bold">{item.units}</td><td className="p-3">{item.district}</td><td className="p-3 font-mono text-xs">{item.requestId.slice(0, 8)}</td><td className="p-3"><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">{item.status}</span></td></tr>)}</tbody></table></div>
            </section>
          )}

          {activeTab === 'Reports' && (
            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-extrabold">Inventory report</h3><p className="text-sm text-slate-500">Download the recorded batch list as a CSV file.</p></div><button onClick={downloadReport} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700"><Download size={17} /> Download report</button></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-4"><p className="text-sm text-slate-500">Total batches</p><p className="text-2xl font-extrabold">{inventory.length}</p></div><div className="rounded-xl bg-emerald-50 p-4"><p className="text-sm text-emerald-700">Available units</p><p className="text-2xl font-extrabold text-emerald-800">{totalAvailableUnits}</p></div><div className="rounded-xl bg-orange-50 p-4"><p className="text-sm text-orange-700">Expiring units</p><p className="text-2xl font-extrabold text-orange-800">{expiringBatches.reduce((sum, item) => sum + item.units, 0)}</p></div></div>
            </section>
          )}

          {activeTab === 'Profile' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-3"><Building2 className="text-red-600" size={25} /><div><h3 className="text-lg font-extrabold">Blood bank profile</h3><p className="text-xs text-slate-500">Institution details. Verification will be connected to the admin workflow through Supabase.</p></div></div>
              <div className="grid gap-4 sm:grid-cols-2">
                {([
                  ['bloodBankName', 'Blood bank name', 'text'],
                  ['registrationNumber', 'License / registration number', 'text'],
                  ['contactNumber', 'Contact number', 'tel'],
                  ['email', 'Email address', 'email'],
                  ['district', 'District', 'text'],
                  ['address', 'Full address', 'text'],
                ] as const).map(([field, label, type]) => <label key={field}><span className={labelClass}>{label}</span><input className={inputClass} type={type} value={profile[field]} onChange={(e) => handleProfileChange(field, e.target.value)} placeholder={label} /></label>)}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3"><button onClick={handleSaveProfile} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700"><Save size={17} /> Save profile</button>{profileSaved && <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700"><CheckCircle2 size={16} /> Saved locally</span>}</div>
              <div className="mt-5 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"><ShieldCheck size={19} className="mt-0.5 shrink-0" /><p><b>Verification:</b> Pending backend connection. The Admin Dashboard will control the official verification status.</p></div>
            </section>
          )}

          <footer className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-5 text-xs text-slate-400">
            <span>LIFE LINK · Blood Bank Management</span>
            <span className="flex items-center gap-1"><History size={13} /> Inventory and distribution workspace</span>
          </footer>
        </main>
      </div>
    </div>
  )
}
