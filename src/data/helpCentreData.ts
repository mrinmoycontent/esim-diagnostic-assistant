export type HelpCentreCategoryId =
  | 'installation_activation'
  | 'qr_code_problems'
  | 'network_connectivity'
  | 'apn_roaming'
  | 'travel_esim_help'
  | 'account_provider_support';

export interface HelpCentreCategory {
  id: HelpCentreCategoryId;
  title: string;
  description: string;
}

export interface HelpCentreFaqItem {
  id: string;
  categoryId: HelpCentreCategoryId;
  question: string;
  answer: string;
  keywords: string[];
  /** Shown in the compact FAQ preview on the homepage */
  showOnHomePreview?: boolean;
  /** Optional safety note highlighted below the answer */
  safetyNote?: string;
}

export interface HelpCentreSafetyWarning {
  id: string;
  severity: 'critical' | 'caution' | 'info';
  title: string;
  message: string;
}

export const HELP_CENTRE_CATEGORIES: HelpCentreCategory[] = [
  {
    id: 'installation_activation',
    title: 'Installation & Activation',
    description: 'Adding a new eSIM profile, Wi-Fi requirements, and activation timing.',
  },
  {
    id: 'qr_code_problems',
    title: 'QR Code Problems',
    description: 'Scan failures, manual SM-DP+ entry, and single-use code protection.',
  },
  {
    id: 'network_connectivity',
    title: 'Network & Connectivity',
    description: 'No Service, SOS mode, signal with no internet, and connectivity checks.',
  },
  {
    id: 'apn_roaming',
    title: 'APN & Roaming',
    description: 'When Data Roaming is needed and how official APN settings work.',
  },
  {
    id: 'travel_esim_help',
    title: 'Travel eSIM Help',
    description: 'Pre-departure timing and preventing unwanted home-SIM roaming fees.',
  },
  {
    id: 'account_provider_support',
    title: 'Account & Provider Support',
    description: 'Verified carrier contacts, manual support lookup, and outage checks.',
  },
];

export const HELP_CENTRE_SAFETY_WARNINGS: HelpCentreSafetyWarning[] = [
  {
    id: 'safety-do-not-delete',
    severity: 'critical',
    title: 'Do Not Delete Your eSIM Profile Without Checking Provider Policy',
    message:
      'Many eSIM QR codes and activation tokens are single-use. Never delete an installed eSIM profile unless your provider explicitly instructs removal and confirms a replacement or reinstallation policy.',
  },
  {
    id: 'safety-roaming-distinction',
    severity: 'caution',
    title: 'Domestic vs. Travel Data Roaming Rules Differ',
    message:
      'Do not turn ON Data Roaming for routine domestic use inside your home country. Enable Data Roaming only on an active travel eSIM abroad or a home carrier SIM with an active international roaming pack.',
  },
  {
    id: 'safety-apn-verification',
    severity: 'info',
    title: 'Use Automatic Settings or Official Provider APN Instructions Only',
    message:
      'Never enter guessed or unverified APN values. Leave carrier-managed APN settings untouched unless your official provider confirmation email or support page specifies an exact value and your device allows editing.',
  },
  {
    id: 'safety-offline-outages',
    severity: 'info',
    title: 'Live Outages Cannot Be Confirmed Offline',
    message:
      'Because this diagnostic tool runs offline in your browser, it cannot confirm a live carrier outage. Always check your provider’s official service status page or support portal when live status is needed.',
  },
];

export const HELP_CENTRE_FAQS: HelpCentreFaqItem[] = [
  {
    id: 'faq-how-to-install-esim',
    categoryId: 'installation_activation',
    question: 'How do I install an eSIM?',
    answer:
      'Connect to stable Wi-Fi, open your phone’s Cellular or SIM Manager settings, choose Add eSIM, and scan your provider’s QR code, install via their official app, or enter the SM-DP+ address and activation code manually. Exact menu labels vary between iPhone, Samsung, and other Android models.',
    keywords: ['install', 'setup', 'add esim', 'wi-fi', 'sm-dp+', 'settings'],
    showOnHomePreview: true,
  },
  {
    id: 'faq-when-activate-travel-esim',
    categoryId: 'travel_esim_help',
    question: 'When should I activate my travel eSIM?',
    answer:
      'Many travel eSIMs can be installed on reliable Wi-Fi before you fly, then activated when you land at your destination. Check your provider’s confirmation email first, because some plans begin counting validity days immediately upon installation while others start upon connecting at the destination.',
    keywords: ['activate', 'travel', 'flight', 'before departure', 'validity', 'landing'],
    showOnHomePreview: true,
  },
  {
    id: 'faq-no-service-sos',
    categoryId: 'network_connectivity',
    question: 'Why is my eSIM showing No Service or SOS?',
    answer:
      'No Service or SOS means your phone has not registered with a nearby cellular tower. Common reasons include an eSIM line switched OFF in settings, pending carrier activation, needing a device restart, weak indoor coverage, or Data Roaming turned OFF when abroad. An offline tool cannot confirm a live carrier outage—check your provider’s official status page if trouble continues outdoors.',
    keywords: ['no service', 'sos', 'no signal', 'bars', 'outage', 'restart'],
    safetyNote:
      'Keep your installed eSIM profile in settings while troubleshooting No Service unless your provider instructs removal.',
    showOnHomePreview: true,
  },
  {
    id: 'faq-signal-no-internet',
    categoryId: 'network_connectivity',
    question: 'Why do I have signal but no internet?',
    answer:
      'Signal bars show radio tower reception, not active internet routing or remaining plan balance. Check that Master Mobile Data is ON, this eSIM is selected as your active Mobile Data line, Data Roaming matches whether you are at home or abroad, your plan still has active data allowance, and APN settings match official provider guidance.',
    keywords: ['signal', 'no internet', 'data', 'bars', 'loading', 'balance'],
  },
  {
    id: 'faq-qr-not-scanning',
    categoryId: 'qr_code_problems',
    question: 'What should I do if my eSIM QR code does not scan?',
    answer:
      'First check SIM settings to verify the eSIM did not already download in the background. If it is not listed, wipe the camera lens, reduce screen glare, or use manual SM-DP+ activation code entry (or your provider’s official app). If the screen shows "Code no longer valid" or "Already used", contact your provider to verify reservation state.',
    keywords: ['qr', 'scan', 'camera', 'code no longer valid', 'already used', 'manual'],
  },
  {
    id: 'faq-data-roaming-needed',
    categoryId: 'apn_roaming',
    question: 'Do I need to enable Data Roaming?',
    answer:
      'It depends on your provider and whether you are on native home towers, domestic extended/partner coverage, or abroad. Standard native home-country coverage typically works with Data Roaming OFF, except on domestic carriers that require Data Roaming ON for domestic extended or partner coverage (such as Rogers/Bell/TELUS Extended Coverage in Canada, US partner towers, or Rakuten partner handoffs—distinct from paid international roaming). Enable Data Roaming ON for travel eSIMs at your destination or for a domestic SIM abroad with an active international roaming pack, while keeping Data Roaming OFF on any separate primary SIM you do not want to roam internationally.',
    keywords: ['data roaming', 'roaming', 'domestic', 'extended coverage', 'abroad', 'charges', 'travel'],
    showOnHomePreview: true,
  },
  {
    id: 'faq-delete-reinstall',
    categoryId: 'qr_code_problems',
    question: 'Can I delete and reinstall my eSIM?',
    answer:
      'Never delete an installed eSIM without checking your provider’s reinstallation or reissue policy first. Many eSIM QR codes and activation tokens are single-use, so deleting the profile can prevent reinstalling it unless customer support issues a replacement.',
    keywords: ['delete', 'remove', 'reinstall', 'reissue', 'qr code', 'policy'],
    safetyNote:
      'Do not delete an installed eSIM profile unless your provider confirms that it can be restored or reissued.',
    showOnHomePreview: true,
  },
  {
    id: 'faq-apn-settings',
    categoryId: 'apn_roaming',
    question: 'Should I change my APN settings?',
    answer:
      'Usually no, unless your provider’s official instructions ask for a specific APN and your device lets you edit APN fields. Many carriers configure APNs automatically through carrier bundles, and on some devices APN fields are locked. Never type guessed or unverified APN strings.',
    keywords: ['apn', 'access point name', 'automatic', 'carrier bundle', 'gateway'],
  },
  {
    id: 'faq-contact-provider',
    categoryId: 'account_provider_support',
    question: 'How can I contact my network provider?',
    answer:
      'Run the guided eSIM Diagnosis to view the source-audited "Contact Your Network Provider" card for supported domestic carriers (across 12 countries) and major travel eSIMs, including official support websites, apps, status pages, and calling conditions—or safe manual lookup guidance for unlisted carriers.',
    keywords: ['contact', 'support', 'customer care', 'toll-free', 'phone', 'directory', 'provider'],
  },
  {
    id: 'faq-connectivity-test',
    categoryId: 'network_connectivity',
    question: 'How does the Internet Connectivity Test work?',
    answer:
      'Choose Mobile Data or Wi-Fi and follow the setup steps first (for Mobile Data, turn Wi-Fi OFF so traffic does not use Wi-Fi). The test sends 3 tiny, cache-busted HTTPS requests to measure response timing and reports Internet reachable, Connection unstable, No response, or Test incomplete. It cannot tell which SIM card carried traffic, measure full bandwidth, or confirm a carrier outage.',
    keywords: ['connectivity test', 'test my internet', 'latency', 'ping', 'wi-fi', 'mobile data'],
  },
  {
    id: 'faq-activating-stuck',
    categoryId: 'installation_activation',
    question: 'Why is my eSIM stuck on "Activating"?',
    answer:
      'An "Activating" status usually means your device is waiting for backend carrier provisioning or partner network registration. Keep Wi-Fi connected, make sure the eSIM line switch is ON, restart your phone once, and check your provider app or portal to confirm your plan status.',
    keywords: ['activating', 'stuck', 'pending', 'provisioning'],
  },
  {
    id: 'faq-home-sim-charges',
    categoryId: 'travel_esim_help',
    question: 'How do I avoid extra roaming charges on my home SIM while traveling?',
    answer:
      'Set Mobile Data to your travel eSIM, turn OFF "Allow Cellular Data Switching" (iPhone) or auto data switching, and switch Data Roaming OFF on your home SIM. Turning off mobile data roaming alone may not stop voice calls or outgoing SMS from triggering home carrier daily passes, so consult your home carrier or use Travel eSIM Mode guidance.',
    keywords: ['charges', 'fees', 'primary sim', 'home sim', 'data switching'],
  },
  {
    id: 'faq-outage-verification',
    categoryId: 'account_provider_support',
    question: 'Can this tool confirm a carrier network outage?',
    answer:
      'No. Because the diagnostic engine works locally in your browser without live carrier APIs, it never claims a confirmed outage offline. If service fails everywhere, check your provider’s official service status page or contact customer support.',
    keywords: ['outage', 'network down', 'status page', 'offline', 'carrier'],
  },
];

export function searchHelpCentreFaqs(
  query: string,
  categoryId: HelpCentreCategoryId | 'all' = 'all'
): HelpCentreFaqItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  return HELP_CENTRE_FAQS.filter((item) => {
    if (categoryId !== 'all' && item.categoryId !== categoryId) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const categoryTitle =
      HELP_CENTRE_CATEGORIES.find((c) => c.id === item.categoryId)?.title || '';
    const searchable = [
      item.question,
      item.answer,
      item.safetyNote || '',
      categoryTitle,
      ...item.keywords,
    ]
      .join(' ')
      .toLowerCase();

    return normalizedQuery
      .split(/\s+/)
      .every((token) => searchable.includes(token));
  });
}
