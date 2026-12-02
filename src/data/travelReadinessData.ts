import {
  DeviceBrand,
  PurchaseRegionId,
  ReadinessStatus,
  ReadinessWarning,
  TravelOS,
  TravelReadinessScenario,
  TravelReadinessState,
  TravelTripDetails,
} from '../types';
import { getCountryName } from './countriesData';
import { getProviderById } from './providerData';
import {
  getDisplayModelName,
  getOsMenuPaths,
  getTravelProviderInfo,
} from './travelModeData';

export const DEFAULT_READINESS_STATE: TravelReadinessState = {
  purchaseRegion: '',
  regionalVariant: '',
  eidCheck: 'not_checked',
  addEsimCheck: 'not_checked',
  carrierLockCheck: 'not_checked',
  internetStatus: 'not_checked',
  understandsInternetNeed: false,
  installMethod: 'not_selected',
  profileInSettings: 'not_checked',
  acknowledgedProfileWarning: false,
  reviewedProviderGuide: 'not_checked',
  understandsInstallVsActivation: false,
  confirmedValidityTiming: 'not_checked',
  confirmedDestinationCoverage: 'not_checked',
};

export interface PurchaseRegionOption {
  id: PurchaseRegionId;
  label: string;
  iosHardwareNote: string;
  androidHardwareNote: string;
}

export const PURCHASE_REGION_OPTIONS: PurchaseRegionOption[] = [
  {
    id: 'AU',
    label: 'Australia / New Zealand',
    iosHardwareNote:
      'iPhones sold in Australia/NZ commonly include a physical nano-SIM tray plus eSIM support on eSIM-capable generations, but always verify your exact Model Number, EID, and Add eSIM menu.',
    androidHardwareNote:
      'Most recent flagship Android phones sold unlocked in Australia/NZ support eSIM, though carrier-branded or budget variants can differ—confirm EID and Add eSIM on the device.',
  },
  {
    id: 'US',
    label: 'United States',
    iosHardwareNote:
      'iPhone 14 and newer sold in the United States use eSIM-only hardware (no physical SIM tray). Earlier models combine physical SIM + eSIM. Confirm carrier unlock status carefully if financed through a US carrier.',
    androidHardwareNote:
      'US carrier-sold Android models often have SIM locks or carrier-specific firmware that affects eSIM menus. Verify both EID/Add eSIM and carrier-unlock status.',
  },
  {
    id: 'GB_EU',
    label: 'United Kingdom / Europe',
    iosHardwareNote:
      'iPhones sold in the UK and Europe generally provide physical SIM + eSIM on supported generations; confirm exact model number, EID, and Carrier Lock status on your phone.',
    androidHardwareNote:
      'European Android variants vary by sub-model and retailer firmware. Verify *#06# EID and Add eSIM directly in Settings.',
  },
  {
    id: 'JP',
    label: 'Japan',
    iosHardwareNote:
      'iPhones sold in Japan typically include physical SIM + eSIM on supported generations, with regional model identifiers. Verify EID and Carrier Lock ("No SIM restrictions").',
    androidHardwareNote:
      'Japan-market Android models (e.g., Docomo/au/SoftBank variants) frequently differ in eSIM firmware and SIM lock rules. Check EID and confirm unlocked status.',
  },
  {
    id: 'CA',
    label: 'Canada',
    iosHardwareNote:
      'iPhones sold in Canada generally provide physical SIM + eSIM on supported generations and are sold unlocked under Canadian rules, though you should still verify Carrier Lock and EID.',
    androidHardwareNote:
      'Verify exact model variant and EID in Settings; carrier software builds can relocate eSIM menus.',
  },
  {
    id: 'CN',
    label: 'Mainland China',
    iosHardwareNote:
      'Important regional hardware difference: Many iPhone models sold in Mainland China (for example, dual nano-SIM variants such as iPhone 15 Pro A3104) are built with dual physical SIM trays and do NOT include eSIM hardware. Always verify your exact Model Number, *#06# EID, and whether Add eSIM exists in Settings rather than assuming compatibility.',
    androidHardwareNote:
      'Many Android phones sold for Mainland China omit eSIM hardware or disable eSIM in domestic firmware. Always verify *#06# EID and the Add eSIM menu directly on the handset.',
  },
  {
    id: 'HK_MO',
    label: 'Hong Kong / Macau',
    iosHardwareNote:
      'Hardware differs by exact iPhone model: several iPhone models sold in Hong Kong and Macau use dual physical SIM trays without eSIM, while certain specific models (such as iPhone XS, 12 mini, 13 mini, or SE variants) support eSIM. Check your exact Model Number, EID, and Add eSIM menu.',
    androidHardwareNote:
      'Hong Kong and Macau Android variants sometimes use dual physical SIM hardware without eSIM support. Verify EID (*#06#) and Add eSIM in Settings.',
  },
  {
    id: 'OTHER',
    label: 'Other Country / Region',
    iosHardwareNote:
      'iPhone SIM hardware configurations vary by sales region and exact model number. Confirm your Model Number against Apple’s official specs and verify EID + Add eSIM directly on your phone.',
    androidHardwareNote:
      'Android eSIM support depends on exact regional sub-model, carrier firmware, and OS build. Verify EID (*#06#) and Add eSIM directly in device Settings.',
  },
];

export interface RegionalVariantPreset {
  id: string;
  label: string;
  region: PurchaseRegionId;
  os: TravelOS;
  note: string;
  knownNoEsimHardware?: boolean;
}

export const REGIONAL_VARIANT_PRESETS: RegionalVariantPreset[] = [
  {
    id: 'iphone_15_pro_a2848_us',
    label: 'iPhone 15 Pro — A2848 (US, eSIM-only hardware)',
    region: 'US',
    os: 'ios',
    note: 'US variant with dual active eSIM hardware (no physical SIM tray). Still requires manual carrier-unlock check.',
  },
  {
    id: 'iphone_15_pro_a3102_global',
    label: 'iPhone 15 Pro — A3102 (Australia / UK / EU / Global)',
    region: 'AU',
    os: 'ios',
    note: 'International variant typically built with 1 physical nano-SIM + eSIM. Verify EID and Carrier Lock manually.',
  },
  {
    id: 'iphone_15_pro_a3101_jp_ca',
    label: 'iPhone 15 Pro — A3101 (Japan / Canada / select regions)',
    region: 'JP',
    os: 'ios',
    note: 'Regional variant typically combining physical nano-SIM + eSIM. Verify EID and Carrier Lock on the phone.',
  },
  {
    id: 'iphone_15_pro_a3104_cn_hk',
    label: 'iPhone 15 Pro — A3104 (Mainland China / HK / Macau dual physical SIM)',
    region: 'CN',
    os: 'ios',
    note: 'Documented dual nano-SIM hardware variant without eSIM support. Verify on device via *#06# and Apple model specs.',
    knownNoEsimHardware: true,
  },
  {
    id: 'samsung_global_esim',
    label: 'Samsung Galaxy Global / International Unlocked Variant',
    region: 'AU',
    os: 'android',
    note: 'Many global flagship Galaxy models include eSIM, though exact availability depends on sub-model suffix and firmware.',
  },
  {
    id: 'samsung_regional_no_esim',
    label: 'Samsung Galaxy Mainland China / HK / Carrier-Restricted Variant',
    region: 'CN',
    os: 'android',
    note: 'Several regional Samsung Galaxy sub-models omit eSIM in hardware or software. Confirm EID and SIM manager > Add eSIM on device.',
  },
  {
    id: 'pixel_regional',
    label: 'Google Pixel Regional / Carrier Variant',
    region: 'US',
    os: 'android',
    note: 'Pixel eSIM availability and SIM lock policies vary by region and carrier purchase channel. Verify EID and SIM status.',
  },
];

export const READINESS_STATUS_LABELS: Record<ReadinessStatus, string> = {
  verified: 'Verified by user',
  not_checked: 'Not checked',
  needs_verification: 'Needs verification',
  incompatible: 'Confirmed incompatible',
};

export interface OfficialReferenceLink {
  label: string;
  url: string;
  description: string;
}

export function getOfficialReferences(trip: TravelTripDetails): OfficialReferenceLink[] {
  const refs: OfficialReferenceLink[] = [];

  if (trip.os === 'ios' || trip.deviceBrand === 'apple') {
    refs.push(
      {
        label: 'Apple Official: About eSIM on iPhone',
        url: 'https://support.apple.com/en-us/118669',
        description: 'Official Apple documentation covering eSIM setup and regional iPhone hardware differences.',
      },
      {
        label: 'Apple Official: Identify your iPhone model',
        url: 'https://support.apple.com/en-us/108044',
        description: 'Cross-check your exact A-number Model Number to verify regional SIM hardware.',
      }
    );
  } else if (trip.deviceBrand === 'samsung') {
    refs.push({
      label: 'Samsung Official: Using eSIM on Galaxy devices',
      url: 'https://www.samsung.com/us/support/answer/ANS00089105/',
      description: 'Official Samsung SIM manager documentation (features vary by country and carrier).',
    });
  } else if (trip.deviceBrand === 'google') {
    refs.push({
      label: 'Google Official: Use eSIM on Pixel phone',
      url: 'https://support.google.com/pixelphone/answer/9449293',
      description: 'Official Google Pixel dual-SIM and eSIM setup instructions.',
    });
  } else {
    refs.push({
      label: 'Android Help: Manage SIMs & eSIM',
      url: 'https://support.google.com/android/',
      description: 'Check your exact phone manufacturer’s official specification sheet for your regional sub-model.',
    });
  }

  const providerId = trip.travelProviderId;
  if (providerId && providerId !== 'not_decided' && providerId !== 'other') {
    const providerMeta = getProviderById(providerId);
    if (providerMeta.supportWebsite) {
      refs.push({
        label: `${providerMeta.providerName} Official Support & Compatibility`,
        url: providerMeta.supportWebsite,
        description: `Verify ${providerMeta.providerName}’s official supported-device list, country coverage, and activation timing.`,
      });
    }
  }

  return refs;
}

export interface ReadinessEvaluationResult {
  checkAStatus: ReadinessStatus;
  checkBStatus: ReadinessStatus;
  checkCStatus: ReadinessStatus;
  checkDStatus: ReadinessStatus;
  overallStatus: ReadinessStatus;
  verifiedCount: number;
  checkAWarnings: ReadinessWarning[];
  checkBWarnings: ReadinessWarning[];
  checkCWarnings: ReadinessWarning[];
  checkDWarnings: ReadinessWarning[];
}

export function evaluateReadiness(
  trip: TravelTripDetails,
  state: TravelReadinessState
): ReadinessEvaluationResult {
  const isIos = trip.os === 'ios';
  const modelName = getDisplayModelName(trip);
  const homeCountry = getCountryName(trip.homeCountryCode) || 'your home country';
  const destination = getCountryName(trip.destinationCountryCode) || 'your destination';
  const provider = getTravelProviderInfo(trip);
  const providerRef = provider.isNamed ? provider.displayName : 'your travel eSIM provider';
  const paths = getOsMenuPaths(trip.os, trip.deviceBrand);

  // =========================================================================
  // CHECK A: DEVICE COMPATIBILITY
  // =========================================================================
  const checkAWarnings: ReadinessWarning[] = [];
  let checkAStatus: ReadinessStatus = 'not_checked';

  const variantTrimmed = state.regionalVariant.trim();
  const variantLower = variantTrimmed.toLowerCase();
  const isKnownNoEsimVariant =
    variantLower.includes('a3104') ||
    variantLower.includes('a2892') ||
    variantLower.includes('a2896') ||
    variantLower.includes('a2635') ||
    variantLower.includes('a2645') ||
    variantLower.includes('dual physical sim');

  const selectedRegionMeta = PURCHASE_REGION_OPTIONS.find(
    (r) => r.id === state.purchaseRegion
  );
  const isCarrierRoamingOnly = trip.connectionMethod === 'carrier_roaming';
  const hardwareConfirmedMissing =
    state.eidCheck === 'not_visible' || state.addEsimCheck === 'missing';
  const carrierLocked = !isCarrierRoamingOnly && state.carrierLockCheck === 'locked';

  if (carrierLocked) {
    checkAStatus = 'incompatible';
    checkAWarnings.push({
      id: 'warn-carrier-locked',
      severity: 'critical',
      title: 'Device is carrier-locked',
      message: `A carrier-locked ${modelName}${variantTrimmed ? ` (${variantTrimmed})` : ''} cannot activate a separate travel eSIM from ${providerRef}.`,
      detail: `Contact your carrier in ${homeCountry} to request an official unlock before purchasing or attempting to install a travel eSIM, or review your existing carrier’s international roaming option instead.`,
    });
  } else if (
    hardwareConfirmedMissing ||
    (isKnownNoEsimVariant &&
      (state.purchaseRegion === 'CN' ||
        state.purchaseRegion === 'HK_MO' ||
        variantLower.includes('a3104') ||
        variantLower.includes('a2892') ||
        variantLower.includes('a2896') ||
        variantLower.includes('a2635') ||
        variantLower.includes('a2645')))
  ) {
    checkAStatus = 'incompatible';
    const regionLabel = selectedRegionMeta?.label || 'the selected purchase region';
    checkAWarnings.push({
      id: 'warn-no-esim-hardware',
      severity: 'critical',
      title: `Confirmed eSIM hardware incompatibility${variantTrimmed ? `: ${variantTrimmed}` : ''}`,
      message: isKnownNoEsimVariant
        ? `Confirmed model-specific incompatibility for ${modelName} (${variantTrimmed}${selectedRegionMeta ? `, ${regionLabel}` : ''}): this specific regional hardware variant uses dual physical nano-SIM trays without eSIM hardware (no EID or Add eSIM option).`
        : `Based on your manual device check (${state.eidCheck === 'not_visible' ? 'no EID displayed on *#06#' : 'no Add eSIM option available'}), this specific ${modelName}${variantTrimmed ? ` (${variantTrimmed})` : ''} variant does not support travel eSIM installation.`,
      detail:
        'This finding applies to this specific hardware variant—not all phones of this brand or region. Consider a local physical SIM at your destination, a portable Wi-Fi hotspot, or checking your home carrier’s international roaming plan.',
    });
  } else {
    const anyASelected =
      Boolean(state.purchaseRegion) ||
      Boolean(variantTrimmed) ||
      state.eidCheck !== 'not_checked' ||
      state.addEsimCheck !== 'not_checked' ||
      state.carrierLockCheck !== 'not_checked';

    const allAVerified =
      Boolean(state.purchaseRegion) &&
      state.eidCheck === 'visible' &&
      state.addEsimCheck === 'available' &&
      (isCarrierRoamingOnly || state.carrierLockCheck === 'unlocked');

    if (allAVerified) {
      checkAStatus = 'verified';
    } else if (anyASelected) {
      checkAStatus = 'needs_verification';
    } else {
      checkAStatus = 'not_checked';
    }

    if (checkAStatus !== 'verified') {
      const regionHardwareNote = selectedRegionMeta
        ? isIos
          ? selectedRegionMeta.iosHardwareNote
          : selectedRegionMeta.androidHardwareNote
        : undefined;

      checkAWarnings.push({
        id: 'warn-regional-unconfirmed',
        severity: 'caution',
        title: selectedRegionMeta
          ? `Verify exact ${modelName} model for ${selectedRegionMeta.label}${variantTrimmed ? ` (${variantTrimmed})` : ''}`
          : 'Exact regional compatibility not yet confirmed — verify with manufacturer or carrier',
        message: selectedRegionMeta
          ? `Compatibility for ${modelName}${variantTrimmed ? ` (${variantTrimmed})` : ''} purchased in ${selectedRegionMeta.label} depends on the exact model number and firmware. Verify the exact model with your manufacturer or carrier, dial *#06# for a 32-digit EID, and confirm "Add eSIM" appears in Settings.`
          : `Compatibility depends on your device’s country/region of purchase and exact model number. Select your purchase region above and verify your exact ${modelName} model variant with the manufacturer or carrier before buying a travel eSIM.`,
        detail: regionHardwareNote
          ? `${regionHardwareNote} Check exact Model Number at ${paths.modelCheck} and verify EID (*#06#) + ${paths.esimMenu}.`
          : `Check exact Model Number at ${paths.modelCheck}, dial *#06# to confirm a 32-digit EID, and verify "Add eSIM" in ${paths.esimMenu}.`,
      });
    }

    if (!isCarrierRoamingOnly && state.carrierLockCheck === 'unsure') {
      checkAWarnings.push({
        id: 'warn-carrier-lock-unsure',
        severity: 'caution',
        title: 'Carrier-lock status still needs confirmation',
        message: `Confirm whether your ${modelName} is unlocked before buying a separate travel eSIM.`,
        detail: isIos
          ? `Open ${paths.carrierLockCheck} and verify it says "No SIM restrictions".`
          : `Confirm unlock status via ${paths.carrierLockCheck} or directly with the carrier/retailer in ${homeCountry}.`,
      });
    }
  }

  // Always include concise BLUE general regional information explaining hardware variation
  checkAWarnings.push({
    id: 'info-regional-hardware-variation',
    severity: 'info',
    title: 'Why regional hardware variants differ under the same marketing name',
    message: isIos
      ? `Phones sharing the same marketing name (such as ${modelName}) are manufactured in different regional model numbers (A-numbers)—for example, US iPhone 14+ models are eSIM-only, many international models include physical SIM + eSIM, and certain Mainland China, Hong Kong, or Macau models use dual physical SIM trays without eSIM.`
      : `Android phones with the same marketing name (such as ${modelName}) can differ by country of purchase, sub-model suffix, carrier firmware, and Android version. Neither brand nor country guarantees eSIM support across every variant.`,
    detail:
      'A web browser cannot inspect internal hardware, EID, or carrier lock. Always verify the exact model identifier on your handset alongside the manufacturer and provider reference links below.',
  });

  // =========================================================================
  // CHECK B: INTERNET READINESS
  // =========================================================================
  const checkBWarnings: ReadinessWarning[] = [];
  let checkBStatus: ReadinessStatus = 'not_checked';

  if (state.internetStatus === 'no_internet') {
    checkBStatus = 'needs_verification';
    checkBWarnings.push({
      id: 'warn-no-internet',
      severity: 'critical',
      title: 'Internet connection is required to download an eSIM',
      message:
        'An eSIM cannot be downloaded or installed completely offline. Your phone must connect to the provider’s SM-DP+ server over a stable internet connection during installation.',
      detail:
        'Connect to trusted home or hotel Wi-Fi (or a reliable hotspot) before attempting QR, app, or manual eSIM installation.',
    });
  } else if (state.internetStatus === 'airport_or_weak') {
    checkBStatus = 'needs_verification';
    checkBWarnings.push({
      id: 'warn-weak-airport-wifi',
      severity: 'caution',
      title: 'Avoid relying on airport or unstable public Wi-Fi for eSIM setup',
      message:
        'Public airport Wi-Fi frequently uses captive login portals, firewalls, or intermittent bandwidth that can interrupt an eSIM download mid-way and cause installation errors.',
      detail:
        'Whenever your provider supports pre-departure installation, install your travel eSIM over stable home Wi-Fi before leaving for the airport.',
    });
  } else if (
    (state.internetStatus === 'stable_wifi' || state.internetStatus === 'reliable_other') &&
    state.understandsInternetNeed
  ) {
    checkBStatus = 'verified';
    checkBWarnings.push({
      id: 'info-internet-ready',
      severity: 'info',
      title: 'Stable connection confirmed for download',
      message:
        'Keep any VPN or restrictive firewall paused during eSIM download if your provider recommends it, and stay connected until installation completes.',
    });
  } else if (state.internetStatus !== 'not_checked' || state.understandsInternetNeed) {
    checkBStatus = 'needs_verification';
    checkBWarnings.push({
      id: 'warn-internet-confirm',
      severity: 'caution',
      title: 'Confirm internet readiness before departure',
      message:
        'Confirm both your connection stability and that you understand why internet is required before starting eSIM installation.',
    });
  }

  // =========================================================================
  // CHECK C: INSTALLATION READINESS
  // =========================================================================
  const checkCWarnings: ReadinessWarning[] = [];
  let checkCStatus: ReadinessStatus = 'not_checked';

  if (state.profileInSettings === 'missing' || state.profileInSettings === 'error') {
    checkCStatus = 'needs_verification';
    checkCWarnings.push({
      id: 'warn-profile-missing-error',
      severity: 'critical',
      title:
        state.profileInSettings === 'missing'
          ? 'eSIM profile does not appear in device settings'
          : 'Installation error occurred during setup',
      message:
        'If you scanned a QR code or ran in-app setup and the eSIM profile does not appear in your SIM list (or showed an error), stop and check connectivity, carrier lock, and whether the code was already consumed before retrying.',
      detail: `Do NOT delete any partially installed profile and do NOT assume a QR code can be scanned twice—contact ${providerRef} with your order number if the profile is missing after a device restart.`,
    });
  } else if (
    state.installMethod !== 'not_selected' &&
    state.profileInSettings === 'appears' &&
    state.acknowledgedProfileWarning
  ) {
    checkCStatus = 'verified';
    checkCWarnings.push({
      id: 'info-install-verified',
      severity: 'info',
      title: 'Profile present in settings—do not delete it',
      message: `Your travel eSIM profile appears in ${paths.esimMenu}. Label it clearly (for example, "Travel – ${destination}") and keep it intact.`,
    });
  } else if (
    state.installMethod !== 'not_selected' ||
    state.profileInSettings !== 'not_checked' ||
    state.acknowledgedProfileWarning
  ) {
    checkCStatus = 'needs_verification';
    checkCWarnings.push({
      id: 'warn-install-caution',
      severity: 'caution',
      title: 'IMPORTANT: DO NOT DELETE YOUR INSTALLED eSIM',
      message:
        'QR-code reuse and reinstallation policies vary by provider; some activation codes are single-use. Deleting an installed eSIM profile to "start over" can permanently invalidate it unless your provider issues a replacement.',
    });
  }

  // =========================================================================
  // CHECK D: ACTIVATION READINESS
  // =========================================================================
  const checkDWarnings: ReadinessWarning[] = [];
  let checkDStatus: ReadinessStatus = 'not_checked';

  if (state.confirmedDestinationCoverage === 'not_covered') {
    checkDStatus = 'incompatible';
    checkDWarnings.push({
      id: 'warn-destination-not-covered',
      severity: 'critical',
      title: `Plan does not cover ${destination}`,
      message: `Your selected eSIM plan does not include coverage for ${destination}. It will show No Service after arrival.`,
      detail: `Verify country coverage directly with ${providerRef} and select a plan that explicitly lists ${destination} before departing.`,
    });
  } else if (
    state.reviewedProviderGuide === 'yes' &&
    state.understandsInstallVsActivation &&
    state.confirmedValidityTiming === 'yes' &&
    state.confirmedDestinationCoverage === 'yes'
  ) {
    checkDStatus = 'verified';
    checkDWarnings.push({
      id: 'info-activation-ready',
      severity: 'info',
      title: 'Activation timing and coverage confirmed by user',
      message: `Remember: installing the eSIM in ${homeCountry} is separate from activating it. Follow ${provider.possessiveName} exact timing instructions and switch your data line after arriving in ${destination} unless instructed otherwise.`,
    });
  } else if (
    state.reviewedProviderGuide !== 'not_checked' ||
    state.understandsInstallVsActivation ||
    state.confirmedValidityTiming !== 'not_checked' ||
    state.confirmedDestinationCoverage !== 'not_checked'
  ) {
    checkDStatus = 'needs_verification';
    checkDWarnings.push({
      id: 'warn-activation-timing',
      severity: 'caution',
      title: 'Verify activation timing and destination coverage before takeoff',
      message: `Installing an eSIM profile before departure does not always activate the plan—some plans activate immediately on install while others only activate upon connecting to a supported network in ${destination}.`,
      detail: `Check ${provider.possessiveName} official activation rules and verify ${destination} is included in your plan’s coverage list.`,
    });
  }

  // =========================================================================
  // OVERALL STATUS
  // =========================================================================
  const statuses = [checkAStatus, checkBStatus, checkCStatus, checkDStatus];
  const verifiedCount = statuses.filter((s) => s === 'verified').length;

  let overallStatus: ReadinessStatus = 'not_checked';
  if (statuses.includes('incompatible')) {
    overallStatus = 'incompatible';
  } else if (verifiedCount === 4) {
    overallStatus = 'verified';
  } else if (statuses.some((s) => s !== 'not_checked')) {
    overallStatus = 'needs_verification';
  }

  return {
    checkAStatus,
    checkBStatus,
    checkCStatus,
    checkDStatus,
    overallStatus,
    verifiedCount,
    checkAWarnings,
    checkBWarnings,
    checkCWarnings,
    checkDWarnings,
  };
}

export const READINESS_TEST_SCENARIOS: TravelReadinessScenario[] = [
  {
    id: 'scenario_cn_iphone',
    title: 'iPhone purchased in Mainland China checked for international travel eSIM',
    summary:
      'iPhone 15 Pro (A3104 Mainland China dual nano-SIM) with no EID and no Add eSIM menu.',
    category: 'Compatibility',
    tripPatch: {
      homeCountryCode: 'CN',
      destinationCountryCode: 'JP',
      deviceBrand: 'apple',
      deviceModel: 'iPhone 15 Pro / 15 Pro Max',
      os: 'ios',
      travelProviderId: 'airalo',
      connectionMethod: 'travel_esim',
    },
    readinessPatch: {
      purchaseRegion: 'CN',
      regionalVariant: 'A3104 (Mainland China dual physical SIM)',
      eidCheck: 'not_visible',
      addEsimCheck: 'missing',
      carrierLockCheck: 'unlocked',
    },
    focusCheck: 'A',
    focusDiagram: 'compatibility',
    regionalWarning: {
      severity: 'critical',
      label: 'Confirmed Incompatible Variant: A3104 (Mainland China)',
      detail:
        'Verified dual physical nano-SIM hardware without eSIM support (no EID / Add eSIM). Does not generalize to all Apple models or every phone in the region.',
    },
    takeaway:
      'Flags Confirmed incompatible based on verified model variant (A3104) and missing EID/Add eSIM—without making a blanket claim about all Apple phones.',
  },
  {
    id: 'scenario_iphone_15_pro_regions',
    title: 'iPhone 15 Pro purchased in different regions',
    summary:
      'Compare regional variants (US A2848 eSIM-only vs Australia/Global A3102 physical SIM + eSIM) requiring manual verification.',
    category: 'Compatibility',
    tripPatch: {
      homeCountryCode: 'AU',
      destinationCountryCode: 'JP',
      deviceBrand: 'apple',
      deviceModel: 'iPhone 15 Pro / 15 Pro Max',
      os: 'ios',
      travelProviderId: 'ubigi',
      connectionMethod: 'travel_esim',
    },
    readinessPatch: {
      purchaseRegion: 'AU',
      regionalVariant: 'A3102 (Australia / Global physical SIM + eSIM)',
      eidCheck: 'visible',
      addEsimCheck: 'available',
      carrierLockCheck: 'unsure',
    },
    focusCheck: 'A',
    focusDiagram: 'compatibility',
    regionalWarning: {
      severity: 'caution',
      label: 'Regional Model Verification: A3102 (Australia / Global)',
      detail:
        'Same marketing name ("iPhone 15 Pro") maps to A2848 (US eSIM-only), A3102 (AU/UK/EU SIM + eSIM), A3101 (JP/CA), or A3104 (CN dual SIM). Confirm exact model & Carrier Lock on-device.',
    },
    takeaway:
      'Even with EID and Add eSIM visible on an Australian A3102 unit, status remains Needs verification until Carrier Lock ("No SIM restrictions") is verified manually.',
  },
  {
    id: 'scenario_android_regional',
    title: 'Android regional variants with differing eSIM support',
    summary:
      'Samsung Galaxy S23 Ultra regional variant purchased in Hong Kong/Macau where Add eSIM availability must be verified directly.',
    category: 'Compatibility',
    tripPatch: {
      homeCountryCode: 'SG',
      destinationCountryCode: 'GB',
      deviceBrand: 'samsung',
      deviceModel: 'Galaxy S23 Ultra',
      os: 'android',
      travelProviderId: 'nomad',
      connectionMethod: 'travel_esim',
    },
    readinessPatch: {
      purchaseRegion: 'HK_MO',
      regionalVariant: 'Hong Kong / Macau regional sub-model',
      eidCheck: 'not_checked',
      addEsimCheck: 'not_checked',
      carrierLockCheck: 'unlocked',
    },
    focusCheck: 'A',
    focusDiagram: 'compatibility',
    regionalWarning: {
      severity: 'caution',
      label: 'Verify Sub-Model Variant: Galaxy S23 Ultra (Hong Kong / Macau)',
      detail:
        'Android eSIM hardware and menu paths vary by regional sub-model suffix, carrier firmware, and Android version. Confirm *#06# EID and SIM manager > Add eSIM with Samsung/carrier.',
    },
    takeaway:
      'Highlights Android regional firmware/hardware variation and keeps status at Needs verification until EID (*#06#) and SIM manager > Add eSIM are checked on the actual device.',
  },
  {
    id: 'scenario_no_stable_internet',
    title: 'Traveller attempting installation without stable internet',
    summary:
      'Traveller waiting to install a travel eSIM on unreliable airport Wi-Fi or offline.',
    category: 'Internet',
    tripPatch: {
      homeCountryCode: 'AU',
      destinationCountryCode: 'FR',
      deviceBrand: 'apple',
      deviceModel: 'iPhone 15',
      os: 'ios',
      travelProviderId: 'holafly',
      connectionMethod: 'travel_esim',
    },
    readinessPatch: {
      purchaseRegion: 'AU',
      eidCheck: 'visible',
      addEsimCheck: 'available',
      carrierLockCheck: 'unlocked',
      internetStatus: 'airport_or_weak',
      understandsInternetNeed: false,
    },
    focusCheck: 'B',
    focusDiagram: 'installation',
    takeaway:
      'Surfaces an AMBER caution explaining why reliable Wi-Fi is needed to download the encrypted eSIM profile from the provider server before heading to the airport.',
  },
  {
    id: 'scenario_qr_profile_missing',
    title: 'Traveller scanning a QR code but the eSIM profile does not appear',
    summary:
      'QR code scanned, yet no new travel eSIM profile appears in device settings.',
    category: 'Installation',
    tripPatch: {
      homeCountryCode: 'US',
      destinationCountryCode: 'IT',
      deviceBrand: 'google',
      deviceModel: 'Pixel 8 / 8 Pro',
      os: 'android',
      travelProviderId: 'saily',
      connectionMethod: 'travel_esim',
    },
    readinessPatch: {
      purchaseRegion: 'US',
      eidCheck: 'visible',
      addEsimCheck: 'available',
      carrierLockCheck: 'unlocked',
      internetStatus: 'stable_wifi',
      understandsInternetNeed: true,
      installMethod: 'qr_code',
      profileInSettings: 'missing',
      acknowledgedProfileWarning: false,
    },
    focusCheck: 'C',
    focusDiagram: 'installation',
    takeaway:
      'Triggers a RED critical alert warning against deleting partial profiles or assuming the QR code is reusable, and routes to activation troubleshooting.',
    recommendedTroubleshootingId: 'unable_to_activate',
  },
  {
    id: 'scenario_installed_unactivated',
    title: 'Traveller arriving abroad with an installed but unactivated profile',
    summary:
      'eSIM installed at home before departure, but activation instructions and validity timing were not confirmed.',
    category: 'Activation',
    tripPatch: {
      homeCountryCode: 'AU',
      destinationCountryCode: 'JP',
      deviceBrand: 'apple',
      deviceModel: 'iPhone 15 Pro / 15 Pro Max',
      os: 'ios',
      travelProviderId: 'airalo',
      connectionMethod: 'travel_esim',
    },
    readinessPatch: {
      purchaseRegion: 'AU',
      eidCheck: 'visible',
      addEsimCheck: 'available',
      carrierLockCheck: 'unlocked',
      internetStatus: 'stable_wifi',
      understandsInternetNeed: true,
      installMethod: 'direct_app',
      profileInSettings: 'appears',
      acknowledgedProfileWarning: true,
      reviewedProviderGuide: 'no',
      understandsInstallVsActivation: false,
      confirmedValidityTiming: 'unsure',
      confirmedDestinationCoverage: 'yes',
    },
    focusCheck: 'D',
    focusDiagram: 'installation',
    takeaway:
      'Clarifies the distinction between installing a profile and activating plan validity upon arrival, prompting verification of the provider’s activation steps.',
    recommendedTroubleshootingId: 'no_network_after_arrival',
  },
  {
    id: 'scenario_wrong_sim_data',
    title: 'Traveller selecting the wrong SIM for mobile data',
    summary:
      'Travel eSIM is installed and enabled abroad, but mobile data is still pointed at the Primary SIM.',
    category: 'Connection',
    tripPatch: {
      homeCountryCode: 'GB',
      destinationCountryCode: 'ES',
      deviceBrand: 'samsung',
      deviceModel: 'Galaxy S24 / S24+',
      os: 'android',
      travelProviderId: 'holafly',
      connectionMethod: 'travel_esim',
    },
    readinessPatch: {
      purchaseRegion: 'GB_EU',
      eidCheck: 'visible',
      addEsimCheck: 'available',
      carrierLockCheck: 'unlocked',
      internetStatus: 'stable_wifi',
      understandsInternetNeed: true,
      installMethod: 'qr_code',
      profileInSettings: 'appears',
      acknowledgedProfileWarning: true,
      reviewedProviderGuide: 'yes',
      understandsInstallVsActivation: true,
      confirmedValidityTiming: 'yes',
      confirmedDestinationCoverage: 'yes',
    },
    focusCheck: 'D',
    focusDiagram: 'connection',
    takeaway:
      'Highlights Step 3 of the International Travel Connection Flow: assign Mobile Data to the Travel eSIM and disable automatic data switching so traffic does not route over the Primary SIM.',
    recommendedTroubleshootingId: 'mobile_data_not_working',
  },
];
