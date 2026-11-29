
import { useState } from 'react'
import {
  ArrowLeft,
  Droplet,
  MapPin,
  Phone,
  Hospital,
  Search,
  ShieldCheck,
  
} from 'lucide-react'

type SearchResultsProps = {
  bloodGroup: string
  district: string
  onBack: () => void
}

const sampleDonors = [
  {
    name: 'Rahul Kumar',
    bloodGroup: 'O+',
    district: 'Bengaluru',
    area: 'Devanahalli',
    status: 'Available',
  },
  {
    name: 'Amit Sharma',
    bloodGroup: 'O+',
    district: 'Bengaluru',
    area: 'Yelahanka',
    status: 'Available',
  },
  {
    name: 'Priya Kumari',
    bloodGroup: 'A+',
    district: 'Bengaluru',
    area: 'Hebbal',
    status: 'Available',
  },
]

const sampleBloodBanks = [
  {
    name: 'City Blood Centre',
    district: 'Bengaluru',
    area: 'Hebbal',
    groups: ['O+', 'A+', 'B+'],
    status: 'Sample inventory',
  },
  {
    name: 'Community Blood Centre',
    district: 'Bengaluru',
    area: 'Yelahanka',
    groups: ['O+', 'O-', 'AB+'],
    status: 'Sample inventory',
  },
]

export default function SearchResults({
  bloodGroup,
  district,
  onBack,
}: SearchResultsProps) {
  const [activeTab, setActiveTab] = useState('donors')

  const donors = sampleDonors.filter(
    (donor) =>
      donor.bloodGroup === bloodGroup &&
      donor.district.toLowerCase() === district.trim().toLowerCase(),
  )

  const bloodBanks = sampleBloodBanks.filter(
    (bank) =>
      bank.district.toLowerCase() === district.trim().toLowerCase() &&
      bank.groups.includes(bloodGroup),
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 py-5 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-600 hover:text-red-600"
          >
            <ArrowLeft size={19} /> Back to Home
          </button>

          <div className="flex items-center gap-2 text-red-600 font-bold text-xl">
            <Droplet size={25} fill="currentColor" />
            LIFE LINK
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-10">
        <div className="mb-8">
          <p className="text-red-600 font-semibold text-sm mb-2">
            BLOOD AVAILABILITY SEARCH
          </p>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
            Search Results
          </h1>
          <p className="text-slate-500 mt-2">
            Matching records for your blood availability search.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-8 flex flex-wrap gap-5 items-center">
          <div className="flex items-center gap-3">
            <div className="bg-red-50 p-3 rounded-xl text-red-600">
              <Droplet size={23} />
            </div>
            <div>
              <p className="text-xs text-slate-500">Blood Group</p>
              <p className="font-bold text-lg">{bloodGroup}</p>
            </div>
          </div>

          <div className="hidden sm:block h-10 border-l border-slate-200" />

          <div className="flex items-center gap-3">
            <div className="bg-blue-50 p-3 rounded-xl text-blue-600">
              <MapPin size={23} />
            </div>
            <div>
              <p className="text-xs text-slate-500">District</p>
              <p className="font-bold text-lg">{district}</p>
            </div>
          </div>

          <div className="sm:ml-auto">
            <span className="text-xs bg-amber-50 text-amber-700 px-3 py-2 rounded-full font-semibold">
              Demo data only
            </span>
          </div>
        </div>

        <div className="flex gap-3 border-b border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab('donors')}
            className={`px-5 py-3 font-semibold ${
              activeTab === 'donors'
                ? 'text-red-600 border-b-2 border-red-600'
                : 'text-slate-500'
            }`}
          >
            Donors ({donors.length})
          </button>

          <button
            onClick={() => setActiveTab('banks')}
            className={`px-5 py-3 font-semibold ${
              activeTab === 'banks'
                ? 'text-red-600 border-b-2 border-red-600'
                : 'text-slate-500'
            }`}
          >
            Blood Banks ({bloodBanks.length})
          </button>
        </div>

        {activeTab === 'donors' && (
          <div className="space-y-4">
            {donors.length > 0 ? (
              donors.map((donor) => (
                <div
                  key={donor.name}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap justify-between gap-4 items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-red-50 text-red-600 rounded-xl p-4 font-bold">
                      {donor.bloodGroup}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{donor.name}</h3>
                      <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin size={14} /> {donor.area}, {donor.district}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-green-700 bg-green-50 px-3 py-2 rounded-full text-sm font-semibold">
                      {donor.status}
                    </span>
                    <button
                      disabled
                      title="Contact will be enabled after verification"
                      className="bg-slate-200 text-slate-500 px-4 py-2 rounded-lg flex items-center gap-2 cursor-not-allowed"
                    >
                      <Phone size={16} /> Contact
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                <Search className="mx-auto text-slate-300 mb-3" size={35} />
                <h3 className="font-bold text-lg">No matching demo donors</h3>
                <p className="text-slate-500 text-sm mt-2">
                  Try O+ in Bengaluru to see sample results.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'banks' && (
          <div className="space-y-4">
            {bloodBanks.length > 0 ? (
              bloodBanks.map((bank) => (
                <div
                  key={bank.name}
                  className="bg-white rounded-2xl border border-slate-200 p-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-50 text-blue-600 p-3 rounded-xl">
                      <Hospital size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{bank.name}</h3>
                      <p className="text-sm text-slate-500 flex items-center gap-1">
                        <MapPin size={14} /> {bank.area}, {bank.district}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm text-slate-600">
                    Sample listed groups: {bank.groups.join(', ')}
                  </p>
                  <p className="mt-2 text-xs text-amber-700">
                    {bank.status} — not verified live stock.
                  </p>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                <Hospital className="mx-auto text-slate-300 mb-3" size={35} />
                <h3 className="font-bold text-lg">No matching demo blood banks</h3>
                <p className="text-slate-500 text-sm mt-2">
                  No sample listing matches this search.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-10 bg-blue-50 border border-blue-100 rounded-2xl p-5">
          <div className="flex gap-3">
            <ShieldCheck className="text-blue-600 shrink-0" size={24} />
            <div>
              <h3 className="font-bold text-slate-800">
                Important information
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                These are fictional development records, not confirmed donor
                availability or blood-bank stock. Contact a licensed blood
                bank or hospital to confirm availability and compatibility.
                LIFE LINK does not collect, store or issue blood.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
