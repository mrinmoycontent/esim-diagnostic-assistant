import { DiagnosticAnswers, DiagnosticQuestion, IssueType } from '../types';

export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  {
    id: 'esim_installed',
    text: 'Is the eSIM profile listed in your phone settings?',
    subtitle: 'Check if the digital SIM profile appears under your cellular or SIM manager menu.',
    applicableIssues: [
      'cant_install',
      'qr_code_error',
      'wont_activate',
      'installed_no_signal',
      'signal_no_internet',
      'slow_internet',
      'calls_dont_work',
      'sms_doesnt_work',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, it is listed', sublabel: 'I can see an eSIM profile in SIM settings', indicator: 'positive' },
      { id: 'no', label: 'No, it is missing', sublabel: 'It never appeared or installation failed', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure / Cannot Find It', sublabel: 'Need help checking my SIM list', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Go to Settings > Cellular (or Mobile Data) > SIMs. Look for your eSIM profile label.',
      samsung: 'Go to Settings > Connections > SIM manager. Check if an eSIM is listed under eSIMs.',
      google: 'Go to Settings > Network & internet > SIMs. Check for your downloaded eSIM profile.',
      other: 'Go to Settings > Network & internet > Mobile network / SIM cards.',
    },
  },
  {
    id: 'profile_matches_order',
    text: 'Is the listed eSIM profile the exact profile for this current order?',
    subtitle: 'Many phones store older or expired eSIM profiles. Verify the carrier name, label, or ICCID last digits against your current order confirmation.',
    applicableIssues: [
      'qr_code_error',
      'cant_install',
      'wont_activate',
    ],
    options: [
      { id: 'yes', label: 'Yes, confirmed same order/profile', sublabel: 'Label, provider, or ICCID matches my current eSIM order', indicator: 'positive' },
      { id: 'no', label: 'No, it is an older or different SIM', sublabel: 'This listed eSIM belongs to a different line or past plan', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure / Haven\'t Verified Yet', sublabel: 'I see an eSIM listed, but have not confirmed its ICCID or order match', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Settings > General > About > Scroll to your eSIM section and compare the ICCID digits against your provider order email or app.',
      samsung: 'Settings > Connections > SIM manager > Tap the listed eSIM to check the provider name, phone number, or ICCID.',
      google: 'Settings > Network & internet > SIMs > Tap the listed eSIM > Check carrier label and SIM details.',
      other: 'Open SIM settings and compare the listed eSIM provider label or ICCID with your current order confirmation.',
    },
  },
  {
    id: 'esim_enabled',
    text: 'Is the eSIM line toggle switched ON?',
    subtitle: 'Phones allow you to temporarily disable or sleep specific SIM lines.',
    applicableIssues: [
      'installed_no_signal',
      'signal_no_internet',
      'slow_internet',
      'calls_dont_work',
      'sms_doesnt_work',
      'wont_activate',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, switched ON', sublabel: 'The toggle is green or active', indicator: 'positive' },
      { id: 'no', label: 'No, it was OFF', sublabel: 'The line was greyed out / turned off', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure', sublabel: 'I have not verified the toggle state', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Settings > Cellular > Tap your eSIM > Ensure "Turn On This Line" is toggled ON (green).',
      samsung: 'Settings > Connections > SIM manager > Toggle switch next to eSIM to ON.',
      google: 'Settings > Network & internet > SIMs > Tap eSIM > Turn ON "Use SIM".',
      other: 'Settings > Network & internet > Select eSIM > Turn ON.',
    },
  },
  {
    id: 'signal_bars',
    text: 'Do you see any signal bars or carrier network name?',
    subtitle: 'Look at the top status bar of your phone (e.g. 1-4 signal bars, LTE, 5G, or "No Service" / "SOS Only").',
    applicableIssues: [
      'installed_no_signal',
      'signal_no_internet',
      'slow_internet',
      'calls_dont_work',
      'sms_doesnt_work',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, signal bars visible', sublabel: 'Showing 1-4 bars, LTE, or 5G', indicator: 'positive' },
      { id: 'no', label: 'No ("No Service" or "SOS")', sublabel: 'Zero bars or searching continuously', indicator: 'negative' },
      { id: 'not_sure', label: 'Not sure / Only shows Wi-Fi', sublabel: 'Hard to distinguish which SIM has bars', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Swipe down Control Center from top-right corner to see dual-SIM signal meters and carrier names.',
      samsung: 'Swipe down Quick Settings panel to see active carrier icons in the bottom bar.',
      google: 'Swipe down notification shade twice to inspect the active SIM status icons.',
      other: 'Check the status bar signal indicators and carrier names in Quick Settings.',
    },
  },
  {
    id: 'mobile_data_turned_on',
    text: 'Is Cellular / Mobile Data enabled globally?',
    subtitle: 'The master switch that permits cellular data transmissions.',
    applicableIssues: [
      'signal_no_internet',
      'slow_internet',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, Mobile Data is ON', sublabel: 'Master data toggle is active', indicator: 'positive' },
      { id: 'no', label: 'No, it was OFF', sublabel: 'Accidentally turned off', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure', sublabel: 'Let me double check', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Settings > Cellular > Toggle "Cellular Data" to ON (green).',
      samsung: 'Settings > Connections > Data usage > "Mobile data" ON.',
      google: 'Settings > Network & internet > "Mobile data" ON.',
      other: 'Settings > Network & internet > Mobile Data toggle.',
    },
  },
  {
    id: 'esim_selected_for_data',
    text: 'Is this eSIM chosen as the active "Mobile Data" line?',
    subtitle: 'If your phone has both your home physical SIM and travel eSIM, you must assign mobile data to the eSIM.',
    applicableIssues: [
      'signal_no_internet',
      'slow_internet',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, eSIM is chosen for Data', sublabel: 'Travel eSIM is active data SIM', indicator: 'positive' },
      { id: 'no', label: 'No, Home / Primary SIM was selected', sublabel: 'Data was assigned to primary SIM', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure', sublabel: 'I do not know how to assign the data line', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Settings > Cellular > Tap "Cellular Data" > Select your travel eSIM. Disable "Allow Cellular Data Switching".',
      samsung: 'Settings > Connections > SIM manager > Preferred SIMs > Mobile data > Select your eSIM.',
      google: 'Settings > Network & internet > SIMs > Select your eSIM > Enable "Mobile data".',
      other: 'Settings > Network & internet > SIM cards > Default Mobile Data > Select eSIM.',
    },
  },
  {
    id: 'roaming_enabled',
    text: 'Is "Data Roaming" turned ON for this eSIM?',
    subtitle: 'Some domestic carriers (such as Extended Coverage or domestic partner networks) require Data Roaming ON at home, while other domestic plans keep it OFF unless traveling abroad. Travel eSIMs generally require Data Roaming ON at the destination.',
    applicableIssues: [
      'installed_no_signal',
      'signal_no_internet',
      'slow_internet',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, Data Roaming is ON', sublabel: 'Required for travel eSIMs, international roaming, and domestic extended/partner coverage', indicator: 'neutral' },
      { id: 'no', label: 'No, Data Roaming is OFF', sublabel: 'Standard for native home towers on most plans; blocks partner/travel roaming', indicator: 'neutral' },
      { id: 'not_sure', label: 'Not Sure', sublabel: 'Have not checked Data Roaming toggle yet', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Settings > Cellular > Tap this eSIM line > Check "Data Roaming" (varies by home extended coverage vs. international roaming).',
      samsung: 'Settings > Connections > Mobile networks > Check "Data roaming".',
      google: 'Settings > Network & internet > SIMs > Tap eSIM > Check "Roaming".',
      other: 'Settings > Mobile Network > Select eSIM > Check Data Roaming.',
    },
  },
  {
    id: 'restarted_device',
    text: 'Have you restarted or power-cycled your phone?',
    subtitle: 'A full reboot forces the baseband processor to perform a clean network registration with the local cell tower.',
    applicableIssues: [
      'cant_install',
      'qr_code_error',
      'wont_activate',
      'installed_no_signal',
      'signal_no_internet',
      'slow_internet',
      'calls_dont_work',
      'sms_doesnt_work',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, already restarted', sublabel: 'Rebooted since installing the eSIM', indicator: 'positive' },
      { id: 'no', label: 'No, have not restarted', sublabel: 'Phone has been continuously on', indicator: 'negative' },
      { id: 'not_sure', label: 'Only toggled Airplane Mode', sublabel: 'Turned airplane mode on and off', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Hold Side Button + Volume Up until slider appears, turn off, wait 30 seconds, turn back on.',
      samsung: 'Hold Power/Side button or swipe down twice and tap the Power icon > Restart.',
      google: 'Hold Power + Volume Up buttons > Tap Restart.',
      other: 'Press and hold power button and select Restart.',
    },
  },
  {
    id: 'carrier_locked',
    text: 'Is your phone unlocked (not locked to your home carrier)?',
    subtitle: 'Phones bought on payment contracts from AT&T, Verizon, T-Mobile, NTT Docomo, or SoftBank may reject foreign eSIM profiles.',
    applicableIssues: [
      'cant_install',
      'qr_code_error',
      'wont_activate',
      'installed_no_signal',
      'other_issue',
    ],
    options: [
      { id: 'unlocked', label: 'Yes, Carrier-Unlocked (Works with any carrier)', sublabel: 'Device accepts eSIM/SIM lines from other networks', indicator: 'positive' },
      { id: 'locked', label: 'No, Phone is Network/Carrier Locked', sublabel: 'Tied to a specific home network contract', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure / How do I check?', sublabel: 'Bought from carrier or second hand', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Settings > General > About > Scroll to "Carrier Lock". It must say "No SIM restrictions".',
      samsung: 'Settings > About phone > Status information > SIM card status (or contact your original carrier).',
      google: 'Settings > About phone > Check Network / SIM status or contact carrier.',
      other: 'Check with the original cellular carrier from which you purchased the phone.',
    },
  },
  {
    id: 'wifi_stable_during_install',
    text: 'Were you connected to high-speed Wi-Fi during installation?',
    subtitle: 'Downloading the eSIM encryption certificate requires an active, uninterrupted internet connection.',
    applicableIssues: [
      'cant_install',
      'qr_code_error',
    ],
    options: [
      { id: 'yes', label: 'Yes, strong stable Wi-Fi', sublabel: 'Fast hotel/home Wi-Fi or airport network', indicator: 'positive' },
      { id: 'no', label: 'No / Weak public Wi-Fi', sublabel: 'Spotty captive portal or no internet at all', indicator: 'negative' },
      { id: 'not_sure', label: 'Was on cellular data', sublabel: 'Using physical SIM data or tethering', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Ensure Wi-Fi icon is solid before scanning QR code in Settings > Cellular > Add eSIM.',
      samsung: 'Connect to 5GHz Wi-Fi before clicking Add eSIM in SIM manager.',
      google: 'Verify reliable Wi-Fi in Settings > Network & internet > Internet.',
      other: 'Connect to stable Wi-Fi before initiating eSIM QR code scan.',
    },
  },
  {
    id: 'qr_error_symptom',
    text: 'What specific response appears when scanning the QR code?',
    subtitle: 'Select the exact behavior of the camera or system installer.',
    applicableIssues: [
      'cant_install',
      'qr_code_error',
    ],
    options: [
      { id: 'already_used', label: '"Code no longer valid" / "Already used"', sublabel: 'eSIM profile single-use token expired', indicator: 'negative' },
      { id: 'carrier_error', label: '"Unable to activate eSIM" / "Carrier unsupported"', sublabel: 'Handshake rejected by baseband', indicator: 'negative' },
      { id: 'no_detect', label: 'Camera does not detect or read code', sublabel: 'Screen glare, dark room, or invalid image', indicator: 'neutral' },
      { id: 'manual_needed', label: 'Need to enter Activation Code manually', sublabel: 'SM-DP+ Address & Activation Code string', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'If QR fails: Settings > Cellular > Add eSIM > Use QR Code > Tap "Enter Details Manually" at bottom.',
      samsung: 'Settings > Connections > SIM manager > Add eSIM > Scan QR code > Tap "Enter activation code".',
      google: 'Settings > Network & internet > SIMs > Add eSIM > Tap "Enter it manually".',
      other: 'Look for "Enter details manually" or "Manual input" on the QR scan screen.',
    },
  },
  {
    id: 'apn_configured',
    text: 'Is the APN (Access Point Name) configured as instructed?',
    subtitle: 'Many domestic carriers configure APN automatically, while some travel eSIMs or BYOD setups specify an APN in your welcome email or provider app.',
    applicableIssues: [
      'signal_no_internet',
      'slow_internet',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, APN matches official instructions (or auto-locked)', sublabel: 'Matches carrier bundle or provider instructions', indicator: 'positive' },
      { id: 'no', label: 'No / Left as blank or default', sublabel: 'I did not enter a manual APN', indicator: 'neutral' },
      { id: 'not_sure', label: 'Not Sure what APN is', sublabel: 'Need instructions on how to check APN', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Settings > Cellular > Tap eSIM > "Cellular Data Network" > Check "APN" field under Cellular Data and LTE Setup.',
      samsung: 'Settings > Connections > Mobile networks > Access Point Names > Select eSIM at bottom > Add/Check APN.',
      google: 'Settings > Network & internet > SIMs > Tap eSIM > Access Point Names > Tap + to add.',
      other: 'Settings > Mobile Network > Access Point Names.',
    },
  },
  {
    id: 'plan_voice_capability',
    text: 'Does your purchased package include phone numbers and voice minutes?',
    subtitle: 'Many eSIM packages provide mobile data only and do not include cellular voice minutes or SMS.',
    applicableIssues: [
      'calls_dont_work',
      'sms_doesnt_work',
    ],
    options: [
      { id: 'data_only', label: 'It is a Data-Only package', sublabel: 'Provides mobile data only (no cellular voice minutes or SMS)', indicator: 'negative' },
      { id: 'voice_included', label: 'Yes, includes Voice Minutes & SMS', sublabel: 'Plan includes a phone number with voice minutes and text messaging', indicator: 'positive' },
      { id: 'not_sure', label: 'Not Sure / Need to check', sublabel: 'Need to verify package inclusions with provider', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Data-only eSIMs disable the "Voice & Data" line assignment and can only route data.',
      samsung: 'In SIM manager, check if Calls/Messages are locked to your Primary SIM.',
      google: 'Under SIM settings, check whether Calls & SMS toggles are enabled.',
      other: 'Check your confirmation receipt or app invoice for voice allotment.',
    },
  },
  {
    id: 'carrier_activation_status',
    text: 'Is your service marked "Active" in your provider account or app?',
    subtitle: 'Activation timeframes differ by carrier and process type (new service, number transfer, SIM swap, or travel eSIM).',
    applicableIssues: [
      'wont_activate',
      'installed_no_signal',
      'signal_no_internet',
      'cant_install',
      'qr_code_error',
      'other_issue',
    ],
    options: [
      { id: 'active', label: 'Yes, marked Active / Service paid & ready', sublabel: 'Account portal shows Active / ready', indicator: 'positive' },
      { id: 'pending', label: 'No / Pending / Incomplete / Just ordered', sublabel: 'Awaiting ID check, order processing, or not active', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure / Have not checked account', sublabel: 'Need to verify account status with provider', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Open your mobile provider app or online customer portal to check line activation status.',
      samsung: 'Check your provider app or web portal dashboard for an active plan indicator.',
      google: 'Log into your carrier account or app to ensure the SIM is not in a pending state.',
      other: 'Verify in your carrier customer account that the eSIM order was finalized.',
    },
  },
  {
    id: 'activation_order_type',
    text: 'What type of eSIM activation or service is this?',
    subtitle: 'Activation rules and processing times differ between new services, number ports, SIM swaps, and travel eSIMs.',
    applicableIssues: ['wont_activate'],
    options: [
      { id: 'new_service', label: 'New mobile service / plan', sublabel: 'Brand-new carrier plan or new phone number', indicator: 'neutral' },
      { id: 'number_port', label: 'Number transfer / porting existing number', sublabel: 'Bringing an existing mobile number from another carrier', indicator: 'neutral' },
      { id: 'sim_swap', label: 'SIM-to-eSIM conversion or replacement', sublabel: 'Moving an existing number on the same carrier to eSIM', indicator: 'neutral' },
      { id: 'travel_esim', label: 'Prepaid travel eSIM data plan', sublabel: 'Short-term travel eSIM for overseas trips', indicator: 'neutral' },
      { id: 'not_sure', label: 'Not Sure', sublabel: 'Order type not confirmed yet', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Check your order confirmation email or carrier app to confirm whether this was a new line, port-in, SIM swap, or travel eSIM.',
      samsung: 'Review your carrier order receipt or app dashboard to verify whether a number transfer or SIM swap is in progress.',
      google: 'Check your provider email or account app to confirm your order type.',
      other: 'Check your purchase email or provider account to confirm your activation type.',
    },
  },
  {
    id: 'activation_elapsed_time',
    text: 'When did you start the activation process?',
    subtitle: 'Comparing elapsed time against your provider’s documented processing rules avoids deleting an active pending profile too early.',
    applicableIssues: ['wont_activate'],
    options: [
      { id: 'under_30_mins', label: 'Less than 30 minutes ago', sublabel: 'Just submitted or downloaded', indicator: 'neutral' },
      { id: '30_to_120_mins', label: '30 minutes to 2 hours ago', sublabel: 'Within standard processing windows for some carriers', indicator: 'neutral' },
      { id: '2_to_4_hours', label: '2 to 4 hours ago', sublabel: 'Several hours elapsed since setup', indicator: 'neutral' },
      { id: '4_to_24_hours', label: '4 to 24 hours ago', sublabel: 'Exceeds most short carrier provisioning windows', indicator: 'negative' },
      { id: 'over_24_hours', label: 'More than 24 hours ago', sublabel: 'Exceeds standard daily provisioning windows', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure', sublabel: 'Start time not recorded', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Check the timestamp on your carrier confirmation email or order page (Settings > Cellular > [eSIM] does not always show order start time).',
      samsung: 'Check the timestamp of your order email or carrier app notification in Samsung notifications / provider app.',
      google: 'Check your order confirmation email or carrier app for when the eSIM activation request was submitted.',
      other: 'Look up the timestamp on your confirmation email or carrier app.',
    },
  },
  {
    id: 'activation_device_status',
    text: 'What exact message or status is currently displayed on your device?',
    subtitle: 'Select the message currently shown in Cellular / SIM settings or your status bar.',
    applicableIssues: ['wont_activate'],
    options: [
      { id: 'stuck_activating', label: '"Activating..." or spinning setup status', sublabel: 'eSIM has remained on Activating without completing', indicator: 'negative' },
      { id: 'waiting_activation', label: '"Waiting for Activation" / incomplete prompt', sublabel: 'Setup started but activation has not finished', indicator: 'negative' },
      { id: 'unable_to_activate', label: '"Unable to Activate eSIM" or carrier error', sublabel: 'Device displayed an explicit rejection or activation failure alert', indicator: 'negative' },
      { id: 'no_service_sos', label: '"No Service", "SOS Only", or zero signal bars', sublabel: 'Line is installed but shows no tower registration', indicator: 'negative' },
      { id: 'signal_bars_inactive', label: 'Signal bars visible, but line / service still appears inactive', sublabel: 'Bars appear, yet carrier registration or service entitlements remain incomplete', indicator: 'neutral' },
      { id: 'travel_before_departure', label: 'Travel eSIM installed at home before departure', sublabel: 'Installed before trip; have not arrived at destination country yet', indicator: 'neutral' },
      { id: 'other_or_unknown', label: 'Other message / Not sure', sublabel: 'Unsure which exact status text appears', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Check Settings > Cellular (or Mobile Service) > look under your eSIM label for "Activating...", "Unable to Activate", or status bar "No Service / SOS".',
      samsung: 'Open Settings > Connections > SIM manager and check the eSIM status text alongside your Quick Settings signal bar label.',
      google: 'Open Settings > Network & internet > SIMs > tap your eSIM to read its status and check top-bar signal indicators.',
      other: 'Open Mobile Network / SIM settings to check the eSIM line status and status bar message.',
    },
  },
  {
    id: 'volte_status',
    text: 'Is VoLTE / 4G Voice Calling turned ON?',
    subtitle: 'Modern 4G/5G networks and regions with retired 3G networks require VoLTE for voice calls and SMS.',
    applicableIssues: [
      'calls_dont_work',
      'sms_doesnt_work',
      'installed_no_signal',
      'other_issue',
    ],
    options: [
      { id: 'yes', label: 'Yes, VoLTE / 4G Calling is ON', sublabel: 'Voice over LTE is enabled', indicator: 'positive' },
      { id: 'no', label: 'No / VoLTE is toggled OFF', sublabel: 'Set to legacy 2G/3G or VoLTE disabled', indicator: 'negative' },
      { id: 'not_sure', label: 'Not Sure / Option not visible', sublabel: 'Need instructions on how to check', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Settings > Cellular > Tap eSIM > Voice & Data > Select "5G Auto" or "LTE" and confirm VoLTE is active.',
      samsung: 'Settings > Connections > Mobile networks > Toggle ON "VoLTE calls SIM 1 / eSIM".',
      google: 'Settings > Network & internet > SIMs > Tap eSIM > Turn ON "VoLTE / 4G Calling".',
      other: 'Settings > Mobile Network > Enhanced 4G LTE Mode / VoLTE calls.',
    },
  },
  {
    id: 'is_traveling_abroad',
    text: 'Where are you currently located relative to your provider?',
    subtitle: 'Determines whether your connection is domestic local network vs. international roaming.',
    applicableIssues: [
      'cant_install',
      'qr_code_error',
      'wont_activate',
      'installed_no_signal',
      'signal_no_internet',
      'slow_internet',
      'calls_dont_work',
      'sms_doesnt_work',
      'other_issue',
    ],
    options: [
      { id: 'home_country', label: 'In my home country (Domestic)', sublabel: 'Using your domestic mobile operator in its home country', indicator: 'neutral' },
      { id: 'international', label: 'Traveling internationally abroad', sublabel: 'Using an international travel eSIM or roaming abroad', indicator: 'neutral' },
      { id: 'unknown', label: 'Not Sure / Border area / Unknown', sublabel: 'Near an international border or not sure', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Most domestic SIMs in their home country do not require Data Roaming; most travel eSIMs use partner roaming abroad.',
      samsung: 'Verify your physical location matches your active carrier package coverage zone.',
      google: 'Check whether your SIM plan is intended for domestic use or international travel.',
      other: 'Confirm whether your package is designed for domestic or roaming operation.',
    },
  },
  {
    id: 'location_scope',
    text: 'Does the problem occur everywhere or only in one specific spot?',
    subtitle: 'Determines whether the issue is local signal coverage vs. device configuration.',
    applicableIssues: [
      'installed_no_signal',
      'signal_no_internet',
      'slow_internet',
      'other_issue',
    ],
    options: [
      { id: 'everywhere', label: 'Everywhere I go', sublabel: 'Tried in multiple neighborhoods or cities', indicator: 'neutral' },
      { id: 'specific_spot', label: 'Only in basement/indoors/remote area', sublabel: 'Signal drops in concrete buildings or hills', indicator: 'negative' },
      { id: 'just_landed', label: 'Just arrived at the airport', sublabel: 'Landed in destination country in the last hour', indicator: 'neutral' },
    ],
    brandTips: {
      apple: 'Upon arrival, registration with foreign roaming partner towers takes between 2 to 7 minutes.',
      samsung: 'Airplane mode toggle can force instant re-scan of nearest foreign partner towers.',
      google: 'Disable 2G fallback in SIM settings for cleaner LTE/5G attachment.',
      other: 'Allow up to 5-10 minutes after landing for foreign network authentication.',
    },
  },
];

const ACTIVATION_QUESTION_ORDER = [
  'esim_installed',
  'profile_matches_order',
  'esim_enabled',
  'carrier_locked',
  'carrier_activation_status',
  'activation_order_type',
  'activation_elapsed_time',
  'activation_device_status',
  'is_traveling_abroad',
  'restarted_device',
];

/**
 * Returns applicable diagnostic questions for an issue, enforcing the prioritized
 * activation questionnaire order without irrelevant data/APN/roaming/voice checks.
 */
export function getQuestionsForIssue(
  issue: IssueType | null | undefined,
  answers: DiagnosticAnswers = {}
): DiagnosticQuestion[] {
  if (!issue) return DIAGNOSTIC_QUESTIONS;
  const filtered = DIAGNOSTIC_QUESTIONS.filter(
    (q) => !q.applicableIssues || q.applicableIssues.includes(issue)
  );
  const base = filtered.length > 0 ? filtered : DIAGNOSTIC_QUESTIONS;

  // Never ask installation-dependent questions if the user confirmed the eSIM profile is NOT installed
  const profileMissing = answers.esim_installed === 'no';
  const relevantQuestions = profileMissing
    ? base.filter(
        (q) =>
          q.id !== 'profile_matches_order' &&
          q.id !== 'esim_enabled' &&
          q.id !== 'esim_selected_for_data'
      )
    : base;

  if (issue === 'wont_activate') {
    return [...relevantQuestions].sort((a, b) => {
      const idxA = ACTIVATION_QUESTION_ORDER.indexOf(a.id);
      const idxB = ACTIVATION_QUESTION_ORDER.indexOf(b.id);
      const rankA = idxA === -1 ? 999 : idxA;
      const rankB = idxB === -1 ? 999 : idxB;
      return rankA - rankB;
    });
  }

  return relevantQuestions;
}
