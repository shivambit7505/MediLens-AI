import React, { FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { providerApi } from '../api/providerApi';
import { CareNavigationResponse, ProviderSearchResponse } from '../types';
import {
  AlertCircle,
  ArrowRight,
  Building,
  Compass,
  HelpCircle,
  MapPin,
  Phone,
  Search,
  UserCheck,
  Video,
} from 'lucide-react';

const SPECIALTIES = [
  'Internal Medicine',
  'Endocrinology',
  'Cardiology',
  'Nephrology',
  'Hematology',
];

export const CareNavigatorPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const reportId = searchParams.get('reportId') || undefined;
  const [data, setData] = useState<CareNavigationResponse | null>(null);
  const [searchResult, setSearchResult] = useState<ProviderSearchResponse | null>(null);
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [city, setCity] = useState('');
  const [telehealthOnly, setTelehealthOnly] = useState(false);
  const [consentToShare, setConsentToShare] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    setSearchResult(null);

    providerApi.getCareNavigation(reportId)
      .then((response) => {
        if (!active) return;
        setData(response);
        setSelectedSpecialty(response.recommendations[0]?.specialty ?? '');
      })
      .catch((error: unknown) => {
        console.error('Failed to load care navigation', error);
        if (active) setLoadError('Unable to load report-based specialty guidance. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reportId]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchError(null);
    setSearchResult(null);
    setSearching(true);

    try {
      const result = await providerApi.searchProviders({
        specialty: selectedSpecialty.trim(),
        city: city.trim(),
        telehealthOnly,
        consentToShare,
      });
      setSearchResult(result);
    } catch (error: unknown) {
      console.error('Provider search failed', error);
      setSearchError('Provider search failed. No appointment has been made. Please retry later.');
    } finally {
      setSearching(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-16 text-center text-sm text-gray-500 flex flex-col items-center justify-center space-y-3">
        <Compass className="h-8 w-8 text-teal-600 animate-spin" />
        <span>Loading report-based care guidance...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <header>
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 rounded-lg">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Care Navigator
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Review optional specialty guidance from your report, choose a specialty, then search by city.
            </p>
          </div>
        </div>
      </header>

      {loadError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span>{loadError}</span>
            <button type="button" onClick={() => window.location.reload()} className="ml-auto font-semibold underline">
              Retry
            </button>
          </div>
        </div>
      )}

      {!loadError && (
        <>
          <section aria-labelledby="specialty-guidance-heading" className="space-y-4">
            <h2 id="specialty-guidance-heading" className="text-base font-bold text-gray-900 dark:text-white flex items-center">
              <UserCheck className="h-4 w-4 mr-2 text-teal-600" />
              Specialty guidance from report findings
            </h2>

            {data?.recommendations.length ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.recommendations.map((recommendation) => (
                  <article
                    key={recommendation.specialty}
                    className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-base text-gray-900 dark:text-white">
                        {recommendation.specialty}
                      </h3>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                        Specialty guidance
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300 mb-3">
                      {recommendation.clinicalReason}
                    </p>
                    {recommendation.triggeringBiomarkers.length > 0 && (
                      <div className="mb-3">
                        <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide block mb-1">
                          Values flagged by the report
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {recommendation.triggeringBiomarkers.map((value) => (
                            <span
                              key={value}
                              className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[11px] text-gray-800 dark:text-gray-200"
                            >
                              {value}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="p-3 bg-gray-50 dark:bg-gray-900/60 rounded-lg text-xs border border-gray-100 dark:border-gray-700">
                      <span className="font-semibold text-gray-800 dark:text-gray-200 flex items-center mb-1">
                        <HelpCircle className="h-3.5 w-3.5 mr-1 text-teal-600" />
                        Discussion prompt
                      </span>
                      <p className="text-gray-600 dark:text-gray-400 text-[11px]">
                        {recommendation.suggestedQuestionsForDoctor}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSpecialty(recommendation.specialty);
                        setSearchResult(null);
                        setConsentToShare(false);
                      }}
                      className="mt-4 inline-flex items-center text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                    >
                      Choose {recommendation.specialty} <ArrowRight className="h-3 w-3 ml-1" />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 text-sm text-gray-600 dark:text-gray-300">
                No completed report with values flagged outside its reference range is available for specialty guidance.
                You can still choose a specialty below. These suggestions do not diagnose a condition or determine urgency.
              </div>
            )}
          </section>

          <section aria-labelledby="provider-search-heading" className="space-y-4">
            <div>
              <h2 id="provider-search-heading" className="text-base font-bold text-gray-900 dark:text-white">
                Search providers near you
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Confirm a suggested specialty or enter another one, then provide a city.
              </p>
            </div>

            {data && !data.providerDirectoryAvailable && !searchResult && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-900 dark:text-amber-200">
                <span className="font-semibold">Live provider search unavailable. </span>
                {data.providerDirectoryMessage}
              </div>
            )}

            <form onSubmit={handleSearch} className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Specialty
                  <input
                    type="text"
                    list="specialty-options"
                    required
                    maxLength={100}
                    value={selectedSpecialty}
                    onChange={(event) => {
                      setSelectedSpecialty(event.target.value);
                      setSearchResult(null);
                      setConsentToShare(false);
                    }}
                    placeholder="Choose or enter a specialty"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                  />
                  <datalist id="specialty-options">
                    {SPECIALTIES.map((specialty) => <option key={specialty} value={specialty} />)}
                  </datalist>
                </label>
                <label className="space-y-1 text-xs font-semibold text-gray-700 dark:text-gray-300">
                  City
                  <div className="relative">
                    <MapPin className="h-4 w-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={city}
                      onChange={(event) => {
                        setCity(event.target.value);
                        setSearchResult(null);
                        setConsentToShare(false);
                      }}
                      placeholder="Enter city"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                    />
                  </div>
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={telehealthOnly}
                  onChange={(event) => {
                    setTelehealthOnly(event.target.checked);
                    setSearchResult(null);
                  }}
                  className="h-4 w-4 text-teal-600 rounded border-gray-300 focus:ring-teal-500"
                />
                <Video className="h-3.5 w-3.5 text-teal-600" />
                Telehealth only
              </label>

              <label className="flex items-start gap-2 rounded-lg bg-teal-50 dark:bg-teal-950/40 p-3 text-xs text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  required
                  checked={consentToShare}
                  onChange={(event) => {
                    setConsentToShare(event.target.checked);
                    setSearchResult(null);
                  }}
                  className="mt-0.5 h-4 w-4 text-teal-600 rounded border-gray-300 focus:ring-teal-500"
                />
                <span>
                  I agree to share only my chosen specialty, city, and telehealth preference with the provider directory
                  to perform this search. My report and lab results are not sent.
                </span>
              </label>

              <button
                type="submit"
                disabled={searching || !consentToShare}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Search className="h-3.5 w-3.5" />
                {searching ? 'Searching...' : 'Confirm specialty and search'}
              </button>
              {searchError && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{searchError}</p>}
            </form>

            {searchResult && (
              <div aria-live="polite">
                {!searchResult.available ? (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-5 text-sm text-amber-900 dark:text-amber-200">
                    <h3 className="font-semibold">Live provider search unavailable</h3>
                    <p className="mt-1 text-xs">{searchResult.message}</p>
                  </div>
                ) : searchResult.providers.length === 0 ? (
                  <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 text-sm text-gray-600 dark:text-gray-300">
                    {searchResult.message || 'No providers matched this search.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      Providers returned by the connected directory ({searchResult.providers.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {searchResult.providers.map((provider) => (
                        <article key={provider.id} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5">
                          <h4 className="font-bold text-sm text-gray-900 dark:text-white">{provider.name}</h4>
                          <p className="text-xs text-teal-700 dark:text-teal-300">{provider.specialty}</p>
                          <div className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300">
                            <p className="flex items-center gap-2"><Building className="h-3.5 w-3.5" />{provider.clinicName}</p>
                            <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" />{provider.address}, {provider.city}, {provider.state} {provider.zipCode}</p>
                            {provider.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{provider.phone}</p>}
                          </div>
                          {provider.phone && (
                            <a
                              href={`tel:${provider.phone.replace(/[^0-9+]/g, '')}`}
                              className="mt-4 inline-flex rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white"
                            >
                              Call clinic
                            </a>
                          )}
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          <aside className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 p-4 text-xs text-gray-600 dark:text-gray-300">
            <h2 className="font-semibold text-gray-800 dark:text-gray-200">Appointment booking status</h2>
            <p className="mt-1">
              Real-time appointment slots and booking are not configured. No appointment request or booking has been made.
            </p>
          </aside>

          <Link to="/triage" className="inline-flex items-center text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline">
            For deterministic urgency guidance, open triage <ArrowRight className="ml-1 h-3 w-3" />
          </Link>

          {data?.statutoryDisclaimer && (
            <p className="text-[11px] text-gray-400 dark:text-gray-500 italic p-3 bg-gray-50 dark:bg-gray-900/40 rounded-lg">
              {data.statutoryDisclaimer}
            </p>
          )}
        </>
      )}
    </div>
  );
};
