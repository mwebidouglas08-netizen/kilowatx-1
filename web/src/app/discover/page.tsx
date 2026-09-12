'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Navigation,
  Search,
  Star,
  Filter,
  ChevronDown,
  Phone,
  CheckCircle2,
  Loader2,
  Zap,
  Clock,
  ArrowUpDown,
  Map,
  X,
} from 'lucide-react';
import { useGisStore, gisStore } from '@/lib/gisStore';
import { Toast } from '@/components/ui/Toast';

type ServiceType = 'all' | 'solar' | 'electrical' | 'plumbing' | 'hvac' | 'general';
type SortBy = 'distance' | 'rating' | 'experience';

interface Technician {
  id: string;
  name: string;
  skills: string[];
  rating: number;
  reviews: number;
  distance: number;
  verified: boolean;
  experience: number;
  phone?: string;
  lat: number;
  lng: number;
}

const SERVICE_OPTIONS: { value: ServiceType; label: string }[] = [
  { value: 'all', label: 'All Services' },
  { value: 'solar', label: 'Solar Installation' },
  { value: 'electrical', label: 'Electrical Work' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'hvac', label: 'HVAC' },
  { value: 'general', label: 'General Repair' },
];

const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: 'distance', label: 'Nearest First' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'experience', label: 'Most Experienced' },
];

const MOCK_TECHNICIANS: Technician[] = [
  { id: 't1', name: 'James Kamau', skills: ['solar', 'electrical'], rating: 4.9, reviews: 127, distance: 1.2, verified: true, experience: 8, phone: '+254700123456', lat: -1.2921, lng: 36.8219 },
  { id: 't2', name: 'Amina Odhiambo', skills: ['electrical', 'general'], rating: 4.8, reviews: 93, distance: 2.5, verified: true, experience: 5, phone: '+254700654321', lat: -1.2864, lng: 36.8172 },
  { id: 't3', name: 'Peter Mutua', skills: ['solar', 'hvac'], rating: 4.7, reviews: 64, distance: 3.8, verified: true, experience: 10, phone: '+254700987654', lat: -1.3018, lng: 36.8341 },
  { id: 't4', name: 'Grace Wanjiku', skills: ['plumbing', 'electrical'], rating: 4.6, reviews: 41, distance: 5.1, verified: false, experience: 3, phone: '+254700321654', lat: -1.2775, lng: 36.8138 },
  { id: 't5', name: 'David Ochieng', skills: ['solar', 'electrical', 'general'], rating: 4.5, reviews: 78, distance: 7.3, verified: true, experience: 12, phone: '+254700789123', lat: -1.3122, lng: 36.8456 },
  { id: 't6', name: 'Sarah Njeri', skills: ['hvac', 'general'], rating: 4.4, reviews: 55, distance: 8.9, verified: true, experience: 6, phone: '+254700456789', lat: -1.2689, lng: 36.8012 },
];

export default function DiscoverPage() {
  const { userLocation, loading: gisLoading, detectLocation, getNearbyTechnicians } = useGisStore();

  const [manualAddress, setManualAddress] = useState('');
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [serviceFilter, setServiceFilter] = useState<ServiceType>('all');
  const [sortBy, setSortBy] = useState<SortBy>('distance');
  const [showFilters, setShowFilters] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [selectedTech, setSelectedTech] = useState<Technician | null>(null);
  const [maxDistance, setMaxDistance] = useState(50);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'error' as 'success' | 'error' | 'info' });

  const loadTechnicians = useCallback(async () => {
    // If we have real location, try to fetch real technicians from GIS
    if (userLocation) {
      try {
        const nearby = await getNearbyTechnicians(maxDistance);
        if (nearby && nearby.length > 0) {
          const realTechs: Technician[] = nearby.map((t) => ({
            id: t.technician_id,
            name: t.name,
            skills: t.specialty ? t.specialty.split(',').map((s: string) => s.trim().toLowerCase()) : ['general'],
            rating: t.rating,
            reviews: t.total_jobs,
            distance: t.distance_km,
            verified: t.is_verified,
            experience: Math.min(t.total_jobs, 15),
            phone: t.phone,
            lat: t.lat,
            lng: t.lng,
          }));
          let filtered = realTechs;
          if (serviceFilter !== 'all') {
            filtered = filtered.filter((t) => t.skills.includes(serviceFilter));
          }
          filtered.sort((a, b) => {
            switch (sortBy) {
              case 'distance': return a.distance - b.distance;
              case 'rating': return b.rating - a.rating;
              case 'experience': return b.experience - a.experience;
              default: return 0;
            }
          });
          setTechnicians(filtered);
          return;
        }
      } catch (err) {
        console.warn('Failed to fetch real technicians, using demo data:', err);
      }
    }
    // Fall back to demo data
    let filtered = [...MOCK_TECHNICIANS];
    if (serviceFilter !== 'all') {
      filtered = filtered.filter((t) => t.skills.includes(serviceFilter));
    }
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'distance': return a.distance - b.distance;
        case 'rating': return b.rating - a.rating;
        case 'experience': return b.experience - a.experience;
        default: return 0;
      }
    });
    setTechnicians(filtered);
  }, [serviceFilter, sortBy, userLocation, getNearbyTechnicians, maxDistance]);

  useEffect(() => {
    loadTechnicians();
  }, [loadTechnicians]);

  const handleDetectLocation = async () => {
    setLoadingLocation(true);
    try {
      await detectLocation();
      setToast({ isVisible: true, message: 'Location detected! Finding nearby technicians...', type: 'success' });
    } catch {
      setToast({ isVisible: true, message: 'Could not detect your location. Please enter your address manually.', type: 'error' });
    } finally {
      setLoadingLocation(false);
    }
  };

  // Reload technicians when user location changes
  useEffect(() => {
    if (userLocation) {
      loadTechnicians();
    }
  }, [userLocation, loadTechnicians]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manualAddress.trim()) {
      try {
        const results = await gisStore.forwardGeocode(manualAddress.trim());
        if (results.length > 0) {
          setToast({ isVisible: true, message: `Found ${results.length} location(s). Loading technicians...`, type: 'success' });
          loadTechnicians();
        } else {
          setToast({ isVisible: true, message: 'Could not find that address. Please try a different search.', type: 'error' });
        }
      } catch {
        setToast({ isVisible: true, message: 'Geocoding failed. Please try again.', type: 'error' });
      }
    }
  };

  const hasLocation = !!userLocation || manualAddress.trim().length > 0;

  const getServiceColor = (skill: string) => {
    const colors: Record<string, string> = {
      solar: 'bg-amber-500/20 text-amber-300',
      electrical: 'bg-blue-500/20 text-blue-300',
      plumbing: 'bg-cyan-500/20 text-cyan-300',
      hvac: 'bg-purple-500/20 text-purple-300',
      general: 'bg-green-500/20 text-green-300',
    };
    return colors[skill] || 'bg-gray-500/20 text-gray-300';
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-3.5 h-3.5 ${
          i < Math.floor(rating) ? 'text-amber-400 fill-amber-400' : 'text-white/20'
        }`}
      />
    ));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-emerald-900 to-slate-900">
      {/* Hero Section */}
      <section className="relative pt-12 pb-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 rounded-full px-4 py-1.5 mb-6">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span className="text-emerald-300 text-sm font-medium">KilowattX Technician Network</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
            Find Verified Technicians{' '}
            <span className="text-emerald-400">Near You</span>
          </h1>
          <p className="text-white/60 text-lg max-w-2xl mx-auto mb-8">
            Connect with top-rated, verified professionals in your area for solar, electrical, plumbing, and more.
          </p>

          {/* Location Detection */}
          <div className="max-w-lg mx-auto">
            {hasLocation ? (
              <div className="space-y-3">
                <div className="flex items-center justify-center gap-3 p-4 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20">
                  <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="text-left flex-1">
                    <p className="text-white/40 text-xs">Location detected</p>
                    <p className="text-white text-sm font-medium">
                      {userLocation
                        ? `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`
                        : manualAddress}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setManualAddress('');
                      setSelectedTech(null);
                    }}
                    aria-label="Clear location"
                    className="text-white/40 hover:text-white/70 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {technicians.length > 0 && (
                  <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 rounded-full px-4 py-2">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="text-emerald-300 text-sm font-medium">{technicians.length} verified technician{technicians.length !== 1 ? 's' : ''} nearby</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <button
                  onClick={handleDetectLocation}
                  disabled={loadingLocation || gisLoading}
                  className="w-full inline-flex items-center justify-center gap-3 px-10 py-5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-lg rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-emerald-500/30"
                >
                  {loadingLocation || gisLoading ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Detecting your location...
                    </>
                  ) : (
                    <>
                      <Navigation className="w-6 h-6" />
                      Detect My Location
                    </>
                  )}
                </button>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-white/10" />
                  <span className="text-white/40 text-xs">or enter manually</span>
                  <div className="flex-1 h-px bg-white/10" />
                </div>

                <form onSubmit={handleManualSubmit} className="flex gap-2">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <input
                      type="text"
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value)}
                      placeholder="Enter your address or city"
                      aria-label="Enter your address or city"
                      className="w-full pl-11 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 focus:border-transparent transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    aria-label="Search"
                    className="px-6 py-3 bg-white/10 border border-white/20 text-white rounded-xl hover:bg-white/20 transition-all"
                  >
                    <Search className="w-5 h-5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Filters Bar */}
      {hasLocation && (
        <div className="sticky top-0 z-10 bg-slate-900/80 backdrop-blur-xl border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3">
            <div className="flex items-center gap-3 overflow-x-auto scrollbar-none">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/10 rounded-xl text-white text-sm hover:bg-white/15 transition-all shrink-0"
              >
                <Filter className="w-4 h-4" />
                Filters
                <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>

              <div className="flex gap-2">
                {SERVICE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setServiceFilter(opt.value)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all shrink-0 ${
                      serviceFilter === opt.value
                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                        : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white/80'
                    }`}
                    aria-pressed={serviceFilter === opt.value}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="h-6 w-px bg-white/10 shrink-0" />

              <div className="flex items-center gap-2 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-white/40" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortBy)}
                  className="bg-transparent text-white text-sm focus:outline-none cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-slate-800">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Panel */}
      {hasLocation && showFilters && (
        <div className="bg-white/5 border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-white/60 text-xs font-medium block mb-2">Skill Filter</label>
                <select
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value as ServiceType)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl text-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-slate-800">{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-white/60 text-xs font-medium block mb-2">Max Distance: {maxDistance} km</label>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(Number(e.target.value))}
                  className="w-full accent-emerald-400"
                  aria-label="Max distance filter"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {hasLocation && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between mb-6">
            <p className="text-white/50 text-sm">
              <span className="text-white font-medium">{technicians.length}</span> technicians found
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {technicians.map((tech) => (
              <div
                key={tech.id}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 hover:bg-white/10 hover:border-white/20 transition-all group cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedTech(selectedTech?.id === tech.id ? null : tech); } }}
                onClick={() => setSelectedTech(selectedTech?.id === tech.id ? null : tech)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center text-white font-bold text-lg">
                      {tech.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-white font-semibold">{tech.name}</h3>
                        {tech.verified && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        )}
                      </div>
                      <p className="text-white/40 text-xs flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {tech.experience} years exp.
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 mb-1">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className="text-white text-sm font-medium">{tech.rating}</span>
                      <span className="text-white/40 text-xs">({tech.reviews})</span>
                    </div>
                    <p className="text-white/40 text-xs flex items-center gap-1 justify-end">
                      <Map className="w-3 h-3" />
                      {tech.distance} km
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {tech.skills.map((skill) => (
                    <span
                      key={skill}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium ${getServiceColor(skill)}`}
                    >
                      {skill.charAt(0).toUpperCase() + skill.slice(1)}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/care/enhanced?technician=${tech.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-semibold rounded-xl transition-all text-center shadow-lg shadow-emerald-500/20"
                  >
                    Request Service
                  </Link>
                  {tech.phone && (
                    <a
                      href={`tel:${tech.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="p-2.5 bg-white/10 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/15 transition-all"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {technicians.length === 0 && (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-white/30" />
              </div>
              <h3 className="text-white text-lg font-semibold mb-2">No technicians found</h3>
              <p className="text-white/50 text-sm">
                Try adjusting your filters or search in a different area.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Location Required State */}
      {!hasLocation && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {MOCK_TECHNICIANS.slice(0, 3).map((tech) => (
              <div
                key={tech.id}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 opacity-50"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-white/10 rounded-xl" />
                  <div className="flex-1">
                    <div className="h-4 bg-white/10 rounded w-24 mb-2" />
                    <div className="h-3 bg-white/10 rounded w-16" />
                  </div>
                </div>
                <div className="flex gap-2 mb-4">
                  <div className="h-6 bg-white/10 rounded-lg w-16" />
                  <div className="h-6 bg-white/10 rounded-lg w-20" />
                </div>
                <div className="h-10 bg-white/10 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Selected Technician Detail */}
      {selectedTech && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
          <div className="bg-emerald-500/10 backdrop-blur-sm border border-emerald-400/30 rounded-2xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
                  {selectedTech.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-white font-bold text-lg">{selectedTech.name}</h3>
                    {selectedTech.verified && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                  </div>
                  <p className="text-white/50 text-sm flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {selectedTech.experience} years experience
                  </p>
                </div>
              </div>
              <button onClick={() => setSelectedTech(null)} aria-label="Close details" className="text-white/40 hover:text-white/70 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-4">
              {selectedTech.skills.map((skill) => (
                <span key={skill} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${getServiceColor(skill)}`}>
                  {skill.charAt(0).toUpperCase() + skill.slice(1)}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-4 mb-4 text-sm text-white/60">
              <span className="flex items-center gap-1"><Star className="w-4 h-4 text-amber-400 fill-amber-400" /> {selectedTech.rating} ({selectedTech.reviews} reviews)</span>
              <span className="flex items-center gap-1"><Map className="w-4 h-4" /> {selectedTech.distance} km</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/care/enhanced?technician=${selectedTech.id}`}
                className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-semibold rounded-xl transition-all text-center shadow-lg shadow-emerald-500/20"
              >
                Request Service
              </Link>
              {selectedTech.phone && (
                <a href={`tel:${selectedTech.phone}`} className="p-2.5 bg-white/10 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/15 transition-all">
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
