import React from 'react';
import {
  Phone,
  Globe,
  Mail,
  MessageCircle,
  Smartphone,
  Activity,
  AlertCircle,
  ExternalLink,
  Search,
  ShieldCheck,
  Plane,
  BadgeCheck,
} from 'lucide-react';
import {
  EsimProviderOption,
  ProviderPhoneContact,
  ProviderSupportDirectoryRecord,
  VerificationStatus,
  VerifiedDataItem,
} from '../types';
import { buildManualSupportSearchUrl } from '../data/providerSupportDirectory';

interface ProviderSupportDirectoryProps {
  provider: EsimProviderOption;
  customProviderName?: string;
  selectedCountryName?: string;
  printMode?: boolean;
}

const NOT_AVAILABLE_TEXT = 'Not available in our verified directory';

const STATUS_BADGE: Record<
  VerificationStatus,
  { label: string; classes: string }
> = {
  verified: {
    label: 'Verified',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  partially_verified: {
    label: 'Partially verified',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  unverified: {
    label: 'Unverified',
    classes: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  not_available: {
    label: 'Not available',
    classes: 'bg-[#EDF2EF] text-[#536273] border-[#DFE5E1]',
  },
};

const ItemMetaFooter: React.FC<{
  status?: VerificationStatus;
  sourceUrl?: string;
  lastVerifiedDate?: string;
}> = ({ status, sourceUrl, lastVerifiedDate }) => {
  if (!sourceUrl && !lastVerifiedDate && !status) return null;
  const badge = status ? STATUS_BADGE[status] : null;
  return (
    <div className="pt-1.5 mt-1.5 border-t border-[#DFE5E1]/60 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-[#788593]">
      {badge && (
        <span className={`px-1.5 py-0.5 rounded border font-semibold ${badge.classes}`}>
          {badge.label}
        </span>
      )}
      {sourceUrl && (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#087E78] underline hover:text-[#05524C] break-all"
        >
          Source
        </a>
      )}
      {lastVerifiedDate && (
        <span className="font-mono">Checked {lastVerifiedDate}</span>
      )}
    </div>
  );
};

const renderPhoneList = (
  contacts?: ProviderPhoneContact[],
  officialWebsite?: string
) => {
  if (!contacts || contacts.length === 0) {
    return (
      <div className="text-xs text-[#536273]">
        <span>{NOT_AVAILABLE_TEXT}</span>
        {officialWebsite && (
          <>
            {' '}
            —{' '}
            <a
              href={officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#087E78] underline hover:text-[#05524C] font-medium"
            >
              check official website
            </a>
          </>
        )}
      </div>
    );
  }

  return (
    <ul className="space-y-2.5">
      {contacts.map((item, idx) => {
        const telHref = `tel:${item.number.replace(/[^+\d*#]/g, '')}`;
        const status = item.status || 'unverified';
        const showTollFree =
          item.isTollFree === true &&
          item.tollFreeScope === 'universal' &&
          status === 'verified';
        return (
          <li key={idx} className="text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <a
                href={telHref}
                className="font-mono font-bold text-[#087E78] hover:text-[#05524C] underline"
              >
                {item.number}
              </a>
              {showTollFree && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                  <BadgeCheck className="w-3 h-3" />
                  Toll-Free
                </span>
              )}
              {status !== 'verified' && (
                <span
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${STATUS_BADGE[status].classes}`}
                >
                  {STATUS_BADGE[status].label}
                </span>
              )}
            </div>
            {item.label && (
              <p className="text-[11px] text-[#536273] leading-snug">{item.label}</p>
            )}
            {item.tollFreeNote && (
              <p className="text-[10px] text-emerald-800 leading-snug">{item.tollFreeNote}</p>
            )}
            {item.callingConditions && (
              <p className="text-[10px] text-[#788593] leading-snug">{item.callingConditions}</p>
            )}
            {item.restrictions && (
              <p className="text-[10px] text-amber-800 leading-snug">{item.restrictions}</p>
            )}
            {(item.sourceUrl || item.lastVerifiedDate) && (
              <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#788593] mt-0.5">
                {item.sourceUrl && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#087E78] underline hover:text-[#05524C]"
                  >
                    Source
                  </a>
                )}
                {item.lastVerifiedDate && (
                  <span className="font-mono">Checked {item.lastVerifiedDate}</span>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export const ProviderSupportDirectory: React.FC<ProviderSupportDirectoryProps> = ({
  provider,
  customProviderName,
  selectedCountryName,
  printMode = false,
}) => {
  const record: ProviderSupportDirectoryRecord | undefined = provider.supportDirectory;
  const displayProviderName =
    provider.id === 'other' && customProviderName?.trim()
      ? customProviderName.trim()
      : provider.providerName || provider.name || 'Your Network Provider';
  const displayCountry =
    selectedCountryName ||
    provider.countryOrRegion ||
    provider.countryRegion ||
    'Global / Unspecified';

  const isUnknownOrManual =
    provider.id === 'other' || provider.id === 'unknown' || !record;

  if (isUnknownOrManual) {
    const searchUrl = buildManualSupportSearchUrl(
      provider.id === 'other' ? customProviderName : undefined,
      selectedCountryName
    );
    const searchQueryLabel = [
      provider.id === 'other' && customProviderName?.trim()
        ? customProviderName.trim()
        : 'my mobile provider',
      selectedCountryName && selectedCountryName !== 'Other / Unspecified Country'
        ? selectedCountryName
        : '',
      'official eSIM customer support',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <section
        id="contact-network-provider"
        aria-label="Contact Your Network Provider"
        className={`rounded-2xl border border-[#DFE5E1] bg-white print-avoid-break ${
          printMode ? 'p-4 sm:p-5 print:border-slate-400' : 'p-5 sm:p-6 shadow-sm'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Search className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#182635]">
                Contact Your Network Provider
              </h2>
              <p className="text-xs text-[#536273]">
                {provider.id === 'other' && customProviderName?.trim()
                  ? `${customProviderName.trim()} (${displayCountry}) — Manual Support Lookup`
                  : 'Verified contact details unavailable for unlisted or unknown provider'}
              </p>
            </div>
          </div>
          <span className="self-start text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            Unverified Directory Entry
          </span>
        </div>

        <p className="text-xs text-[#536273] leading-relaxed mb-4">
          Verified support phone numbers, email addresses, and APN settings for{' '}
          <strong>{displayProviderName}</strong> are{' '}
          <strong>not available in our verified directory</strong>. To protect you from inaccurate
          settings or third-party scam numbers, we never guess unverified contact details.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1] space-y-1.5">
            <strong className="text-[#182635] block font-bold">
              1. Check Your Official Order &amp; SIM Details
            </strong>
            <ul className="text-[#536273] list-disc list-inside space-y-1 text-[11px] leading-relaxed">
              <li>Open your purchase confirmation email, receipt, or PDF QR voucher.</li>
              <li>Check your carrier&apos;s official mobile app used to buy the eSIM.</li>
              <li>
                Inspect the network label in Settings &gt; Cellular / SIM Manager to identify the
                carrier name.
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-[#E8F2EF] border border-[#C9DED8] space-y-2">
            <strong className="text-[#182635] block font-bold">
              2. Safe Manual Support Lookup
            </strong>
            <p className="text-[11px] text-[#536273] leading-relaxed">
              Search specifically for your carrier&apos;s verified domain (avoid paid ad links or
              unofficial helpline directories):
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={searchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#087E78] hover:bg-[#06665F] text-white text-xs font-bold rounded-lg transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search Official Support</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-[11px] font-mono text-[#536273] break-all">
                Query: &ldquo;{searchQueryLabel}&rdquo;
              </span>
            </div>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-[#788593]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>
            Always confirm your provider&apos;s reinstallation/reissue policy on their official
            website before deleting any installed eSIM profile.
          </span>
        </div>
      </section>
    );
  }

  const website = record.officialSupportWebsite;
  const renderFieldFooter = (item?: VerifiedDataItem) =>
    item ? (
      <ItemMetaFooter
        status={item.status}
        sourceUrl={item.sourceUrl}
        lastVerifiedDate={item.lastVerifiedDate}
      />
    ) : null;

  return (
    <section
      id="contact-network-provider"
      aria-label="Contact Your Network Provider"
      className={`rounded-2xl border border-[#DFE5E1] bg-white ${
        printMode ? 'p-4 sm:p-5 print:border-slate-400' : 'p-5 sm:p-6 shadow-sm'
      }`}
    >
      {/* Header */}
      <div className="print-avoid-break flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#EDF2EF] text-[#087E78] flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#182635]">
              Contact Your Network Provider
            </h2>
            <p className="text-xs text-[#536273]">
              {record.providerName} • {record.countryOrRegion}
            </p>
          </div>
        </div>
        <span className="self-start inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
          <BadgeCheck className="w-3.5 h-3.5" />
          Source-Audited Directory
        </span>
      </div>

      {record.verificationNote && (
        <p className="text-xs text-[#536273] bg-[#F5F6F3] border border-[#DFE5E1]/80 rounded-xl px-3 py-2 mb-4">
          {record.verificationNote}
        </p>
      )}

      {/* Structured Support Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        {/* 1. Customer Care Phone (Domestic) */}
        <div className="print-avoid-break p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#182635]">
            <Phone className="w-3.5 h-3.5 text-[#087E78] shrink-0" />
            <span>Customer Care Phone (Domestic)</span>
          </div>
          {renderPhoneList(record.customerCarePhone, website)}
        </div>

        {/* 2. International Roaming Support */}
        <div className="print-avoid-break p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1] space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#182635]">
            <Plane className="w-3.5 h-3.5 text-[#087E78] shrink-0" />
            <span>International Roaming Support (Abroad)</span>
          </div>
          {renderPhoneList(record.internationalRoamingSupport, website)}
        </div>

        {/* 3. Official Support Website */}
        <div className="print-avoid-break p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1] space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#182635]">
            <Globe className="w-3.5 h-3.5 text-[#087E78] shrink-0" />
            <span>Official Support Website</span>
          </div>
          {website ? (
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[#087E78] hover:text-[#05524C] underline inline-flex items-center gap-1 break-all"
            >
              <span>{website}</span>
              <ExternalLink className="w-3 h-3 shrink-0 no-print" />
            </a>
          ) : (
            <p className="text-xs text-[#536273]">{NOT_AVAILABLE_TEXT}</p>
          )}
          {renderFieldFooter(record.officialSupportWebsiteItem)}
        </div>

        {/* 4. Official Support Email */}
        <div className="print-avoid-break p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#182635]">
            <Mail className="w-3.5 h-3.5 text-[#087E78] shrink-0" />
            <span>Official Support Email</span>
          </div>
          {record.officialSupportEmail ? (
            <a
              href={`mailto:${record.officialSupportEmail}`}
              className="text-xs font-mono font-semibold text-[#087E78] hover:text-[#05524C] underline break-all"
            >
              {record.officialSupportEmail}
            </a>
          ) : (
            <p className="text-xs text-[#536273]">
              {NOT_AVAILABLE_TEXT}
              {website && (
                <>
                  {' '}
                  —{' '}
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#087E78] underline hover:text-[#05524C]"
                  >
                    use official portal
                  </a>
                </>
              )}
            </p>
          )}
          {record.officialSupportEmailItem?.restrictions && (
            <p className="text-[10px] text-[#788593]">{record.officialSupportEmailItem.restrictions}</p>
          )}
          {renderFieldFooter(record.officialSupportEmailItem)}
        </div>

        {/* 5. Official WhatsApp Support */}
        <div className="print-avoid-break p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#182635]">
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Official WhatsApp Support</span>
          </div>
          {record.officialWhatsApp ? (
            <p className="text-xs text-[#536273] leading-snug">{record.officialWhatsApp}</p>
          ) : (
            <p className="text-xs text-[#536273]">
              {NOT_AVAILABLE_TEXT}
              {website && (
                <>
                  {' '}
                  —{' '}
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#087E78] underline hover:text-[#05524C]"
                  >
                    check official site
                  </a>
                </>
              )}
            </p>
          )}
          {renderFieldFooter(record.officialWhatsAppItem)}
        </div>

        {/* 6. Official Mobile App */}
        <div className="print-avoid-break p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#182635]">
            <Smartphone className="w-3.5 h-3.5 text-[#536273] shrink-0" />
            <span>Official Mobile App</span>
          </div>
          {record.officialMobileApp ? (
            <p className="text-xs text-[#536273] font-medium">{record.officialMobileApp}</p>
          ) : (
            <p className="text-xs text-[#536273]">{NOT_AVAILABLE_TEXT}</p>
          )}
          {renderFieldFooter(record.officialMobileAppItem)}
        </div>

        {/* 7. Network Outage / Status Page */}
        <div className="print-avoid-break p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#182635]">
            <Activity className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Network Outage / Status Page</span>
          </div>
          {record.networkStatusPage ? (
            <a
              href={record.networkStatusPage}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[#087E78] hover:text-[#05524C] underline inline-flex items-center gap-1 break-all"
            >
              <span>{record.networkStatusPage}</span>
              <ExternalLink className="w-3 h-3 shrink-0 no-print" />
            </a>
          ) : (
            <p className="text-xs text-[#536273]">
              {NOT_AVAILABLE_TEXT}
              {website && (
                <>
                  {' '}
                  —{' '}
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#087E78] underline hover:text-[#05524C]"
                  >
                    check official support site
                  </a>
                </>
              )}
            </p>
          )}
          {record.networkStatusPageItem?.restrictions && (
            <p className="text-[10px] text-[#788593]">{record.networkStatusPageItem.restrictions}</p>
          )}
          {renderFieldFooter(record.networkStatusPageItem)}
        </div>

        {/* 8. Complaint / Escalation Contact */}
        <div className="print-avoid-break p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#182635]">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span>Complaint / Escalation Contact</span>
          </div>
          {record.complaintsEscalation ? (
            <p className="text-xs text-[#536273] leading-relaxed">
              {record.complaintsEscalation}
            </p>
          ) : (
            <p className="text-xs text-[#536273]">
              {NOT_AVAILABLE_TEXT}
              {website && (
                <>
                  {' '}
                  —{' '}
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#087E78] underline hover:text-[#05524C]"
                  >
                    use official complaints portal
                  </a>
                </>
              )}
            </p>
          )}
          {record.complaintsEscalationItem?.restrictions && (
            <p className="text-[10px] text-[#788593]">{record.complaintsEscalationItem.restrictions}</p>
          )}
          {renderFieldFooter(record.complaintsEscalationItem)}
        </div>
      </div>

      {/* Verification Metadata Footer */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#788593]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="text-[#536273]">Provider:</strong> {record.providerName}
          </span>
          <span>
            <strong className="text-[#536273]">Country/Region:</strong> {record.countryOrRegion}
          </span>
          <span>
            <strong className="text-[#536273]">Primary Source:</strong>{' '}
            <a
              href={record.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#087E78] underline hover:text-[#05524C] break-all"
            >
              {record.sourceUrl}
            </a>
          </span>
        </div>
        <span className="font-mono text-[#536273]">
          Last verified: {record.lastVerifiedDate}
        </span>
      </div>
    </section>
  );
};
