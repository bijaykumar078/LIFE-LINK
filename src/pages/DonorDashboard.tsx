
import { useState, useEffect ,type ChangeEvent} from 'react'
import { supabase } from '../lib/supabase'
import {
  Droplet,
  MapPin,
  Bell,
  Heart,
  CheckCircle2,
  XCircle,
  LogOut,
  Calendar,
  ShieldCheck,
  Activity,
} from 'lucide-react'

import type { BloodRequest } from './ReceiverDashboard'

type DonorDashboardProps = {
  onLogout: () => void
  requests: BloodRequest[]
  setRequests: React.Dispatch<React.SetStateAction<BloodRequest[]>>
}
type DonationRecord = {
  id: string
  donor_name: string
  blood_group: string
  component: string
  units: number
  donation_date: string
  screening_status: string
  institution_name: string
}
type DonorNotification = {
  id: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}
export default function DonorDashboard({
  onLogout,
  requests,
  setRequests,
}: DonorDashboardProps) {
  const [available, setAvailable] = useState(true)
 const [donorName, setDonorName] = useState('')
const [bloodGroup, setBloodGroup] = useState('')
const [district, setDistrict] = useState('')
const [phone, setPhone] = useState('')
const [avatarUrl, setAvatarUrl] = useState('')
const [profileLoading, setProfileLoading] = useState(true)
const [photoUploading, setPhotoUploading] = useState(false)
const [showProfile, setShowProfile] = useState(false)
const [donorResponses, setDonorResponses] = useState<Record<string, string>>({})
const [notifications, setNotifications] = useState<DonorNotification[]>([])
const [showNotifications, setShowNotifications] = useState(false)
const [donationHistory, setDonationHistory] = useState<DonationRecord[]>([])
const [donationLoading, setDonationLoading] = useState(true)

const loadDonationHistory = async () => {
  try {
    setDonationLoading(true)

    const { data, error } = await supabase.rpc(
      'get_my_donation_history'
    )

    if (error) {
      console.error('Donation history error:', error)
      setDonationHistory([])
      return
    }

    setDonationHistory(data || [])
  } catch (error) {
    console.error('Unexpected donation history error:', error)
    setDonationHistory([])
  } finally {
    setDonationLoading(false)
  }
}

useEffect(() => {
  void loadDonationHistory()
}, [])
useEffect(() => {
  let active = true
  const loadDonorRequests = async () => {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (!active) return

    if (authError || !user) {
      alert('Please log in again.')
      return
    }

    // Load matching blood requests
    const { data, error } = await supabase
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
      .eq('status', 'Submitted')
      .order('created_at', { ascending: false })

    if (!active) return

    if (error) {
      alert(`Could not load donor requests: ${error.message}`)
      return
    }

    const donorRequests: BloodRequest[] = (data || []).map((item) => {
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
        urgency: item.urgency,
        status: 'Submitted',
        createdAt: date,
        statusHistory: [
          {
            status: 'Submitted',
            date,
            changedBy: 'Receiver',
          },
        ],
      }
    })

    setRequests(donorRequests)

    // Load this donor's previously saved responses
    const { data: responses, error: responseError } =
      await supabase
        .from('donor_responses')
        .select('request_id, response')
        .eq('donor_id', user.id)

    if (!active) return

    if (responseError) {
      alert(`Could not load saved responses: ${responseError.message}`)
      return
    }

    const responseMap: Record<string, string> = {}

    ;(responses || []).forEach((item) => {
      responseMap[item.request_id] = item.response
    })

    setDonorResponses(responseMap)
  }

  void loadDonorRequests()

  return () => {
    active = false
  }
}, [setRequests])
// Load registered donor profile from Supabase
useEffect(() => {
  let active = true

  const loadDonorProfile = async () => {
    const { data: { user }, error: authError } =
      await supabase.auth.getUser()

    if (authError || !user) {
      if (active) setProfileLoading(false)
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('full_name, blood_group, district, phone, avatar_url')
      .eq('id', user.id)
      .single()

    if (!active) return

    if (error) {
      alert(`Could not load donor profile: ${error.message}`)
    } else {
      setDonorName(data.full_name || '')
      setBloodGroup(data.blood_group || '')
      setDistrict(data.district || '')
      setPhone(data.phone || '')
      setAvatarUrl(data.avatar_url || '')
    }

    setProfileLoading(false)
  }

  void loadDonorProfile()

  return () => {
    active = false
  }
}, [])

// Load donor notifications and listen for new ones
useEffect(() => {
  let active = true
  let notificationChannel: ReturnType<typeof supabase.channel> | null = null

  const loadNotifications = async () => {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (!active || authError || !user) return

    const { data, error } = await supabase
      .from('notifications')
      .select('id, title, message, is_read, created_at')
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })

    if (!active) return

    if (error) {
      console.error('Notification loading error:', error.message)
      return
    }

    setNotifications(data || [])

    notificationChannel = supabase
      .channel(`donor-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotification = payload.new as DonorNotification

          setNotifications((previous) => {
            if (previous.some((item) => item.id === newNotification.id)) {
              return previous
            }

            return [newNotification, ...previous]
          })
        }
      )
      .subscribe()
  }

  void loadNotifications()

  return () => {
    active = false

    if (notificationChannel) {
      void supabase.removeChannel(notificationChannel)
    }
  }
}, [])
// Upload donor profile photo
const handlePhotoUpload = async (
  event:ChangeEvent<HTMLInputElement>
) => {
  const file = event.target.files?.[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    alert('Please select an image file.')
    return
  }

  if (file.size > 2 * 1024 * 1024) {
    alert('Please choose an image smaller than 2 MB.')
    return
  }

  setPhotoUploading(true)

  try {
    const { data: { user }, error: authError } =
      await supabase.auth.getUser()

    if (authError || !user) {
      throw new Error('Please log in again.')
    }

    const filePath =
      `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`

    const { error: uploadError } = await supabase.storage
      .from('donor-photos')
      .upload(filePath, file)

    if (uploadError) throw uploadError

    const { data: publicData } = supabase.storage
      .from('donor-photos')
      .getPublicUrl(filePath)

    const newAvatarUrl = publicData.publicUrl

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: newAvatarUrl })
      .eq('id', user.id)

    if (updateError) throw updateError

    setAvatarUrl(newAvatarUrl)
    alert('Profile photo updated successfully!')
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Photo upload failed.'

    alert(message)
  } finally {
    setPhotoUploading(false)
    event.target.value = ''
  }
}
  const totalRequests = requests.length

const pendingRequests = requests.filter(
  (request) => request.status === 'Submitted'
).length

const acceptedRequests = requests.filter(
  (request) => request.status === 'Accepted'
).length

const declinedRequests = requests.filter(
  (request) => request.status === 'Declined'
).length

const unreadCount = notifications.filter(
  (notification) => !notification.is_read
).length
  
const handleResponse = async (id: string, response: string) => {
  if (!['Accepted', 'Declined'].includes(response)) return

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    alert('Please log in again to respond.')
    return
  }

  const { error } = await supabase
    .from('donor_responses')
    .upsert(
      {
        request_id: id,
        donor_id: user.id,
        response,
      },
      {
        onConflict: 'request_id,donor_id',
      }
    )

  if (error) {
    console.error('Response error:', error)
    alert('Could not save your response: ' + error.message)
    return
  }

  setDonorResponses((previous) => ({
    ...previous,
    [id]: response,
  }))

  alert(`Your response has been saved: ${response}`)
}
const handleMarkAsRead = async (notificationId: string) => {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)

  if (error) {
    alert('Could not update notification: ' + error.message)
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

  return (
    <div className="min-h-screen bg-slate-50">
{/* Header */}
<header className="bg-white border-b border-slate-200 sticky top-0 z-50">
  <div className="max-w-7xl mx-auto px-5 py-4 flex justify-between items-center">

    <div className="flex items-center gap-2">
      <Droplet size={28} className="text-red-600" fill="currentColor" />
      <span className="text-xl font-bold text-red-600">LIFE LINK</span>
    </div>

    <div className="flex items-center gap-4">

     <button
  onClick={() => setShowNotifications((previous) => !previous)}
  className="relative text-slate-600 hover:text-red-600"
  title="Notifications"
>
  <Bell size={22} />

  {unreadCount > 0 && (
    <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs min-w-5 h-5 rounded-full flex items-center justify-center px-1">
      {unreadCount}
    </span>
  )}
</button>

      {/* Profile Avatar */}
      <button
        onClick={() => setShowProfile(!showProfile)}
        className="w-11 h-11 rounded-full border-2 border-red-200 overflow-hidden bg-red-50 flex items-center justify-center hover:ring-4 hover:ring-red-100 transition"
        title="My Profile"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt="Profile"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-red-600 font-bold text-lg">
            {donorName ? donorName.charAt(0).toUpperCase() : 'D'}
          </span>
        )}
      </button>

      <button
        onClick={onLogout}
        className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-red-600"
      >
        <LogOut size={18} />
        Logout
      </button>

    </div>
  </div>
</header>
{showNotifications && (
  <div className="absolute right-20 top-20 z-50 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-xl border border-slate-200 p-4">

    <div className="flex justify-between items-center mb-4">
      <h3 className="font-bold text-slate-900">
        Notifications
      </h3>

      <button
        onClick={() => setShowNotifications(false)}
        className="text-sm text-slate-500 hover:text-red-600"
      >
        Close
      </button>
    </div>

    <div className="space-y-3 max-h-96 overflow-y-auto">

      {notifications.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-6">
          No notifications yet.
        </p>
      ) : (
        notifications.map((notification) => (
          <div
            key={notification.id}
            className={`rounded-xl border p-3 ${
              notification.is_read
                ? 'bg-white border-slate-200'
                : 'bg-blue-50 border-blue-200'
            }`}
          >
            <div className="flex justify-between gap-2">
              <h4 className="font-semibold text-sm text-slate-900">
                {notification.title}
              </h4>

              {!notification.is_read && (
                <span className="w-2 h-2 rounded-full bg-blue-600 mt-1 shrink-0" />
              )}
            </div>

            <p className="text-sm text-slate-600 mt-1">
              {notification.message}
            </p>

            <p className="text-xs text-slate-400 mt-2">
              {new Date(notification.created_at).toLocaleString()}
            </p>

            {!notification.is_read && (
              <button
                onClick={() => handleMarkAsRead(notification.id)}
                className="text-xs text-blue-600 font-semibold mt-2"
              >
                Mark as read
              </button>
            )}
          </div>
        ))
      )}

    </div>
  </div>
)}
{/* Profile Popup */}
{showProfile && !profileLoading && (
  <>
    <div
      className="fixed inset-0 z-40"
      onClick={() => setShowProfile(false)}
    />

    <div className="absolute right-5 top-20 z-50 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 p-5">

      <div className="flex items-center gap-3 mb-5">

        <div className="w-16 h-16 rounded-full overflow-hidden bg-red-50 flex items-center justify-center border-2 border-red-100">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Donor"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-red-600 text-2xl font-bold">
              {donorName ? donorName.charAt(0).toUpperCase() : 'D'}
            </span>
          )}
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            {donorName || 'Donor'}
          </h3>
          <p className="text-xs text-green-600 font-semibold">
            <ShieldCheck size={13} className="inline mr-1" />
            Registered Member
          </p>
        </div>

      </div>

      <div className="space-y-3 border-t border-slate-100 pt-4">

        <div>
          <p className="text-xs text-slate-400">Blood Group</p>
          <p className="font-semibold text-red-600">
            {bloodGroup || 'Not provided'}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400">District</p>
          <p className="font-semibold text-slate-800">
            {district || 'Not provided'}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400">Phone Number</p>
          <p className="font-semibold text-slate-800">
            {phone || 'Not provided'}
          </p>
        </div>

      </div>

      <label className="mt-5 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-semibold text-sm cursor-pointer">
        {photoUploading ? 'Uploading...' : 'Change Profile Photo'}

        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={photoUploading}
          onChange={handlePhotoUpload}
        />
      </label>

      <button
        onClick={() => setShowProfile(false)}
        className="w-full mt-2 py-2 text-sm text-slate-500 hover:text-slate-800"
      >
        Close
      </button>

    </div>
  </>
)}
     
{/* Request Statistics */}
<div className="max-w-7xl mx-auto px-5 py-6">
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

    <div className="bg-white p-5 rounded-xl border">
      <p className="text-sm text-slate-500">Total Requests</p>
      <h2 className="text-3xl font-bold mt-2">{totalRequests}</h2>
    </div>

    <div className="bg-yellow-50 p-5 rounded-xl border border-yellow-200">
      <p className="text-sm text-yellow-700">Pending</p>
      <h2 className="text-3xl font-bold text-yellow-800 mt-2">
        {pendingRequests}
      </h2>
    </div>

    <div className="bg-green-50 p-5 rounded-xl border border-green-200">
      <p className="text-sm text-green-700">Accepted</p>
      <h2 className="text-3xl font-bold text-green-800 mt-2">
        {acceptedRequests}
      </h2>
    </div>

    <div className="bg-red-50 p-5 rounded-xl border border-red-200">
      <p className="text-sm text-red-700">Declined</p>
      <h2 className="text-3xl font-bold text-red-800 mt-2">
        {declinedRequests}
      </h2>
    </div>

  </div>
</div>

      <main className="max-w-7xl mx-auto px-5 py-8">

        {/* Welcome */}
        <div className="mb-8">
          <p className="text-red-600 font-semibold text-sm">
            DONOR DASHBOARD
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-2">
            Welcome, Donor!
          </h1>
          <p className="text-slate-500 mt-2">
            Your willingness to donate can help save lives.
          </p>
        </div>

        {/* Profile cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="bg-red-50 text-red-600 p-3 rounded-xl w-fit mb-4">
              <Droplet size={24} />
            </div>
            <p className="text-sm text-slate-500">Blood Group</p>
            <h2 className="text-3xl font-bold text-slate-900 mt-1">{bloodGroup || 'N/A'}</h2>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="bg-blue-50 text-blue-600 p-3 rounded-xl w-fit mb-4">
              <MapPin size={24} />
            </div>
            <p className="text-sm text-slate-500">Location</p>
            <h2 className="text-lg font-bold text-slate-900 mt-2">
              {district || 'Not provided'}
            </h2>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="bg-green-50 text-green-600 p-3 rounded-xl w-fit mb-4">
              <Heart size={24} />
            </div>
            <p className="text-sm text-slate-500">Verified Donations</p>
            <h2 className="text-3xl font-bold text-slate-900 mt-1">03</h2>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="bg-purple-50 text-purple-600 p-3 rounded-xl w-fit mb-4">
              <Activity size={24} />
            </div>
            <p className="text-sm text-slate-500">Account Status</p>
            <h2 className="text-lg font-bold text-green-600 mt-2">
              Registered
            </h2>
          </div>

        </div>

        {/* Availability */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Donor Availability
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Control whether you want to receive donation alerts.
              </p>
            </div>

            <button
              onClick={() => setAvailable(!available)}
              className={`px-5 py-3 rounded-xl font-semibold flex items-center gap-2 ${
                available
                  ? 'bg-green-50 text-green-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${
                available ? 'bg-green-500' : 'bg-slate-400'
              }`} />
              {available ? 'Available' : 'Unavailable'}
            </button>
          </div>
        </div>

        {/* Emergency requests */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Emergency Blood Requests
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Sample requests for demonstration
              </p>
            </div>

            <span className="bg-red-50 text-red-600 px-3 py-2 rounded-full text-sm font-semibold">
              {requests.length} Requests
            </span>
          </div>

          <div className="space-y-4">

            {requests.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
                <CheckCircle2 className="mx-auto text-green-500 mb-3" size={35} />
                <h3 className="font-bold text-slate-800">No pending requests</h3>
                <p className="text-sm text-slate-500 mt-1">
                  New sample requests will appear here.
                </p>
              </div>
            )}

  
{requests.map((request) => (
  <div
    key={request.id}
    className="bg-white border border-slate-200 rounded-2xl p-5"
  >
    <div className="flex flex-wrap justify-between gap-4">
      <div className="flex gap-4">
        <div className="bg-red-50 text-red-600 rounded-xl p-4 font-bold text-xl h-fit">
          {request.bloodGroup}
        </div>

        <div>
          <h3 className="font-bold text-lg text-slate-900">
            {request.hospital}
          </h3>

          <p className="text-sm text-slate-500 flex items-center gap-1 mt-2">
            <MapPin size={15} />
            {request.district}
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Component: {request.component}
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Required units: {request.units}
          </p>

          <p className="text-xs text-slate-400 mt-2">
            <Calendar size={14} className="inline mr-1" />
            Requested on: {request.createdAt}
          </p>

          <p className="text-xs mt-2 font-semibold">
            Request Status:{' '}
            <span className="text-yellow-700">
              {request.status}
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-col items-start gap-3">
        <span
          className={`px-3 py-1 rounded-full text-xs font-bold ${
            request.urgency === 'Urgent'
              ? 'bg-red-50 text-red-600'
              : 'bg-blue-50 text-blue-600'
          }`}
        >
          {request.urgency}
        </span>

        {donorResponses[request.id] ? (
          <div className="flex flex-col gap-2">
            <span
              className={`text-sm font-bold ${
                donorResponses[request.id] === 'Accepted'
                  ? 'text-green-700'
                  : 'text-red-700'
              }`}
            >
              Your response: {donorResponses[request.id]}
            </span>

            <button
              disabled={!available}
              onClick={() =>
                handleResponse(
                  request.id,
                  donorResponses[request.id] === 'Accepted'
                    ? 'Declined'
                    : 'Accepted'
                )
              }
              className="text-sm text-blue-600 underline disabled:text-slate-400"
            >
              Change response
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              disabled={!available}
              onClick={() => handleResponse(request.id, 'Accepted')}
              className="bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1"
            >
              <CheckCircle2 size={16} /> Accept
            </button>

            <button
              disabled={!available}
              onClick={() => handleResponse(request.id, 'Declined')}
              className="bg-slate-100 hover:bg-slate-200 disabled:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1"
            >
              <XCircle size={16} /> Decline
            </button>
          </div>
        )}
      </div>
    </div>

    <div className="mt-5 border-t pt-4">
      <h4 className="font-bold text-slate-700 mb-3">
        Request Status Timeline
      </h4>

      <div className="space-y-3">
        {request.statusHistory?.map((history, index) => (
          <div key={index} className="border-l-2 border-red-500 pl-4">
            <p className="font-semibold text-sm">
              {history.status}
            </p>
            <p className="text-xs text-slate-500">
              {history.date}
            </p>
            <p className="text-xs text-slate-500">
              Updated by: {history.changedBy}
            </p>
          </div>
        ))}
      </div>
    </div>
  </div>
))}


          </div>
        </div>

        {/* Real Donation History */}
<div className="bg-white border border-slate-200 rounded-2xl p-6">

  <div className="flex items-center justify-between mb-5">
    <div className="flex items-center gap-3">
      <Calendar className="text-red-600" size={23} />
      <h2 className="text-xl font-bold text-slate-900">
        Donation History
      </h2>
    </div>

    <button
      onClick={loadDonationHistory}
      disabled={donationLoading}
      className="text-sm font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
    >
      {donationLoading ? 'Refreshing...' : 'Refresh'}
    </button>
  </div>

  {donationLoading ? (
    <div className="text-center py-8">
      <p className="text-slate-500">
        Loading donation history...
      </p>
    </div>
  ) : donationHistory.length === 0 ? (
    <div className="text-center py-10 border border-dashed border-slate-300 rounded-xl">
      <ShieldCheck
        className="mx-auto text-slate-300"
        size={42}
      />

      <h3 className="font-semibold text-slate-700 mt-3">
        No Donation History Yet
      </h3>

      <p className="text-sm text-slate-500 mt-2">
        Your verified donation records will appear here after a blood bank records and successfully screens your donation.
      </p>
    </div>
  ) : (
    <div className="space-y-4">

      {donationHistory.map((donation) => (
        <div
          key={donation.id}
          className="border border-slate-100 rounded-xl p-5"
        >

          <div className="flex justify-between items-start gap-3">

            <div className="flex items-center gap-3">
              <ShieldCheck
                className="text-green-600"
                size={25}
              />

              <div>
                <h3 className="font-semibold text-slate-800">
                  {donation.institution_name}
                </h3>

                <p className="text-sm text-slate-500 mt-1">
                  Blood Group: {donation.blood_group}
                </p>

                <p className="text-sm text-slate-500 mt-1">
                  Component: {donation.component}
                </p>

                <p className="text-sm text-slate-500 mt-1">
                  Units: {donation.units}
                </p>

                <p className="text-sm text-slate-500 mt-1">
                  Date: {new Date(
                    donation.donation_date + 'T00:00:00'
                  ).toLocaleDateString()}
                </p>
              </div>
            </div>

            <span className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full font-semibold">
              Verified
            </span>

          </div>

        </div>
      ))}

    </div>
  )}

</div>
        <p className="text-center text-xs text-slate-400 mt-8">
          LIFE LINK · Donor Dashboard · Sample data only
        </p>

      </main>
    </div>
  )
}
