import {
  ActivationProcessType,
  ActivationTimingRule,
  ProfileRecoveryModel,
  ProviderActivationPolicy,
  ProviderCountryCode,
  VerificationStatus,
} from '../types';

export const ACTIVATION_POLICY_LAST_VERIFIED = '2026-12-03';
export const SAFE_DEFAULT_DELETE_WARNING =
  'Do not delete an installed eSIM profile unless your provider confirms that it can be restored or reissued.';

function timing(
  timeframeLabel: string,
  status: VerificationStatus,
  thresholdMinutes?: number,
  sourceUrl?: string
): ActivationTimingRule {
  return {
    timeframeLabel,
    status,
    thresholdMinutes,
    sourceUrl,
  };
}

function unpublishedTiming(
  label = 'Not published in verified provider documentation (check order confirmation).',
  sourceUrl?: string
): ActivationTimingRule {
  return {
    timeframeLabel: label,
    status: 'not_available',
    sourceUrl,
  };
}

interface RawPolicyInput {
  providerId: string;
  countryCode: ProviderCountryCode;
  serviceType: string;
  activationMethod: string;
  downloadRequirements?: string;
  newServiceTiming?: ActivationTimingRule;
  portingTiming?: ActivationTimingRule;
  simSwapTiming?: ActivationTimingRule;
  travelActivationTrigger?: string;
  requiresDestinationArrival?: boolean | 'varies_by_plan';
  profileRecoveryModel: ProfileRecoveryModel;
  reinstallPolicySummary: string;
  lockoutOrFeeNote?: string;
  sourceUrl?: string;
  status: VerificationStatus;
}

function makePolicy(input: RawPolicyInput): ProviderActivationPolicy {
  return {
    providerId: input.providerId,
    countryCode: input.countryCode,
    serviceType: input.serviceType,
    activationMethod: input.activationMethod,
    downloadRequirements:
      input.downloadRequirements ||
      'Requires an unlocked, eSIM-compatible device and an active Wi-Fi or mobile internet connection during profile download.',
    newServiceTiming: input.newServiceTiming || unpublishedTiming(undefined, input.sourceUrl),
    portingTiming: input.portingTiming || unpublishedTiming(
      'Number porting duration depends on losing/gaining carrier processing; not published in verified records.',
      input.sourceUrl
    ),
    simSwapTiming: input.simSwapTiming || unpublishedTiming(undefined, input.sourceUrl),
    travelActivationTrigger: input.travelActivationTrigger,
    requiresDestinationArrival: input.requiresDestinationArrival,
    profileRecoveryModel: input.profileRecoveryModel,
    reinstallPolicySummary: input.reinstallPolicySummary,
    lockoutOrFeeNote: input.lockoutOrFeeNote,
    sourceUrl: input.sourceUrl,
    status: input.status,
    lastVerifiedDate: ACTIVATION_POLICY_LAST_VERIFIED,
  };
}

export const PROVIDER_ACTIVATION_POLICIES: Record<string, ProviderActivationPolicy> = {
  // ==========================================
  // INDIA
  // ==========================================
  jio_in: makePolicy({
    providerId: 'jio_in',
    countryCode: 'IN',
    serviceType: 'India Domestic Prepaid / Postpaid Mobile eSIM',
    activationMethod: 'MyJio app digital onboarding or SMS eSIM request (GETESIM) + IVR consent + email QR download',
    newServiceTiming: timing('Includes a mandatory 2-hour DoT cooling period plus IVR consent (+91 2235072222) before full activation.', 'partially_verified', 120),
    simSwapTiming: timing('Includes a mandatory 2-hour DoT cooling period plus IVR verification before profile switch completes.', 'partially_verified', 120),
    portingTiming: unpublishedTiming('MNP porting timeline is subject to telecom porting windows; check MyJio order status.'),
    profileRecoveryModel: 'store_or_support',
    reinstallPolicySummary: 'Once a Jio eSIM profile is deleted from device settings, the original QR code generally cannot be rescanned; replacement eSIM issuance requires visiting a Jio Store / Jio Digital Store with valid ID.',
    lockoutOrFeeNote: 'DoT SMS/eSIM security guidelines enforce a 2-hour processing period.',
    sourceUrl: 'https://www.jio.com/',
    status: 'partially_verified',
  }),

  airtel_in: makePolicy({
    providerId: 'airtel_in',
    countryCode: 'IN',
    serviceType: 'India Domestic Prepaid / Postpaid Mobile eSIM',
    activationMethod: 'Airtel Thanks App "Upgrade to eSIM" (with 32-digit EID) or SMS eSIM request to 121 + IVR confirmation',
    newServiceTiming: timing('Up to 2 hours after QR code scan and OTP/telephonic verification.', 'partially_verified', 120),
    simSwapTiming: timing('Typically completes within 2 hours after OTP and verification call completion.', 'partially_verified', 120),
    portingTiming: unpublishedTiming('MNP porting timeframe depends on porting window approval; verify in Airtel Thanks App.'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Used Airtel eSIM QR codes generally cannot be rescanned after deletion; initiate a fresh eSIM request via the Airtel Thanks App or SMS eSIM to 121 to receive a new QR code.',
    sourceUrl: 'https://www.airtel.in/',
    status: 'partially_verified',
  }),

  vi_in: makePolicy({
    providerId: 'vi_in',
    countryCode: 'IN',
    serviceType: 'India Domestic Prepaid / Postpaid Mobile eSIM',
    activationMethod: 'SMS consent process / Vi customer portal and email QR delivery',
    profileRecoveryModel: 'unknown',
    reinstallPolicySummary: 'Official Vi restoration and re-download eligibility was not verified directly on myvi.in; contact Vi customer support or a Vi Store before removing any installed eSIM.',
    sourceUrl: 'https://www.myvi.in/',
    status: 'unverified',
  }),

  // ==========================================
  // AUSTRALIA
  // ==========================================
  telstra: makePolicy({
    providerId: 'telstra',
    countryCode: 'AU',
    serviceType: 'Australia Domestic Postpaid / Prepaid Mobile eSIM',
    activationMethod: 'My Telstra app ("Set up or manage eSIM"), email QR code, or in-store',
    newServiceTiming: timing('Often ready in minutes, but Telstra documents activation can take up to 4 hours.', 'partially_verified', 240, 'https://www.telstra.com.au/support'),
    simSwapTiming: timing('Restoring or swapping an eSIM can take up to 4 hours according to Telstra support docs.', 'partially_verified', 240, 'https://www.telstra.com.au/support'),
    portingTiming: timing('Number transfers can take up to 4 hours (longer outside standard porting windows).', 'partially_verified', 240, 'https://www.telstra.com.au/support'),
    profileRecoveryModel: 'app_restore',
    reinstallPolicySummary: 'Telstra allows restoring a missing or deleted eSIM digitally in the My Telstra app (Services > Set up or manage eSIM > Transfer or restore eSIM), which can take up to 4 hours.',
    lockoutOrFeeNote: 'Downloading or reinstalling a Telstra eSIM too many times in a short window can trigger a 24-hour security lockout.',
    sourceUrl: 'https://www.telstra.com.au/support',
    status: 'partially_verified',
  }),

  optus: makePolicy({
    providerId: 'optus',
    countryCode: 'AU',
    serviceType: 'Australia Domestic Postpaid / Prepaid Mobile eSIM',
    activationMethod: 'My Optus app setup/transfer, installation link, or email QR code',
    newServiceTiming: timing('Typically 15 minutes up to 4 hours to fully process and register on the network.', 'partially_verified', 240, 'https://www.optus.com.au/support'),
    simSwapTiming: timing('SIM-to-eSIM replacements typically process within 15 minutes up to 4 hours.', 'partially_verified', 240, 'https://www.optus.com.au/support'),
    portingTiming: timing('Porting a mobile number from another Australian provider typically takes 15 minutes up to 4 hours during porting hours.', 'partially_verified', 240, 'https://www.optus.com.au/support'),
    profileRecoveryModel: 'app_restore',
    reinstallPolicySummary: 'Optus supports restoring or transferring an eSIM digitally via the My Optus app (Account > SIM Management > Transfer or Restore eSIM) without needing a store visit.',
    sourceUrl: 'https://www.optus.com.au/support',
    status: 'partially_verified',
  }),

  vodafone_au: makePolicy({
    providerId: 'vodafone_au',
    countryCode: 'AU',
    serviceType: 'Australia Domestic Postpaid / Prepaid Mobile eSIM',
    activationMethod: 'My Vodafone app, emailed QR code, or retail setup',
    newServiceTiming: timing('Standard activation typically completes within 15 minutes (standalone prepaid starter packs must be activated within 30 days of purchase).', 'partially_verified', 15, 'https://www.vodafone.com.au/support'),
    simSwapTiming: timing('SIM swap to eSIM typically completes within 15 minutes.', 'partially_verified', 15, 'https://www.vodafone.com.au/support'),
    portingTiming: unpublishedTiming('Number porting timeline varies by losing carrier approval and porting hours; verify order status in My Vodafone.', 'https://www.vodafone.com.au/support'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'If a Vodafone Australia eSIM profile is deleted, contact Vodafone support or use My Vodafone to obtain a replacement QR/reset if the original digital voucher cannot be reused.',
    sourceUrl: 'https://www.vodafone.com.au/support',
    status: 'partially_verified',
  }),

  boost_mobile: makePolicy({
    providerId: 'boost_mobile',
    countryCode: 'AU',
    serviceType: 'Australia Prepaid Mobile eSIM (Telstra Network)',
    activationMethod: 'My Boost Mobile app ("Set up or manage eSIM") or emailed QR code',
    newServiceTiming: timing('Usually completes within minutes, though network provisioning can take up to 4 hours.', 'partially_verified', 240),
    simSwapTiming: timing('Profile transfer or restoration can take up to 4 hours.', 'partially_verified', 240),
    portingTiming: timing('Number transfer processing can take up to 4 hours during Australian porting windows.', 'partially_verified', 240),
    profileRecoveryModel: 'app_restore',
    reinstallPolicySummary: 'Original Boost QR codes are generally single-use, but deleted profiles can be restored digitally via the My Boost Mobile app (Set up or manage eSIM > Transfer or restore eSIM).',
    sourceUrl: 'https://www.boost.com.au/',
    status: 'partially_verified',
  }),

  aldi_mobile: makePolicy({
    providerId: 'aldi_mobile',
    countryCode: 'AU',
    serviceType: 'Australia Prepaid Mobile eSIM (Telstra Wholesale)',
    activationMethod: 'ALDI Mobile online portal or app (QR code delivered digitally)',
    newServiceTiming: timing('Usually activates within minutes, though backend provisioning can take up to 4 hours.', 'partially_verified', 240),
    simSwapTiming: timing('SIM-to-eSIM replacement processing can take up to 4 hours.', 'partially_verified', 240),
    portingTiming: unpublishedTiming('Number transfer timing depends on Australian porting hours and losing carrier release; check ALDI Mobile portal.'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'ALDI Mobile eSIM QR codes are single-use. If deleted, contact ALDI Mobile Customer Service for a replacement QR code via email.',
    sourceUrl: 'https://www.aldimobile.com.au/',
    status: 'partially_verified',
  }),

  belong: makePolicy({
    providerId: 'belong',
    countryCode: 'AU',
    serviceType: 'Australia Mobile eSIM (Telstra Wholesale)',
    activationMethod: 'Belong mobile app / account setup',
    newServiceTiming: timing('Initial installation usually completes within minutes (stay on setup up to 30 minutes); full network registration may take up to a few hours.', 'partially_verified', 180),
    simSwapTiming: unpublishedTiming('Replacement timing is not separately published on belong.com.au.'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'If a Belong eSIM profile is deleted or corrupted, request a replacement/reissue via the Belong app or support rather than rescanning expired credentials.',
    sourceUrl: 'https://www.belong.com.au/',
    status: 'partially_verified',
  }),

  amaysim: makePolicy({
    providerId: 'amaysim',
    countryCode: 'AU',
    serviceType: 'Australia Prepaid Mobile eSIM (Optus Network)',
    activationMethod: 'amaysim app instant download or emailed QR code',
    newServiceTiming: timing('Initial eSIM download and activation typically takes up to 15 minutes.', 'partially_verified', 15),
    simSwapTiming: timing('SIM replacement via amaysim app typically completes within 15 minutes.', 'partially_verified', 15),
    profileRecoveryModel: 'app_restore',
    reinstallPolicySummary: 'If an amaysim eSIM is deleted, log into the amaysim app or dashboard to request a replacement eSIM profile rather than reusing old QR credentials.',
    sourceUrl: 'https://www.amaysim.com.au/',
    status: 'partially_verified',
  }),

  felix: makePolicy({
    providerId: 'felix',
    countryCode: 'AU',
    serviceType: 'Australia Digital Subscription eSIM (Vodafone Network)',
    activationMethod: 'felix mobile app setup & activation',
    newServiceTiming: timing('Initial app download and activation typically takes up to 15 minutes.', 'partially_verified', 15),
    profileRecoveryModel: 'app_restore',
    reinstallPolicySummary: 'If deleted, request a replacement eSIM inside the felix mobile app (do not expect an old QR to remain reusable).',
    sourceUrl: 'https://felixmobile.com.au/',
    status: 'partially_verified',
  }),

  tpg: makePolicy({
    providerId: 'tpg',
    countryCode: 'AU',
    serviceType: 'Australia Mobile eSIM (TPG / Vodafone Core)',
    activationMethod: 'TPG My Account ("eSIM Swap") & QR profile setup',
    newServiceTiming: timing('Typically 15 minutes, though TPG advises allowing up to 3 hours for backend synchronization.', 'partially_verified', 180),
    simSwapTiming: timing('eSIM Swap typically completes in ~15 minutes (allow up to 3 hours).', 'partially_verified', 180),
    portingTiming: timing('Number transfers take ~3 hours and process only during Australian porting hours (Mon–Fri 8 AM–8 PM AET, Sat 10 AM–6 PM AET).', 'partially_verified', 180),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Deleted TPG eSIM profiles cannot reuse the original setup link; initiate a new eSIM Swap in TPG My Account to generate a fresh QR code.',
    sourceUrl: 'https://www.tpg.com.au/',
    status: 'partially_verified',
  }),

  iinet: makePolicy({
    providerId: 'iinet',
    countryCode: 'AU',
    serviceType: 'Australia Mobile eSIM (TPG / Vodafone Core)',
    activationMethod: 'iiNet Toolbox ("eSIM Swap") & QR profile setup',
    newServiceTiming: timing('Typically 15 minutes (allow up to 3 hours for full synchronization).', 'partially_verified', 180),
    simSwapTiming: timing('eSIM Swap typically completes in ~15 minutes (allow up to 3 hours).', 'partially_verified', 180),
    portingTiming: timing('Number ports take ~3 hours during porting hours (Mon–Fri 8 AM–8 PM AET, Sat 10 AM–6 PM AET).', 'partially_verified', 180),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Deleted iiNet eSIM profiles require triggering a fresh eSIM Swap inside iiNet Toolbox to issue a new QR code.',
    sourceUrl: 'https://www.iinet.net.au/',
    status: 'partially_verified',
  }),

  // ==========================================
  // UNITED STATES
  // ==========================================
  att_us: makePolicy({
    providerId: 'att_us',
    countryCode: 'US',
    serviceType: 'US Wireless Mobile eSIM',
    activationMethod: 'AT&T online BYOD/portal push, device eSIM transfer, or QR activation (Wireless Account Lock off)',
    newServiceTiming: timing('Usually processes within minutes over Wi-Fi, though AT&T notes device activations can occasionally take up to 3 hours.', 'partially_verified', 180, 'https://www.att.com/support/wireless/'),
    portingTiming: unpublishedTiming('Number transfer timing depends on previous carrier Account Number/Number Transfer PIN validation (wireline ports take longer than wireless).', 'https://www.att.com/support/wireless/'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'If an AT&T eSIM is deleted, log into your online account ("Manage my SIM" / "Get a new eSIM") or contact support to issue a fresh profile.',
    sourceUrl: 'https://www.att.com/support/wireless/',
    status: 'partially_verified',
  }),

  tmobile_us: makePolicy({
    providerId: 'tmobile_us',
    countryCode: 'US',
    serviceType: 'US Wireless Mobile eSIM',
    activationMethod: 'T-Life app ("SIM transfer or activation" with IMEI) or carrier portal push',
    newServiceTiming: unpublishedTiming('Usually processes rapidly over Wi-Fi; exact SLA is not published (check T-Life or order confirmation).', 'https://www.t-mobile.com/support'),
    portingTiming: unpublishedTiming('Mobile number ports depend on Account Number & Transfer PIN verification; do not cancel the prior line until completion.', 'https://www.t-mobile.com/support'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'If accidentally deleted, request a new eSIM push to your IMEI through the T-Life app, account dashboard, or T-Mobile support.',
    sourceUrl: 'https://www.t-mobile.com/support',
    status: 'partially_verified',
  }),

  verizon_us: makePolicy({
    providerId: 'verizon_us',
    countryCode: 'US',
    serviceType: 'US Wireless Mobile eSIM',
    activationMethod: 'My Verizon app digital setup or native iOS/Android eSIM transfer',
    newServiceTiming: unpublishedTiming('Usually completes quickly over Wi-Fi; exact activation SLA varies (check My Verizon or order confirmation).', 'https://www.verizon.com/support/'),
    portingTiming: unpublishedTiming('Porting depends on prior carrier transfer PIN validation; wireline ports can take 24–48 hours.', 'https://www.verizon.com/support/'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'If deleted, log into My Verizon or contact Verizon support to push a replacement eSIM profile to your device IMEI.',
    sourceUrl: 'https://www.verizon.com/support/',
    status: 'partially_verified',
  }),

  // ==========================================
  // UNITED KINGDOM
  // ==========================================
  ee_uk: makePolicy({
    providerId: 'ee_uk',
    countryCode: 'GB',
    serviceType: 'UK Mobile eSIM',
    activationMethod: 'EE app / online account replacement eSIM or QR voucher',
    newServiceTiming: timing('Usually activates within minutes to a few hours after downloading the profile over Wi-Fi.', 'partially_verified', 240),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'EE QR packs are single-use. If deleted, request a replacement eSIM in the EE app, or call EE / visit an EE Store with photo ID if locked out of 2FA SMS.',
    sourceUrl: 'https://ee.co.uk/',
    status: 'partially_verified',
  }),

  o2_uk: makePolicy({
    providerId: 'o2_uk',
    countryCode: 'GB',
    serviceType: 'UK Mobile eSIM',
    activationMethod: 'My O2 app / account SIM swap or QR pack',
    newServiceTiming: timing('O2 SIM swaps usually process within minutes, though O2 advises allowing up to 24 hours during busy periods.', 'verified', 1440, 'https://www.o2.co.uk/help/phones-and-devices/esim'),
    simSwapTiming: timing('Processed like a SIM swap: minutes up to 24 hours maximum.', 'verified', 1440, 'https://www.o2.co.uk/help/phones-and-devices/esim'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Deleting an O2 eSIM invalidates that profile token; request a new eSIM SIM swap via My O2, customer support, or an O2 retail store.',
    sourceUrl: 'https://www.o2.co.uk/help/phones-and-devices/esim',
    status: 'verified',
  }),

  vodafone_uk: makePolicy({
    providerId: 'vodafone_uk',
    countryCode: 'GB',
    serviceType: 'UK Mobile eSIM',
    activationMethod: 'My Vodafone account QR generation / TOBi live chat',
    newServiceTiming: timing('Often connects within minutes of scanning, though Vodafone UK advises provisioning can take up to 24 hours.', 'verified', 1440, 'https://www.vodafone.co.uk/help/sim/esim'),
    simSwapTiming: timing('Typically within minutes up to 24 hours.', 'verified', 1440, 'https://www.vodafone.co.uk/help/sim/esim'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'If a Vodafone UK eSIM is deleted, Vodafone generates/emails a new replacement QR code (via My Vodafone or TOBi live chat; old codes cannot be reused).',
    sourceUrl: 'https://www.vodafone.co.uk/help/sim/esim',
    status: 'verified',
  }),

  three_uk: makePolicy({
    providerId: 'three_uk',
    countryCode: 'GB',
    serviceType: 'UK Mobile eSIM',
    activationMethod: 'My3 account / Three app SIM swap or emailed replacement QR code',
    newServiceTiming: timing('Typically minutes up to 2 hours (up to 24 hours max during peak provisioning).', 'verified', 1440, 'https://www.three.co.uk/support/device-support/esim'),
    simSwapTiming: timing('SIM replacement via My3 usually completes in minutes to 2 hours (allow up to 24 hours max).', 'verified', 1440, 'https://www.three.co.uk/support/device-support/esim'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Three UK activation and replacement QR codes are strictly single-use; request a fresh SIM swap QR code in My3 or via Three support if deleted.',
    sourceUrl: 'https://www.three.co.uk/support/device-support/esim',
    status: 'verified',
  }),

  // ==========================================
  // CANADA
  // ==========================================
  rogers_ca: makePolicy({
    providerId: 'rogers_ca',
    countryCode: 'CA',
    serviceType: 'Canada Mobile eSIM',
    activationMethod: 'MyRogers self-serve app or native device eSIM transfer',
    newServiceTiming: timing('Digital eSIM pushes in MyRogers typically activate within minutes.', 'partially_verified', 30, 'https://www.rogers.com/support'),
    portingTiming: timing('Mobile number transfers usually finish within 30 minutes to a few hours (landlines up to 2 business days).', 'partially_verified', 240, 'https://www.rogers.com/support'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Deleted profiles generally require generating a replacement eSIM QR/push via MyRogers or Rogers support.',
    sourceUrl: 'https://www.rogers.com/support',
    status: 'partially_verified',
  }),

  bell_ca: makePolicy({
    providerId: 'bell_ca',
    countryCode: 'CA',
    serviceType: 'Canada Mobile eSIM',
    activationMethod: 'MyBell app / self-serve portal or native device eSIM transfer',
    newServiceTiming: timing('Digital eSIM activations via MyBell typically complete within minutes.', 'partially_verified', 30, 'https://support.bell.ca'),
    portingTiming: unpublishedTiming('Number porting timeline varies by previous carrier release and line type.', 'https://support.bell.ca'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Once downloaded/deleted, original QR codes generally invalidate; generate a new replacement eSIM in MyBell or via Bell support.',
    sourceUrl: 'https://support.bell.ca',
    status: 'partially_verified',
  }),

  telus_ca: makePolicy({
    providerId: 'telus_ca',
    countryCode: 'CA',
    serviceType: 'Canada Mobile eSIM',
    activationMethod: 'MyTELUS self-serve app, native device eSIM transfer, or QR voucher',
    newServiceTiming: timing('Digital eSIM pushes via MyTELUS typically complete within minutes.', 'partially_verified', 30, 'https://www.telus.com/en/support'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'If deleted, request a replacement eSIM in MyTELUS or through TELUS support/retail store.',
    sourceUrl: 'https://www.telus.com/en/support',
    status: 'partially_verified',
  }),

  // ==========================================
  // SINGAPORE
  // ==========================================
  singtel_sg: makePolicy({
    providerId: 'singtel_sg',
    countryCode: 'SG',
    serviceType: 'Singapore Domestic Postpaid / Prepaid Mobile eSIM',
    activationMethod: 'My Singtel app or emailed QR setup',
    newServiceTiming: timing('Postpaid and prepaid Singtel eSIMs generally activate within 1 hour after installation.', 'partially_verified', 60),
    portingTiming: timing('Number port-ins can take 1 to 3 working days.', 'partially_verified', 4320),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Deleting a Singtel eSIM consumes the single-use QR credential; obtain a replacement eSIM via My Singtel app or a Singtel shop.',
    lockoutOrFeeNote: 'A replacement administrative fee may apply when reissuing a deleted Singtel eSIM.',
    sourceUrl: 'https://www.singtel.com/',
    status: 'partially_verified',
  }),

  starhub_sg: makePolicy({
    providerId: 'starhub_sg',
    countryCode: 'SG',
    serviceType: 'Singapore Mobile eSIM',
    activationMethod: 'StarHub App digital onboarding & QR setup',
    newServiceTiming: timing('Typically activates within 2 to 5 minutes of QR scan/profile installation.', 'partially_verified', 15),
    portingTiming: unpublishedTiming('Number port-in timing takes longer than new activation; verify order status in the StarHub App.'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'StarHub QR tokens are consumed once downloaded; toggle the line OFF instead of deleting, or request a replacement via StarHub App/support.',
    lockoutOrFeeNote: 'Replacement eSIM issuance may incur a standard carrier fee.',
    sourceUrl: 'https://www.starhub.com/',
    status: 'partially_verified',
  }),

  m1_sg: makePolicy({
    providerId: 'm1_sg',
    countryCode: 'SG',
    serviceType: 'Singapore Mobile eSIM',
    activationMethod: 'My M1+ app (More > SIM Management) or QR setup',
    profileRecoveryModel: 'unknown',
    reinstallPolicySummary: 'Official M1 activation SLA and profile re-download terms were not published in verified search records; contact M1 support before deleting an installed eSIM.',
    sourceUrl: 'https://www.m1.com.sg/',
    status: 'unverified',
  }),

  // ==========================================
  // NEW ZEALAND
  // ==========================================
  spark_nz: makePolicy({
    providerId: 'spark_nz',
    countryCode: 'NZ',
    serviceType: 'New Zealand Mobile eSIM',
    activationMethod: 'Spark app push notification or Spark QR code setup',
    profileRecoveryModel: 'store_or_support',
    reinstallPolicySummary: 'Spark standard QR codes are typically limited/one-time download; if wiped from device, contact Spark support or visit a Spark store for a replacement profile.',
    sourceUrl: 'https://www.spark.co.nz',
    status: 'partially_verified',
  }),

  one_nz: makePolicy({
    providerId: 'one_nz',
    countryCode: 'NZ',
    serviceType: 'New Zealand Mobile eSIM',
    activationMethod: 'One NZ online order QR / One NZ app or store',
    newServiceTiming: timing('Typically activates in minutes; One NZ advises restarting or contacting support if inactive after 2 hours.', 'partially_verified', 120),
    simSwapTiming: timing('Allow up to 2 hours before escalating a One NZ eSIM switch.', 'partially_verified', 120),
    profileRecoveryModel: 'store_or_support',
    reinstallPolicySummary: 'If deleted after installation, contact One NZ customer care (0800 800 021) or visit a One NZ store for a replacement eSIM.',
    sourceUrl: 'https://one.nz',
    status: 'partially_verified',
  }),

  twodegrees_nz: makePolicy({
    providerId: 'twodegrees_nz',
    countryCode: 'NZ',
    serviceType: 'New Zealand Mobile eSIM',
    activationMethod: '2degrees Customer Care (0800 022 022) or 2degrees store QR code',
    profileRecoveryModel: 'store_or_support',
    reinstallPolicySummary: 'Exact activation SLA is not published in verified records; deleted 2degrees eSIMs require contacting 2degrees support or a retail store for a new QR code.',
    sourceUrl: 'https://www.2degrees.nz',
    status: 'unverified',
  }),

  // ==========================================
  // UAE
  // ==========================================
  eand_ae: makePolicy({
    providerId: 'eand_ae',
    countryCode: 'AE',
    serviceType: 'UAE Mobile eSIM',
    activationMethod: 'etisalat UAE app (UAE Pass / facial verification) or QR code',
    newServiceTiming: unpublishedTiming('Requires UAE Pass / eKYC verification; exact SLA depends on KYC approval.'),
    profileRecoveryModel: 'app_restore',
    reinstallPolicySummary: 'If deleted or device-reset, request a replacement/switch to eSIM via the etisalat UAE app or an e& business center (replacement fee may apply).',
    lockoutOrFeeNote: 'Standard e& documentation notes an eSIM replacement fee (~AED 25 + VAT) may apply unless waived.',
    sourceUrl: 'https://www.eand.ae',
    status: 'partially_verified',
  }),

  du_ae: makePolicy({
    providerId: 'du_ae',
    countryCode: 'AE',
    serviceType: 'UAE Mobile eSIM',
    activationMethod: 'du App digital onboarding, UAE Pass eKYC, or QR code',
    profileRecoveryModel: 'app_restore',
    reinstallPolicySummary: 'Exact du activation SLA is unpublished in verified records; check the du App or visit a du store before removing an installed profile.',
    sourceUrl: 'https://www.du.ae',
    status: 'unverified',
  }),

  // ==========================================
  // GERMANY
  // ==========================================
  telekom_de: makePolicy({
    providerId: 'telekom_de',
    countryCode: 'DE',
    serviceType: 'Germany Mobile eSIM',
    activationMethod: 'Telekom Kundencenter / MeinMagenta app eSIM profile download',
    newServiceTiming: timing('Registration often completes within minutes, though Telekom provisioning can take up to 24 hours.', 'partially_verified', 1440),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Original Telekom QR vouchers cannot be rescanned once deleted; order an eSIM replacement (Ersatzkarte / Profil-Reset) inside Telekom Kundencenter.',
    sourceUrl: 'https://www.telekom.de',
    status: 'partially_verified',
  }),

  vodafone_de: makePolicy({
    providerId: 'vodafone_de',
    countryCode: 'DE',
    serviceType: 'Germany Mobile eSIM',
    activationMethod: 'MeinVodafone portal QR code voucher or Vodafone Shop',
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Deleting a Vodafone Germany eSIM unlinks the voucher; request a replacement download in MeinVodafone (or with ID at a Vodafone Shop if SMS 2FA is unavailable).',
    sourceUrl: 'https://www.vodafone.de',
    status: 'partially_verified',
  }),

  o2_de: makePolicy({
    providerId: 'o2_de',
    countryCode: 'DE',
    serviceType: 'Germany Mobile eSIM',
    activationMethod: 'Mein O2 portal / app (SIM-Karten verwalten + SMS TAN)',
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Deleting an O2 Germany eSIM deactivates that digital slot; generate a replacement eSIM (Ersatz-eSIM) in Mein O2.',
    sourceUrl: 'https://www.o2online.de',
    status: 'partially_verified',
  }),

  // ==========================================
  // FRANCE
  // ==========================================
  orange_fr: makePolicy({
    providerId: 'orange_fr',
    countryCode: 'FR',
    serviceType: 'France Mobile eSIM',
    activationMethod: 'Orange Espace Client QR delivery / activation',
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Orange QR codes are single-installation; once deleted, order a replacement eSIM in Espace Client or contact Orange support.',
    sourceUrl: 'https://www.orange.fr',
    status: 'partially_verified',
  }),

  sfr_fr: makePolicy({
    providerId: 'sfr_fr',
    countryCode: 'FR',
    serviceType: 'France Mobile eSIM',
    activationMethod: 'SFR Espace Client / RED & Moi app QR profile setup',
    simSwapTiming: timing('Switching from a physical SIM to an eSIM typically takes up to 1 hour.', 'partially_verified', 60),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'SFR advises never deleting the eSIM profile; if removed, a full SIM-to-eSIM replacement request in Espace Client is required.',
    sourceUrl: 'https://assistance.sfr.fr/',
    status: 'partially_verified',
  }),

  bouygues_fr: makePolicy({
    providerId: 'bouygues_fr',
    countryCode: 'FR',
    serviceType: 'France Mobile eSIM',
    activationMethod: 'Bouygues Telecom Espace Client QR profile download',
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Exact activation timeframe is unpublished in verified records; deleting the profile generally requires ordering a replacement eSIM via Espace Client or support.',
    sourceUrl: 'https://www.bouyguestelecom.fr/',
    status: 'partially_verified',
  }),

  free_fr: makePolicy({
    providerId: 'free_fr',
    countryCode: 'FR',
    serviceType: 'France Mobile eSIM',
    activationMethod: 'Free Espace Abonné (Ma SIM > Ma eSIM) + confirmation code',
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Free Mobile QR codes are single-use; after uninstalling, order a renewed eSIM inside Espace Abonné (a ~€10 replacement fee typically applies).',
    lockoutOrFeeNote: 'Replacement eSIMs in Free Espace Abonné typically carry an issuance fee (~€10).',
    sourceUrl: 'https://mobile.free.fr/',
    status: 'partially_verified',
  }),

  // ==========================================
  // JAPAN
  // ==========================================
  docomo_jp: makePolicy({
    providerId: 'docomo_jp',
    countryCode: 'JP',
    serviceType: 'Japan Mobile eSIM (DOCOMO / ahamo / irumo)',
    activationMethod: 'DOCOMO online portal eSIM issue + eKYC verification',
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'DOCOMO eSIM profiles cannot be reused once deleted; request an eSIM Reissue (eSIM再発行) online or at a Docomo Shop (reissue fee may apply).',
    sourceUrl: 'https://www.docomo.ne.jp/english/',
    status: 'partially_verified',
  }),

  au_jp: makePolicy({
    providerId: 'au_jp',
    countryCode: 'JP',
    serviceType: 'Japan Mobile eSIM (au / KDDI)',
    activationMethod: 'My au portal / eSIM app setup',
    profileRecoveryModel: 'unknown',
    reinstallPolicySummary: 'Exact au activation SLA is unpublished in verified English docs; request an official profile reissue via My au before removing any installed profile.',
    sourceUrl: 'https://www.au.com/english/',
    status: 'unverified',
  }),

  softbank_jp: makePolicy({
    providerId: 'softbank_jp',
    countryCode: 'JP',
    serviceType: 'Japan Mobile eSIM',
    activationMethod: 'My SoftBank online portal / SoftBank Shop',
    profileRecoveryModel: 'unknown',
    reinstallPolicySummary: 'Exact SoftBank activation SLA is unpublished in verified English docs; profile removal requires reissuance via My SoftBank or a SoftBank shop.',
    sourceUrl: 'https://www.softbank.jp/en/mobile/',
    status: 'unverified',
  }),

  rakuten_jp: makePolicy({
    providerId: 'rakuten_jp',
    countryCode: 'JP',
    serviceType: 'Japan Mobile eSIM',
    activationMethod: 'my Rakuten Mobile app QR / instant provisioning',
    profileRecoveryModel: 'app_restore',
    reinstallPolicySummary: 'Rakuten Mobile allows applying for a free eSIM reissue directly through the my Rakuten Mobile app.',
    sourceUrl: 'https://network.mobile.rakuten.co.jp/assets/en/',
    status: 'partially_verified',
  }),

  // ==========================================
  // SOUTH KOREA
  // ==========================================
  skt_kr: makePolicy({
    providerId: 'skt_kr',
    countryCode: 'KR',
    serviceType: 'South Korea Domestic / Visitor eSIM',
    activationMethod: 'T World / T Direct Shop eSIM download or airport QR setup',
    newServiceTiming: timing('Domestic self-activations / re-registrations typically operate within South Korean business hours (Mon–Sat 08:00–20:00 KST, excluding Sun/holidays).', 'partially_verified'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'SK Telecom eSIM profiles cannot be re-downloaded after deletion; an eSIM reissue via T World / support is required (reissue fee ~2,750 KRW typically applies).',
    lockoutOrFeeNote: 'Domestic self-activation operating hours and ~2,750 KRW reissue fee may apply.',
    sourceUrl: 'https://www.tworld.co.kr',
    status: 'partially_verified',
  }),

  kt_kr: makePolicy({
    providerId: 'kt_kr',
    countryCode: 'KR',
    serviceType: 'South Korea Domestic / Visitor eSIM',
    activationMethod: 'KT online / roaming portal eSIM issue',
    newServiceTiming: timing('Domestic self-activations generally follow Korean operating hours (Mon–Sat 08:00–20:00 KST, excluding Sun/holidays).', 'partially_verified'),
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Once a KT eSIM profile is deleted, the activation token expires; contact KT customer care or reapply (small reissue fee may apply).',
    sourceUrl: 'https://www.kt.com',
    status: 'partially_verified',
  }),

  lguplus_kr: makePolicy({
    providerId: 'lguplus_kr',
    countryCode: 'KR',
    serviceType: 'South Korea Domestic / Traveler eSIM',
    activationMethod: 'LG U+ traveler/customer portal QR setup',
    profileRecoveryModel: 'replacement_required',
    reinstallPolicySummary: 'Deleting an LG U+ eSIM terminates the local profile; a reissue request through LG U+ support/portal is required (standard fee ~2,750 KRW typically applies).',
    sourceUrl: 'https://www.lguplus.com',
    status: 'partially_verified',
  }),

  // ==========================================
  // INTERNATIONAL TRAVEL eSIM PROVIDERS
  // ==========================================
  airalo: makePolicy({
    providerId: 'airalo',
    countryCode: 'GLOBAL',
    serviceType: 'International Travel Data eSIM',
    activationMethod: 'Airalo app direct install, QR code scan, or manual SM-DP+ setup on Wi-Fi',
    newServiceTiming: timing('Downloads over Wi-Fi; activation depends on individual package Activation Policy (most start upon connecting to a supported destination network; some packages start immediately upon installation).', 'partially_verified', undefined, 'https://www.airalo.com/help'),
    travelActivationTrigger: 'Check Details > Activation Policy inside your Airalo app: most packages activate when reaching a supported destination network, while certain packages start validity immediately on installation.',
    requiresDestinationArrival: 'varies_by_plan',
    profileRecoveryModel: 'redownload_or_app',
    reinstallPolicySummary: 'Legacy Airalo eSIM profiles generally cannot be re-downloaded once deleted (disable the line instead). Newer Airalo app workflows support in-app reinstallation; verify your package in Airalo > My eSIMs before deleting.',
    sourceUrl: 'https://www.airalo.com/help',
    status: 'partially_verified',
  }),

  holafly: makePolicy({
    providerId: 'holafly',
    countryCode: 'GLOBAL',
    serviceType: 'International Travel Data eSIM',
    activationMethod: 'Holafly app installation or confirmation-email QR code over Wi-Fi',
    newServiceTiming: timing('Standard daily travel plans install over Wi-Fi ahead of travel and start validity upon connecting to a local network at the destination (monthly/annual subscriptions follow their billing cycle).', 'partially_verified', undefined, 'https://esim.holafly.com/help-center/'),
    travelActivationTrigger: 'Standard daily travel plans activate on destination arrival with Data Roaming ON (monthly/annual subscriptions renew on billing cycle); verify your plan type in Holafly Help Center.',
    requiresDestinationArrival: 'varies_by_plan',
    profileRecoveryModel: 'redownload_or_app',
    reinstallPolicySummary: 'Deleting a Holafly eSIM does not cancel your plan; you can usually reinstall using the QR code / manual details in your confirmation email or Holafly account (verify with Holafly support first).',
    sourceUrl: 'https://esim.holafly.com/help-center/',
    status: 'partially_verified',
  }),

  saily: makePolicy({
    providerId: 'saily',
    countryCode: 'GLOBAL',
    serviceType: 'International Travel Data eSIM',
    activationMethod: 'Saily mobile app 1-click install or QR scan over Wi-Fi',
    newServiceTiming: timing('Installs via Saily app before departure; plan activates when arriving at destination and connecting to a supported partner network.', 'partially_verified', undefined, 'https://support.saily.com'),
    travelActivationTrigger: 'Activates automatically when arriving at destination with Data Roaming enabled (install beforehand over Wi-Fi).',
    requiresDestinationArrival: true,
    profileRecoveryModel: 'redownload_or_app',
    reinstallPolicySummary: 'Saily app-based profiles can generally be re-installed from the Saily app after removal; confirm inside Saily Help before deleting.',
    sourceUrl: 'https://support.saily.com',
    status: 'partially_verified',
  }),

  nomad: makePolicy({
    providerId: 'nomad',
    countryCode: 'GLOBAL',
    serviceType: 'International Travel Data eSIM',
    activationMethod: 'Nomad app direct install or emailed QR / SM-DP+ code',
    newServiceTiming: unpublishedTiming('Activation trigger and timing vary by Nomad partner package; check your Nomad Manage page or welcome email.', 'https://help.getnomad.app/'),
    travelActivationTrigger: 'Varies by Nomad partner plan — check whether your plan requires destination arrival or manual activation in the Nomad Manage page.',
    requiresDestinationArrival: 'varies_by_plan',
    profileRecoveryModel: 'unknown',
    reinstallPolicySummary: 'Reinstallability depends on the underlying Nomad eSIM partner; check your Nomad Manage page or 24/7 in-app Live Chat before deleting an installed profile.',
    sourceUrl: 'https://help.getnomad.app/',
    status: 'unverified',
  }),

  ubigi: makePolicy({
    providerId: 'ubigi',
    countryCode: 'GLOBAL',
    serviceType: 'International Travel Data eSIM',
    activationMethod: 'Ubigi app one-tap eSIM profile or QR code',
    newServiceTiming: timing('Profile installs over Wi-Fi; SmartStart data plans activate upon connecting to a covered destination network (verify individual Ubigi plan terms).', 'partially_verified', undefined, 'https://ubigi.com/help/'),
    travelActivationTrigger: 'Reusable Ubigi profile connects on arrival at supported destinations (self-care portal ubigi.me works free without balance).',
    requiresDestinationArrival: 'varies_by_plan',
    profileRecoveryModel: 'redownload_or_app',
    reinstallPolicySummary: 'Ubigi profiles can generally be deleted and re-downloaded/reinstalled via the Ubigi app under your account, though checking Ubigi Help first is recommended.',
    sourceUrl: 'https://ubigi.com/help/',
    status: 'partially_verified',
  }),

  // ==========================================
  // SPECIAL FALLBACK RECORDS
  // ==========================================
  other: makePolicy({
    providerId: 'other',
    countryCode: 'OTHER',
    serviceType: 'Other / Unlisted Carrier or Travel eSIM',
    activationMethod: 'Check provider welcome email, app, or QR setup confirmation',
    profileRecoveryModel: 'unknown',
    reinstallPolicySummary: SAFE_DEFAULT_DELETE_WARNING,
    status: 'unverified',
  }),

  unknown: makePolicy({
    providerId: 'unknown',
    countryCode: 'OTHER',
    serviceType: 'Unidentified eSIM Provider',
    activationMethod: 'Check order confirmation email or SIM label in phone settings to identify provider',
    profileRecoveryModel: 'unknown',
    reinstallPolicySummary: SAFE_DEFAULT_DELETE_WARNING,
    status: 'not_available',
  }),
};

export function getActivationPolicyByProviderId(
  providerId?: string | null
): ProviderActivationPolicy {
  const key = (providerId || 'unknown').toLowerCase();
  return PROVIDER_ACTIVATION_POLICIES[key] || PROVIDER_ACTIVATION_POLICIES.other;
}

export function getTimingRuleForProcess(
  policy: ProviderActivationPolicy,
  processType?: ActivationProcessType | string
): { label: string; rule: ActivationTimingRule } {
  switch (processType) {
    case 'number_port':
      return { label: 'Number transfer / port', rule: policy.portingTiming };
    case 'sim_swap':
      return { label: 'SIM-to-eSIM replacement / swap', rule: policy.simSwapTiming };
    case 'new_service':
    case 'travel_esim':
    default:
      return { label: 'New service / travel activation', rule: policy.newServiceTiming };
  }
}
