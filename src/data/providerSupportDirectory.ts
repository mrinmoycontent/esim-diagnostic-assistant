import { ProviderSupportDirectoryRecord } from '../types';

export const DIRECTORY_LAST_VERIFIED = '2026-12-02';

export const PROVIDER_SUPPORT_DIRECTORY: Record<string, ProviderSupportDirectoryRecord> = {
  // ==========================================
  // AUSTRALIA
  // ==========================================
  telstra: {
    providerId: 'telstra',
    providerName: 'Telstra',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      { number: '13 22 00', label: 'General & Outage Support (Within Australia)' },
      { number: '13 2000', label: 'Business Customers (Within Australia)' },
    ],
    internationalRoamingSupport: [
      {
        number: '+61 439 125 109',
        label: 'International Roaming Support (From Overseas)',
        isTollFree: true,
        tollFreeNote: 'Free when called from a Telstra mobile service while roaming',
      },
    ],
    complaintsEscalation: 'Call 13 22 00 (say "complaint") or submit via the Telstra Make a Complaint online process.',
    officialSupportWebsite: 'https://www.telstra.com.au/support',
    officialMobileApp: 'My Telstra (iOS & Android)',
    networkStatusPage: 'https://www.telstra.com.au/support/outages',
    sourceUrl: 'https://www.telstra.com.au/support',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  optus: {
    providerId: 'optus',
    providerName: 'Optus',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      { number: '133 937', label: 'Customer Support (24/7 Within Australia)' },
    ],
    internationalRoamingSupport: [
      {
        number: '+61 2 8082 5678',
        label: 'International / Roaming Support (Outside Australia)',
        isTollFree: true,
        tollFreeNote: 'Free when called from an active roaming Optus mobile phone',
      },
    ],
    complaintsEscalation:
      'Email complaints@optus.com.au, submit via https://www.optus.com.au/support/feedback-complaints, or message 24/7 in My Optus App.',
    officialSupportWebsite: 'https://www.optus.com.au/support',
    officialMobileApp: 'My Optus (iOS & Android)',
    networkStatusPage: 'https://www.optus.com.au/about/network/status',
    sourceUrl: 'https://www.optus.com.au/support/feedback-complaints',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  vodafone_au: {
    providerId: 'vodafone_au',
    providerName: 'Vodafone Australia',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      { number: '1555', label: 'From a Vodafone mobile (Within Australia)' },
      { number: '1300 650 410', label: 'From any phone (Within Australia)' },
    ],
    internationalRoamingSupport: [
      {
        number: '+61 426 320 000',
        label: 'International Roaming Support (From Overseas)',
      },
    ],
    complaintsEscalation: 'https://www.vodafone.com.au/support/contact/feedback-and-complaints',
    officialSupportWebsite: 'https://www.vodafone.com.au/support',
    officialMobileApp: 'My Vodafone (iOS & Android)',
    networkStatusPage: 'https://www.vodafone.com.au/support/network/status-checker',
    sourceUrl: 'https://www.vodafone.com.au/support',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  boost_mobile: {
    providerId: 'boost_mobile',
    providerName: 'Boost Mobile',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      { number: '125 8881', label: 'From a Boost / Telstra service (7 days, 8 AM–8 PM AEST)' },
      {
        number: '1800 100 933',
        label: 'From other networks',
      },
    ],
    officialSupportWebsite: 'https://boost.com.au/pages/help',
    officialMobileApp: 'My Boost Mobile (iOS & Android)',
    sourceUrl: 'https://www.boost.com.au/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  aldi_mobile: {
    providerId: 'aldi_mobile',
    providerName: 'ALDI Mobile',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      {
        number: '2534',
        label: 'From an ALDI Mobile service (Daily 8 AM–9 PM AET)',
        isTollFree: true,
        tollFreeNote: 'Free from an ALDI Mobile service',
      },
      { number: '1300 989 000', label: 'From other phones / landlines' },
    ],
    officialSupportWebsite: 'https://www.aldimobile.com.au/pages/help',
    officialMobileApp: 'ALDI Mobile App (iOS & Android)',
    sourceUrl: 'https://www.aldimobile.com.au/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  belong: {
    providerId: 'belong',
    providerName: 'Belong',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      { number: '1300 235 664', label: 'General Support (7 days, 8 AM–8 PM AEST/AEDT)' },
    ],
    officialSupportWebsite: 'https://www.belong.com.au/help',
    officialMobileApp: 'Belong App (iOS & Android)',
    sourceUrl: 'https://www.belong.com.au/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  amaysim: {
    providerId: 'amaysim',
    providerName: 'amaysim',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      { number: '567', label: 'From an amaysim mobile' },
      { number: '1300 808 300', label: 'From other phones / landlines' },
    ],
    officialSupportWebsite: 'https://www.amaysim.com.au/help',
    officialMobileApp: 'amaysim App (iOS & Android)',
    sourceUrl: 'https://www.amaysim.com.au/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  felix: {
    providerId: 'felix',
    providerName: 'felix',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      {
        number: '1300 801 956',
        label: 'Automated voicemail / complaints line (Digital live chat is primary channel)',
      },
    ],
    complaintsEscalation:
      'Use live chat in the felix mobile app or call 1300 801 956 for complaints voicemail.',
    officialSupportWebsite: 'https://felixmobile.com.au/help/',
    officialMobileApp: 'felix mobile (iOS & Android — primary live chat support)',
    sourceUrl: 'https://felixmobile.com.au/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  tpg: {
    providerId: 'tpg',
    providerName: 'TPG',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      { number: '1300 365 313', label: 'Mobile / Customer Support' },
      { number: '13 14 23', label: 'General Customer Service' },
    ],
    officialSupportWebsite: 'https://www.tpg.com.au/support',
    sourceUrl: 'https://www.tpg.com.au/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  iinet: {
    providerId: 'iinet',
    providerName: 'iiNet',
    countryOrRegion: 'Australia',
    countryCode: 'AU',
    customerCarePhone: [
      { number: '13 22 58', label: 'Technical & Billing Support' },
    ],
    officialSupportWebsite: 'https://help.iinet.net.au/',
    sourceUrl: 'https://www.iinet.net.au/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // INDIA
  // ==========================================
  jio_in: {
    providerId: 'jio_in',
    providerName: 'Jio (Reliance Jio)',
    countryOrRegion: 'India',
    countryCode: 'IN',
    customerCarePhone: [
      { number: '199', label: 'From a Jio number (24/7)' },
      {
        number: '1800-889-9999',
        label: 'From non-Jio / other operators (Within India)',
        isTollFree: true,
        tollFreeNote: 'Confirmed toll-free within India',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+91 70188 99999',
        label: 'Dedicated International Roaming Helpline (Call / WhatsApp)',
        isTollFree: true,
        tollFreeNote: 'Toll-free when called from an active Jio International Roaming SIM',
      },
    ],
    complaintsEscalation:
      'Log a complaint via MyJio App or 199 for a docket number; escalate to your circle Jio Appellate Authority if unresolved. Grievance officer privacy contact: grievance.officer@jio.com.',
    officialSupportWebsite: 'https://www.jio.com/',
    officialWhatsApp: '+91 70007 70007 (Domestic India) / +91 70188 99999 (International Roaming — send "Hi")',
    officialMobileApp: 'MyJio (iOS & Android)',
    sourceUrl: 'https://www.jio.com/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  airtel_in: {
    providerId: 'airtel_in',
    providerName: 'Airtel India',
    countryOrRegion: 'India',
    countryCode: 'IN',
    customerCarePhone: [
      {
        number: '198',
        label: 'Complaints Helpline (From Airtel mobile)',
        isTollFree: true,
        tollFreeNote: 'Confirmed toll-free for complaints',
      },
      { number: '121', label: 'General Enquiries (From Airtel mobile; advisor access may carry standard fee)' },
      { number: '9810012345', label: 'From non-Airtel / alternate lines' },
    ],
    internationalRoamingSupport: [
      {
        number: '+91-9910099100',
        label: '24x7 International Roaming Helpline (Call & WhatsApp)',
        isTollFree: true,
        tollFreeNote: 'Toll-free when accessed from an Airtel roaming connection abroad',
      },
    ],
    complaintsEscalation:
      'Email 121@airtel.com or escalate with your complaint ticket to the circle Appellate Authority via https://www.airtel.in/ (Mon–Fri, 9:30 AM–6:30 PM).',
    officialSupportWebsite: 'https://www.airtel.in/',
    officialSupportEmail: '121@airtel.com',
    officialWhatsApp: '+91-9910099100 (International Roaming Support)',
    officialMobileApp: 'Airtel Thanks (iOS & Android)',
    sourceUrl: 'https://www.airtel.in/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  vi_in: {
    providerId: 'vi_in',
    providerName: 'Vi (Vodafone Idea)',
    countryOrRegion: 'India',
    countryCode: 'IN',
    customerCarePhone: [
      {
        number: '199',
        label: 'General Helpline & Requests (From Vi mobile)',
        isTollFree: true,
        tollFreeNote: 'Toll-free for complaints/requests',
      },
      { number: '198', label: 'Complaints Helpline (Within India)' },
    ],
    internationalRoamingSupport: [
      {
        number: '+91 9885098850',
        label: 'International Roaming Helpline (From Abroad)',
        isTollFree: true,
        tollFreeNote: 'Toll-free when called from a Vi mobile on active international roaming',
      },
    ],
    complaintsEscalation:
      'Dial 198 / 199 or email customercare@vodafoneidea.com with your registered Vi number.',
    officialSupportWebsite: 'https://www.myvi.in/',
    officialSupportEmail: 'customercare@vodafoneidea.com',
    officialWhatsApp: '+91 9654297000',
    officialMobileApp: 'Vi App (iOS & Android)',
    sourceUrl: 'https://www.myvi.in/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // UNITED STATES
  // ==========================================
  att_us: {
    providerId: 'att_us',
    providerName: 'AT&T',
    countryOrRegion: 'United States',
    countryCode: 'US',
    customerCarePhone: [
      { number: '611', label: 'From an AT&T mobile phone' },
      {
        number: '1-800-331-0500',
        label: 'Domestic Wireless Support (Within the US)',
        isTollFree: true,
        tollFreeNote: 'US 800 toll-free wireless support line',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-314-925-6925',
        label: 'AT&T International Roaming Support (5 AM–1 AM CT)',
        isTollFree: true,
        tollFreeNote: 'Free from an AT&T cell phone while roaming abroad',
      },
    ],
    officialSupportWebsite: 'https://www.att.com/support/wireless/',
    officialMobileApp: 'myAT&T (iOS & Android)',
    networkStatusPage: 'https://www.att.com/outages/',
    sourceUrl: 'https://www.att.com/support/wireless/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  tmobile_us: {
    providerId: 'tmobile_us',
    providerName: 'T-Mobile US',
    countryOrRegion: 'United States',
    countryCode: 'US',
    customerCarePhone: [
      { number: '611', label: 'From a T-Mobile device (Within the US)' },
      {
        number: '1-800-937-8997',
        label: 'Standard US Customer Service',
        isTollFree: true,
        tollFreeNote: 'US 800 toll-free support line',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-505-998-3793',
        label: 'International Roaming Support (From Abroad)',
        isTollFree: true,
        tollFreeNote: 'Free of roaming, airtime, or long-distance charges from a T-Mobile handset abroad',
      },
    ],
    officialSupportWebsite: 'https://www.t-mobile.com/support',
    officialMobileApp: 'T-Life (iOS & Android)',
    networkStatusPage: 'https://www.t-mobile.com/support',
    sourceUrl: 'https://www.t-mobile.com/support',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  verizon_us: {
    providerId: 'verizon_us',
    providerName: 'Verizon',
    countryOrRegion: 'United States',
    countryCode: 'US',
    customerCarePhone: [
      { number: '*611', label: 'From a Verizon mobile device' },
      {
        number: '1-800-922-0204',
        label: 'Standard US Customer Service',
        isTollFree: true,
        tollFreeNote: 'US 800 toll-free wireless support line',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-908-559-4899',
        label: 'Verizon International Support Team (Outside US)',
      },
    ],
    officialSupportWebsite: 'https://www.verizon.com/support/international-travel-faqs/',
    officialMobileApp: 'My Verizon (iOS & Android)',
    networkStatusPage: 'https://www.verizon.com/support/check-network-status/',
    sourceUrl: 'https://www.verizon.com/support/check-network-status/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // UNITED KINGDOM
  // ==========================================
  ee_uk: {
    providerId: 'ee_uk',
    providerName: 'EE',
    countryOrRegion: 'United Kingdom',
    countryCode: 'GB',
    customerCarePhone: [
      { number: '150', label: 'From an EE phone (Within UK)' },
      {
        number: '0800 956 6000',
        label: 'From any other UK phone',
        isTollFree: true,
        tollFreeNote: 'UK 0800 freephone number',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+44 7953 966 250',
        label: 'From abroad (EE mobile)',
        tollFreeNote: 'Free to call from an EE mobile while in the EU',
      },
    ],
    complaintsEscalation: 'Raise a complaint via the My EE app digital assistant or EE Complaints Code of Practice (https://ee.co.uk).',
    officialSupportWebsite: 'https://ee.co.uk/',
    officialMobileApp: 'My EE (iOS & Android)',
    networkStatusPage: 'https://ee.co.uk/help/ee-signal-checker',
    sourceUrl: 'https://ee.co.uk/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  o2_uk: {
    providerId: 'o2_uk',
    providerName: 'O2 UK',
    countryOrRegion: 'United Kingdom',
    countryCode: 'GB',
    customerCarePhone: [
      {
        number: '202',
        label: 'Pay Monthly (From an O2 phone)',
        isTollFree: true,
        tollFreeNote: 'Free from an O2 mobile',
      },
      {
        number: '4445',
        label: 'Pay As You Go (From an O2 phone)',
        isTollFree: true,
        tollFreeNote: 'Free from an O2 mobile',
      },
      { number: '0344 809 0202', label: 'Pay Monthly (Non-O2 / landline)' },
      { number: '0344 809 0222', label: 'Pay As You Go (Non-O2 / landline)' },
    ],
    complaintsEscalation: 'https://www.o2.co.uk/help/how-to-complain',
    officialSupportWebsite: 'https://www.o2.co.uk/help/phones-and-devices/esim',
    officialMobileApp: 'My O2 (iOS & Android)',
    networkStatusPage: 'https://status.o2.co.uk/',
    sourceUrl: 'https://www.o2.co.uk/help/phones-and-devices/esim',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  vodafone_uk: {
    providerId: 'vodafone_uk',
    providerName: 'Vodafone UK',
    countryOrRegion: 'United Kingdom',
    countryCode: 'GB',
    customerCarePhone: [
      {
        number: '191',
        label: 'From a Vodafone UK mobile',
        isTollFree: true,
        tollFreeNote: 'Free from a Vodafone UK mobile',
      },
      { number: '0333 304 0191', label: 'From any other UK phone' },
    ],
    complaintsEscalation: 'https://www.vodafone.co.uk/help-and-information/complaints/code-of-practice',
    officialSupportWebsite: 'https://www.vodafone.co.uk/help/sim/esim',
    officialMobileApp: 'My Vodafone (iOS & Android)',
    networkStatusPage: 'https://www.vodafone.co.uk/network/status-checker',
    sourceUrl: 'https://www.vodafone.co.uk/help/sim/esim',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  three_uk: {
    providerId: 'three_uk',
    providerName: 'Three UK',
    countryOrRegion: 'United Kingdom',
    countryCode: 'GB',
    customerCarePhone: [
      {
        number: '333',
        label: 'From a Three phone',
        isTollFree: true,
        tollFreeNote: 'Free from a Three phone',
      },
      { number: '0333 338 1001', label: 'From any other UK phone' },
    ],
    internationalRoamingSupport: [
      {
        number: '+44 7782 333 333',
        label: 'International Roaming Support (Standard roaming rates apply)',
      },
    ],
    complaintsEscalation: 'https://www.three.co.uk/support/how-to-complain',
    officialSupportWebsite: 'https://www.three.co.uk/support/device-support/esim',
    officialMobileApp: 'Three App (iOS & Android)',
    networkStatusPage: 'https://www.three.co.uk/discover/network/coverage',
    sourceUrl: 'https://www.three.co.uk/support/device-support/esim',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // CANADA
  // ==========================================
  rogers_ca: {
    providerId: 'rogers_ca',
    providerName: 'Rogers',
    countryOrRegion: 'Canada',
    countryCode: 'CA',
    customerCarePhone: [
      {
        number: '611',
        label: 'From a Rogers mobile device',
        isTollFree: true,
        tollFreeNote: 'Toll-free within Canada',
      },
      {
        number: '1-888-764-3771',
        label: 'General Support (Within Canada)',
        isTollFree: true,
        tollFreeNote: 'Toll-free within Canada',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-514-734-7699',
        label: 'International Roaming Support (From Abroad)',
        isTollFree: true,
        tollFreeNote: 'Free when called from your Rogers mobile phone',
      },
    ],
    officialSupportWebsite: 'https://www.rogers.com/support',
    officialMobileApp: 'MyRogers (iOS & Android)',
    sourceUrl: 'https://www.rogers.com/support',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  bell_ca: {
    providerId: 'bell_ca',
    providerName: 'Bell',
    countryOrRegion: 'Canada',
    countryCode: 'CA',
    customerCarePhone: [
      { number: '611', label: 'From a Bell mobile device (Within Canada)' },
      {
        number: '1-800-667-0123',
        label: 'General Support (Within Canada)',
        isTollFree: true,
        tollFreeNote: 'Toll-free within Canada',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-514-420-7748',
        label: 'International Roaming Support (From Abroad)',
        isTollFree: true,
        tollFreeNote: 'Toll-free from your Bell mobile phone',
      },
    ],
    officialSupportWebsite: 'https://support.bell.ca',
    officialMobileApp: 'MyBell (iOS & Android)',
    sourceUrl: 'https://support.bell.ca',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  telus_ca: {
    providerId: 'telus_ca',
    providerName: 'TELUS',
    countryOrRegion: 'Canada',
    countryCode: 'CA',
    customerCarePhone: [
      { number: '611', label: 'From a TELUS mobile device (Within Canada)' },
      {
        number: '1-866-558-2273',
        label: 'General Mobility Support (Within Canada)',
        isTollFree: true,
        tollFreeNote: 'Toll-free within Canada',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+1-416-940-5900',
        label: 'International Roaming Support (From Abroad)',
        isTollFree: true,
        tollFreeNote: 'Free from your TELUS mobile phone',
      },
      { number: '1-877-279-3100', label: 'Alternate Support' },
    ],
    officialSupportWebsite: 'https://www.telus.com/en/support',
    officialMobileApp: 'My TELUS (iOS & Android)',
    sourceUrl: 'https://www.telus.com/en/support',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // SINGAPORE
  // ==========================================
  singtel_sg: {
    providerId: 'singtel_sg',
    providerName: 'Singtel',
    countryOrRegion: 'Singapore',
    countryCode: 'SG',
    customerCarePhone: [
      { number: '1688', label: 'Postpaid / General (Within Singapore)' },
      {
        number: '1800 482 2800',
        label: 'hi! Prepaid Support (Within Singapore)',
        isTollFree: true,
        tollFreeNote: 'Singapore 1800 toll-free line',
      },
    ],
    internationalRoamingSupport: [
      { number: '+65 6235 1688', label: 'Postpaid Overseas Support' },
      { number: '+65 6482 2800', label: 'Prepaid Overseas Support' },
    ],
    officialSupportWebsite: 'https://www.singtel.com/',
    officialMobileApp: 'My Singtel (iOS & Android)',
    sourceUrl: 'https://www.singtel.com/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  starhub_sg: {
    providerId: 'starhub_sg',
    providerName: 'StarHub',
    countryOrRegion: 'Singapore',
    countryCode: 'SG',
    customerCarePhone: [
      { number: '1633', label: 'General / HubCare (Within Singapore)' },
      {
        number: '9850 0000',
        label: 'Prepaid Enquiries (Within Singapore)',
        isTollFree: true,
        tollFreeNote: 'Toll-free in Singapore',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+65 6820 1633',
        label: 'Overseas Roaming Hotline (Capped at S$2/call from StarHub postpaid roaming)',
      },
      { number: '+65 9850 0000', label: 'Prepaid Overseas Support' },
    ],
    officialSupportWebsite: 'https://www.starhub.com/',
    officialMobileApp: 'StarHub App (iOS & Android)',
    sourceUrl: 'https://www.starhub.com/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  m1_sg: {
    providerId: 'm1_sg',
    providerName: 'M1',
    countryOrRegion: 'Singapore',
    countryCode: 'SG',
    customerCarePhone: [
      { number: '1627', label: 'Postpaid Support (Within Singapore)' },
      {
        number: '1693',
        label: 'Prepaid Support (Within Singapore)',
        isTollFree: true,
        tollFreeNote: 'Prepaid toll-free hotline in Singapore',
      },
    ],
    internationalRoamingSupport: [
      { number: '+65 9365 1693', label: 'Prepaid Overseas Support (Postpaid assistance available via chat)' },
    ],
    officialSupportWebsite: 'https://www.m1.com.sg/',
    officialMobileApp: 'My M1+ / Maxx (iOS & Android)',
    sourceUrl: 'https://www.m1.com.sg/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // NEW ZEALAND
  // ==========================================
  spark_nz: {
    providerId: 'spark_nz',
    providerName: 'Spark New Zealand',
    countryOrRegion: 'New Zealand',
    countryCode: 'NZ',
    customerCarePhone: [
      { number: '*123', label: 'From a Spark mobile (Within NZ)' },
      {
        number: '0800 800 123',
        label: 'General Support (Within NZ)',
        isTollFree: true,
        tollFreeNote: 'NZ 0800 freephone number',
      },
      {
        number: '0800 22 55 98',
        label: 'Faults / Lost or Stolen (24/7)',
        isTollFree: true,
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+64 3 371 0866',
        label: 'International Roaming Helpdesk',
        isTollFree: true,
        tollFreeNote: 'Free if called from a Spark mobile while overseas',
      },
    ],
    officialSupportWebsite: 'https://www.spark.co.nz',
    officialMobileApp: 'Spark NZ App (iOS & Android)',
    sourceUrl: 'https://www.spark.co.nz',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  one_nz: {
    providerId: 'one_nz',
    providerName: 'One NZ',
    countryOrRegion: 'New Zealand',
    countryCode: 'NZ',
    customerCarePhone: [
      {
        number: '0800 800 021',
        label: 'Within New Zealand',
        isTollFree: true,
        tollFreeNote: 'NZ 0800 freephone number',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '777',
        label: 'Residential Customer Care while roaming on supported networks',
        isTollFree: true,
        tollFreeNote: 'Free from a One NZ mobile on supported partner networks',
      },
      { number: '+64 9 355 2007', label: 'Residential Overseas Direct Number' },
      { number: '+64 9 962 9888', label: 'Business Overseas Direct Number' },
    ],
    officialSupportWebsite: 'https://one.nz',
    officialMobileApp: 'My One NZ (iOS & Android)',
    sourceUrl: 'https://one.nz',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  twodegrees_nz: {
    providerId: 'twodegrees_nz',
    providerName: '2degrees',
    countryOrRegion: 'New Zealand',
    countryCode: 'NZ',
    customerCarePhone: [
      { number: '200', label: 'From your 2degrees mobile' },
      {
        number: '0800 022 022',
        label: 'Within NZ (Landline / other phones)',
        isTollFree: true,
        tollFreeNote: 'NZ 0800 freephone number',
      },
    ],
    internationalRoamingSupport: [
      { number: '+64 22 200 2000', label: 'International Support (From Overseas)' },
    ],
    officialSupportWebsite: 'https://www.2degrees.nz',
    officialMobileApp: '2degrees App (iOS & Android)',
    sourceUrl: 'https://www.2degrees.nz',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // UNITED ARAB EMIRATES (UAE)
  // ==========================================
  eand_ae: {
    providerId: 'eand_ae',
    providerName: 'e& UAE (Etisalat)',
    countryOrRegion: 'United Arab Emirates',
    countryCode: 'AE',
    customerCarePhone: [
      { number: '101', label: 'Customer Care (Within UAE)' },
    ],
    internationalRoamingSupport: [
      { number: '+971 800 2300', label: 'International / Roaming Support' },
      { number: '+971 4 607 0111', label: 'International Direct Support' },
    ],
    officialSupportWebsite: 'https://www.eand.ae',
    officialMobileApp: 'etisalat UAE App (iOS & Android)',
    sourceUrl: 'https://www.eand.ae',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  du_ae: {
    providerId: 'du_ae',
    providerName: 'du UAE',
    countryOrRegion: 'United Arab Emirates',
    countryCode: 'AE',
    customerCarePhone: [
      { number: '155', label: 'From a du mobile (Within UAE)' },
      { number: '800 155', label: 'From any UAE landline' },
    ],
    internationalRoamingSupport: [
      { number: '+971 4 390 5555', label: 'International / Roaming Support (Outside UAE)' },
    ],
    officialSupportWebsite: 'https://www.du.ae',
    officialMobileApp: 'du App (iOS & Android)',
    sourceUrl: 'https://www.du.ae',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // GERMANY
  // ==========================================
  telekom_de: {
    providerId: 'telekom_de',
    providerName: 'Telekom Deutschland',
    countryOrRegion: 'Germany',
    countryCode: 'DE',
    customerCarePhone: [
      {
        number: '0800 330 1000',
        label: 'From within Germany (0800 does not work from abroad)',
        isTollFree: true,
        tollFreeNote: 'Toll-free within Germany',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+49 228 181-0',
        label: 'Corporate switchboard from abroad (ask for customer service) or use MeinMagenta callback service',
      },
    ],
    officialSupportWebsite: 'https://www.telekom.de',
    officialMobileApp: 'MeinMagenta (iOS & Android)',
    sourceUrl: 'https://www.telekom.de',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  vodafone_de: {
    providerId: 'vodafone_de',
    providerName: 'Vodafone Germany',
    countryOrRegion: 'Germany',
    countryCode: 'DE',
    customerCarePhone: [
      {
        number: '0800 172 1212',
        label: 'From within Germany',
        isTollFree: true,
        tollFreeNote: 'Toll-free within Germany',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+49 172 12220',
        label: 'International Roaming Hotline (7:30 AM–10 PM CET)',
        tollFreeNote: 'Free from a Vodafone EU roaming connection; otherwise standard rates apply',
      },
    ],
    officialSupportWebsite: 'https://www.vodafone.de',
    officialMobileApp: 'MeinVodafone (iOS & Android)',
    sourceUrl: 'https://www.vodafone.de',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  o2_de: {
    providerId: 'o2_de',
    providerName: 'O2 Germany (Telefónica)',
    countryOrRegion: 'Germany',
    countryCode: 'DE',
    customerCarePhone: [
      { number: '+49 89 78 79 79 40 0', label: 'General Service Hotline (Standard landline rates)' },
      { number: '+49 89 66 66 30 08 1', label: 'English Support (Mon–Fri 8 AM–8 PM, Sat 10 AM–6 PM CET)' },
    ],
    internationalRoamingSupport: [
      { number: '+49 89 78 79 79 40 0', label: 'Accessible from abroad at standard international landline rates' },
    ],
    officialSupportWebsite: 'https://www.o2online.de',
    officialMobileApp: 'Mein O2 (iOS & Android)',
    sourceUrl: 'https://www.o2online.de',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // FRANCE
  // ==========================================
  orange_fr: {
    providerId: 'orange_fr',
    providerName: 'Orange France',
    countryOrRegion: 'France',
    countryCode: 'FR',
    customerCarePhone: [
      { number: '3900', label: 'Customer Service (Within France, Mon–Sat 8 AM–8 PM)' },
    ],
    internationalRoamingSupport: [
      { number: '+33 9 69 39 39 00', label: 'Customer Service (From Abroad)' },
    ],
    officialSupportWebsite: 'https://www.orange.fr',
    officialMobileApp: 'Orange et Moi (iOS & Android)',
    networkStatusPage: 'https://reseau.orange.fr/',
    sourceUrl: 'https://reseau.orange.fr/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  sfr_fr: {
    providerId: 'sfr_fr',
    providerName: 'SFR',
    countryOrRegion: 'France',
    countryCode: 'FR',
    customerCarePhone: [
      { number: '1023', label: 'Customer Service (Within France)' },
    ],
    internationalRoamingSupport: [
      { number: '+33 9 70 83 1023', label: 'Customer Service (From Abroad)' },
    ],
    officialSupportWebsite: 'https://assistance.sfr.fr/',
    officialMobileApp: 'SFR&Moi (iOS & Android)',
    networkStatusPage: 'https://assistance.sfr.fr/panne-reseau.html',
    sourceUrl: 'https://assistance.sfr.fr/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  bouygues_fr: {
    providerId: 'bouygues_fr',
    providerName: 'Bouygues Telecom',
    countryOrRegion: 'France',
    countryCode: 'FR',
    customerCarePhone: [
      {
        number: '1064',
        label: 'Within France (Mon–Sat 8 AM–8 PM)',
        isTollFree: true,
        tollFreeNote: 'Free from a Bouygues line',
      },
    ],
    internationalRoamingSupport: [
      { number: '+33 660 614 614', label: 'From Abroad (24/7 automated service)' },
    ],
    officialSupportWebsite: 'https://www.bouyguestelecom.fr/',
    officialMobileApp: 'Espace Client Bouygues Telecom (iOS & Android)',
    networkStatusPage: 'https://www.bouyguestelecom.fr/reseau/panne-reseau',
    sourceUrl: 'https://www.bouyguestelecom.fr/reseau/panne-reseau',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  free_fr: {
    providerId: 'free_fr',
    providerName: 'Free Mobile',
    countryOrRegion: 'France',
    countryCode: 'FR',
    customerCarePhone: [
      {
        number: '3244',
        label: 'Within France (Daily 8 AM–9 PM)',
        isTollFree: true,
        tollFreeNote: 'Free from a Free mobile / Freebox line',
      },
    ],
    internationalRoamingSupport: [
      { number: '+33 1 78 56 95 60', label: 'Customer Service (From Abroad)' },
    ],
    officialSupportWebsite: 'https://assistance.free.fr/',
    networkStatusPage: 'https://assistance.free.fr/',
    sourceUrl: 'https://mobile.free.fr/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // JAPAN
  // ==========================================
  docomo_jp: {
    providerId: 'docomo_jp',
    providerName: 'NTT DOCOMO',
    countryOrRegion: 'Japan',
    countryCode: 'JP',
    customerCarePhone: [
      {
        number: '15770',
        label: 'English Support (From DOCOMO mobile in Japan)',
        isTollFree: true,
        tollFreeNote: 'Toll-free from DOCOMO lines in Japan',
      },
      {
        number: '0120-005-250',
        label: 'General / English Support (From Japanese landlines)',
        isTollFree: true,
        tollFreeNote: 'Japan 0120 toll-free line',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+81-3-6832-6600',
        label: 'International Support (From Overseas)',
        isTollFree: true,
        tollFreeNote: 'Toll-free from a DOCOMO phone overseas',
      },
    ],
    officialSupportWebsite: 'https://www.docomo.ne.jp/english/',
    officialMobileApp: 'My docomo',
    sourceUrl: 'https://www.docomo.ne.jp/english/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  au_jp: {
    providerId: 'au_jp',
    providerName: 'au (KDDI)',
    countryOrRegion: 'Japan',
    countryCode: 'JP',
    officialSupportWebsite: 'https://www.au.com/english/',
    sourceUrl: 'https://www.au.com/english/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
    verificationNote: 'Check the official au English support directory for department-specific phone numbers.',
  },
  softbank_jp: {
    providerId: 'softbank_jp',
    providerName: 'SoftBank',
    countryOrRegion: 'Japan',
    countryCode: 'JP',
    officialSupportWebsite: 'https://www.softbank.jp/en/mobile/',
    officialMobileApp: 'My SoftBank',
    sourceUrl: 'https://www.softbank.jp/en/mobile/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
    verificationNote: 'Access account-specific contact numbers inside My SoftBank or the SoftBank English Support portal.',
  },
  rakuten_jp: {
    providerId: 'rakuten_jp',
    providerName: 'Rakuten Mobile',
    countryOrRegion: 'Japan',
    countryCode: 'JP',
    officialSupportWebsite: 'https://network.mobile.rakuten.co.jp/assets/en/',
    officialMobileApp: 'my Rakuten Mobile (in-app chat support)',
    sourceUrl: 'https://network.mobile.rakuten.co.jp/assets/en/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // SOUTH KOREA
  // ==========================================
  skt_kr: {
    providerId: 'skt_kr',
    providerName: 'SK Telecom',
    countryOrRegion: 'South Korea',
    countryCode: 'KR',
    customerCarePhone: [
      {
        number: '080-252-5011',
        label: 'English / Foreign Customer Support (Within Korea)',
        isTollFree: true,
        tollFreeNote: 'Korea 080 toll-free line',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+82-2-6343-9000',
        label: '24/7 Roaming Center (Press 5 for English/Chinese/Japanese)',
      },
    ],
    officialSupportWebsite: 'https://www.skroaming.com',
    sourceUrl: 'https://www.tworld.co.kr',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  kt_kr: {
    providerId: 'kt_kr',
    providerName: 'KT (Korea Telecom)',
    countryOrRegion: 'South Korea',
    countryCode: 'KR',
    customerCarePhone: [
      {
        number: '080-448-0100',
        label: 'From a KT mobile phone (Mon–Fri 9 AM–6 PM KST)',
        isTollFree: true,
        tollFreeNote: 'Toll-free from a KT mobile phone',
      },
      { number: '1588-3440', label: 'Foreigner Dedicated Line (Option 1 for English)' },
    ],
    internationalRoamingSupport: [
      {
        number: '+82-2-2190-0901',
        label: 'International Roaming Support (Select Option 6 for foreign customers)',
      },
    ],
    officialSupportWebsite: 'https://m.roaming.kt.com',
    sourceUrl: 'https://www.kt.com',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  lguplus_kr: {
    providerId: 'lguplus_kr',
    providerName: 'LG U+ (LG Uplus)',
    countryOrRegion: 'South Korea',
    countryCode: 'KR',
    customerCarePhone: [
      {
        number: '114',
        label: 'From an LG U+ mobile (Within Korea)',
        isTollFree: true,
        tollFreeNote: 'Toll-free from an LG U+ mobile',
      },
      {
        number: '080-851-1004',
        label: 'From non-U+ phones (Within Korea)',
        isTollFree: true,
        tollFreeNote: 'Korea 080 toll-free line',
      },
    ],
    internationalRoamingSupport: [
      {
        number: '+82-10-3998-1004',
        label: 'Traveler / eSIM Support Line',
        isTollFree: true,
        tollFreeNote: 'Free when called from an LG U+ mobile phone',
      },
    ],
    officialSupportWebsite: 'https://www.lguplus.com',
    sourceUrl: 'https://www.lguplus.com',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },

  // ==========================================
  // INTERNATIONAL TRAVEL eSIM PROVIDERS
  // ==========================================
  airalo: {
    providerId: 'airalo',
    providerName: 'Airalo',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    officialSupportWebsite: 'https://www.airalo.com/help',
    officialSupportEmail: 'support@airalo.com',
    officialWhatsApp: '24/7 WhatsApp & Live Chat available inside the Airalo app (tap the orange chat icon)',
    officialMobileApp: 'Airalo (iOS & Android)',
    sourceUrl: 'https://www.airalo.com/help',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
    verificationNote: 'Digital-first travel eSIM provider; no public inbound voice phone line.',
  },
  holafly: {
    providerId: 'holafly',
    providerName: 'Holafly',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    officialSupportWebsite: 'https://esim.holafly.com/help-center/',
    officialSupportEmail: 'help@holafly.com',
    officialWhatsApp: '24/7 WhatsApp & Live Chat via https://holafly.com and the Holafly app',
    officialMobileApp: 'Holafly (iOS & Android)',
    sourceUrl: 'https://holafly.com',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
    verificationNote: 'Digital-first travel eSIM provider; 24/7 support via WhatsApp, web chat, and email.',
  },
  saily: {
    providerId: 'saily',
    providerName: 'Saily',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    officialSupportWebsite: 'https://support.saily.com',
    officialMobileApp: 'Saily (iOS & Android — 24/7 Live Chat under Help tab)',
    sourceUrl: 'https://support.saily.com',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
    verificationNote: '24/7 Live Chat in the Saily app and support tickets via https://support.saily.com.',
  },
  nomad: {
    providerId: 'nomad',
    providerName: 'Nomad eSIM',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    officialSupportWebsite: 'https://help.getnomad.app/',
    officialSupportEmail: 'support@nomadesim.com',
    officialMobileApp: 'Nomad (iOS & Android — in-app live chat)',
    sourceUrl: 'https://getnomad.app',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
  ubigi: {
    providerId: 'ubigi',
    providerName: 'Ubigi',
    countryOrRegion: 'Global / Travel eSIM',
    countryCode: 'GLOBAL',
    officialSupportWebsite: 'https://ubigi.com/help/',
    officialMobileApp: 'Ubigi (iOS & Android — plus free self-care access at ubigi.me without data balance)',
    sourceUrl: 'https://ubigi.com/help/',
    lastVerifiedDate: DIRECTORY_LAST_VERIFIED,
  },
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
