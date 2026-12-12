
import { useState,useEffect, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import {
  Droplet,
  MapPin,
  Clock,
  LogOut,
  PlusCircle,
  ClipboardList,
  Activity,
  CheckCircle2,
  Bell,
} from 'lucide-react'

type ReceiverDashboardProps = {
  onLogout: () => void
  requests: BloodRequest[]
  setRequests: React.Dispatch<React.SetStateAction<BloodRequest[]>>
}

export type BloodRequest = {
  id: string
  bloodGroup: string
  component: string
  units: number
  district: string
  taluk?: string
  pincode?: string
  hospital: string
  urgency: string
  status: string
  createdAt: string
  statusHistory: {
    status: string
    date: string
    changedBy: string
  }[]
}
// Taluks are filtered by the selected Karnataka district.
const TALUKS_BY_DISTRICT: Record<string, string[]> = {
  'Bagalkot': ['Bagalkot', 'Terdal', 'Mudhol', 'Badami', 'Bilagi', 'Hunagunda', 'Ilkal', 'Rabkavi Banhatti', 'Guledgudda', 'Jamkhandi'],
  'Ballari': ['Ballari', 'Kurugodu', 'Kampli', 'Sanduru', 'Siruguppa'],
  'Belagavi': ['Belagavi', 'Athani', 'Bailhongal', 'Chikkodi', 'Gokak', 'Khanapur', 'Mudalgi', 'Nippani', 'Raibag', 'Savadatti', 'Ramdurg', 'Kagawad', 'Hukkeri', 'Kittur', 'Yaragatti'],
  'Bengaluru Rural': ['Nelamangala', 'Doddaballapura', 'Devanahalli', 'Hoskote'],
  'Bengaluru South': ['Ramanagara', 'Magadi', 'Kanakapura', 'Channapatna', 'Harohalli'],
  'Bengaluru Urban': ['Bengaluru North', 'Bengaluru South', 'Bengaluru East', 'Bengaluru West', 'Anekal'],
  'Bidar': ['Aurad', 'Basavakalyan', 'Bhalki', 'Bidar', 'Chitgoppa', 'Hulsur', 'Humnabad', 'Kamalnagar'],
  'Chamarajanagar': ['Chamarajanagar', 'Gundlupet', 'Kollegal', 'Yelandur', 'Hanur'],
  'Chikkaballapur': ['Chikkaballapur', 'Bagepalli', 'Chintamani', 'Gauribidanur', 'Gudibanda', 'Sidlaghatta', 'Chelur', 'Manchenahalli'],
  'Chikkamagaluru': ['Chikkamagaluru', 'Kadur', 'Koppa', 'Mudigere', 'Narasimharajapura', 'Sringeri', 'Tarikere', 'Ajjampura', 'Kalasa'],
  'Chitradurga': ['Chitradurga', 'Challakere', 'Hiriyur', 'Holalkere', 'Hosadurga', 'Molakalmuru'],
  'Dakshina Kannada': ['Mangaluru', 'Ullal', 'Mulki', 'Moodabidri', 'Bantwal', 'Belthangady', 'Puttur', 'Sullia', 'Kadaba'],
  'Davanagere': ['Davanagere', 'Harihar', 'Channagiri', 'Honnali', 'Nyamati', 'Jagalur'],
  'Dharwad': ['Kalghatgi', 'Dharwad', 'Hubballi Rural', 'Hubballi Urban', 'Kundgol', 'Navalgund', 'Alnavar', 'Annigeri'],
  'Gadag': ['Gadag', 'Nargund', 'Mundargi', 'Ron', 'Gajendragad', 'Lakshmeshwar', 'Shirahatti'],
  'Hassan': ['Hassan', 'Arasikere', 'Channarayapatna', 'Holenarasipura', 'Sakleshpur', 'Alur', 'Arkalgud', 'Belur'],
  'Haveri': ['Ranebennur', 'Byadgi', 'Hangal', 'Haveri', 'Savanur', 'Hirekerur', 'Shiggaon', 'Rattihalli'],
  'Kalaburagi': ['Kalaburagi', 'Afzalpur', 'Aland', 'Chincholi', 'Chitapur', 'Jevargi', 'Sedam', 'Kamalapur', 'Shahabad', 'Kalagi', 'Yedrami'],
  'Kodagu': ['Madikeri', 'Somwarpet', 'Virajpet', 'Ponnampet', 'Kushalnagar'],
  'Kolar': ['Kolar', 'Bangarapet', 'Malur', 'Mulbagal', 'Srinivaspur', 'KGF'],
  'Koppal': ['Koppal', 'Gangavathi', 'Kushtagi', 'Yelburga', 'Kanakagiri', 'Karatagi', 'Kukanoor'],
  'Mandya': ['Mandya', 'Maddur', 'Malavalli', 'Srirangapatna', 'Krishnarajpet', 'Nagamangala', 'Pandavapura'],
  'Mysuru': ['Mysuru', 'Hunsur', 'Krishnarajanagara', 'Nanjangud', 'Heggadadevankote', 'Periyapatna', 'Tirumakudalu Narasipura', 'Saraguru', 'Saligrama'],
  'Raichur': ['Raichur', 'Sindhanur', 'Manvi', 'Devadurga', 'Lingasugur', 'Mudgal', 'Maski', 'Sirwar'],
  'Ramanagara': ['Ramanagara', 'Magadi', 'Kanakapura', 'Channapatna', 'Harohalli'],
  'Shivamogga': ['Shivamogga', 'Sagara', 'Bhadravathi', 'Hosanagara', 'Shikaripura', 'Soraba', 'Thirthahalli'],
  'Tumakuru': ['Tumakuru', 'Chikkanayakanahalli', 'Kunigal', 'Madhugiri', 'Sira', 'Tiptur', 'Gubbi', 'Koratagere', 'Pavagada', 'Turuvekere'],
  'Udupi': ['Udupi', 'Kapu', 'Byndoor', 'Karkala', 'Kundapura', 'Hebri', 'Brahmavara'],
  'Uttara Kannada': ['Karwar', 'Sirsi', 'Joida', 'Dandeli', 'Bhatkal', 'Kumta', 'Ankola', 'Haliyal', 'Honnavar', 'Mundgod', 'Siddapur', 'Yellapur'],
  'Vijayanagara': ['Hosapete', 'Hagaribommanahalli', 'Harapanahalli', 'Hoovina Hadagali', 'Kudligi', 'Kottur'],
  'Vijayapura': ['Vijayapura', 'Indi', 'Basavana Bagewadi', 'Sindgi', 'Muddebihal', 'Talikote', 'Devara Hipparagi', 'Chadchan', 'Tikota', 'Babaleshwar', 'Kolhar', 'Nidagundi', 'Alamela'],
}

type DonorResponse = {
  id: string
  request_id: string
  donor_id: string
  response: string
  created_at: string
}

export default function ReceiverDashboard({
  onLogout,
  requests,
  setRequests,
}: ReceiverDashboardProps) {
  const [bloodGroup, setBloodGroup] = useState('O+')
  const [component, setComponent] = useState('Whole Blood')
  const [units, setUnits] = useState('1')
  const [district, setDistrict] = useState('')
  const [taluk, setTaluk] = useState('')
  const [pincode, setPincode] = useState('')
  const [hospitalName, setHospitalName] = useState('')
  const [urgency, setUrgency] = useState('Normal')
  

type ReceiverNotification = {
  id: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

const [notifications, setNotifications] = useState<ReceiverNotification[]>([])
const [showNotifications, setShowNotifications] = useState(false)
const [donorResponses, setDonorResponses] = useState<
  Record<string, DonorResponse[]>
>({})
  



  
useEffect(() => {
  let active = true

  const loadRequests = async () => {
    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      if (active) {
        alert('Please log in again to load your requests.')
      }
      return
    }

    const { data, error } = await supabase
      .from('blood_requests')
      .select(`
        id,
        blood_group,
        component,
        units,
        district,
        taluk,
        pincode,
        hospital_name,
        urgency,
        status,
        created_at
      `)
      .eq('receiver_id', user.id)
      .order('created_at', { ascending: false })

    if (!active) return

    if (error) {
      alert(`Could not load requests: ${error.message}`)
      return
    }

    
const savedRequests: BloodRequest[] = (data || []).map((item) => {
  const date = item.created_at
    ? new Date(item.created_at).toLocaleString()
    : new Date().toLocaleString()

  return {
    id: item.id,
    bloodGroup: item.blood_group,
    component: item.component,
    units: item.units,
    district: item.district,
    taluk: item.taluk || '',
    pincode: item.pincode || '',
    hospital: item.hospital_name,
    urgency: item.urgency,
    status: item.status,
    createdAt: date,
    statusHistory: [
      {
        status: item.status,
        date,
        changedBy: 'Receiver',
      },
    ],
  }
})

setRequests(savedRequests)
  }

  void loadRequests()

  return () => {
    active = false
  }
}, [setRequests])

useEffect(() => {
  let active = true
  let channel: ReturnType<typeof supabase.channel> | null = null

  const loadNotifications = async () => {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (!active) return

    if (authError || !user) return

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

    channel = supabase
      .channel(`receiver-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotification =
            payload.new as ReceiverNotification

          setNotifications((previous) => [
            newNotification,
            ...previous,
          ])
        }
      )
      .subscribe()
  }

  void loadNotifications()

  return () => {
    active = false

    if (channel) {
      void supabase.removeChannel(channel)
    }
  }
}, [])
useEffect(() => {
  let active = true
  let channel: ReturnType<typeof supabase.channel> | null = null

  const loadDonorResponses = async () => {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (!active || authError || !user) return

    const { data, error } = await supabase
      .from('donor_responses')
      .select('id, request_id, donor_id, response, created_at')
      .order('created_at', { ascending: true })

    if (!active) return

    if (error) {
      console.error('Donor response loading error:', error.message)
      return
    }

    const grouped: Record<string, DonorResponse[]> = {}

    ;(data || []).forEach((item) => {
      const response = item as DonorResponse

      if (!grouped[response.request_id]) {
        grouped[response.request_id] = []
      }

      grouped[response.request_id].push(response)
    })

    setDonorResponses(grouped)

    channel = supabase
      .channel(`receiver-donor-responses-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'donor_responses',
        },
        (payload) => {
          const response = payload.new as DonorResponse

          if (!response?.request_id || !response?.donor_id) return

          setDonorResponses((previous) => {
            const existing = previous[response.request_id] || []

            const updated = existing.filter(
              (item) => item.donor_id !== response.donor_id
            )

            updated.push(response)

            updated.sort(
              (a, b) =>
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime()
            )

            return {
              ...previous,
              [response.request_id]: updated,
            }
          })
        }
      )
      .subscribe()
  }

  void loadDonorResponses()

  return () => {
    active = false

    if (channel) {
      void supabase.removeChannel(channel)
    }
  }
}, [])
  
const activeRequests = requests.filter(
  (request) =>
    request.status !== 'Cancelled (Demo)' &&
    request.status !== 'Closed (Demo)'
)

const totalRequests = activeRequests.length

const acceptedRequests = activeRequests.filter((request) =>
  (donorResponses[request.id] || []).some(
    (response) => response.response === 'Accepted'
  )
).length

const declinedRequests = activeRequests.filter((request) => {
  const responses = donorResponses[request.id] || []

  return (
    responses.some((response) => response.response === 'Declined') &&
    !responses.some((response) => response.response === 'Accepted')
  )
}).length

const pendingRequests =
  totalRequests - acceptedRequests - declinedRequests

  
const handleRequest = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()

  const submitter = (e.nativeEvent as SubmitEvent).submitter

  const emergency =
    submitter instanceof HTMLButtonElement &&
    submitter.dataset.emergency === 'true'

  const finalUrgency = emergency ? 'Urgent' : urgency

  if (!hospitalName.trim()) {
    alert('Please enter the hospital name.')
    return
  }

  if (!district) {
    alert('Please select your district.')
    return
  }

  if (!taluk) {
    alert('Please select your taluk.')
    return
  }

  if (!/^\d{6}$/.test(pincode.trim())) {
    alert('Please enter a valid 6-digit PIN code.')
    return
  }

  const { data: { user }, error: userError } =
    await supabase.auth.getUser()

  if (userError || !user) {
    alert('Please log in again to submit your request.')
    return
  }

  const { data, error } = await supabase
    .from('blood_requests')
    .insert({
      receiver_id: user.id,
      institution_id: null,
      blood_group: bloodGroup,
      component,
      units: Number(units),
      district,
      taluk,
      pincode: pincode.trim(),
      hospital_name: hospitalName.trim(),
      urgency: finalUrgency,
      status: 'Submitted',
    })
    .select(`
      id,
      blood_group,
      component,
      units,
      district,
      taluk,
      pincode,
      hospital_name,
      urgency,
      status,
      created_at
    `)
    .single()

  if (error) {
    alert(`Request submission failed: ${error.message}`)
    console.error('Blood request insert error:', error)
    return
  }

  const date = new Date(data.created_at).toLocaleString()

  const newRequest: BloodRequest = {
    id: data.id,
    bloodGroup: data.blood_group,
    component: data.component,
    units: data.units,
    district: data.district,
    taluk: data.taluk || '',
    pincode: data.pincode || '',
    hospital: data.hospital_name,
    urgency: data.urgency,
    status: data.status,
    createdAt: date,
    statusHistory: [
      {
        status: data.status,
        date,
        changedBy: 'Receiver',
      },
    ],
  }

  setRequests((previous) => [newRequest, ...previous])

  setHospitalName('')
  setDistrict('')
  setTaluk('')
  setPincode('')
  setUnits('1')

  alert(
    emergency
      ? 'Emergency SOS request submitted successfully!'
      : 'Blood request submitted successfully!'
  )
}

const handleCancelRequest = (id: string) => {
  const confirmed = window.confirm(
    'Are you sure you want to cancel this blood request?'
  )

  if (!confirmed) return

  const currentDate = new Date().toLocaleString()

  setRequests((previous) =>
    previous.map((request) =>
      request.id === id
        ? {
            ...request,
            status: 'Cancelled (Demo)',
            statusHistory: [
              ...(request.statusHistory ?? []),
              {
                status: 'Cancelled (Demo)',
                date: currentDate,
                changedBy: 'Receiver',
              },
            ],
          }
        : request
    )
  )
}
  return (
    <div className="min-h-screen bg-slate-50">

      <header className="bg-white border-b border-slate-200 px-5 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Droplet size={30} className="text-red-600" fill="currentColor" />
            <h1 className="text-2xl font-extrabold text-red-600">
              LIFE LINK
            </h1>
          </div>

         
<div className="flex items-center gap-4">
  <div className="relative">
    <button
      onClick={() => setShowNotifications((previous) => !previous)}
      className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-700"
      aria-label="Notifications"
    >
      <Bell size={23} />

      {notifications.filter((item) => !item.is_read).length > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs font-bold rounded-full min-w-5 h-5 flex items-center justify-center px-1">
          {notifications.filter((item) => !item.is_read).length}
        </span>
      )}
    </button>

    {showNotifications && (
      <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="font-bold text-slate-900">
            Notifications
          </h3>
          <span className="text-xs text-slate-500">
            {notifications.filter((item) => !item.is_read).length} unread
          </span>
        </div>

        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No notifications yet.
            </p>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`p-4 border-b ${
                  item.is_read ? 'bg-white' : 'bg-red-50'
                }`}
              >
                <p className="font-semibold text-sm text-slate-900">
                  {item.title}
                </p>

                <p className="text-sm text-slate-600 mt-1">
                  {item.message}
                </p>

                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-slate-400">
                    {new Date(item.created_at).toLocaleString()}
                  </span>

                  {!item.is_read && (
                    <button
                      onClick={async () => {
                        const { error } = await supabase
                          .from('notifications')
                          .update({ is_read: true })
                          .eq('id', item.id)

                        if (error) {
                          alert('Could not mark notification as read: ' + error.message)
                          return
                        }

                        setNotifications((previous) =>
                          previous.map((notification) =>
                            notification.id === item.id
                              ? { ...notification, is_read: true }
                              : notification
                          )
                        )
                      }}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    )}
  </div>

  <button
    onClick={onLogout}
    className="flex items-center gap-2 text-slate-600 hover:text-red-600"
  >
    <LogOut size={18} />
    Logout
  </button>
</div>

        </div>
      </header>
      <div className="max-w-7xl mx-auto px-5 py-6">
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

    <div className="bg-white p-5 rounded-xl border">
      <p className="text-sm text-slate-500">Total Requests</p>
      <h2 className="text-3xl font-bold text-slate-900 mt-2">
        {totalRequests}
      </h2>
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

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">
            Receiver Dashboard
          </h2>
          <p className="text-slate-500 mt-2">
            Create and track your emergency blood requests.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5 mb-8">

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <Droplet className="text-red-600 mb-3" size={28} />
            <p className="text-slate-500 text-sm">Blood Requests</p>
            <h3 className="text-3xl font-bold">
              {requests.length}
            </h3>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <Activity className="text-blue-600 mb-3" size={28} />
            <p className="text-slate-500 text-sm">Active Requests</p>
            <h3 className="text-3xl font-bold">
              {requests.length}
            </h3>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <CheckCircle2 className="text-green-600 mb-3" size={28} />
            <p className="text-slate-500 text-sm">Completed Requests</p>
            <h3 className="text-3xl font-bold">0</h3>
          </div>

        </div>

        <div className="grid lg:grid-cols-2 gap-8">

          <section className="bg-white rounded-2xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <PlusCircle className="text-red-600" size={25} />
              <h3 className="text-xl font-bold">
                Create Blood Request
              </h3>
            </div>

           <form
  id="receiver-request-form"
  onSubmit={handleRequest}
  className="space-y-5"
>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Blood Group
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full border rounded-xl p-3"
                >
                  {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(
                    (group) => (
                      <option key={group}>{group}</option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Blood Component
                </label>
                <select
                  value={component}
                  onChange={(e) => setComponent(e.target.value)}
                  className="w-full border rounded-xl p-3"
                >
                  <option>Whole Blood</option>
                  <option>Red Blood Cells</option>
                  <option>Platelets</option>
                  <option>Plasma</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Number of Units
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  required
                  value={units}
                  onChange={(e) => setUnits(e.target.value)}
                  className="w-full border rounded-xl p-3"
                />
              </div>

<div>
  <label className="block text-sm font-semibold mb-2">
    District
  </label>

  <select
    required
    value={district}
    onChange={(e) => {
      setDistrict(e.target.value)
      setTaluk('')
    }}
    className="w-full border rounded-xl p-3 bg-white"
  >
    <option value="">Select your district</option>
    {[
      'Bagalkot',
      'Ballari',
      'Belagavi',
      'Bengaluru Rural',
      'Bengaluru South',
      'Bengaluru Urban',
      'Bidar',
      'Chamarajanagar',
      'Chikkaballapur',
      'Chikkamagaluru',
      'Chitradurga',
      'Dakshina Kannada',
      'Davanagere',
      'Dharwad',
      'Gadag',
      'Hassan',
      'Haveri',
      'Kalaburagi',
      'Kodagu',
      'Kolar',
      'Koppal',
      'Mandya',
      'Mysuru',
      'Raichur',
      'Ramanagara',
      'Shivamogga',
      'Tumakuru',
      'Udupi',
      'Uttara Kannada',
      'Vijayanagara',
      'Vijayapura',
    ].map((name) => (
      <option key={name} value={name}>
        {name}
      </option>
    ))}
  </select>
</div>


              <div>
                <label className="block text-sm font-semibold mb-2">
                  Taluk
                </label>
                <select
                  required
                  value={taluk}
                  onChange={(e) => setTaluk(e.target.value)}
                  disabled={!district}
                  className="w-full border rounded-xl p-3 bg-white disabled:bg-slate-100"
                >
                  <option value="">
                    {district ? 'Select your taluk' : 'Select district first'}
                  </option>
                  {(TALUKS_BY_DISTRICT[district] || []).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  PIN Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit PIN code"
                  className="w-full border rounded-xl p-3 bg-white"
                />
              </div>

              <div>
  <label className="block text-sm font-semibold mb-2">
    Hospital Name
  </label>

  <input
    type="text"
    required
    value={hospitalName}
    onChange={(e) => setHospitalName(e.target.value)}
    placeholder="Enter the hospital where blood is required"
    className="w-full border rounded-xl p-3 bg-white"
  />

  <p className="text-xs text-slate-500 mt-2">
    Blood Banks in your selected district will automatically receive your request.
  </p>
</div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Urgency
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  className="w-full border rounded-xl p-3"
                >
                  <option>Normal</option>
                  <option>Urgent</option>
                  <option>Emergency</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl"
              >
                Submit Blood Request
              </button>
<button
  type="submit"
  data-emergency="true"
  className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-3 rounded-xl mt-3"
>
  🚨 Emergency SOS
</button>
            </form>
          </section>

          <section className="bg-white rounded-2xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <ClipboardList className="text-red-600" size={25} />
              <h3 className="text-xl font-bold">
                My Blood Requests
              </h3>
            </div>

            <div className="max-h-[500px] overflow-y-auto overscroll-contain pr-2">
  {requests.length === 0 ? (
    <div className="text-center py-16">
      <Droplet
        size={45}
        className="mx-auto text-slate-300 mb-4"
      />
      <p className="font-semibold text-slate-600">
        No requests yet
      </p>
      <p className="text-sm text-slate-400 mt-2">
        Your submitted requests will appear here.
      </p>
    </div>
  ) : (
    <div className="space-y-4">
      {requests.map((request) => (
        <div
          key={request.id}
          className="border rounded-xl p-4"
        >
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-red-600">
              {request.bloodGroup}
            </span>

            <span
              className={`text-xs px-3 py-1 rounded-full font-semibold ${
                request.status === 'Accepted (Demo)'
                  ? 'bg-green-100 text-green-800'
                  : request.status === 'Declined (Demo)'
                  ? 'bg-red-100 text-red-800'
                  : request.status === 'Under Review (Demo)'
                  ? 'bg-blue-100 text-blue-800'
                  : request.status === 'Cancelled (Demo)'
                  ? 'bg-slate-200 text-slate-700'
                  : 'bg-yellow-100 text-yellow-800'
              }`}
            >
              {request.status}
            </span>
          </div>

          <p className="font-semibold">{request.hospital}</p>

          <p className="text-sm text-slate-500 mt-2">
            {request.component} • {request.units} unit(s)
          </p>

          <p className="text-xs text-slate-400 mt-2">
            <Clock size={14} className="inline mr-1" />
            Requested on: {request.createdAt}
          </p>

          <p className="text-sm text-slate-500 flex items-center gap-2 mt-2">
            <MapPin size={15} />
            {[request.taluk, request.district].filter(Boolean).join(', ')}{request.pincode ? ` - ${request.pincode}` : ''}
          </p>

          <p className="text-sm text-slate-500 flex items-center gap-2 mt-2">
            <Clock size={15} />
            {request.urgency}
          </p>

          <div className="mt-4 p-4 rounded-xl border border-slate-200 bg-slate-50">
            <h4 className="font-bold text-slate-800 mb-3">
              Donor Responses
            </h4>

            <div className="flex flex-wrap gap-2 mb-3">
              <span className="text-xs font-semibold bg-green-100 text-green-700 px-3 py-1 rounded-full">
                {(donorResponses[request.id] || []).filter(
                  (item) => item.response === 'Accepted'
                ).length} Accepted
              </span>

              <span className="text-xs font-semibold bg-red-100 text-red-700 px-3 py-1 rounded-full">
                {(donorResponses[request.id] || []).filter(
                  (item) => item.response === 'Declined'
                ).length} Declined
              </span>
            </div>

            {(donorResponses[request.id] || []).length === 0 ? (
              <p className="text-sm text-slate-500">
                Waiting for donor responses...
              </p>
            ) : (
              <div className="space-y-2">
                {(donorResponses[request.id] || []).map((response, index) => (
                  <div
                    key={response.id}
                    className="flex justify-between items-center bg-white border rounded-lg p-3"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-800">
                        Donor {index + 1}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {new Date(response.created_at).toLocaleString()}
                      </p>
                    </div>

                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        response.response === 'Accepted'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {response.response}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {request.status !== 'Cancelled (Demo)' &&
           request.status !== 'Closed (Demo)' ? (
            <button
              onClick={() => handleCancelRequest(request.id)}
              className="mt-4 bg-red-100 hover:bg-red-200 text-red-700 px-4 py-2 rounded-lg text-sm font-semibold"
            >
              Cancel Request
            </button>
          ) : null}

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
  )}
</div>
          </section>

        </div>

        <p className="text-xs text-slate-500 mt-8 leading-6">
          Demo only: requests are stored temporarily in this browser session.
          Blood collection, compatibility testing, crossmatching and issuing
          must be handled by licensed blood banks and qualified professionals.
        </p>

      </main>
    </div>
  )
}
