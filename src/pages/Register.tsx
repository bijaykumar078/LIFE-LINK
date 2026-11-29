
import { useState, type FormEvent } from 'react'
import {
  Droplet,
  HeartHandshake,
  HeartPulse,
  Hospital,
  Building2,
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

type RegisterProps = {
  onBack: () => void
  onLogin: () => void
}

const roles = [
  { id: 'donor', name: 'Donor', icon: HeartHandshake },
  { id: 'receiver', name: 'Receiver', icon: HeartPulse },
  { id: 'hospital', name: 'Hospital', icon: Hospital },
  { id: 'bloodbank', name: 'Blood Bank', icon: Building2 },
]

export default function Register({ onBack, onLogin }: RegisterProps) {
  const [role, setRole] = useState('donor')
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [district, setDistrict] = useState('')
  const [state, setState] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')
  const [organization, setOrganization] = useState('')
  const [license, setLicense] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const isOrganization = role === 'hospital' || role === 'bloodbank'

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (isOrganization && !license.trim()) {
      setError('Please enter your registration number.')
      return
    }

    setLoading(true)

    const roleName =
      role === 'bloodbank'
        ? 'Blood Bank'
        : role.charAt(0).toUpperCase() + role.slice(1)

    const { data, error: signupError } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: isOrganization ? organization.trim() : name.trim(),
          phone: mobile.trim(),
          role: roleName,
          blood_group: role === 'donor' ? bloodGroup : null,
          district: district.trim(),
          state: state.trim(),
          age: role === 'donor' ? age : null,
          organization: isOrganization ? organization.trim() : null,
          registration_number: isOrganization ? license.trim() : null,
        },
      },
    })

    setLoading(false)

    if (signupError) {
      setError(signupError.message)
      return
    }

    if (data.user && !data.session) {
      setSuccess(
        'Account created successfully! Please check your email and verify your account before logging in.'
      )
    } else if (data.user) {
      setSuccess(
        'Account created successfully! You can now log in.'
      )
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-5">
      <div className="max-w-2xl mx-auto">

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 mb-6 hover:text-red-600"
        >
          <ArrowLeft size={18} /> Back
        </button>

        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-7 md:p-10">

          <div className="text-center mb-8">
            <div className="inline-flex bg-red-50 p-3 rounded-2xl mb-3">
              <Droplet size={35} className="text-red-600" fill="currentColor" />
            </div>

            <h1 className="text-2xl font-bold text-red-600">LIFE LINK</h1>

            <h2 className="text-2xl font-bold text-slate-900 mt-4">
              Create Your Account
            </h2>

            <p className="text-slate-500 text-sm mt-2">
              Join our community and help save lives
            </p>
          </div>

          <form onSubmit={handleRegister}>

            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Select Account Type
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
              {roles.map((item) => {
                const Icon = item.icon
                const active = role === item.id

                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setRole(item.id)}
                    className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 ${
                      active
                        ? 'border-red-500 bg-red-50 text-red-600'
                        : 'border-slate-200 text-slate-600 hover:border-red-200'
                    }`}
                  >
                    <Icon size={25} />
                    <span className="text-sm font-semibold">{item.name}</span>
                  </button>
                )
              })}
            </div>

            <div className="space-y-5">

              {isOrganization && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    {role === 'hospital' ? 'Hospital Name' : 'Blood Bank Name'}
                  </label>

                  <input
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Enter organization name"
                    className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500"
                  />
                </div>
              )}

              {!isOrganization && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Full Name
                  </label>

                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500"
                  />
                </div>
              )}

              {!isOrganization && role === 'donor' && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      Age
                    </label>

                    <input
                      required
                      type="number"
                      min="18"
                      max="65"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Enter your age"
                      className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500"
                    />

                    <p className="text-xs text-slate-500 mt-1">
                      Eligibility is subject to screening by qualified medical staff.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      Blood Group
                    </label>

                    <select
                      required
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-4 py-3 bg-white outline-none focus:border-red-500"
                    >
                      <option value="">Select blood group</option>
                      {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((group) => (
                        <option key={group} value={group}>{group}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {isOrganization && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Licence / Registration Number
                  </label>

                  <input
                    required
                    value={license}
                    onChange={(e) => setLicense(e.target.value)}
                    placeholder="Enter licence or registration number"
                    className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Mobile Number
                </label>

                <input
                  required
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="Enter mobile number"
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Email Address
                </label>

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500"
                />
              </div>

  <div>
  <label className="block text-sm font-semibold text-slate-700 mb-2">
    State
  </label>

  <select
    required
    value={state}
    onChange={(e) => setState(e.target.value)}
    className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500 bg-white"
  >
    <option value="">Select your state</option>
    <option value="Karnataka">Karnataka</option>
  </select>
</div>           
<div>
  <label className="block text-sm font-semibold text-slate-700 mb-2">
    District
  </label>

  <select
    required
    value={district}
    onChange={(e) => setDistrict(e.target.value)}
    className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500 bg-white"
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
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Password
                </label>

                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password (minimum 8 characters)"
                    className="w-full border border-slate-300 rounded-xl px-4 py-3 pr-12 outline-none focus:border-red-500"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Confirm Password
                </label>

                <input
                  required
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Enter password again"
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-red-500"
                />
              </div>

            </div>

            {isOrganization && (
              <div className="mt-5 bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
                <ShieldCheck className="text-amber-600 shrink-0" size={22} />
                <p className="text-sm text-amber-800">
                  Organization accounts require document review and admin approval before activation.
                </p>
              </div>
            )}

            {error && (
              <div className="mt-5 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="mt-5 bg-green-50 border border-green-200 text-green-700 rounded-xl p-3 text-sm">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-8 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-bold py-3 rounded-xl transition"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{' '}
            <button
              onClick={onLogin}
              className="text-red-600 font-bold hover:underline"
            >
              Login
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
