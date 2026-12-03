import {
  ProviderCountryCode,
  ProviderPhoneContact,
  ProviderSupportDirectoryRecord,
  VerificationStatus,
  VerifiedDataItem,
} from '../types';

export const DIRECTORY_LAST_VERIFIED = '2026-12-03';

interface RawContactField {
  value: string;
  serviceType: string;
  sourceUrl?: string;
  status: VerificationStatus;
  restrictions?: string;
  callingConditions?: string;
}

interface RawDirectoryInput {
  providerId: string;
  providerName: string;
  countryOrRegion: string;
  countryCode: ProviderCountryCode;
  sourceUrl: string;
  verificationNote?: string;
  customerCarePhone?: ProviderPhoneContact[];
  internationalRoamingSupport?: ProviderPhoneContact[];
  complaintsEscalation?: RawContactField;
  officialSupportWebsite?: RawContactField;
  officialSupportEmail?: RawContactField;
  officialWhatsApp?: RawContactField;
  officialMobileApp?: RawContactField;
  networkStatusPage?: RawContactField;
}

function makeItem(
  base: Pick<RawDirectoryInput, 'countryOrRegion' | 'countryCode' | 'providerId'>,
  field: RawContactField | undefined,
  defaultServiceType: string
): VerifiedDataItem {
  if (!field || !field.value) {
    return {
      country: base.countryOrRegion,
      countryCode: base.countryCode,
      providerId: base.providerId,
      serviceType: defaultServiceType,
      value: '',
      status: 'not_available',
      lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
    };
  }
  let effectiveStatus = field.status;
  if (
    effectiveStatus === 'verified' &&
    defaultServiceType === 'Official Support Website' &&
    isGenericRootUrl(field.value)
  ) {
    effectiveStatus = 'partially_verified';
  } else if (
    effectiveStatus === 'verified' &&
    defaultServiceType === 'Official Mobile App' &&
    isGenericRootUrl(field.sourceUrl)
  ) {
    effectiveStatus = 'partially_verified';
  } else if (
    effectiveStatus === 'verified' &&
    defaultServiceType !== 'Official Support Website' &&
    isGenericRootUrl(field.sourceUrl)
  ) {
    effectiveStatus = 'unverified';
  }

  return {
    country: base.countryOrRegion,
    countryCode: base.countryCode,
    providerId: base.providerId,
    serviceType: field.serviceType || defaultServiceType,
    value: field.value,
    sourceUrl: field.sourceUrl,
    status: effectiveStatus,
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
    restrictions: field.restrictions,
    callingConditions: field.callingConditions,
  };
}

function isGenericRootUrl(url?: string): boolean {
  if (!url) return true;
  return /^https?:\/\/[^/]+\/?$/i.test(url.trim());
}

function isSharedSupportHubUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\/[^/]+\/(en\/)?(support|english|help)(\/wireless|\/phones-and-devices\/esim|\/sim\/esim|\/device-support\/esim)?\/?$/i.test(
    url.trim()
  );
}

function normalizePhoneContacts(
  contacts: ProviderPhoneContact[] | undefined,
  defaultSourceUrl: string
): ProviderPhoneContact[] | undefined {
  if (!contacts || contacts.length === 0) return undefined;
  return contacts.map((c) => {
    const rawStatus = c.status || 'unverified';
    const resolvedSourceUrl =
      c.sourceUrl && !isGenericRootUrl(c.sourceUrl)
        ? c.sourceUrl
        : !isGenericRootUrl(defaultSourceUrl) && rawStatus !== 'unverified'
        ? defaultSourceUrl
        : c.sourceUrl;
    // Generic root domain homepages cannot certify a phone contact; shared support hubs copied onto phone lists are partially_verified
    const effectiveStatus =
      rawStatus === 'verified' && isGenericRootUrl(resolvedSourceUrl)
        ? 'unverified'
        : rawStatus === 'verified' && isSharedSupportHubUrl(resolvedSourceUrl)
        ? 'partially_verified'
        : rawStatus;
    const isUniversalTollFree =
      effectiveStatus === 'verified' &&
      c.tollFreeScope === 'universal' &&
      Boolean(c.isTollFree);

    return {
      ...c,
      isTollFree: isUniversalTollFree,
      tollFreeScope: c.tollFreeScope || (c.isTollFree ? 'conditional' : 'none'),
      tollFreeNote: isUniversalTollFree ? c.tollFreeNote : undefined,
      sourceUrl: effectiveStatus === 'unverified' ? undefined : resolvedSourceUrl,
      status: effectiveStatus,
      lastVerifiedDate: c.lastVerifiedDate || DIRECTORY_LAST_VERIFIED,
    };
  });
}

function buildDirectoryRecord(input: RawDirectoryInput): ProviderSupportDirectoryRecord {
  const base = {
    countryOrRegion: input.countryOrRegion,
    countryCode: input.countryCode,
    providerId: input.providerId,
  };

  const websiteItem = makeItem(base, input.officialSupportWebsite, 'Official Support Website');
  const emailItem = makeItem(base, input.officialSupportEmail, 'Official Support Email');
  const whatsappItem = makeItem(base, input.officialWhatsApp, 'Official WhatsApp Support');
  const appItem = makeItem(base, input.officialMobileApp, 'Official Mobile App');
  const statusItem = makeItem(base, input.networkStatusPage, 'Network Outage / Status Page');
  const complaintsItem = makeItem(base, input.complaintsEscalation, 'Complaints / Escalation');

  return {
    providerId: input.providerId,
    providerName: input.providerName,
    countryOrRegion: input.countryOrRegion,
    countryCode: input.countryCode,
    customerCarePhone: normalizePhoneContacts(input.customerCarePhone, input.sourceUrl),
    internationalRoamingSupport: normalizePhoneContacts(
      input.internationalRoamingSupport,
      input.sourceUrl
    ),
    complaintsEscalation: complaintsItem.value || undefined,
    complaintsEscalationItem: complaintsItem,
    officialSupportWebsite: websiteItem.value || undefined,
    officialSupportWebsiteItem: websiteItem,
    officialSupportEmail: emailItem.value || undefined,
    officialSupportEmailItem: emailItem,
    officialWhatsApp: whatsappItem.value || undefined,
    officialWhatsAppItem: whatsappItem,
    officialMobileApp: appItem.value || undefined,
    officialMobileAppItem: appItem,
    networkStatusPage: statusItem.value || undefined,
    networkStatusPageItem: statusItem,
    sourceUrl: input.sourceUrl,
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
    verificationNote: input.verificationNote,
  };
}

export const PROVIDER_SUPPORT_DIRECTORY: Record<string, ProviderSupportDirectoryRecord> = {
  // ==========================================
  // AUSTRALIA
  // ==========================================
  telstra: buildDirectoryRecord({
    providerId: 'telstra',
    providerName: 'Telstra',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://www.telstra.com.au/support',
    customerCarePhone: [
      {
        number: '13 22 00',
        label: 'General Support & Faults (Within Australia)',
        callingConditions: 'Standard call charges may apply depending on originating phone plan; free status not confirmed.',
        sourceUrl: 'https://www.telstra.com.au/support',
        status: 'verified',
      },
      {
        number: '13 2000',
        label: 'Business Customers (Within Australia)',
        callingConditions: 'Business support line inside Australia.',
        sourceUrl: 'https://www.telstra.com.au/support',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+61 439 125 109',
        label: 'International Roaming Support (From Overseas)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Calling from a non-Telstra phone overseas may incur international call rates.',
        sourceUrl: 'https://www.telstra.com.au/support',
        status: 'partially_verified',
      },
    ],
    complaintsEscalation: {
      value: 'Call 13 22 00 (say "complaint"), 13 2000 (Business), or submit via Telstra Make a Complaint online.',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.telstra.com.au',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.telstra.com.au/support',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.telstra.com.au/support',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My Telstra (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.telstra.com.au/support',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.telstra.com.au/support/outages',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.telstra.com.au/support/outages',
      status: 'verified',
    },
  }),

  optus: buildDirectoryRecord({
    providerId: 'optus',
    providerName: 'Optus',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://optus.com.au/support/feedback-and-complaints',
    customerCarePhone: [
      {
        number: '133 937',
        label: 'Customer Support (24/7 Within Australia)',
        callingConditions: 'Available 24/7 inside Australia; toll-free status from non-Optus lines depends on your calling plan.',
        sourceUrl: 'https://optus.com.au/support/feedback-and-complaints',
        lastVerifiedDate: '2026-12-03',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+61 2 8082 5678',
        label: 'International / Roaming Support (Outside Australia)',
        isTollFree: false,
        callingConditions: 'Free when called from a roaming-activated Optus mobile service; standard international rates apply from non-Optus phones.',
        sourceUrl: 'https://www.optus.com.au/prepaid/roaming',
        lastVerifiedDate: '2026-12-03',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Email complaints@optus.com.au, submit via https://optus.com.au/support/feedback-and-complaints, or message 24/7 in My Optus App.',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://optus.com.au/support/feedback-and-complaints',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.optus.com.au/support',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.optus.com.au/support',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My Optus (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.optus.com.au/support',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.optus.com.au/about/network/status',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.optus.com.au/about/network/status',
      status: 'verified',
    },
  }),

  vodafone_au: buildDirectoryRecord({
    providerId: 'vodafone_au',
    providerName: 'Vodafone Australia',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://www.vodafone.com.au/support',
    customerCarePhone: [
      {
        number: '1555',
        label: 'From a Vodafone Australia mobile',
        callingConditions: 'For active Vodafone AU mobile services in Australia.',
        sourceUrl: 'https://www.vodafone.com.au',
        status: 'verified',
      },
      {
        number: '1300 650 410',
        label: 'From any other phone (Within Australia)',
        callingConditions: '1300 local-rate charges may apply from mobile/landlines.',
        sourceUrl: 'https://www.vodafone.com.au',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+61 426 320 000',
        label: 'International Roaming Support (From Overseas)',
        callingConditions: 'Calling conditions vary by roaming plan; toll-free status not confirmed.',
        sourceUrl: 'https://www.vodafone.com.au',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'https://www.vodafone.com.au/support/contact/feedback-and-complaints',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.vodafone.com.au/support/contact/feedback-and-complaints',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.vodafone.com.au/support',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.vodafone.com.au/support',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My Vodafone (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.vodafone.com.au/support',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.vodafone.com.au/support/network/status-checker',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.vodafone.com.au/support/network/status-checker',
      status: 'verified',
    },
  }),

  boost_mobile: buildDirectoryRecord({
    providerId: 'boost_mobile',
    providerName: 'Boost Mobile',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://www.boost.com.au/',
    customerCarePhone: [
      {
        number: '125 8881',
        label: 'From a Boost / Telstra service',
        callingConditions: '7 days a week, 8:00 AM–8:00 PM AEST; free status not confirmed.',
        sourceUrl: 'https://www.boost.com.au/',
        status: 'verified',
      },
      {
        number: '1800 100 933',
        label: 'From other Australian networks',
        callingConditions: '7 days a week, 8:00 AM–8:00 PM AEST; toll-free status not explicitly verified on snippet.',
        sourceUrl: 'https://www.boost.com.au/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://boost.com.au/pages/help',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://boost.com.au/pages/help',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My Boost Mobile (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.boost.com.au/',
      status: 'verified',
    },
  }),

  aldi_mobile: buildDirectoryRecord({
    providerId: 'aldi_mobile',
    providerName: 'ALDI Mobile',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://www.aldimobile.com.au/',
    customerCarePhone: [
      {
        number: '2534',
        label: 'From an ALDI Mobile service',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Mon–Sun, 8:00 AM–9:00 PM AET.',
        sourceUrl: 'https://www.aldimobile.com.au/',
        status: 'verified',
      },
      {
        number: '1300 989 000',
        label: 'From other phones / landlines (Within Australia)',
        callingConditions: 'Standard 1300 call rates apply; Mon–Sun 8:00 AM–9:00 PM AET.',
        sourceUrl: 'https://www.aldimobile.com.au/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.aldimobile.com.au/pages/help',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.aldimobile.com.au/pages/help',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'ALDI Mobile App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.aldimobile.com.au/',
      status: 'verified',
    },
  }),

  belong: buildDirectoryRecord({
    providerId: 'belong',
    providerName: 'Belong',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://www.belong.com.au/',
    customerCarePhone: [
      {
        number: '1300 235 664',
        label: 'General Support (Within Australia)',
        callingConditions: '7 days, 8:00 AM–8:00 PM AEST/AEDT; 1300 local call rates may apply.',
        sourceUrl: 'https://www.belong.com.au/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.belong.com.au/help',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.belong.com.au/help',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Belong App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.belong.com.au/',
      status: 'verified',
    },
  }),

  amaysim: buildDirectoryRecord({
    providerId: 'amaysim',
    providerName: 'amaysim',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://www.amaysim.com.au/',
    customerCarePhone: [
      {
        number: '567',
        label: 'From an amaysim mobile (Within Australia)',
        callingConditions: 'Weekdays 8 AM–9 PM, Weekends 10 AM–6 PM AEST.',
        sourceUrl: 'https://www.amaysim.com.au/',
        status: 'verified',
      },
      {
        number: '1300 808 300',
        label: 'From other phones / landlines (Within Australia)',
        callingConditions: '1300 rates may apply.',
        sourceUrl: 'https://www.amaysim.com.au/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.amaysim.com.au/help',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.amaysim.com.au/help',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'amaysim App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.amaysim.com.au/',
      status: 'verified',
    },
  }),

  felix: buildDirectoryRecord({
    providerId: 'felix',
    providerName: 'felix',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://felixmobile.com.au/',
    verificationNote: 'felix is digital-first: primary support is via live chat inside the felix mobile app or website (7 days, 8 AM–8 PM Sydney time).',
    customerCarePhone: [
      {
        number: '1300 801 956',
        label: 'Automated voicemail / complaints line (No general inbound voice hotline)',
        callingConditions: '1300 local call rates may apply; use in-app live chat for general troubleshooting.',
        sourceUrl: 'https://felixmobile.com.au/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Use live chat in the felix app, call 1300 801 956 (complaints voicemail), or escalate unresolved disputes to TIO (https://www.tio.com.au).',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://felixmobile.com.au/',
      status: 'partially_verified',
    },
    officialSupportWebsite: {
      value: 'https://felixmobile.com.au/help/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://felixmobile.com.au/help/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'felix mobile App (iOS & Android — live chat)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://felixmobile.com.au/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://felixmobile.com.au/',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://felixmobile.com.au/',
      status: 'partially_verified',
      restrictions: 'Check the Felix Outage & Status Checker via app or help pages (no direct sub-URL confirmed).',
    },
  }),

  tpg: buildDirectoryRecord({
    providerId: 'tpg',
    providerName: 'TPG',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://www.tpg.com.au/',
    customerCarePhone: [
      {
        number: '1300 365 313',
        label: 'Mobile / Customer Support (Within Australia)',
        callingConditions: 'Mon–Sun 9 AM–6 PM; 1300 local rates may apply.',
        sourceUrl: 'https://www.tpg.com.au/',
        status: 'verified',
      },
      {
        number: '13 14 23',
        label: 'General Customer Service (Within Australia)',
        callingConditions: '13 local call charges apply.',
        sourceUrl: 'https://www.tpg.com.au/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Raise a formal complaint with TPG Support; unresolved disputes may be escalated to the Telecommunications Industry Ombudsman (https://www.tio.com.au).',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.tpg.com.au/',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.tpg.com.au/support',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.tpg.com.au/support',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.tpg.com.au/',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.tpg.com.au/',
      status: 'partially_verified',
      restrictions: 'Open TPG Network Status & Outages via the main TPG website.',
    },
  }),

  iinet: buildDirectoryRecord({
    providerId: 'iinet',
    providerName: 'iiNet',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    sourceUrl: 'https://www.iinet.net.au/',
    customerCarePhone: [
      {
        number: '13 22 58',
        label: 'Technical & Billing Support (Within Australia)',
        callingConditions: 'Mon–Fri 8 AM–9 PM, Weekends 9 AM–5:30 PM AET; 13 local call rates apply.',
        sourceUrl: 'https://www.iinet.net.au/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Contact iiNet Support (13 22 58); unresolved disputes may be escalated to the Telecommunications Industry Ombudsman (https://www.tio.com.au).',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.iinet.net.au/',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://help.iinet.net.au/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.iinet.net.au/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.iinet.net.au/',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.iinet.net.au/',
      status: 'partially_verified',
      restrictions: 'Check iiNet Outages & Network Services portal via official iinet.net.au.',
    },
  }),

  // ==========================================
  // INDIA
  // ==========================================
  jio_in: buildDirectoryRecord({
    providerId: 'jio_in',
    providerName: 'Jio (Reliance Jio)',
    countryOrRegion: 'India',
    countryCode: 'IN',
    sourceUrl: 'https://www.jio.com/',
    customerCarePhone: [
      {
        number: '199',
        label: 'From a Jio number (24/7)',
        callingConditions: 'Available 24/7 from an active Jio SIM in India.',
        sourceUrl: 'https://www.jio.com/',
        status: 'verified',
      },
      {
        number: '1800-889-9999',
        label: 'Non-Jio / General Helpline (Third-party reference)',
        isTollFree: false,
        callingConditions: 'Cited in third-party Indian directories as toll-free, but not directly confirmed on jio.com search snippets.',
        status: 'unverified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+91 70188 99999',
        label: 'Dedicated International Roaming Helpline (Call & WhatsApp)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Calling from non-Jio lines may incur international rates.',
        sourceUrl: 'https://www.jio.com/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Log a complaint in MyJio or dial 199 for a docket number; escalate to your circle Jio Appellate Authority. Privacy/grievance email: grievance.officer@jio.com.',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.jio.com/',
      status: 'partially_verified',
      restrictions: 'grievance.officer@jio.com verified on jio.com; Appellate workflow referenced via TRAI process.',
    },
    officialSupportWebsite: {
      value: 'https://www.jio.com/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.jio.com/',
      status: 'verified',
    },
    officialWhatsApp: {
      value: '+91 70007 70007 (Send "Hi" — Domestic India) / +91 70188 99999 (International Roaming)',
      serviceType: 'Official WhatsApp Support',
      sourceUrl: 'https://www.jio.com/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'MyJio (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.jio.com/',
      status: 'verified',
    },
  }),

  airtel_in: buildDirectoryRecord({
    providerId: 'airtel_in',
    providerName: 'Airtel India',
    countryOrRegion: 'India',
    countryCode: 'IN',
    sourceUrl: 'https://www.airtel.in/',
    customerCarePhone: [
      {
        number: '198',
        label: 'Complaints Helpline (From Airtel mobile)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Call from an Airtel India mobile number.',
        sourceUrl: 'https://www.airtel.in/',
        status: 'verified',
      },
      {
        number: '121',
        label: 'General Enquiries (From Airtel mobile)',
        isTollFree: false,
        callingConditions: 'Official page notes 50 paise per 3 mins when speaking to a customer care advisor.',
        sourceUrl: 'https://www.airtel.in/',
        status: 'verified',
      },
      {
        number: '9810012345',
        label: 'From non-Airtel or alternate lines',
        callingConditions: 'Standard call charges apply.',
        sourceUrl: 'https://www.airtel.in/',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+91-9910099100',
        label: '24x7 International Roaming Helpline (Call & WhatsApp)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Calling from a non-Airtel line abroad may incur international call fees.',
        sourceUrl: 'https://www.airtel.in/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Email 121@airtel.com or escalate unresolved tickets to your telecom circle Appellate Authority via https://www.airtel.in/ (Mon–Fri, 9:30 AM–6:30 PM).',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.airtel.in/',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.airtel.in/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.airtel.in/',
      status: 'verified',
    },
    officialSupportEmail: {
      value: '121@airtel.com',
      serviceType: 'Official Support Email',
      sourceUrl: 'https://www.airtel.in/',
      status: 'verified',
    },
    officialWhatsApp: {
      value: '+91-9910099100 (International Roaming Support)',
      serviceType: 'Official WhatsApp Support',
      sourceUrl: 'https://www.airtel.in/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Airtel Thanks (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.airtel.in/',
      status: 'verified',
    },
  }),

  vi_in: buildDirectoryRecord({
    providerId: 'vi_in',
    providerName: 'Vi (Vodafone Idea)',
    countryOrRegion: 'India',
    countryCode: 'IN',
    sourceUrl: 'https://www.myvi.in/',
    customerCarePhone: [
      {
        number: '199',
        label: 'General Helpline & Requests (From Vi mobile)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Dial from a Vi mobile number.',
        sourceUrl: 'https://www.myvi.in/',
        status: 'verified',
      },
      {
        number: '198',
        label: 'Complaints Helpline (Within India)',
        callingConditions: 'Dial from a Vi mobile number.',
        sourceUrl: 'https://www.myvi.in/',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+91 9885098850',
        label: 'International Roaming Helpline (From Abroad)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Standard rates apply from non-Vi numbers.',
        sourceUrl: 'https://www.myvi.in/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Dial 198 / 199 or email customercare@vodafoneidea.com.',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.myvi.in/',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.myvi.in/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.myvi.in/',
      status: 'verified',
    },
    officialSupportEmail: {
      value: 'customercare@vodafoneidea.com',
      serviceType: 'Official Support Email',
      sourceUrl: 'https://www.myvi.in/',
      status: 'verified',
    },
    officialWhatsApp: {
      value: '+91 9654297000',
      serviceType: 'Official WhatsApp Support',
      sourceUrl: 'https://www.myvi.in/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Vi App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.myvi.in/',
      status: 'verified',
    },
  }),

  // ==========================================
  // UNITED STATES
  // ==========================================
  att_us: buildDirectoryRecord({
    providerId: 'att_us',
    providerName: 'AT&T',
    countryOrRegion: 'United States',
    countryCode: 'US',
    sourceUrl: 'https://www.att.com/support/wireless/',
    customerCarePhone: [
      {
        number: '611',
        label: 'From an AT&T mobile phone (Within the US)',
        callingConditions: 'Dial directly from an AT&T wireless handset.',
        sourceUrl: 'https://www.att.com/support/wireless/',
        status: 'verified',
      },
      {
        number: '1-800-331-0500',
        label: 'Domestic Wireless Support',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Within the US.',
        sourceUrl: 'https://www.att.com/',
        status: 'partially_verified',
        restrictions: 'Verified in US government/AT&T directory results.',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-314-925-6925',
        label: 'AT&T International Roaming Support',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Typically 5:00 AM–1:00 AM CT daily; non-AT&T phones may incur international charges.',
        sourceUrl: 'https://www.att.com/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.att.com/support/wireless/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.att.com/support/wireless/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'myAT&T (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.att.com/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.att.com/outages/',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.att.com/outages/',
      status: 'verified',
    },
  }),

  tmobile_us: buildDirectoryRecord({
    providerId: 'tmobile_us',
    providerName: 'T-Mobile US',
    countryOrRegion: 'United States',
    countryCode: 'US',
    sourceUrl: 'https://www.t-mobile.com/support',
    customerCarePhone: [
      {
        number: '611',
        callingConditions: 'Dial 611 directly from a T-Mobile wireless device within the US; verify roaming terms before dialing abroad.',
        label: 'From a T-Mobile device (Within the US)',
        sourceUrl: 'https://www.t-mobile.com/support',
        status: 'verified',
      },
      {
        number: '1-800-937-8997',
        callingConditions: "US 800 free/toll-free (conditional) support line on t-mobile.com.",
        label: 'Standard US Customer Service',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.t-mobile.com/support',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-505-998-3793',
        callingConditions: "Free of roaming, airtime, or long-distance charges from a T-Mobile handset abroad.",
        label: 'International Roaming Support (From Abroad)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        tollFreeNote: 'Confirmed free of roaming, airtime, or long-distance charges from a T-Mobile handset abroad.',
        sourceUrl: 'https://www.t-mobile.com/support',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.t-mobile.com/support',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.t-mobile.com/support',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'T-Life (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.t-mobile.com/support',
      status: 'verified',
    },
  }),

  verizon_us: buildDirectoryRecord({
    providerId: 'verizon_us',
    providerName: 'Verizon',
    countryOrRegion: 'United States',
    countryCode: 'US',
    sourceUrl: 'https://www.verizon.com/support/check-network-status/',
    customerCarePhone: [
      {
        number: '*611',
        callingConditions: 'Dial *611 directly from a Verizon wireless device within the US; standard roaming terms apply outside the US.',
        label: 'From a Verizon mobile device (Within the US)',
        sourceUrl: 'https://www.verizon.com/support/',
        status: 'verified',
      },
      {
        number: '1-800-922-0204',
        callingConditions: "US 800 free/toll-free (conditional) wireless support line on verizon.com.",
        label: 'Standard US Customer Service',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.verizon.com/support/',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-908-559-4899',
        label: 'Verizon International Support Team (Outside US)',
        isTollFree: false,
        callingConditions: 'Standard roaming/international toll rates may apply unless calling a country-specific Verizon international toll-free number listed on Verizon International Support.',
        sourceUrl: 'https://www.verizon.com/support/international-travel-faqs/',
        status: 'partially_verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.verizon.com/support/international-travel-faqs/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.verizon.com/support/international-travel-faqs/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My Verizon (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.verizon.com/support/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.verizon.com/support/check-network-status/',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.verizon.com/support/check-network-status/',
      status: 'verified',
    },
  }),

  // ==========================================
  // UNITED KINGDOM
  // ==========================================
  ee_uk: buildDirectoryRecord({
    providerId: 'ee_uk',
    providerName: 'EE',
    countryOrRegion: 'United Kingdom',
    countryCode: 'GB',
    sourceUrl: 'https://ee.co.uk/',
    customerCarePhone: [
      {
        number: '150',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'From an EE phone (Within UK — per directory summary)',
        status: 'partially_verified',
        restrictions: 'Cited via MoneySuperMarket UK directory; verify call terms on ee.co.uk.',
      },
      {
        number: '0800 956 6000',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'From non-EE UK phones (per directory summary)',
        isTollFree: false,
        status: 'partially_verified',
        restrictions: 'Cited via MoneySuperMarket UK directory; confirm UK freephone terms on ee.co.uk.',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+44 7953 966 250',
        label: 'From abroad (EE mobile)',
        callingConditions: 'Free from an EE mobile in the EU; standard rates apply outside the EU.',
        sourceUrl: 'https://ee.co.uk/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Use My EE digital assistant or EE Complaints Code of Practice at https://ee.co.uk.',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://ee.co.uk/',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://ee.co.uk/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://ee.co.uk/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My EE (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://ee.co.uk/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.ee.co.uk/help/service-status',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.ee.co.uk/help/service-status',
      status: 'verified',
    },
  }),

  o2_uk: buildDirectoryRecord({
    providerId: 'o2_uk',
    providerName: 'O2 UK',
    countryOrRegion: 'United Kingdom',
    countryCode: 'GB',
    sourceUrl: 'https://www.o2.co.uk/help/phones-and-devices/esim',
    customerCarePhone: [
      {
        number: '202',
        callingConditions: "Free from an O2 mobile on o2.co.uk.",
        label: 'Pay Monthly (From an O2 mobile)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.o2.co.uk/',
        status: 'verified',
      },
      {
        number: '4445',
        callingConditions: "Free from an O2 mobile on o2.co.uk.",
        label: 'Pay As You Go (From an O2 mobile)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.o2.co.uk/',
        status: 'verified',
      },
      {
        number: '0344 809 0202',
        label: 'Pay Monthly (From non-O2 / UK landline)',
        callingConditions: 'Standard UK 03 national-rate call charges apply.',
        sourceUrl: 'https://www.o2.co.uk/',
        status: 'verified',
      },
      {
        number: '0344 809 0222',
        label: 'Pay As You Go (From non-O2 / UK landline)',
        callingConditions: 'Standard UK 03 national-rate call charges apply.',
        sourceUrl: 'https://www.o2.co.uk/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'https://www.o2.co.uk/help/how-to-complain',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.o2.co.uk/help/how-to-complain',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.o2.co.uk/help/phones-and-devices/esim',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.o2.co.uk/help/phones-and-devices/esim',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My O2 (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.o2.co.uk/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.o2.co.uk/help/network-status',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.o2.co.uk/help/network-status',
      status: 'verified',
    },
  }),

  vodafone_uk: buildDirectoryRecord({
    providerId: 'vodafone_uk',
    providerName: 'Vodafone UK',
    countryOrRegion: 'United Kingdom',
    countryCode: 'GB',
    sourceUrl: 'https://www.vodafone.co.uk/help/sim/esim',
    customerCarePhone: [
      {
        number: '191',
        callingConditions: "Free from a Vodafone UK mobile.",
        label: 'From a Vodafone UK mobile',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.vodafone.co.uk/',
        status: 'verified',
      },
      {
        number: '0333 304 0191',
        label: 'From any other UK phone',
        callingConditions: 'Standard UK 03 call rates apply.',
        sourceUrl: 'https://www.vodafone.co.uk/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'https://www.vodafone.co.uk/help-and-information/complaints/code-of-practice',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.vodafone.co.uk/help-and-information/complaints/code-of-practice',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.vodafone.co.uk/help/sim/esim',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.vodafone.co.uk/help/sim/esim',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My Vodafone (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.vodafone.co.uk/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.vodafone.co.uk/network/status-checker',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.vodafone.co.uk/network/status-checker',
      status: 'verified',
    },
  }),

  three_uk: buildDirectoryRecord({
    providerId: 'three_uk',
    providerName: 'Three UK',
    countryOrRegion: 'United Kingdom',
    countryCode: 'GB',
    sourceUrl: 'https://www.three.co.uk/support/device-support/esim',
    customerCarePhone: [
      {
        number: '333',
        callingConditions: "Free from Three phones on eligible/Advanced plans.",
        label: 'From a Three mobile (Pay Monthly / Advanced plans)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.three.co.uk/',
        status: 'verified',
      },
      {
        number: '0333 338 1001',
        label: 'From any other UK phone',
        callingConditions: 'Standard UK 03 call charges apply.',
        sourceUrl: 'https://www.three.co.uk/',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+44 7782 333 333',
        label: 'International Roaming Support (From Abroad)',
        callingConditions: 'Standard roaming charges apply.',
        sourceUrl: 'https://www.three.co.uk/',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'https://www.three.co.uk/support/how-to-complain',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.three.co.uk/support/how-to-complain',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.three.co.uk/support/device-support/esim',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.three.co.uk/support/device-support/esim',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Three App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.three.co.uk/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.three.co.uk/support/network-and-coverage/coverage',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.three.co.uk/support/network-and-coverage/coverage',
      status: 'verified',
    },
  }),

  // ==========================================
  // CANADA
  // ==========================================
  rogers_ca: buildDirectoryRecord({
    providerId: 'rogers_ca',
    providerName: 'Rogers',
    countryOrRegion: 'Canada',
    countryCode: 'CA',
    sourceUrl: 'https://www.rogers.com/support',
    customerCarePhone: [
      {
        number: '*611',
        callingConditions: '24/7 wireless support from a Rogers mobile phone (no airtime charge on the Rogers network in Canada).',
        label: 'From a Rogers mobile device (24/7)',
        isTollFree: false,
        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.rogers.com/support',
        status: 'partially_verified',
      },
      {
        number: '1-888-764-3771',
        callingConditions: '24/7 wireless technical support (toll-free across North America from covered areas; standard roaming or international rates may apply abroad).',
        label: 'Wireless Technical Support (24/7)',
        isTollFree: false,
        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.rogers.com/support',
        status: 'partially_verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-514-734-7699',
        label: 'International Roaming Support (From Abroad)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Standard long-distance charges apply from non-Rogers phones.',
        sourceUrl: 'https://www.rogers.com/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.rogers.com/support',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.rogers.com/support',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'MyRogers (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.rogers.com/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.rogers.com/support/outage',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.rogers.com/support/outage',
      status: 'verified',
    },
  }),

  bell_ca: buildDirectoryRecord({
    providerId: 'bell_ca',
    providerName: 'Bell',
    countryOrRegion: 'Canada',
    countryCode: 'CA',
    sourceUrl: 'https://support.bell.ca',
    customerCarePhone: [
      {
        number: '611',
        callingConditions: 'Dial 611 directly from a Bell mobile device within Canada.',
        label: 'From a Bell mobile device (Within Canada)',
        sourceUrl: 'https://support.bell.ca',
        status: 'partially_verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-514-420-7748',
        label: 'International Roaming Support (From Abroad)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Calling from non-Bell phones may incur international rates.',
        sourceUrl: 'https://support.bell.ca',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://support.bell.ca',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://support.bell.ca',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'MyBell (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://support.bell.ca',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://support.bell.ca/mobility/outages',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://support.bell.ca/mobility/outages',
      status: 'verified',
    },
  }),

  telus_ca: buildDirectoryRecord({
    providerId: 'telus_ca',
    providerName: 'TELUS',
    countryOrRegion: 'Canada',
    countryCode: 'CA',
    sourceUrl: 'https://www.telus.com/en/support',
    customerCarePhone: [
      {
        number: '*611',
        callingConditions: "Free call from a TELUS mobile while roaming.",
        label: 'From a TELUS mobile device (Domestic & Roaming)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.telus.com/en/support',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '*611',
        callingConditions: "Free call from a TELUS mobile while roaming.",
        label: 'From a TELUS mobile while roaming abroad',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.telus.com/en/support',
        status: 'verified',
      },
      {
        number: '+1-416-940-5995',
        label: 'From any other phone / alternative line',
        callingConditions: 'Long-distance or roaming charges may apply depending on originating phone.',
        sourceUrl: 'https://www.telus.com/en/support',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.telus.com/en/support',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.telus.com/en/support',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My TELUS (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.telus.com/en/support',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.telus.com/en/about/service-status',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.telus.com/en/about/service-status',
      status: 'verified',
    },
  }),

  // ==========================================
  // SINGAPORE
  // ==========================================
  singtel_sg: buildDirectoryRecord({
    providerId: 'singtel_sg',
    providerName: 'Singtel',
    countryOrRegion: 'Singapore',
    countryCode: 'SG',
    sourceUrl: 'https://www.singtel.com/',
    customerCarePhone: [
      {
        number: '1688',
        label: 'Postpaid / Broadband (Within Singapore)',
        callingConditions: 'Domestic support hotline in Singapore.',
        sourceUrl: 'https://www.singtel.com/',
        status: 'verified',
      },
      {
        number: '1800 482 2800',
        callingConditions: "Singapore 1800 free/toll-free (conditional) line on singtel.com.",
        label: 'hi! Prepaid Support (Within Singapore)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.singtel.com/',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+65 6235 1688',
        label: 'Postpaid Overseas Support',
        callingConditions: 'Standard international call rates apply.',
        sourceUrl: 'https://www.singtel.com/',
        status: 'verified',
      },
      {
        number: '+65 6482 2800',
        label: 'Prepaid Overseas Support',
        callingConditions: 'Standard international call rates apply.',
        sourceUrl: 'https://www.singtel.com/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.singtel.com/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.singtel.com/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My Singtel (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.singtel.com/',
      status: 'verified',
    },
  }),

  starhub_sg: buildDirectoryRecord({
    providerId: 'starhub_sg',
    providerName: 'StarHub',
    countryOrRegion: 'Singapore',
    countryCode: 'SG',
    sourceUrl: 'https://www.starhub.com/',
    customerCarePhone: [
      {
        number: '1633',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'General / HubCare (Within Singapore)',
        sourceUrl: 'https://www.starhub.com/',
        status: 'verified',
      },
      {
        number: '9850 0000',
        callingConditions: "Free/toll-free (conditional) for prepaid enquiries inside Singapore on starhub.com.",
        label: 'Prepaid Enquiries (Within Singapore)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.starhub.com/',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+65 6820 1633',
        label: 'Postpaid Overseas Roaming Hotline',
        callingConditions: 'Confirmed capped at S$2/call from a StarHub postpaid mobile while roaming; standard IDD from other phones.',
        sourceUrl: 'https://www.starhub.com/',
        status: 'verified',
      },
      {
        number: '+65 9850 0000',
        label: 'Prepaid Overseas Support',
        callingConditions: 'Standard roaming/IDD charges apply overseas.',
        sourceUrl: 'https://www.starhub.com/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.starhub.com/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.starhub.com/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'StarHub App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.starhub.com/',
      status: 'verified',
    },
  }),

  m1_sg: buildDirectoryRecord({
    providerId: 'm1_sg',
    providerName: 'M1',
    countryOrRegion: 'Singapore',
    countryCode: 'SG',
    sourceUrl: 'https://www.m1.com.sg/',
    customerCarePhone: [
      {
        number: '1627',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'Postpaid Support (Within Singapore)',
        sourceUrl: 'https://www.m1.com.sg/',
        status: 'verified',
      },
      {
        number: '1693',
        callingConditions: "Prepaid free/toll-free (conditional) hotline in Singapore on m1.com.sg.",
        label: 'Prepaid Support (Within Singapore)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.m1.com.sg/',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+65 9365 1693',
        label: 'Prepaid Overseas Support',
        callingConditions: 'Prepaid roaming helpline; postpaid overseas assistance available via digital chat.',
        sourceUrl: 'https://www.m1.com.sg/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.m1.com.sg/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.m1.com.sg/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My M1+ / Maxx (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.m1.com.sg/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://status.m1.com.sg',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.m1.com.sg',
      status: 'verified',
      restrictions: 'Also check Service Announcements on m1.com.sg for scheduled mobile/broadband maintenance.',
    },
  }),

  // ==========================================
  // NEW ZEALAND
  // ==========================================
  spark_nz: buildDirectoryRecord({
    providerId: 'spark_nz',
    providerName: 'Spark New Zealand',
    countryOrRegion: 'New Zealand',
    countryCode: 'NZ',
    sourceUrl: 'https://www.spark.co.nz',
    customerCarePhone: [
      {
        number: '*123',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'From a Spark mobile (Within NZ)',
        sourceUrl: 'https://www.spark.co.nz',
        status: 'verified',
      },
      {
        number: '0800 800 123',
        callingConditions: "NZ 0800 domestic freephone number (charges may vary from mobiles or abroad).",
        label: 'General Support (Within NZ)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.spark.co.nz',
        status: 'verified',
      },
      {
        number: '0800 22 55 98',
        callingConditions: "NZ 0800 domestic freephone number (charges may vary from mobiles or abroad).",
        label: 'Faults (24/7 Within NZ)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.spark.co.nz',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+64 3 371 0866',
        label: 'International Roaming Helpdesk',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'International call charges apply if calling from non-Spark phones.',
        sourceUrl: 'https://www.spark.co.nz',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Raise complaints via Spark Customer Care; unresolved cases can escalate to the Telecommunication Dispute Resolution (TDR) scheme.',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.spark.co.nz',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.spark.co.nz',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.spark.co.nz',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Spark NZ / MySpark App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.spark.co.nz',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.spark.co.nz/help/outages/outage-map/',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.spark.co.nz/help/outages/outage-map/',
      status: 'verified',
      restrictions: 'Official Spark Outage Map & service status checker.',
    },
  }),

  one_nz: buildDirectoryRecord({
    providerId: 'one_nz',
    providerName: 'One NZ',
    countryOrRegion: 'New Zealand',
    countryCode: 'NZ',
    sourceUrl: 'https://one.nz',
    customerCarePhone: [
      {
        number: '0800 800 021',
        callingConditions: "NZ 0800 domestic freephone number (charges may vary from mobiles or abroad).",
        label: 'Within New Zealand',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://one.nz',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '777',
        callingConditions: "Free from a One NZ mobile on supported partner networks (888 for Business).",
        label: 'Residential Customer Care while roaming on supported networks',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://one.nz',
        status: 'verified',
      },
      {
        number: '+64 9 355 2007',
        label: 'Residential Overseas Direct (If shortcode 777 fails)',
        callingConditions: 'International/roaming call charges may apply.',
        sourceUrl: 'https://one.nz',
        status: 'verified',
      },
      {
        number: '+64 9 962 9888',
        label: 'Business Overseas Direct',
        callingConditions: 'International/roaming call charges may apply.',
        sourceUrl: 'https://one.nz',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Submit via the One NZ Complaint Form (https://one.nz); unresolved disputes escalate to the TDR scheme.',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://one.nz',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://one.nz',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://one.nz',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My One NZ (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://one.nz',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://one.nz/help/network-status/',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://one.nz/help/network-status/',
      status: 'verified',
    },
  }),

  twodegrees_nz: buildDirectoryRecord({
    providerId: 'twodegrees_nz',
    providerName: '2degrees',
    countryOrRegion: 'New Zealand',
    countryCode: 'NZ',
    sourceUrl: 'https://www.2degrees.nz',
    customerCarePhone: [
      {
        number: '200',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'From a 2degrees mobile',
        sourceUrl: 'https://www.2degrees.nz',
        status: 'verified',
      },
      {
        number: '0800 022 022',
        callingConditions: "NZ 0800 domestic freephone number (charges may vary from mobiles or abroad).",
        label: 'Within NZ (Landline / other phones)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.2degrees.nz',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+64 22 200 2000',
        label: 'International Support (From Overseas)',
        callingConditions: 'Standard roaming/IDD charges may apply.',
        sourceUrl: 'https://www.2degrees.nz',
        status: 'verified',
      },
    ],
    complaintsEscalation: {
      value: 'Email tellus@2degrees.nz (Mobile), call 200 / 0800 022 022, or escalate to TDR.',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://www.2degrees.nz',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.2degrees.nz',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.2degrees.nz',
      status: 'verified',
    },
    officialSupportEmail: {
      value: 'tellus@2degrees.nz',
      serviceType: 'Official Support Email',
      sourceUrl: 'https://www.2degrees.nz',
      status: 'verified',
      restrictions: 'Mobile customer feedback & complaints address.',
    },
    officialMobileApp: {
      value: '2degrees App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.2degrees.nz',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.2degrees.nz/help/network-status',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.2degrees.nz/help/network-status',
      status: 'verified',
    },
  }),

  // ==========================================
  // UNITED ARAB EMIRATES (UAE)
  // ==========================================
  eand_ae: buildDirectoryRecord({
    providerId: 'eand_ae',
    providerName: 'e& UAE (Etisalat)',
    countryOrRegion: 'United Arab Emirates',
    countryCode: 'AE',
    sourceUrl: 'https://www.eand.ae',
    customerCarePhone: [
      {
        number: '101',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'Customer Care (Within UAE)',
        sourceUrl: 'https://www.eand.ae',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '*145*8002300#',
        label: 'USSD Free Callback Request while roaming abroad',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Dial USSD code from your active e& SIM while roaming to receive an advisor callback.',
        sourceUrl: 'https://www.eand.ae',
        status: 'verified',
      },
      {
        number: '+971 800 2300',
        label: 'International Roaming Support (Direct call)',
        isTollFree: false,
        callingConditions: 'Standard roaming charges may apply depending on plan (callback USSD is recommended to avoid call charges).',
        status: 'partially_verified',
        sourceUrl: 'https://www.eand.ae',
      },
    ],
    complaintsEscalation: {
      value: 'Raise dispute with e& support first (101 / etisalat UAE app); unresolved disputes may be escalated via TDRA UAE (https://tdra.gov.ae).',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://tdra.gov.ae',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.eand.ae',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.eand.ae',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'etisalat UAE / e& UAE App (iOS & Android — 24/7 Live Chat)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.eand.ae',
      status: 'verified',
    },
  }),

  du_ae: buildDirectoryRecord({
    providerId: 'du_ae',
    providerName: 'du UAE',
    countryOrRegion: 'United Arab Emirates',
    countryCode: 'AE',
    sourceUrl: 'https://www.du.ae',
    customerCarePhone: [
      {
        number: '155',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'From a du mobile (Within UAE)',
        sourceUrl: 'https://www.du.ae',
        status: 'verified',
      },
      {
        number: '800 155',
        label: 'From UAE landlines (Summary reference)',
        isTollFree: false,
        callingConditions: 'Not directly linked in du.ae search citation; verify toll-free eligibility on du.ae.',
        status: 'partially_verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+971 4 390 5555',
        label: 'Outside UAE (Summary reference)',
        isTollFree: false,
        callingConditions: 'Standard international call rates apply; verify on du.ae.',
        status: 'partially_verified',
      },
    ],
    complaintsEscalation: {
      value: 'Raise complaints via du customer care (155 / du App); unresolved disputes can escalate to TDRA UAE (https://tdra.gov.ae).',
      serviceType: 'Complaints / Escalation',
      sourceUrl: 'https://tdra.gov.ae',
      status: 'verified',
    },
    officialSupportWebsite: {
      value: 'https://www.du.ae',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.du.ae',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'du App (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.du.ae',
      status: 'verified',
    },
  }),

  // ==========================================
  // GERMANY
  // ==========================================
  telekom_de: buildDirectoryRecord({
    providerId: 'telekom_de',
    providerName: 'Telekom Deutschland',
    countryOrRegion: 'Germany',
    countryCode: 'DE',
    sourceUrl: 'https://www.telekom.de',
    customerCarePhone: [
      {
        number: '2202',
        callingConditions: "Calling charges depend on originating service, plan, and country.",
        label: 'Mobile shortcode (From Telekom DE mobile)',
        sourceUrl: 'https://www.telekom.de',
        status: 'verified',
      },
      {
        number: '0800 330 1000',
        label: 'Within Germany (Does not work from abroad)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'German 0800 numbers cannot be reached from abroad.',
        status: 'partially_verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+49 171 252 2022',
        label: 'Mobile Service & Roaming Hotline (From Abroad)',
        isTollFree: false,
        callingConditions: 'EU roaming regulations vs non-EU international call tariffs apply; or use MeinMagenta app over Wi-Fi.',
        sourceUrl: 'https://www.telekom.de',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.telekom.de',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.telekom.de',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'MeinMagenta (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.telekom.de',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.telekom.de/hilfe/netz-festnetz-mobilfunk/stoerung/stoerungsstatus-einsehen',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.telekom.de/hilfe/netz-festnetz-mobilfunk/stoerung/stoerungsstatus-einsehen',
      status: 'verified',
    },
  }),

  vodafone_de: buildDirectoryRecord({
    providerId: 'vodafone_de',
    providerName: 'Vodafone Germany',
    countryOrRegion: 'Germany',
    countryCode: 'DE',
    sourceUrl: 'https://www.vodafone.de',
    internationalRoamingSupport: [
      {
        number: '+49 172 12 220',
        label: 'General Roaming Hotline (From Abroad)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Outside the EU, standard roaming/international charges apply.',
        sourceUrl: 'https://www.vodafone.de',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.vodafone.de',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.vodafone.de',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'MeinVodafone (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.vodafone.de',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.vodafone.de/hilfe/stoerung.html',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.vodafone.de/hilfe/stoerung.html',
      status: 'verified',
    },
  }),

  o2_de: buildDirectoryRecord({
    providerId: 'o2_de',
    providerName: 'O2 Germany (Telefónica)',
    countryOrRegion: 'Germany',
    countryCode: 'DE',
    sourceUrl: 'https://www.o2online.de',
    verificationNote: 'Third-party directories list contract hotline +49 176 88 85 52 22 / landline +49 89 78 79 79 400; verify directly inside Mein O2 or o2online.de before calling from non-EU zones.',
    officialSupportWebsite: {
      value: 'https://www.o2online.de',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.o2online.de',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Mein O2 (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.o2online.de',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.o2online.de/netz/o2-live-check/',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.o2online.de/netz/o2-live-check/',
      status: 'verified',
    },
  }),

  // ==========================================
  // FRANCE
  // ==========================================
  orange_fr: buildDirectoryRecord({
    providerId: 'orange_fr',
    providerName: 'Orange France',
    countryOrRegion: 'France',
    countryCode: 'FR',
    sourceUrl: 'https://www.orange.fr',
    customerCarePhone: [
      {
        number: '3900',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'Within France (Mon–Sat 8 AM–8 PM — third-party directory)',
        status: 'partially_verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+33 9 69 39 39 00',
        label: 'Customer Service (From Abroad)',
        isTollFree: false,
        callingConditions: 'Charged at standard call rates to metropolitan France depending on local operator or roaming plan.',
        sourceUrl: 'https://www.orange.fr',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.orange.fr',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.orange.fr',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Orange et Moi (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.orange.fr',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://assistance.orange.fr/assistance-commerciale/decouvrir-et-gerer/conseils-pratiques/meteo-du-reseau-internet-et-fixe_278455-830230',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://assistance.orange.fr/assistance-commerciale/decouvrir-et-gerer/conseils-pratiques/meteo-du-reseau-internet-et-fixe_278455-830230',
      status: 'verified',
    },
  }),

  sfr_fr: buildDirectoryRecord({
    providerId: 'sfr_fr',
    providerName: 'SFR',
    countryOrRegion: 'France',
    countryCode: 'FR',
    sourceUrl: 'https://assistance.sfr.fr/',
    customerCarePhone: [
      {
        number: '1023',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'Within France (Third-party directory)',
        status: 'partially_verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+33 9 70 83 10 23',
        label: 'Customer Service (From Abroad)',
        isTollFree: false,
        callingConditions: 'Billed per your SFR subscription terms or local operator.',
        sourceUrl: 'https://www.sfr.fr',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://assistance.sfr.fr/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://assistance.sfr.fr/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'SFR&Moi (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://assistance.sfr.fr/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://assistance.sfr.fr/mobile/reseau/carte-incident-reseau.html',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://assistance.sfr.fr/mobile/reseau/carte-incident-reseau.html',
      status: 'verified',
    },
  }),

  bouygues_fr: buildDirectoryRecord({
    providerId: 'bouygues_fr',
    providerName: 'Bouygues Telecom',
    countryOrRegion: 'France',
    countryCode: 'FR',
    sourceUrl: 'https://www.bouyguestelecom.fr/',
    verificationNote: 'Bouygues phone numbers (1064 / +33 660 614 614) appeared in third-party French directories; check your Bouygues Espace Client app or bouyguestelecom.fr to confirm current rates.',
    officialSupportWebsite: {
      value: 'https://www.bouyguestelecom.fr/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.bouyguestelecom.fr/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Espace Client Bouygues Telecom (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.bouyguestelecom.fr/',
      status: 'verified',
    },
    networkStatusPage: {
      value: 'https://www.assistance.bouyguestelecom.fr/s/incidents-reseau',
      serviceType: 'Network Outage / Status Page',
      sourceUrl: 'https://www.assistance.bouyguestelecom.fr/s/incidents-reseau',
      status: 'verified',
    },
  }),

  free_fr: buildDirectoryRecord({
    providerId: 'free_fr',
    providerName: 'Free Mobile',
    countryOrRegion: 'France',
    countryCode: 'FR',
    sourceUrl: 'https://mobile.free.fr/',
    customerCarePhone: [
      {
        number: '3244',
        label: 'Within France',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Local call charges apply from non-Free networks.',
        sourceUrl: 'https://www.free.fr',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+33 1 78 56 95 60',
        label: 'Assistance (From Abroad)',
        isTollFree: false,
        callingConditions: 'Charged at standard call rate to a French landline or per international plan.',
        sourceUrl: 'https://www.free.fr',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://assistance.free.fr/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://assistance.free.fr/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Espace Abonné Free (Web Portal)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://mobile.free.fr/',
      status: 'verified',
    },
  }),

  // ==========================================
  // JAPAN
  // ==========================================
  docomo_jp: buildDirectoryRecord({
    providerId: 'docomo_jp',
    providerName: 'NTT DOCOMO',
    countryOrRegion: 'Japan',
    countryCode: 'JP',
    sourceUrl: 'https://www.docomo.ne.jp/english/',
    customerCarePhone: [
      {
        number: '15770',
        callingConditions: "Free/toll-free (conditional) from DOCOMO lines inside Japan.",
        label: 'English Support (From DOCOMO mobile in Japan)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.docomo.ne.jp/english/',
        status: 'verified',
      },
      {
        number: '0120-005-250',
        callingConditions: "Japan 0120 free/toll-free (conditional) line.",
        label: 'English / General Inquiries (From Japanese phones)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.docomo.ne.jp/english/',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+81-3-6832-6600',
        label: 'International Support (From Overseas)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Calling from non-DOCOMO lines incurs international call charges.',
        sourceUrl: 'https://www.docomo.ne.jp/english/',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.docomo.ne.jp/english/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.docomo.ne.jp/english/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My docomo',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.docomo.ne.jp/english/',
      status: 'verified',
    },
  }),

  au_jp: buildDirectoryRecord({
    providerId: 'au_jp',
    providerName: 'au (KDDI)',
    countryOrRegion: 'Japan',
    countryCode: 'JP',
    sourceUrl: 'https://www.au.com/english/',
    verificationNote: 'Direct phone numbers vary by contract vs visitor/povo service and were not verified via search snippets; check au.com/english/ directly.',
    officialSupportWebsite: {
      value: 'https://www.au.com/english/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.au.com/english/',
      status: 'verified',
    },
  }),

  softbank_jp: buildDirectoryRecord({
    providerId: 'softbank_jp',
    providerName: 'SoftBank',
    countryOrRegion: 'Japan',
    countryCode: 'JP',
    sourceUrl: 'https://www.softbank.jp/en/mobile/',
    verificationNote: 'Direct support numbers require signing in or viewing department tables on softbank.jp/en/mobile/.',
    officialSupportWebsite: {
      value: 'https://www.softbank.jp/en/mobile/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.softbank.jp/en/mobile/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'My SoftBank (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.softbank.jp/en/mobile/',
      status: 'verified',
    },
  }),

  rakuten_jp: buildDirectoryRecord({
    providerId: 'rakuten_jp',
    providerName: 'Rakuten Mobile',
    countryOrRegion: 'Japan',
    countryCode: 'JP',
    sourceUrl: 'https://network.mobile.rakuten.co.jp/assets/en/',
    verificationNote: 'Rakuten Mobile handles most support digitally through my Rakuten Mobile app chat.',
    officialSupportWebsite: {
      value: 'https://network.mobile.rakuten.co.jp/assets/en/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://network.mobile.rakuten.co.jp/assets/en/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'my Rakuten Mobile (In-app chat support)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://network.mobile.rakuten.co.jp/assets/en/',
      status: 'verified',
    },
  }),

  // ==========================================
  // SOUTH KOREA
  // ==========================================
  skt_kr: buildDirectoryRecord({
    providerId: 'skt_kr',
    providerName: 'SK Telecom',
    countryOrRegion: 'South Korea',
    countryCode: 'KR',
    sourceUrl: 'https://www.tworld.co.kr',
    customerCarePhone: [
      {
        number: '080-252-5011',
        callingConditions: "Korea 080 free/toll-free (conditional) line on tworld.co.kr.",
        label: 'English / Foreign Customer Support (Within Korea)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.tworld.co.kr',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+82-2-6343-9000',
        label: '24/7 Roaming Center (Press 5 for English/Chinese/Japanese)',
        callingConditions: 'Available 24/7; call charges depend on originating SIM/plan.',
        sourceUrl: 'https://www.tworld.co.kr',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.skroaming.com',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.skroaming.com',
      status: 'verified',
    },
  }),

  kt_kr: buildDirectoryRecord({
    providerId: 'kt_kr',
    providerName: 'KT (Korea Telecom)',
    countryOrRegion: 'South Korea',
    countryCode: 'KR',
    sourceUrl: 'https://www.kt.com',
    customerCarePhone: [
      {
        number: '080-448-0100',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'From a KT mobile phone (Third-party foreign guide)',
        isTollFree: false,
        status: 'partially_verified',
      },
      {
        number: '1588-3440',
        callingConditions: "Verify exact calling hours and call charges on the official provider support page.",
        label: 'Foreigner Dedicated Line (Third-party foreign guide)',
        status: 'partially_verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+82-2-2190-0901',
        label: 'International Roaming Support (Select Option 6 for foreign customers)',
        callingConditions: 'Foreigner desk typically Mon–Fri 09:00–18:00 KST; standard rates apply.',
        sourceUrl: 'https://www.kt.com',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://m.roaming.kt.com',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.kt.com',
      status: 'verified',
    },
  }),

  lguplus_kr: buildDirectoryRecord({
    providerId: 'lguplus_kr',
    providerName: 'LG U+ (LG Uplus)',
    countryOrRegion: 'South Korea',
    countryCode: 'KR',
    sourceUrl: 'https://www.lguplus.com',
    customerCarePhone: [
      {
        number: '114',
        callingConditions: "Free/toll-free (conditional) from LG U+ mobile on lguplus.com.",
        label: 'From an LG U+ mobile (Within Korea)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.lguplus.com',
        status: 'verified',
      },
      {
        number: '080-851-1004',
        callingConditions: "Korea 080 free/toll-free (conditional) line on lguplus.com.",
        label: 'From non-U+ phones (Within Korea)',
        isTollFree: false,

        tollFreeScope: 'conditional',
        sourceUrl: 'https://www.lguplus.com',
        status: 'verified',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+82-10-3998-1004',
        label: 'Traveler / eSIM Support Line',
        isTollFree: false,

        tollFreeScope: 'conditional',
        callingConditions: 'Standard rates may apply from non-U+ lines.',
        sourceUrl: 'https://www.lguplus.com',
        status: 'verified',
      },
    ],
    officialSupportWebsite: {
      value: 'https://www.lguplus.com',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.lguplus.com',
      status: 'verified',
    },
  }),

  // ==========================================
  // INTERNATIONAL TRAVEL eSIM PROVIDERS
  // ==========================================
  airalo: buildDirectoryRecord({
    providerId: 'airalo',
    providerName: 'Airalo',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    sourceUrl: 'https://www.airalo.com/help',
    verificationNote: 'Digital-first travel eSIM provider; no public inbound voice phone support.',
    officialSupportWebsite: {
      value: 'https://www.airalo.com/help',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://www.airalo.com/help',
      status: 'verified',
    },
    officialSupportEmail: {
      value: 'support@airalo.com',
      serviceType: 'Official Support Email',
      sourceUrl: 'https://www.airalo.com/',
      status: 'verified',
    },
    officialWhatsApp: {
      value: '24/7 WhatsApp & Live Chat accessible inside the Airalo app (tap the orange chat icon)',
      serviceType: 'Official WhatsApp Support',
      sourceUrl: 'https://www.airalo.com/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Airalo (iOS & Android)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://www.airalo.com/',
      status: 'verified',
    },
  }),

  holafly: buildDirectoryRecord({
    providerId: 'holafly',
    providerName: 'Holafly',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    sourceUrl: 'https://esim.holafly.com/help-center/',
    verificationNote: 'Digital-first travel eSIM provider; 24/7 support via WhatsApp, web chat, and email.',
    officialSupportWebsite: {
      value: 'https://esim.holafly.com/help-center/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://esim.holafly.com/help-center/',
      status: 'verified',
    },
    officialSupportEmail: {
      value: 'help@holafly.com',
      serviceType: 'Official Support Email',
      sourceUrl: 'https://holafly.com',
      status: 'verified',
    },
    officialWhatsApp: {
      value: '+1 661 384 8482 (Official 24/7 WhatsApp Support)',
      serviceType: 'Official WhatsApp Support',
      sourceUrl: 'https://holafly.com',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Holafly (iOS & Android — 24/7 Live Chat)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://holafly.com',
      status: 'verified',
    },
  }),

  saily: buildDirectoryRecord({
    providerId: 'saily',
    providerName: 'Saily',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    sourceUrl: 'https://support.saily.com',
    verificationNote: 'Confirmed on saily.com: Saily does not offer phone or WhatsApp support; all help is via 24/7 in-app live chat and Help Center tickets.',
    officialSupportWebsite: {
      value: 'https://support.saily.com',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://support.saily.com',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Saily (iOS & Android — 24/7 Live Chat under Help tab)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://saily.com',
      status: 'verified',
    },
  }),

  nomad: buildDirectoryRecord({
    providerId: 'nomad',
    providerName: 'Nomad eSIM',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    sourceUrl: 'https://help.getnomad.app/',
    verificationNote: 'Support is handled via 24/7 Live Chat in the Nomad app/website and Help Center web tickets (no public phone or WhatsApp helpline verified).',
    officialSupportWebsite: {
      value: 'https://help.getnomad.app/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://help.getnomad.app/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Nomad (iOS & Android — 24/7 In-app Live Chat)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://getnomad.app',
      status: 'verified',
    },
  }),

  ubigi: buildDirectoryRecord({
    providerId: 'ubigi',
    providerName: 'Ubigi',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    sourceUrl: 'https://ubigi.com/help/',
    verificationNote: 'Support handled via Ubigi Help Center contact forms and Ubi WhatsApp virtual assistant.',
    officialSupportWebsite: {
      value: 'https://ubigi.com/help/',
      serviceType: 'Official Support Website',
      sourceUrl: 'https://ubigi.com/help/',
      status: 'verified',
    },
    officialWhatsApp: {
      value: 'Integrated WhatsApp virtual assistant (Ubi) via Ubigi Help Center',
      serviceType: 'Official WhatsApp Support',
      sourceUrl: 'https://ubigi.com/help/',
      status: 'verified',
    },
    officialMobileApp: {
      value: 'Ubigi (iOS & Android — plus free self-care access at ubigi.me without data balance)',
      serviceType: 'Official Mobile App',
      sourceUrl: 'https://ubigi.com/help/',
      status: 'verified',
    },
  }),
};

export function getProviderSupportRecord(
  providerId?: string | null
): ProviderSupportDirectoryRecord | null {
  if (!providerId) return null;
  const key = providerId.toLowerCase();
  return PROVIDER_SUPPORT_DIRECTORY[key] || null;
}

export function buildManualSupportSearchUrl(
  providerName?: string,
  countryName?: string
): string {
  const parts = [
    (providerName || '').trim(),
    (countryName || '').trim(),
    'official eSIM customer support contact',
  ].filter(Boolean);
  return `https://www.google.com/search?q=${encodeURIComponent(parts.join(' '))}`;
}
