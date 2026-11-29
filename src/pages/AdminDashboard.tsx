import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, AlertTriangle, Building2, ClipboardList,
  Droplet, RefreshCw, ShieldCheck, Users,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { BloodRequest } from './ReceiverDashboard'

type Institution = {
  id: string; name: string; type: string; registration_number: string | null
  contact_email: string | null; phone: string | null; district: string | null
  verification_status: string; created_at: string
}
type UserRow = {
  id: string; full_name: string | null; role: string; email: string | null
  is_suspended: boolean; created_at: string
}
type ActivityRow = {
  id: string; action: string; target_type: string; target_id: string
  details: Record<string, unknown> | null; created_at: string
}
type Props = {
  onLogout: () => void
  requests: BloodRequest[]
  setRequests: React.Dispatch<React.SetStateAction<BloodRequest[]>>
}
const statusClass = (status: string) =>
  status === 'Verified' || status === 'Accepted' ? 'bg-green-100 text-green-800'
  : status === 'Rejected' || status === 'Declined' ? 'bg-red-100 text-red-800'
  : 'bg-amber-100 text-amber-800'

export default function AdminDashboard({ onLogout, requests, setRequests }: Props) {
  const [institutions, setInstitutions] = useState<Institution[]>([])
  const [users, setUsers] = useState<UserRow[]>([])
  const [logs, setLogs] = useState<ActivityRow[]>([])
  const [liveRequests, setLiveRequests] = useState<BloodRequest[]>(requests)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [institutionSearch, setInstitutionSearch] = useState('')
  const [institutionType, setInstitutionType] = useState('All')
  const [userSearch, setUserSearch] = useState('')
  const [userRole, setUserRole] = useState('All')
  const [requestSearch, setRequestSearch] = useState('')
  const [requestStatus, setRequestStatus] = useState('All')
  const [tab, setTab] = useState('Overview')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    const [inst, usr, activity, req] = await Promise.all([
      supabase.from('institutions').select('id,name,type,registration_number,contact_email,phone,district,verification_status,created_at').in('type', ['Hospital','Blood Bank']).order('created_at', { ascending: false }),
      supabase.rpc('admin_list_users'),
      supabase.from('admin_activity_logs').select('id,action,target_type,target_id,details,created_at').order('created_at', { ascending: false }).limit(100),
      supabase.from('blood_requests').select('id,blood_group,component,units,district,hospital_name,urgency,status,created_at').order('created_at', { ascending: false }),
    ])
    const firstError = inst.error || usr.error || activity.error || req.error
    if (firstError) setError(firstError.message)
    if (inst.data) setInstitutions(inst.data as Institution[])
    if (usr.data) setUsers(usr.data as UserRow[])
    if (activity.data) setLogs(activity.data as ActivityRow[])
    if (req.data) {
      const mapped: BloodRequest[] = req.data.map((r: any) => ({
        id: r.id, bloodGroup: r.blood_group, component: r.component, units: r.units,
        district: r.district, hospital: r.hospital_name, urgency: r.urgency,
        status: r.status, createdAt: r.created_at, statusHistory: [],
      }))
      setLiveRequests(mapped); setRequests(mapped)
    }
    setLoading(false)
  }, [setRequests])

  useEffect(() => { void load() }, [load])

  const act = async (
  key: string,
  fn: () => PromiseLike<{ error: any; data?: any }>,
  success: string
) => {
  setBusy(key)
  setError('')
  setNotice('')

  try {
    const result = await fn()

    console.log(
  'FULL ADMIN RPC RESULT:',
  JSON.stringify(result, null, 2)
)

    if (result.error) {
      setError(result.error.message || 'Action failed.')
      console.error(
  'FULL ADMIN RPC ERROR:',
  JSON.stringify(result.error, null, 2)
)
      return
    }

    setNotice(success)
    await load()
  } catch (err) {
    console.error('Admin action exception:', err)
    setError(err instanceof Error ? err.message : 'Unexpected error.')
  } finally {
    setBusy('')
  }
}
  const verifyInstitution = (id: string, decision: 'Approved' | 'Rejected') =>
  act(id, () => supabase.rpc('admin_review_institution', {
    p_institution_id: id,
    p_decision: decision,
  }), `Institution ${decision.toLowerCase()} successfully.`)

  const toggleUser = (user: UserRow) =>
    act(user.id, () => supabase.rpc('admin_set_user_suspension', {
      p_user_id: user.id, p_suspend: !user.is_suspended,
    }), `${user.full_name || user.email || 'User'} ${user.is_suspended ? 'reactivated' : 'suspended'}.`)

  const filteredInstitutions = useMemo(() => institutions.filter(i =>
    (institutionType === 'All' || i.type === institutionType) &&
    `${i.name} ${i.registration_number || ''} ${i.district || ''}`.toLowerCase().includes(institutionSearch.toLowerCase())
  ), [institutions, institutionType, institutionSearch])
  const filteredUsers = useMemo(() => users.filter(u =>
    (userRole === 'All' || u.role === userRole) &&
    `${u.full_name || ''} ${u.email || ''}`.toLowerCase().includes(userSearch.toLowerCase())
  ), [users, userRole, userSearch])
  const filteredRequests = useMemo(() => liveRequests.filter(r =>
    (requestStatus === 'All' || r.status === requestStatus) &&
    `${r.bloodGroup} ${r.hospital} ${r.district}`.toLowerCase().includes(requestSearch.toLowerCase())
  ), [liveRequests, requestStatus, requestSearch])

  const counts = {
    donors: users.filter(u => u.role === 'Donor').length,
    receivers: users.filter(u => u.role === 'Receiver').length,
    hospitals: institutions.filter(i => i.type === 'Hospital').length,
    banks: institutions.filter(i => i.type === 'Blood Bank').length,
    pendingInstitutions: institutions.filter(i => i.verification_status === 'Pending').length,
    pendingRequests: liveRequests.filter(r => ['Submitted','Under Review'].includes(r.status)).length,
    emergencies: liveRequests.filter(r => r.urgency === 'Emergency' && !['Closed','Cancelled','Declined'].includes(r.status)).length,
  }

  const nav = ['Overview','Emergency Alerts','Institution Verification','User Management','Blood Requests','Activity Log']
  const jump = (name: string) => {
    setTab(name)
    document.getElementById(name.toLowerCase().replaceAll(' ','-'))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="sticky top-0 z-40 border-b bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3"><ShieldCheck className="text-red-600" size={30}/><div><h1 className="text-xl font-extrabold">LIFE LINK</h1><p className="text-sm text-slate-500">Administrator Control Centre</p></div></div>
        <div className="flex gap-2"><button onClick={() => void load()} className="rounded-lg border px-3 py-2 font-semibold hover:bg-slate-50"><RefreshCw size={17}/></button><button onClick={onLogout} className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">Logout</button></div>
      </div>
      <nav className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 pb-3">{nav.map(n=><button key={n} onClick={()=>jump(n)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${tab===n?'bg-red-600 text-white':'bg-slate-100 hover:bg-red-50'}`}>{n}</button>)}</nav>
    </header>
    <main className="mx-auto max-w-7xl space-y-8 px-5 py-8">
      <div><h2 className="text-2xl font-extrabold">Admin Dashboard</h2><p className="mt-1 text-slate-600">Live records from your LIFE LINK Supabase database.</p></div>
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-green-800">{notice}</div>}
      {loading && <p className="rounded-xl bg-blue-50 p-4 text-blue-800">Loading live administration data…</p>}
      <section id="overview" className="scroll-mt-36 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Donors',counts.donors,Users],['Receivers',counts.receivers,Users],['Hospitals',counts.hospitals,Building2],['Blood Banks',counts.banks,Droplet],
          ['Pending Verifications',counts.pendingInstitutions,ShieldCheck],['Total Requests',liveRequests.length,ClipboardList],['Pending Requests',counts.pendingRequests,Activity],['Active Emergencies',counts.emergencies,AlertTriangle],
        ].map(([label,value,Icon]: any)=><div key={label} className="rounded-2xl border bg-white p-5 shadow-sm"><Icon className="text-red-600" size={25}/><p className="mt-3 text-sm text-slate-500">{label}</p><p className="text-3xl font-extrabold">{value}</p></div>)}
      </section>
      
<section
  id="emergency-alerts"
  className="scroll-mt-36 rounded-2xl border border-red-200 bg-red-50 p-6"
>
  <h3 className="mb-4 flex items-center gap-2 text-xl font-bold text-red-800">
    <AlertTriangle /> Emergency Alerts
  </h3>

  <div className="max-h-[400px] overflow-y-auto overscroll-contain pr-2">
    {liveRequests.filter(
      r =>
        ['Urgent', 'Emergency'].includes(r.urgency) &&
        !['Closed', 'Cancelled', 'Declined'].includes(r.status)
    ).length === 0 ? (
      <p className="text-slate-600">
        No active urgent or emergency requests.
      </p>
    ) : (
      liveRequests.filter(
        r =>
          ['Urgent', 'Emergency'].includes(r.urgency) &&
          !['Closed', 'Cancelled', 'Declined'].includes(r.status)
      ).map(r => (
        <div
          key={r.id}
          className="mb-2 rounded-xl border border-red-100 bg-white p-4"
        >
          <b>{r.urgency}: {r.bloodGroup} · {r.component}</b>
          <p>{r.hospital} — {r.district} · {r.units} unit(s)</p>
          <span className="text-sm text-slate-600">{r.status}</span>
        </div>
      ))
    )}
  </div>
</section>

      
<section
  id="institution-verification"
  className="scroll-mt-36 rounded-2xl border bg-white p-6 shadow-sm"
>
  <h3 className="mb-4 text-xl font-bold">
    Institution Verification
  </h3>

  <div className="mb-4 flex flex-wrap gap-3">
    <input
      value={institutionSearch}
      onChange={e => setInstitutionSearch(e.target.value)}
      placeholder="Search name, registration or district"
      className="min-w-60 flex-1 rounded-lg border px-4 py-3"
    />

    <select
      value={institutionType}
      onChange={e => setInstitutionType(e.target.value)}
      className="rounded-lg border px-4 py-3"
    >
      <option>All</option>
      <option>Hospital</option>
      <option>Blood Bank</option>
    </select>
  </div>

  <div className="max-h-[400px] overflow-auto overscroll-contain rounded-lg pr-1">
    <table className="w-full text-left text-sm">
      <thead className="sticky top-0 z-10 bg-slate-100">
        <tr>
          {['Institution', 'Type', 'Registration', 'District', 'Status', 'Actions'].map(x => (
            <th key={x} className="p-3">{x}</th>
          ))}
        </tr>
      </thead>

      <tbody>
        {filteredInstitutions.map(i => (
          <tr key={i.id} className="border-t">
            <td className="p-3">
              <b>{i.name}</b>
              <p className="text-xs text-slate-500">
                {i.contact_email} · {i.phone}
              </p>
            </td>

            <td className="p-3">{i.type}</td>
            <td className="p-3">{i.registration_number || '—'}</td>
            <td className="p-3">{i.district || '—'}</td>

            <td className="p-3">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(i.verification_status)}`}>
                {i.verification_status}
              </span>
            </td>

            <td className="p-3">
              {i.verification_status === 'Pending' ? (
                <div className="flex gap-2">
                  <button
                    disabled={!!busy}
                    onClick={() => void verifyInstitution(i.id, 'Approved')}
                    className="rounded-lg bg-green-600 px-3 py-2 text-white disabled:opacity-50"
                  >
                    {busy === i.id ? 'Saving…' : 'Approve'}
                  </button>

                  <button
                    disabled={!!busy}
                    onClick={() => void verifyInstitution(i.id, 'Rejected')}
                    className="rounded-lg bg-red-600 px-3 py-2 text-white disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              ) : i.verification_status === 'Rejected' ? (
                <button
                  disabled={!!busy}
                  onClick={() => void verifyInstitution(i.id, 'Approved')}
                  className="rounded-lg bg-green-600 px-3 py-2 text-white disabled:opacity-50"
                >
                  {busy === i.id ? 'Saving…' : 'Re-approve'}
                </button>
              ) : (
                <span className="font-semibold text-green-700">Approved</span>
              )}
            </td>
          </tr>
        ))}

        {filteredInstitutions.length === 0 && (
          <tr>
            <td colSpan={6} className="p-6 text-center text-slate-500">
              No institutions found.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>

     
<section
  id="user-management"
  className="scroll-mt-36 rounded-2xl border bg-white p-6 shadow-sm"
>
  <h3 className="mb-2 text-xl font-bold">User Management</h3>

  <p className="mb-4 text-sm text-slate-500">
    Donor and Receiver accounts only. Institution access is controlled by verification status.
  </p>

  <div className="mb-4 flex flex-wrap gap-3">
    <input
      value={userSearch}
      onChange={e => setUserSearch(e.target.value)}
      placeholder="Search name or email"
      className="min-w-60 flex-1 rounded-lg border px-4 py-3"
    />

    <select
      value={userRole}
      onChange={e => setUserRole(e.target.value)}
      className="rounded-lg border px-4 py-3"
    >
      <option>All</option>
      <option>Donor</option>
      <option>Receiver</option>
      <option>Hospital</option>
      <option>Blood Bank</option>
    </select>
  </div>

  <div className="max-h-[400px] overflow-auto overscroll-contain rounded-lg pr-1">
    <table className="w-full text-left text-sm">
      <thead className="sticky top-0 z-10 bg-slate-100">
        <tr>
          {['Name', 'Role', 'Email', 'Account', 'Action'].map(x => (
            <th key={x} className="p-3">{x}</th>
          ))}
        </tr>
      </thead>

      <tbody>
        {filteredUsers.map(u => (
          <tr key={u.id} className="border-t">
            <td className="p-3 font-semibold">
              {u.full_name || 'Unnamed'}
            </td>

            <td className="p-3">{u.role}</td>
            <td className="p-3">{u.email || '—'}</td>

            <td className="p-3">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                u.is_suspended
                  ? 'bg-red-100 text-red-800'
                  : 'bg-green-100 text-green-800'
              }`}>
                {u.is_suspended ? 'Suspended' : 'Active'}
              </span>
            </td>

            <td className="p-3">
              {['Donor', 'Receiver'].includes(u.role) ? (
                <button
                  disabled={!!busy}
                  onClick={() => void toggleUser(u)}
                  className={`rounded-lg px-3 py-2 font-semibold text-white disabled:opacity-50 ${
                    u.is_suspended ? 'bg-green-600' : 'bg-red-600'
                  }`}
                >
                  {busy === u.id
                    ? 'Saving…'
                    : u.is_suspended
                    ? 'Reactivate'
                    : 'Suspend'}
                </button>
              ) : (
                <span className="text-slate-400">
                  Managed by verification
                </span>
              )}
            </td>
          </tr>
        ))}

        {filteredUsers.length === 0 && (
          <tr>
            <td colSpan={5} className="p-6 text-center text-slate-500">
              No users found.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>

     
<section
  id="blood-requests"
  className="scroll-mt-36 rounded-2xl border bg-white p-6 shadow-sm"
>
  <h3 className="mb-4 text-xl font-bold">
    Blood Request Monitoring
  </h3>

  <div className="mb-4 flex flex-wrap gap-3">
    <input
      value={requestSearch}
      onChange={e => setRequestSearch(e.target.value)}
      placeholder="Search blood group, hospital or district"
      className="min-w-60 flex-1 rounded-lg border px-4 py-3"
    />

    <select
      value={requestStatus}
      onChange={e => setRequestStatus(e.target.value)}
      className="rounded-lg border px-4 py-3"
    >
      <option>All</option>
      {['Submitted', 'Under Review', 'Accepted', 'Declined', 'Cancelled', 'Closed'].map(s => (
        <option key={s}>{s}</option>
      ))}
    </select>
  </div>

  <div className="max-h-[400px] overflow-auto overscroll-contain rounded-lg pr-1">
    <table className="w-full text-left text-sm">
      <thead className="sticky top-0 z-10 bg-slate-100">
        <tr>
          {['Blood', 'Component', 'Units', 'Hospital', 'District', 'Urgency', 'Status'].map(x => (
            <th key={x} className="p-3">{x}</th>
          ))}
        </tr>
      </thead>

      <tbody>
        {filteredRequests.map(r => (
          <tr key={r.id} className="border-t">
            <td className="p-3 font-bold">{r.bloodGroup}</td>
            <td className="p-3">{r.component}</td>
            <td className="p-3">{r.units}</td>
            <td className="p-3">{r.hospital}</td>
            <td className="p-3">{r.district}</td>
            <td className="p-3">{r.urgency}</td>
            <td className="p-3">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(r.status)}`}>
                {r.status}
              </span>
            </td>
          </tr>
        ))}

        {filteredRequests.length === 0 && (
          <tr>
            <td colSpan={7} className="p-6 text-center text-slate-500">
              No requests found.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>

  <p className="mt-3 text-xs text-slate-500">
    Request decisions remain with the responsible Hospital/Blood Bank workflow;
    Admin monitors requests without bypassing clinical coordination.
  </p>
</section>

      
<section
  id="activity-log"
  className="scroll-mt-36 rounded-2xl border bg-white p-6 shadow-sm"
>
  <h3 className="mb-4 flex items-center gap-2 text-xl font-bold">
    <ClipboardList /> Administrative Activity Log
  </h3>

  <div className="max-h-[400px] overflow-y-auto overscroll-contain pr-2">
    {logs.length === 0 ? (
      <p className="text-slate-500">
        No activity recorded yet.
      </p>
    ) : (
      <div className="space-y-3">
        {logs.map(l => (
          <div key={l.id} className="rounded-xl border p-4">
            <p className="font-semibold">{l.action}</p>
            <p className="mt-1 text-xs text-slate-500">
              {l.target_type} · {new Date(l.created_at).toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    )}
  </div>
</section>

    </main>
  </div>
}
