import { useState, type FormEvent } from 'react'
import {
  Droplet,
  HeartHandshake,
  HeartPulse,
  Hospital,
  Building2,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

type LoginProps = {
  onBack: () => void
  onRegister: () => void
  onDonorLogin: () => void
  onReceiverLogin: () => void
  onHospitalLogin: () => void
  onBloodBankLogin: () => void
  onAdminLogin: () => void
}

const roles = [
  { id: 'donor', name: 'Donor', icon: HeartHandshake },
  { id: 'receiver', name: 'Receiver', icon: HeartPulse },
  { id: 'hospital', name: 'Hospital', icon: Hospital },
  { id: 'bloodbank', name: 'Blood Bank', icon: Building2 },
  { id: 'admin', name: 'Admin', icon: ShieldCheck },
]

export default function Login({
  onBack,
  onRegister,
  onDonorLogin,
  onReceiverLogin,
  onHospitalLogin,
  onBloodBankLogin,
  onAdminLogin,
}: LoginProps) {
  const [selectedRole, setSelectedRole] = useState('donor')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [forgotMode, setForgotMode] = useState(false)
  const [resetMode, setResetMode] = useState(
    typeof window !== 'undefined' && window.location.hash.includes('type=recovery')
  )
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [recoveryLoading, setRecoveryLoading] = useState(false)

  const handleForgotPassword = async () => {
    setError('')
    setInfo('')
    if (!email.trim()) {
      setError('Enter your registered email address first.')
      return
    }
    setRecoveryLoading(true)
    const redirectTo = `${window.location.origin}/`
    const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      { redirectTo },
    )
    setRecoveryLoading(false)
    if (recoveryError) setError(recoveryError.message)
    else setInfo('Password reset link sent. Check your email, open the link on this site, then set a new password.')
  }

  const handlePasswordUpdate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (newPassword.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }
    if (newPassword !== confirmNewPassword) {
      setError('The passwords do not match.')
      return
    }
    setRecoveryLoading(true)
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
    setRecoveryLoading(false)
    if (updateError) setError(updateError.message)
    else {
      setInfo('Password updated successfully. You can now log in with your new password.')
      setResetMode(false)
      setForgotMode(false)
      setPassword('')
      setNewPassword('')
      setConfirmNewPassword('')
      window.history.replaceState(null, '', window.location.pathname)
      await supabase.auth.signOut()
    }
  }

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        })

      if (loginError) throw loginError

      if (!data.user) {
        throw new Error('Unable to retrieve your account.')
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, is_suspended')
        .eq('id', data.user.id)
        .single()

      if (profileError) throw profileError
      if (profile.is_suspended) {
        await supabase.auth.signOut()
        throw new Error('Your account has been suspended. Please contact LIFE LINK support.')
      }

      const roleMap: Record<string, string> = {
        donor: 'Donor',
        receiver: 'Receiver',
        hospital: 'Hospital',
        bloodbank: 'Blood Bank',
        admin: 'Admin',
      }

      if (profile.role !== roleMap[selectedRole]) {
        await supabase.auth.signOut()
        throw new Error(
          'Your account is not registered with the selected role.'
        )
      }

      if (selectedRole === 'donor') onDonorLogin()
      else if (selectedRole === 'receiver') onReceiverLogin()
      else if (selectedRole === 'hospital') onHospitalLogin()
      else if (selectedRole === 'bloodbank') onBloodBankLogin()
      else if (selectedRole === 'admin') onAdminLogin()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Login failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
      <div className="w-full max-w-md">

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 mb-6 hover:text-red-600"
        >
          <ArrowLeft size={18} /> Back to Home
        </button>

        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-7 md:p-9">

          <div className="flex flex-col items-center mb-7">
            <div className="bg-red-50 p-3 rounded-2xl mb-3">
              <Droplet size={35} className="text-red-600" fill="currentColor" />
            </div>
            <h1 className="text-2xl font-bold text-red-600">LIFE LINK</h1>
            <h2 className="text-xl font-bold text-slate-900 mt-5">Welcome Back!</h2>
            <p className="text-sm text-slate-500 mt-1">
              Login to your account
            </p>
          </div>

          {resetMode ? (
            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Set a new password</h3>
              <input type="password" required minLength={8} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="New password (minimum 8 characters)" className="w-full rounded-xl border border-slate-300 px-4 py-3" />
              <input type="password" required minLength={8} value={confirmNewPassword} onChange={e=>setConfirmNewPassword(e.target.value)} placeholder="Confirm new password" className="w-full rounded-xl border border-slate-300 px-4 py-3" />
              {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
              {info && <div className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{info}</div>}
              <button disabled={recoveryLoading} className="w-full rounded-xl bg-red-600 py-3 font-bold text-white disabled:opacity-50">{recoveryLoading?'Updating…':'Update Password'}</button>
            </form>
          ) : forgotMode ? (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Reset your password</h3>
              <p className="text-sm text-slate-600">Enter the email address linked to your LIFE LINK account.</p>
              <input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Registered email address" className="w-full rounded-xl border border-slate-300 px-4 py-3" />
              {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
              {info && <div className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{info}</div>}
              <button onClick={()=>void handleForgotPassword()} disabled={recoveryLoading} className="w-full rounded-xl bg-red-600 py-3 font-bold text-white disabled:opacity-50">{recoveryLoading?'Sending…':'Send Reset Link'}</button>
              <button onClick={()=>{setForgotMode(false);setError('');setInfo('')}} className="w-full py-2 text-sm font-semibold text-slate-600">Back to login</button>
            </div>
          ) : (
          <form onSubmit={handleLogin}>

            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Select Your Role
            </label>

            <div className="grid grid-cols-2 gap-3 mb-6">
              {roles.map((role) => {
                const Icon = role.icon
                const active = selectedRole === role.id

                return (
                  <button
                    type="button"
                    key={role.id}
                    onClick={() => setSelectedRole(role.id)}
                    className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition ${
                      active
                        ? 'border-red-500 bg-red-50 text-red-600'
                        : 'border-slate-200 text-slate-600 hover:border-red-200'
                    }`}
                  >
                    <Icon size={25} />
                    <span className="text-sm font-semibold">{role.name}</span>
                  </button>
                )
              })}
            </div>

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Email Address
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              className="w-full border border-slate-300 rounded-xl px-4 py-3 mb-5 outline-none focus:border-red-500"
            />

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Password
            </label>

            <div className="relative mb-5">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full border border-slate-300 rounded-xl px-4 py-3 pr-12 outline-none focus:border-red-500"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-3.5 text-slate-500"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <div className="-mt-2 mb-4 text-right">
              <button type="button" onClick={()=>{setForgotMode(true);setError('');setInfo('')}} className="text-sm font-semibold text-red-600 hover:underline">Forgot password?</button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-bold py-3 rounded-xl transition"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>

          </form>
          )}

          <p className="text-center text-sm text-slate-500 mt-6">
            Don't have an account?{' '}
            <button
              onClick={onRegister}
              className="text-red-600 font-bold hover:underline"
            >
              Register Now
            </button>
          </p>

        </div>

        <p className="text-center text-xs text-slate-400 mt-5">
          LIFE LINK – Connecting Lives, Saving Lives
        </p>
      </div>
    </div>
  )
}