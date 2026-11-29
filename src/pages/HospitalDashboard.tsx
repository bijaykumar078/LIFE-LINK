import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { BloodRequest } from './ReceiverDashboard'
import {
  Building2,
  Droplet,
  ClipboardList,
  Bell,
  LogOut,
  ShieldCheck,
  Users,
  Phone,
  MapPin,
  RefreshCw,
} from 'lucide-react'
type HospitalNotification = {
  id: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}
type AcceptedDonor = {
  request_id: string
  donor_id: string
  donor_name: string | null
  phone: string | null
  blood_group: string | null
  district: string | null
  response: string
  responded_at: string
}
type HospitalDashboardProps = {
  onLogout: () => void
  requests: BloodRequest[]
  setRequests: React.Dispatch<React.SetStateAction<BloodRequest[]>>
}

export default function HospitalDashboard({
  onLogout,
  requests,
  setRequests,
}: HospitalDashboardProps) {
const [institutionId, setInstitutionId] = useState('')
const [requestLoading, setRequestLoading] = useState(true)
const [hospitalName, setHospitalName] = useState('')
const [registrationNumber, setRegistrationNumber] = useState('')
const [contactNumber, setContactNumber] = useState('')
const [email, setEmail] = useState('')
const [district, setDistrict] = useState('')
const [address, setAddress] = useState('')
const [verificationStatus, setVerificationStatus] = useState('Pending')
const [profileLoading, setProfileLoading] = useState(true)
const [profileSaving, setProfileSaving] = useState(false)
const [showProfileDropdown, setShowProfileDropdown] = useState(false)
const [showNotificationDropdown, setShowNotificationDropdown] = useState(false)
const [notifications, setNotifications] = useState<HospitalNotification[]>([])
const [notificationLoading, setNotificationLoading] = useState(true)
const [acceptedDonors, setAcceptedDonors] = useState<AcceptedDonor[]>([])
const [donorLoading, setDonorLoading] = useState(false)
const [hospitalRequestSearch, setHospitalRequestSearch] = useState('')
const [expandedDonorRequest, setExpandedDonorRequest] = useState<string | null>(null)
const unreadCount = notifications.filter(
  (notification) => !notification.is_read
).length
const loadAcceptedDonors = async () => {
  setDonorLoading(true)

  const { data, error } = await supabase.rpc(
    'get_hospital_accepted_donors'
  )

  if (error) {
    console.error('Accepted donors loading error:', error)
    alert('Could not load accepted donor details: ' + error.message)
    setDonorLoading(false)
    return
  }

  setAcceptedDonors((data || []) as AcceptedDonor[])
  setDonorLoading(false)
}
const filteredHospitalRequests = requests.filter((request) => {
  const search = hospitalRequestSearch.toLowerCase().trim()

  return (
    String(request.bloodGroup || '').toLowerCase().includes(search) ||
    String(request.component || '').toLowerCase().includes(search) ||
    String(request.hospital || '').toLowerCase().includes(search) ||
    String(request.district || '').toLowerCase().includes(search) ||
    String(request.urgency || '').toLowerCase().includes(search) ||
    String(request.status || '').toLowerCase().includes(search)
  )
})
useEffect(() => {
  const loadHospitalProfile = async () => {
    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
  alert('Unable to identify your account. Please log in again.')
  setProfileLoading(false)
  setRequestLoading(false)
  return
}

    const { data, error } = await supabase
      .from('institutions')
      .select(
  'id, name, registration_number, phone, contact_email, district, address, verification_status'
)
      .eq('owner_id', user.id)
      .eq('type', 'Hospital')
      .maybeSingle()

    if (error) {
  console.error('Hospital profile loading error:', error)
  alert('Could not load hospital profile.')
  setRequestLoading(false)

    } else if (data) {
      setHospitalName(data.name || '')
      setRegistrationNumber(data.registration_number || '')
      setContactNumber(data.phone || '')
      setEmail(data.contact_email || '')
      setDistrict(data.district || '')
      setAddress(data.address || '')
      setVerificationStatus(data.verification_status || 'Pending')
      setInstitutionId(data.id)
      await loadAcceptedDonors()

const { data: requestData, error: requestError } = await supabase
  .from('blood_requests')
  .select(
    'id, blood_group, component, units, district, hospital_name, urgency, status, created_at'
  )
  .eq('institution_id', data.id)
  .order('created_at', { ascending: false })
if (requestError) {
  console.error('Hospital requests loading error:', requestError)
  alert('Could not load hospital blood requests.')
} else {
 const loadedRequests = requestData || []

let historyData: {
  request_id: string
  new_status: string
  created_at: string
  note: string | null
}[] = []

if (loadedRequests.length > 0) {
  const requestIds = loadedRequests.map((request) => request.id)

  const { data: histories, error: historyError } = await supabase
    .from('request_status_history')
    .select('request_id, new_status, created_at, note')
    .in('request_id', requestIds)
    .order('created_at', { ascending: true })

  if (historyError) {
    console.error('Request history loading error:', historyError)
  } else {
    historyData = histories || []
  }
}

setRequests(
  loadedRequests.map((request) => ({
    id: request.id,
    bloodGroup: request.blood_group,
    component: request.component,
    units: request.units,
    district: request.district,
    hospital: request.hospital_name,
    urgency: request.urgency,
    status: request.status,
    createdAt: request.created_at,
    statusHistory: [
      {
        status: 'Submitted',
        date: new Date(request.created_at).toLocaleString(),
        changedBy: 'Receiver',
      },
      ...historyData
        .filter((history) => history.request_id === request.id)
        .map((history) => ({
          status: history.new_status,
          date: new Date(history.created_at).toLocaleString(),
         changedBy: 'Hospital',
        })),
    ],
  }))
)
}

setRequestLoading(false)

} else {
  setRequestLoading(false)
  alert('No hospital institution profile was found for this account.')
}
    setProfileLoading(false)
  }

  loadHospitalProfile()
}, [])

useEffect(() => {
  let channel: ReturnType<typeof supabase.channel> | undefined

  const loadNotifications = async () => {
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      setNotificationLoading(false)
      return
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('id, title, message, is_read, created_at')
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Hospital notification error:', error)
    } else {
      setNotifications(data || [])
    }

    setNotificationLoading(false)

    channel = supabase
      .channel('hospital-notifications-' + user.id)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${user.id}`,
        },
        (payload) => {
          setNotifications((previous) => [
            payload.new as HospitalNotification,
            ...previous,
          ])
        }
      )
      .subscribe()
  }

  loadNotifications()

  return () => {
    if (channel) {
      supabase.removeChannel(channel)
    }
  }
}, [])
const handleSaveProfile = async () => {
  setProfileSaving(true)

  const { data: { user }, error: userError } =
    await supabase.auth.getUser()

  if (userError || !user) {
    alert('Please log in again.')
    setProfileSaving(false)
    return
  }

  const { data, error } = await supabase
    .from('institutions')
    .update({
      name: hospitalName,
      registration_number: registrationNumber,
      phone: contactNumber,
      contact_email: email,
      district,
      address,
      updated_at: new Date().toISOString(),
    })
    .eq('owner_id', user.id)
    .eq('type', 'Hospital')
    .select('id')
    .maybeSingle()

  setProfileSaving(false)

  if (error) {
    console.error('Hospital profile save error:', error)
    alert('Could not save hospital profile: ' + error.message)
    return
  }

  if (!data) {
    alert('No hospital profile was updated. Please check your registration.')
    return
  }

  alert('Hospital profile saved successfully!')
}

const handleMarkAsRead = async (notificationId: string) => {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)

  if (error) {
    console.error('Mark notification as read error:', error)
    alert('Could not update notification.')
    return
  }

  setNotifications((previous) =>
    previous.map((notification) =>
      notification.id === notificationId
        ? { ...notification, is_read: true }
        : notification
    )
  )
}

const pendingRequests = requests.filter(
  (request) =>
    request.status === 'Submitted' ||
    request.status === 'Under Review'
).length
const handleRequestResponse = async (
  id: string,
  response: 'Accepted' | 'Declined' | 'Under Review'
) => {
  if (!institutionId) {
    alert('Hospital institution not found. Please reload.')
    return
  }

  const { data, error } = await supabase
    .from('blood_requests')
    .update({
      status: response,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('institution_id', institutionId)
    .in('status', ['Submitted', 'Under Review'])
    .select('id, status, updated_at')
    .maybeSingle()

  if (error) {
    console.error('Request status update error:', error)
    alert('Could not update request: ' + error.message)
    return
  }

  if (!data) {
    alert('Request was not updated. It may already have been processed.')
    return
  }

  setRequests((previous) =>
    previous.map((request) =>
      request.id === id
        ? {
            ...request,
            status: data.status,
            statusHistory: [
              ...(request.statusHistory || []),
              {
                status: data.status,
                date: new Date(data.updated_at).toLocaleString(),
                changedBy: 'Hospital',
              },
            ],
          }
        : request
    )
  )

  alert(`Request ${response.toLowerCase()} successfully!`)
}
  return (
    <div className="min-h-screen bg-slate-50">

     
{/* Header */}
<header className="bg-white border-b border-slate-200 px-6 py-5">
  <div className="max-w-7xl mx-auto flex justify-between items-center">

    <div className="flex items-center gap-3">
      <Building2 className="text-red-600" size={30} />
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          LIFE LINK
        </h1>
        <p className="text-sm text-slate-500">
          Hospital Dashboard
        </p>
      </div>
    </div>

    <div className="flex items-center gap-3">

      {/* Profile Dropdown Button */}
      <button
        onClick={() => {
          setShowProfileDropdown(!showProfileDropdown)
          setShowNotificationDropdown(false)
        }}
        className="p-3 rounded-full hover:bg-red-50 text-slate-600 hover:text-red-600"
        title="Hospital Profile"
      >
        <Building2 size={21} />
      </button>

      {/* Notification Dropdown Button */}
     <button
  type="button"
  onClick={() => {
    setShowNotificationDropdown((previous) => !previous)
    setShowProfileDropdown(false)
  }}
  className="relative z-[60] p-3 rounded-full hover:bg-red-50 text-slate-600 hover:text-red-600 cursor-pointer"
  title="Notifications"
>
  <Bell size={21} />

  {unreadCount > 0 && (
    <span className="absolute top-0 right-0 bg-red-600 text-white text-xs rounded-full min-w-5 h-5 flex items-center justify-center px-1">
      {unreadCount > 99 ? '99+' : unreadCount}
    </span>
  )}
</button>

      {/* Logout */}
      <button
        onClick={onLogout}
        className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-lg font-semibold"
      >
        <LogOut size={17} />
        Logout
      </button>

    </div>
  </div>
</header>


{/* Hospital Profile Dropdown */}
{showProfileDropdown && (
  <div className="max-w-7xl mx-auto px-5 relative z-50">
    <div className="absolute right-5 top-2 w-full max-w-md bg-white border border-slate-200 shadow-xl rounded-xl p-6">

      <div className="flex justify-between items-center mb-5">
        <h2 className="text-lg font-bold text-slate-900">
          Hospital Profile
        </h2>

        <button
          onClick={() => setShowProfileDropdown(false)}
          className="text-slate-400 hover:text-red-600 text-xl"
        >
          ×
        </button>
      </div>

      {profileLoading ? (
        <p className="text-sm text-slate-500">
          Loading hospital profile...
        </p>
      ) : (
        <div className="space-y-4">

          <div>
            <label className="block text-sm font-medium mb-1">
              Hospital Name
            </label>
            <input
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Hospital name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Registration Number
            </label>
            <input
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Registration number"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Contact Number
            </label>
            <input
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Contact number"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Email address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              District
            </label>
            <input
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="District"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Full Address
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Full address"
            />
          </div>

          <div className="bg-slate-50 rounded-lg p-3">
            <p className="text-sm text-slate-500">
              Verification Status
            </p>
            <p className="font-semibold mt-1">
              {verificationStatus}
            </p>
          </div>

          <button
            onClick={handleSaveProfile}
            disabled={profileSaving}
            className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-3 rounded-lg font-semibold"
          >
            {profileSaving ? 'Saving...' : 'Save Profile'}
          </button>

        </div>
      )}
    </div>
  </div>
)}


{/* Hospital Notification Dropdown */}
{showNotificationDropdown && (
  <div className="max-w-7xl mx-auto px-5 relative z-50">
    <div className="absolute right-5 top-2 w-full max-w-sm bg-white border border-slate-200 shadow-xl rounded-xl p-6">

      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Notifications
          </h2>
          <p className="text-xs text-slate-500">
            {unreadCount} unread notifications
          </p>
        </div>

        <button
          onClick={() => setShowNotificationDropdown(false)}
          className="text-slate-400 hover:text-red-600 text-xl"
        >
          ×
        </button>
      </div>

      {notificationLoading ? (
        <p className="text-sm text-slate-500 text-center py-6">
          Loading notifications...
        </p>
      ) : notifications.length === 0 ? (
        <div className="text-center py-8">
          <Bell className="mx-auto text-slate-300" size={36} />
          <h3 className="font-semibold mt-3">
            No Notifications Yet
          </h3>
          <p className="text-sm text-slate-500 mt-2">
            Hospital notifications will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`border rounded-lg p-3 ${
                notification.is_read
                  ? 'bg-white'
                  : 'bg-red-50 border-red-200'
              }`}
            >
              <div className="flex justify-between gap-2">
                <p className="font-semibold text-sm">
                  {notification.title}
                </p>

                {!notification.is_read && (
                  <span className="w-2 h-2 bg-red-600 rounded-full mt-1.5 shrink-0" />
                )}
              </div>

              <p className="text-sm text-slate-600 mt-2">
                {notification.message}
              </p>

              <p className="text-xs text-slate-400 mt-2">
                {new Date(notification.created_at).toLocaleString()}
              </p>

              {!notification.is_read && (
                <button
                  onClick={() => handleMarkAsRead(notification.id)}
                  className="text-xs text-red-600 font-semibold mt-3 hover:underline"
                >
                  Mark as Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}

    </div>
  </div>
)}

      {/* Welcome Section */}
      <main className="max-w-7xl mx-auto px-5 py-8">

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900">
            Welcome, Hospital!
          </h2>
          <p className="text-slate-500 mt-2">
            Manage blood requests and coordinate with blood banks.
          </p>
        </div>

        {/* Dashboard Cards */}
       
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

  {/* Blood Requests */}
  <div className="bg-white border border-red-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <Droplet className="text-red-600" size={30} />
      <span className="text-xs font-semibold text-red-600 bg-red-50 px-3 py-1 rounded-full">
        Total
      </span>
    </div>
    <h3 className="text-slate-500 mt-4 font-medium">Blood Requests</h3>
    <p className="text-3xl font-extrabold text-slate-800 mt-2">
      {requests.length}
    </p>
  </div>

  {/* Pending Requests */}
  <div className="bg-white border border-yellow-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
    <ClipboardList className="text-yellow-600" size={30} />
    <h3 className="text-slate-500 mt-4 font-medium">Pending Requests</h3>
    <p className="text-3xl font-extrabold text-slate-800 mt-2">
      {pendingRequests}
    </p>
  </div>

  {/* Accepted Requests */}
  <div className="bg-white border border-green-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
    <ShieldCheck className="text-green-600" size={30} />
    <h3 className="text-slate-500 mt-4 font-medium">Accepted Requests</h3>
    <p className="text-3xl font-extrabold text-slate-800 mt-2">
      {requests.filter(request => request.status === 'Accepted').length}
    </p>
  </div>

  {/* Declined Requests */}
  <div className="bg-white border border-red-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
    <ClipboardList className="text-red-600" size={30} />
    <h3 className="text-slate-500 mt-4 font-medium">Declined Requests</h3>
    <p className="text-3xl font-extrabold text-slate-800 mt-2">
      {requests.filter(request => request.status === 'Declined').length}
    </p>
  </div>

  {/* Verification Status */}
  <div className="bg-white border border-purple-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
    <ShieldCheck className="text-purple-600" size={30} />
    <h3 className="text-slate-500 mt-4 font-medium">Verification Status</h3>
    <p className={`inline-block text-sm font-bold mt-3 px-3 py-1 rounded-full ${
      verificationStatus === 'Approved'
        ? 'bg-green-100 text-green-700'
        : verificationStatus === 'Rejected'
        ? 'bg-red-100 text-red-700'
        : 'bg-yellow-100 text-yellow-700'
    }`}>
      {verificationStatus}
    </p>
  </div>

</div>

{/* Hospital Request Management */}
<div className="bg-white border rounded-xl p-6 mt-8">
  <div className="flex items-center gap-3 mb-6">
    <ClipboardList className="text-red-600" size={24} />
    <h2 className="text-xl font-bold">
      Hospital Request Management
    </h2>
  </div>
<div className="mb-5">
  <div className="relative">
    <input
      type="text"
      value={hospitalRequestSearch}
      onChange={(e) => setHospitalRequestSearch(e.target.value)}
      placeholder="Search blood group, hospital, district, status..."
      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100"
    />
  </div>

  {hospitalRequestSearch && (
    <div className="mt-2 flex items-center justify-between">
      <p className="text-xs text-slate-500">
        {filteredHospitalRequests.length} matching request(s) found
      </p>

      <button
        onClick={() => setHospitalRequestSearch('')}
        className="text-xs font-semibold text-red-600 hover:underline"
      >
        Clear search
      </button>
    </div>
  )}
</div>
  {requestLoading ? (
  <div className="text-center py-10">
    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600 mx-auto"></div>
    <p className="text-slate-500 mt-3">
      Loading blood requests...
    </p>
  </div>
) : requests.length === 0 ? (
  <div className="text-center py-10">
    <Droplet className="mx-auto text-red-300" size={40} />

    <h3 className="text-lg font-semibold mt-3">
      No Blood Requests Yet
    </h3>

    <p className="text-slate-500 mt-2">
      Blood requests submitted by receivers will appear here.
    </p>

   
  </div>
) : (
  <div className="max-h-[550px] overflow-y-auto overscroll-contain pr-2">
    {filteredHospitalRequests.length === 0 ? (
      <div className="py-12 text-center">
        <Droplet className="mx-auto text-slate-300" size={40} />
        <h3 className="mt-3 font-semibold text-slate-700">
          No matching requests found
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Try searching with another blood group, hospital or district.
        </p>
      </div>
    ) : (
      <div className="grid gap-4">
        {filteredHospitalRequests.map((request) => (
          <div key={request.id} className="border rounded-xl p-5">
            <div className="flex justify-between items-center flex-wrap gap-3">
              <h3 className="font-bold text-lg text-red-600">
                {request.bloodGroup} Blood
              </h3>

         
<span
  className={`px-3 py-1 rounded-full text-sm font-semibold ${
    request.status === 'Accepted'
      ? 'bg-green-100 text-green-800'
      : request.status === 'Declined'
      ? 'bg-red-100 text-red-800'
      : request.status === 'Under Review'
      ? 'bg-blue-100 text-blue-800'
      : request.status === 'Cancelled'
      ? 'bg-gray-100 text-gray-800'
      : 'bg-yellow-100 text-yellow-800'
  }`}
>
  {request.status}
</span>

        </div>

        <div className="grid md:grid-cols-2 gap-3 mt-4 text-sm">
  <p>Component: {request.component}</p>
  <p>Units: {request.units}</p>
  <p>District: {request.district}</p>
  <p>Hospital: {request.hospital}</p>
  <p>Urgency: {request.urgency}</p>
</div>

{/* Accepted Donor Details */}
<div className="mt-5 border border-green-200 bg-green-50 rounded-xl p-4">

  <div className="flex justify-between items-center flex-wrap gap-3">

    <div className="flex items-center gap-2">
      <Users className="text-green-700" size={22} />

      <div>
        <h4 className="font-bold text-green-900">
          Accepted Donors
        </h4>

        <p className="text-sm text-green-700">
          {
            acceptedDonors.filter(
              (donor) => donor.request_id === request.id
            ).length
          } donor(s) accepted this request
        </p>
      </div>
    </div>

    <div className="flex gap-2">

      <button
        onClick={loadAcceptedDonors}
        disabled={donorLoading}
        className="flex items-center gap-2 border border-green-300 text-green-800 px-3 py-2 rounded-lg hover:bg-green-100 disabled:opacity-50"
      >
        <RefreshCw
          size={16}
          className={donorLoading ? 'animate-spin' : ''}
        />
        Refresh
      </button>

      <button
        onClick={() =>
          setExpandedDonorRequest(
            expandedDonorRequest === request.id
              ? null
              : request.id
          )
        }
        className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg font-semibold"
      >
        {expandedDonorRequest === request.id
          ? 'Hide Donors'
          : 'View Accepted Donors'}
      </button>

    </div>
  </div>

  {expandedDonorRequest === request.id && (
    <div className="mt-4">

      {donorLoading ? (
        <p className="text-center text-green-800 py-5">
          Loading accepted donors...
        </p>
      ) : (
        (() => {
          const requestDonors = acceptedDonors.filter(
            (donor) => donor.request_id === request.id
          )

          if (requestDonors.length === 0) {
            return (
              <div className="bg-white border border-green-200 rounded-lg p-5 text-center">
                <Users
                  className="mx-auto text-slate-300"
                  size={35}
                />

                <p className="font-semibold text-slate-700 mt-2">
                  No Accepted Donors Yet
                </p>

                <p className="text-sm text-slate-500 mt-1">
                  Donor details will appear here when someone accepts this request.
                </p>
              </div>
            )
          }

          return (
            <div className="grid md:grid-cols-2 gap-4">

              {requestDonors.map((donor) => (
                <div
                  key={donor.donor_id}
                  className="bg-white border border-green-200 rounded-xl p-4"
                >

                  <div className="flex justify-between items-center mb-3">
                    <h5 className="font-bold text-slate-900">
                      {donor.donor_name || 'Donor'}
                    </h5>

                    <span className="bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full">
                      Accepted
                    </span>
                  </div>

                  <div className="space-y-3 text-sm">

                    <div className="flex items-center gap-2 text-slate-700">
                      <Droplet
                        size={17}
                        className="text-red-600"
                      />
                      Blood Group:
                      <strong>
                        {donor.blood_group || 'Not available'}
                      </strong>
                    </div>

                    <div className="flex items-center gap-2 text-slate-700">
                      <MapPin
                        size={17}
                        className="text-blue-600"
                      />
                      District:
                      <strong>
                        {donor.district || 'Not available'}
                      </strong>
                    </div>

                    <div className="flex items-center gap-2 text-slate-700">
                      <Phone
                        size={17}
                        className="text-green-600"
                      />
                      Phone:
                      {donor.phone ? (
                        <a
                          href={`tel:${donor.phone}`}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          {donor.phone}
                        </a>
                      ) : (
                        <strong>Not available</strong>
                      )}
                    </div>

                    <p className="text-xs text-slate-400 border-t pt-2">
                      Accepted on:{' '}
                      {new Date(donor.responded_at).toLocaleString()}
                    </p>

                  </div>
                </div>
              ))}
            
            </div>
          )
        })()
      )}

    </div>
  )}

</div>
{/* Request Status Timeline */}
<div className="mt-5 border-t pt-4">
  <h4 className="font-bold text-slate-700 mb-3">
    Request Status Timeline
  </h4>

  <div className="space-y-3">
    {request.statusHistory?.map((history, index) => (
      <div key={index} className="border-l-2 border-red-500 pl-4">
        <p className="font-semibold text-sm">{history.status}</p>
        <p className="text-xs text-slate-500">{history.date}</p>
        <p className="text-xs text-slate-500">
          Updated by: {history.changedBy}
        </p>
      </div>
    ))}
    
  </div>
</div>
        {verificationStatus === 'Approved' &&
 (request.status === 'Submitted' ||
  request.status === 'Under Review') ? (
  <div className="flex gap-3 mt-4">
   
<button
  onClick={() =>
    handleRequestResponse(request.id, 'Under Review')
  }
  disabled={request.status === 'Under Review'}
  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg"
>
  Under Review
</button>

<button
  onClick={() =>
    handleRequestResponse(request.id, 'Accepted')
  }
  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
>
  Accept
</button>


      <button
        onClick={() =>
          handleRequestResponse(request.id, 'Declined')
        }
        className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
      >
        Decline
      </button>
    </div>
  ) : null}
                             </div>
            ))}
          </div>
        )}
      </div>
    )}
</div>          {/* Hospital Request Management */}

<p className="text-center text-xs text-slate-400 mt-8">
  LIFE LINK · Hospital Dashboard
</p>

</main>
</div>
)
}
