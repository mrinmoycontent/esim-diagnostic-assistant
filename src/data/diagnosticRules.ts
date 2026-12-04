import {
  DeviceBrand,
  DiagnosticAnswers,
  DiagnosticEvaluation,
  DiagnosticSession,
  EsimProviderId,
  IssueType,
  LocationStatus,
  SignalContradictionType,
  SolutionStep,
} from '../types';
import { getProviderById } from './providerData';
import { generateTroubleshootingPlan } from './troubleshootingFlows';
import { buildEnrichedDiagnosticInsights } from './diagnosticDiagramData';
import { evaluateActivationDecision } from './activationDecisionEngine';
import { SAFE_DEFAULT_DELETE_WARNING } from './activationPolicies';

function renumberSolutionSteps(
  steps: Omit<SolutionStep, 'stepNumber'>[]
): SolutionStep[] {
  return steps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));
}

export interface RuleContext {
  brand: DeviceBrand;
  model: string;
  provider: EsimProviderId;
  customProviderName?: string;
  issue: IssueType;
  location?: LocationStatus;
  answers: DiagnosticAnswers;
}

/**
 * Detects genuine contradictions between the selected primary symptom
 * and the reported signal bar state.
 * Note: Selecting "installed_no_signal" with visible signal bars in a specific
 * indoor/basement/remote spot is NOT treated as a contradiction — it routes to
 * location-specific weak/intermittent reception.
 */
export function detectSignalContradiction(
  session: Pick<DiagnosticSession, 'problem' | 'answers'>
): SignalContradictionType | null {
  const answers = session.answers || {};
  if (session.problem === 'signal_no_internet' && answers.signal_bars === 'no') {
    return 'data_symptom_with_no_signal';
  }
  if (
    session.problem === 'installed_no_signal' &&
    answers.signal_bars === 'yes' &&
    answers.location_scope !== 'specific_spot'
  ) {
    return 'no_signal_symptom_with_visible_bars';
  }
  return null;
}

/**
 * Authoritative, deterministic diagnostic evaluation engine.
 *
 * Rules:
 * 1. Symptom is the PRIMARY routing signal.
 * 2. If Symptom is 'signal_no_internet' (or confirmed signal bars), route strictly to the DATA/INTERNET troubleshooting branch.
 * 3. In the DATA/INTERNET branch, evaluate in strict priority:
 *    - Mobile Data enabled
 *    - Correct eSIM selected for mobile data
 *    - Data roaming if outside home country
 *    - APN configuration (if 'not_sure', gives verification step; for Optus uses 'yesinternet')
 *    - Network mode / slow data
 *    - Device restart
 *    - Data allowance / provider provisioning
 *    - Local outage
 *    - Location-specific data throughput (never falsely diagnoses pure coverage if data settings unverified)
 * 4. In the NO SERVICE branch:
 *    - Used only when No Service/SOS is confirmed.
 *    - Checks: eSIM enabled, Device restart, Network selection, Coverage/location, Network outage, Provider provisioning.
 *    - APN is NEVER used as primary explanation for No Service.
 * 5. Location question:
 *    - Does not conclude "coverage problem" merely because customer says basement/indoors/remote unless No Service/SOS is confirmed.
 */
function evaluateDiagnosisInternal(
  input: DiagnosticSession | RuleContext
): DiagnosticEvaluation {
  // Normalize input from either DiagnosticSession or RuleContext
  let brand: DeviceBrand = 'apple';
  let model = '';
  let providerId: EsimProviderId = 'other';
  let customProviderName = '';
  let customCountryName = '';
  let issue: IssueType = 'signal_no_internet';
  let location: LocationStatus = 'unknown';
  let answers: DiagnosticAnswers = {};

  if ('device' in input && input.device) {
    brand = input.device.brand || 'apple';
    model = input.device.model || '';
    providerId = input.provider.providerId || 'other';
    customProviderName = input.provider.customName || '';
    customCountryName = input.provider.countryName || '';
    issue = input.problem || 'signal_no_internet';
    location = input.location || 'unknown';
    answers = input.answers || {};
  } else {
    const ctx = input as RuleContext;
    brand = ctx.brand;
    model = ctx.model;
    providerId = ctx.provider;
    customProviderName = ctx.customProviderName || '';
    issue = ctx.issue;
    answers = ctx.answers || {};
    location = ctx.location || 'unknown';
  }

  // Normalize answers: canonicalize roaming_enabled and data_roaming_on
  const canonicalRoaming = answers.roaming_enabled ?? answers.data_roaming_on;
  if (canonicalRoaming !== undefined) {
    answers.roaming_enabled = canonicalRoaming;
    answers.data_roaming_on = canonicalRoaming;
  }

  // Derive explicit location from answers if available
  if (answers.is_traveling_abroad) {
    if (
      answers.is_traveling_abroad === 'home_country' ||
      answers.is_traveling_abroad === 'domestic'
    ) {
      location = 'home_country';
    } else if (
      answers.is_traveling_abroad === 'international' ||
      answers.is_traveling_abroad === 'traveling'
    ) {
      location = 'international';
    }
  }

  const providerInfo = getProviderById(providerId);
  const hasVerifiedApn =
    providerInfo.apnStatus === 'verified' && Boolean(providerInfo.defaultApn);
  const hasPartiallyVerifiedApn =
    providerInfo.apnStatus === 'partially_verified' &&
    Boolean(providerInfo.defaultApn);
  const defaultApn = hasVerifiedApn ? providerInfo.defaultApn : '';
  const partialApnHint = hasPartiallyVerifiedApn
    ? providerInfo.defaultApn
    : '';
  const providerName =
    providerId === 'other' && customProviderName.trim()
      ? customProviderName.trim()
      : providerInfo.providerName || providerInfo.name || 'eSIM Provider';
  const providerCountryLabel =
    customCountryName || providerInfo.countryOrRegion || 'your home country';
  const isDomesticCarrier =
    providerInfo.regionCategory === 'australia' ||
    providerInfo.regionCategory === 'domestic' ||
    providerInfo.providerType === 'domestic_mno' ||
    providerInfo.providerType === 'domestic_mvno';
  const isTravelEsim =
    providerInfo.regionCategory === 'travel' ||
    providerInfo.providerType === 'travel_esim';

  // Device-specific settings path helpers
  const getSimPath = () => {
    switch (brand) {
      case 'apple':
        return 'Settings > Cellular (or Mobile Data)';
      case 'samsung':
        return 'Settings > Connections > SIM manager';
      case 'google':
        return 'Settings > Network & internet > SIMs';
      default:
        return 'Settings > Network & internet > Mobile Network';
    }
  };

  const getRoamingPath = () => {
    switch (brand) {
      case 'apple':
        return 'Settings > Cellular > Tap eSIM > Turn ON "Data Roaming"';
      case 'samsung':
        return 'Settings > Connections > Mobile networks > Turn ON "Data roaming"';
      case 'google':
        return 'Settings > Network & internet > SIMs > Tap eSIM > Turn ON "Roaming"';
      default:
        return 'Settings > Mobile Network > Select eSIM > Turn ON "Data Roaming"';
    }
  };

  const getApnPath = () => {
    switch (brand) {
      case 'apple':
        return 'Settings > Cellular > Tap eSIM > Cellular Data Network > APN';
      case 'samsung':
        return 'Settings > Connections > Mobile networks > Access Point Names';
      case 'google':
        return 'Settings > Network & internet > SIMs > Tap eSIM > Access Point Names';
      default:
        return 'Settings > Network & Internet > Mobile Network > Access Point Names';
    }
  };

  const getManualNetworkPath = () => {
    switch (brand) {
      case 'apple':
        return 'Settings > Cellular > Tap eSIM > Network Selection > Turn OFF Automatic';
      case 'samsung':
        return 'Settings > Connections > Mobile networks > Network operators > Select manually';
      case 'google':
        return 'Settings > Network & internet > SIMs > Tap eSIM > Turn OFF "Automatically select network"';
      default:
        return 'Settings > Mobile Network > Network Operators > Manual Search';
    }
  };

  const getVoltePath = () => {
    switch (brand) {
      case 'apple':
        return 'Settings > Cellular > Tap eSIM > Voice & Data > Select "5G Auto" or "LTE"';
      case 'samsung':
        return 'Settings > Connections > Mobile networks > Toggle ON "VoLTE calls"';
      case 'google':
        return 'Settings > Network & internet > SIMs > Tap eSIM > Turn ON "VoLTE / 4G Calling"';
      default:
        return 'Settings > Mobile Network > Enhanced 4G LTE Mode';
    }
  };

  // =========================================================================
  // PRIORITY 1: HARDWARE & CARRIER COMPATIBILITY (Universal Prerequisite)
  // =========================================================================

  // 1A. Hardware Compatibility Check
  const modelLower = (model || '').toLowerCase();
  const isEsimIncompatibleDevice =
    modelLower.includes('iphone 8') ||
    modelLower.includes('iphone 7') ||
    modelLower.includes('iphone 6') ||
    modelLower.includes('galaxy s10') ||
    modelLower.includes('galaxy s9') ||
    modelLower.includes('galaxy s8') ||
    (modelLower.includes('galaxy a') &&
      !modelLower.includes('galaxy a54') &&
      !modelLower.includes('galaxy a55')) ||
    modelLower.includes('pixel 2') ||
    modelLower.includes('pixel 1');

  if (isEsimIncompatibleDevice) {
    return {
      id: 'device_incompatible_esim',
      title: 'Device Incompatible with eSIM Technology',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Device compatibility problem',
      summaryReason: `Your ${model || 'device'} lacks the hardware eUICC (embedded Universal Integrated Circuit Card) microchip required for digital eSIM profiles.`,
      whyIdentified: [
        `Selected model (${model || 'device'}) does not have an integrated eSIM chip.`,
        'eSIM installation requires built-in eUICC hardware support.',
        'Software updates cannot add eSIM hardware functionality to incompatible devices.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Verify Hardware Specifications',
          instruction:
            brand === 'apple'
              ? 'iPhones require iPhone XS/XR or newer for eSIM support. Check model in Settings > General > About.'
              : brand === 'samsung'
              ? 'Check Settings > Connections > SIM manager. If "Add eSIM" is not present, your device is physical SIM only.'
              : 'Check device specifications to verify eSIM / eUICC hardware support.',
          pathBadge:
            brand === 'apple'
              ? 'Settings > General > About'
              : 'Settings > Connections > SIM manager',
        },
        {
          stepNumber: 2,
          title: `Order a Physical SIM from ${providerName}`,
          instruction: providerInfo.supportWebsite
            ? `Order a standard triple-cut physical SIM card from ${providerName} via ${providerInfo.supportWebsite}.`
            : `Contact ${providerName} to request a physical SIM card replacement.`,
        },
        {
          stepNumber: 3,
          title: 'Alternative: Use a Secondary eSIM-Compatible Device',
          instruction:
            'Install the eSIM on a compatible smartphone, tablet, or portable Wi-Fi hotspot and share data via personal hotspot.',
        },
      ],
      providerSpecificNote: `${providerName} requires an eSIM-capable smartphone.`,
      preventionAdvice:
        'Always verify eSIM device compatibility prior to ordering digital SIM profiles.',
    };
  }

  // 1B. Carrier Lock Restriction
  if (answers.carrier_locked === 'locked') {
    return {
      id: 'carrier_lock_confirmed',
      title: 'Device is Carrier-Locked to Another Network',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Device compatibility problem',
      summaryReason: `Your ${model || 'device'} is reported as carrier-locked. Carrier lock policies restrict the device from activating eSIM profiles from other providers like ${providerName}.`,
      whyIdentified: [
        'You indicated your phone is network-locked to a specific mobile network.',
        'Carrier-locked smartphones restrict eSIM activation to their original carrier network.',
        'An official carrier unlock from the original provider is required to use other eSIM profiles.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Verify SIM Lock Status',
          instruction:
            brand === 'apple'
              ? 'Open Settings > General > About > Scroll to "Carrier Lock". It must display "No SIM restrictions".'
              : 'Check Settings > About phone > Status information > SIM status, or contact your original carrier.',
          pathBadge:
            brand === 'apple'
              ? 'Settings > General > About'
              : 'Settings > About phone',
        },
        {
          stepNumber: 2,
          title: 'Request Network Unlock from Original Carrier',
          instruction:
            'Contact the carrier from whom the phone was purchased to request a network unlock.',
        },
        {
          stepNumber: 3,
          title: 'Temporary Workaround: Use Secondary Device',
          instruction:
            'Install the eSIM on an unlocked device or portable Wi-Fi hotspot and tether your connection.',
        },
      ],
      providerSpecificNote: `${providerName} profiles require an unlocked device.`,
      preventionAdvice:
        'Ensure your phone is factory unlocked before purchasing third-party eSIMs.',
    };
  }

  // 1C. Profile Missing from Settings (for post-install symptoms; new QR/install & activation flows handle installation)
  if (
    answers.esim_installed === 'no' &&
    issue !== 'qr_code_error' &&
    issue !== 'cant_install' &&
    issue !== 'wont_activate'
  ) {
    const recoveryPolicy = providerInfo.activationPolicy?.reinstallPolicySummary
      ? providerInfo.activationPolicy.reinstallPolicySummary
      : `${providerName} QR codes may only support single installation; check provider policy before attempting reissue.`;
    return {
      id: 'esim_not_installed_in_settings',
      title: 'eSIM Profile Not Found in Device Settings',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Installation problem',
      summaryReason: `No ${providerName} eSIM profile was found in your ${model || 'device'}'s SIM settings. Because the profile is missing, network connectivity cannot succeed until the profile is verified and installed.`,
      whyIdentified: [
        'You indicated the eSIM profile is missing / not listed in your device SIM settings.',
        'Without an installed profile in SIM settings, the device cannot connect to any mobile network and requires installation recovery rather than connectivity troubleshooting.',
        SAFE_DEFAULT_DELETE_WARNING,
      ],
      solutionSteps: renumberSolutionSteps([
        {
          title: `Verify Your ${providerName} Order`,
          instruction: `Log in to your ${providerName} account (${providerInfo.activationMethod}) or order confirmation email to verify that your eSIM order is confirmed and assigned to your line.`,
        },
        {
          title: 'Verify QR Redemption & Activation Profile Status',
          instruction: `Check whether your original eSIM QR code or activation profile is still unused/valid or already redeemed. ${recoveryPolicy}`,
        },
        {
          title: `Check ${providerName} Installation Instructions`,
          instruction: `Follow ${providerName}'s official installation instructions (${providerInfo.activationMethod}${providerInfo.supportWebsite ? ` — ${providerInfo.supportWebsite}` : ''}) and verify device prerequisites before retrying setup.`,
          pathBadge: getSimPath(),
        },
        {
          title: 'Install Using Stable Wi-Fi (If Activation Profile Remains Valid)',
          instruction: `If ${providerName} confirms the activation profile/QR code remains valid, connect to stable private Wi-Fi (VPN off) and add the eSIM in ${getSimPath()}. Do not delete any other existing SIM/eSIM profiles.`,
          pathBadge: getSimPath(),
        },
        {
          title: `Contact ${providerName} for Profile Verification or Reissue`,
          instruction: `If the profile is missing and the original QR code was already redeemed, expired, or fails to install over stable Wi-Fi, contact ${providerName} support to verify profile status or reissue replacement installation credentials.`,
        },
      ]),
      providerSpecificNote: `${providerName} setup & QR policy: ${providerInfo.activationMethod}. ${recoveryPolicy}`,
      preventionAdvice:
        `${SAFE_DEFAULT_DELETE_WARNING} Verify your order and QR/activation status over stable Wi-Fi before installing.`,
    };
  }

  // 1D. eSIM Line Switched OFF in Settings
  if (
    answers.esim_enabled === 'no' &&
    issue !== 'qr_code_error' &&
    issue !== 'cant_install'
  ) {
    return {
      id: 'esim_line_disabled',
      title: 'eSIM Line is Switched OFF in Settings',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Mobile data configuration problem',
      summaryReason: `Your ${providerName} eSIM profile is installed on your ${model || 'device'}, but the cellular line toggle is currently turned OFF in your phone's SIM Manager.`,
      whyIdentified: [
        'You reported the eSIM line toggle is switched OFF in phone settings.',
        'When an eSIM line is disabled, the internal antenna modem stops all radio frequency negotiation with cell towers.',
        'This immediately causes "No Service", "SOS Only", and inactive mobile data.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Toggle the eSIM Line to ON',
          instruction:
            brand === 'apple'
              ? 'Open Settings > Cellular > Tap your eSIM line > Switch "Turn On This Line" to ON (green).'
              : brand === 'samsung'
              ? 'Open Settings > Connections > SIM manager > Toggle the switch next to your eSIM to ON (blue).'
              : 'Open Settings > Network & internet > SIMs > Tap your eSIM > Turn ON "Use SIM".',
          pathBadge: getSimPath(),
        },
        {
          stepNumber: 2,
          title: 'Wait 30-60 Seconds for Network Connection',
          instruction:
            'After enabling the line, allow up to 1 minute for your phone to connect with the nearest cell tower.',
        },
        {
          stepNumber: 3,
          title: 'Verify Signal Bars Appear',
          instruction:
            'Inspect the status bar or control center to confirm signal bars appear next to the carrier indicator.',
        },
      ],
      providerSpecificNote: `${providerName} service requires the digital SIM line to remain switched ON in settings.`,
      preventionAdvice:
        'Keep the eSIM line enabled. If you wish to prevent data usage, toggle Mobile Data off rather than disabling the entire SIM line.',
    };
  }

  // =========================================================================
  // PRIORITY 2: VOICE / SMS SPECIFIC ISSUE BRANCH
  // (Skipped when confirmed signal_bars === 'no' so No Service / SOS runs first)
  // =========================================================================
  if (
    (issue === 'calls_dont_work' || issue === 'sms_doesnt_work') &&
    answers.signal_bars !== 'no'
  ) {
    const dualSimVoiceInstruction =
      brand === 'apple'
        ? `Keep your ${providerName} eSIM selected under Settings > Cellular (or Mobile Service) > Cellular Data for mobile data. If you have another physical SIM or eSIM with voice and carrier SMS, set Settings > Cellular (or Mobile Service) > Default Voice Line for outgoing voice calls. To switch lines for carrier SMS/MMS inside an existing Messages conversation: open the conversation in Messages, tap the current phone number displayed near the top, and select the other number (for a new conversation, select the number before sending). Separately, use Settings > Apps > Messages > Send & Receive (or Settings > Messages > Send & Receive) only to manage iMessage send-and-receive identities (Apple ID / activated numbers), not general SMS/MMS line selection.`
        : `If you have a physical SIM or second eSIM that includes voice and SMS, select that SIM for preferred calls and SMS while keeping ${providerName} selected for Mobile Data (${getSimPath()}).`;

    const internetMessagingClarification =
      'Distinguish messaging services carefully: Carrier SMS (green-bubble texts and bank/account OTP codes) requires a carrier SMS plan and is not included on data-only packages. iMessage over mobile data uses your Apple ID or an already activated number, whereas activating a phone number for iMessage requires carrier SMS support. Internet messaging apps (WhatsApp, FaceTime, Signal, Telegram, Viber, or Zoom) work over mobile data but do not deliver carrier SMS or bank/service OTP codes.';

    // 2A. Data-Only Plan (User-reported without provider-verified package SKU record)
    if (answers.plan_voice_capability === 'data_only') {
      return {
        id: 'data_only_plan_voice_sms_not_supported',
        title: 'User-Reported Data-Only eSIM Plan (Voice & Carrier SMS May Not Be Included)',
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Plan Limitation',
        summaryReason: `Based on your answer, this eSIM appears to be a data-only package. It may not support traditional carrier voice calls or SMS. Check your purchase confirmation to verify the package inclusions. Note that mobile signal bars only confirm radio reception, not voice or SMS provisioning.`,
        whyIdentified: [
          `User-reported package type: You selected that your ${providerName} eSIM is a Data-Only package (not independently verified from a provider package record).`,
          `Service separation (${providerName}): Package type determines traditional voice calls and carrier SMS availability. Data-only packages provide mobile data without traditional dialer minutes or carrier SMS.`,
          'Signal bars vs service provisioning: Cellular signal bars show tower radio reception only and do not confirm voice or SMS entitlement on your plan.',
          'Carrier SMS vs internet messaging: Internet messaging apps (WhatsApp, Signal, Telegram, iMessage over data, FaceTime) run over mobile data and do not restore carrier SMS or OTP verification texts.',
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: `Verify Package Inclusions in Your ${providerName} Purchase Confirmation`,
            instruction: `Check your ${providerName} order receipt or account portal to confirm whether this eSIM includes traditional voice minutes and carrier SMS or is strictly data-only. Package inclusions cannot be verified from cellular signal bars alone.`,
          },
          {
            title: 'Separate Carrier SMS From Internet Messaging Apps',
            instruction: internetMessagingClarification,
          },
          {
            title:
              brand === 'apple'
                ? 'Configure iPhone Dual-SIM Lines & Switch Numbers in Messages (If Using a Second SIM)'
                : 'Configure Dual-SIM Voice/SMS & Data Lines (If Using a Second SIM)',
            instruction: dualSimVoiceInstruction,
            pathBadge:
              brand === 'apple'
                ? 'Settings > Cellular > Default Voice Line & Messages (tap number at top of conversation)'
                : getSimPath(),
          },
          {
            title: `Contact ${providerName} Only If Voice or SMS Was Purchased`,
            instruction: `Contact ${providerName} customer support only if your purchase confirmation states that traditional carrier voice calls or SMS were included in your package.`,
          },
        ]),
        providerSpecificNote: `${providerName} context: ${providerInfo.notes || 'Verify package inclusions in your official purchase confirmation or account portal.'}`,
        preventionAdvice:
          'Review package specifications before purchasing if you need a carrier phone number for traditional voice calls, carrier SMS, or bank OTP codes.',
      };
    }

    // 2B. VoLTE Disabled
    if (answers.volte_status === 'no') {
      const isAuCarrier = providerInfo.countryCode === 'AU';
      return {
        id: 'volte_disabled_calls_failed',
        title: isAuCarrier
          ? 'VoLTE (Voice over LTE) is Disabled (3G Network Shutdown)'
          : 'VoLTE (Voice over LTE) is Disabled',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Device compatibility problem',
        summaryReason: isAuCarrier
          ? `3G cellular networks have been shut down across Australia. Because VoLTE is turned OFF on your ${model || 'phone'}, voice calls and SMS cannot transmit over ${providerName}'s 4G/5G network.`
          : `Modern 4G/5G mobile networks (including ${providerName} in ${providerCountryLabel}) rely on VoLTE for voice calling, and many countries have retired 3G networks. Because VoLTE is turned OFF on your ${model || 'phone'}, calls or SMS may fail.`,
        whyIdentified: [
          'You reported outgoing/incoming voice calls or SMS are failing.',
          'VoLTE (Voice over LTE) is disabled in your phone settings or not supported on this SIM profile.',
          `Carrier networks (${providerInfo.hostNetwork || providerName}) require VoLTE for voice routing over 4G/5G.`,
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: 'Enable VoLTE / 4G Voice Calling in Settings',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular (or Mobile Service) > Tap your eSIM > Voice & Data > Select "5G Auto" or "LTE", and ensure VoLTE is toggled ON.'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Toggle ON "VoLTE calls SIM 1 / eSIM".'
                : 'Go to Settings > Network & internet > SIMs > Tap your eSIM > Turn ON "VoLTE / 4G Calling".',
            pathBadge: getVoltePath(),
          },
          {
            title:
              answers.restarted_device === 'yes'
                ? 'Toggle Airplane Mode and Make a Test Call'
                : 'Restart Phone and Make a Test Call',
            instruction:
              answers.restarted_device === 'yes'
                ? 'Toggle Airplane Mode ON for 15 seconds and OFF to re-register VoLTE with the carrier core, then dial a test number (e.g. voicemail or automated service).'
                : 'Reboot your device to register VoLTE with the carrier core, then dial a test number (e.g. voicemail or automated service).',
          },
        ]),
        providerSpecificNote: `${providerName} requires VoLTE for all cellular voice calls.`,
        preventionAdvice:
          'Keep your smartphone OS updated to maintain updated carrier profile bundles.',
      };
    }

    // 2C. Unconfirmed Plan Voice Capability
    if (answers.plan_voice_capability === 'not_sure') {
      return {
        id: 'unconfirmed_plan_voice_capability',
        title: 'Unconfirmed Plan Capability (Voice & Carrier SMS Support)',
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Plan Limitation',
        summaryReason: `Based on your answers, it has not yet been confirmed whether your ${providerName} eSIM package includes traditional cellular voice minutes and carrier SMS or is a data-only package. Signal bars only confirm radio reception, not voice/SMS entitlements.`,
        whyIdentified: [
          'User-reported status: You indicated package voice and SMS inclusions are unconfirmed.',
          'Many travel and secondary eSIM packages are data-only and do not support traditional voice calling or carrier SMS.',
          'Signal bars confirm radio tower reception only, not whether your package includes carrier voice or SMS.',
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: `Check Plan Details in ${providerName} Purchase Confirmation / Portal`,
            instruction: `Check your ${providerName} purchase receipt or account portal to verify whether your package includes traditional cellular voice minutes and SMS or is data-only.`,
          },
          {
            title: 'Understand Internet Messaging vs Carrier SMS',
            instruction: internetMessagingClarification,
          },
          {
            title:
              brand === 'apple'
                ? 'Check iPhone Default Voice Line & Messages Number Selection'
                : 'Check SIM Preferences for Calls & SMS',
            instruction: dualSimVoiceInstruction,
            pathBadge:
              brand === 'apple'
                ? 'Settings > Cellular > Default Voice Line & Messages (tap number at top of conversation)'
                : getSimPath(),
          },
        ]),
        providerSpecificNote: `${providerName} details: ${providerInfo.notes || 'Check provider portal or receipt to confirm plan inclusions.'}`,
        preventionAdvice:
          'Confirm whether an eSIM package includes voice minutes and carrier SMS before purchase if standard calling or SMS OTPs are required.',
      };
    }

    // 2D. Voice Plan Active with Calls Failing (User-reported entitlement — never claimed as provider-verified)
    if (answers.plan_voice_capability === 'voice_included') {
      return {
        id: 'voice_plan_routing_or_barring_issue',
        title: `Voice Service Routing & Account Provisioning Check (${providerName})`,
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Carrier/network registration problem',
        summaryReason: `Based on your answer, your ${providerName} eSIM package is reported to include voice/SMS and VoLTE is active${answers.signal_bars === 'yes' ? ' with visible signal bars' : ''}, yet voice calls or SMS are not completing. Package entitlements remain user-reported rather than provider-verified; this may reflect Dual-SIM voice/Messages line selection, package terms, or carrier-side call/SMS barring.`,
        whyIdentified: [
          ...(answers.signal_bars === 'yes'
            ? [
                'Signal bars are reported as visible on the device (confirming radio tower reception, not No Service/SOS).',
              ]
            : []),
          `User-reported package type: You indicated your ${providerName} plan includes voice minutes and SMS.`,
          'VoLTE is reported as enabled on the device.',
          'Voice routing, Dual-SIM line selection, or carrier-side provisioning/call barring may be preventing voice or SMS traffic.',
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title:
              brand === 'apple'
                ? 'Verify iPhone Default Voice Line & Messages Conversation Number'
                : 'Verify Dual-SIM Call & SMS Line Assignment',
            instruction:
              brand === 'apple'
                ? 'Open Settings > Cellular (or Mobile Service) > Default Voice Line to confirm your voice-enabled line is selected for outgoing voice calls. For carrier SMS/MMS in an existing conversation, open the conversation in Messages, tap the current phone number displayed near the top, and select the other number (or select the number before sending in a new conversation). Use Settings > Apps > Messages > Send & Receive (or Settings > Messages > Send & Receive) separately for iMessage send-and-receive identities.'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > SIM manager > Preferred SIMs > Calls / Messages > Ensure your voice/SMS SIM is selected.'
                : 'Go to Settings > Network & internet > SIMs > Verify Calls and SMS SIM preferences.',
            pathBadge:
              brand === 'apple'
                ? 'Settings > Cellular > Default Voice Line & Messages (tap number at top of conversation)'
                : getSimPath(),
          },
          ...(answers.restarted_device !== 'yes'
            ? [
                {
                  title: 'Restart Phone to Re-register Voice Core',
                  instruction:
                    'Power off your device completely, wait 30–60 seconds, and turn back on to refresh registration with the carrier voice core.',
                },
              ]
            : []),
          {
            title: `Contact ${providerName} Support for Call Barring & SMS Provisioning Check`,
            instruction: `If your purchase confirmation confirms voice/SMS are included, contact ${providerName} customer support to check that outgoing call/SMS barring is not active and your line is provisioned for voice and SMS.`,
          },
        ]),
        providerSpecificNote: `${providerName} voice service requires active line provisioning on ${providerInfo.hostNetwork || 'the carrier network'}.`,
        preventionAdvice:
          'Verify your Default Voice Line and Messages settings when using dual SIMs.',
      };
    }

    // 2E. Fallback for voice/SMS issue when signal is visible/unconfirmed and voice plan capability was omitted
    return {
      id: 'unconfirmed_plan_voice_capability',
      title: 'Unconfirmed Plan Capability (Voice & Carrier SMS Support)',
      evidenceStrength: 'Medium',
      confidence: 'Medium',
      category: 'Plan Limitation',
      summaryReason: `Based on your answers, it has not yet been confirmed whether your ${providerName} eSIM package includes traditional cellular voice minutes and carrier SMS or is a data-only package. Signal bars only confirm radio reception, not voice/SMS entitlements.`,
      whyIdentified: [
        ...(answers.signal_bars === 'yes'
          ? [
              'Signal bars are reported as visible on the device (confirming radio tower reception, not No Service/SOS).',
            ]
          : []),
        'Package voice and SMS inclusions have not been confirmed.',
        'Many travel and secondary eSIM packages are data-only and do not support traditional voice calling or carrier SMS.',
      ],
      solutionSteps: renumberSolutionSteps([
        {
          title: `Check Plan Details in ${providerName} Purchase Confirmation / Portal`,
          instruction: `Check your ${providerName} purchase receipt or account portal to verify whether your package includes traditional cellular voice minutes and SMS or is data-only.`,
        },
        {
          title: 'Understand Internet Messaging vs Carrier SMS',
          instruction: internetMessagingClarification,
        },
        {
          title:
            brand === 'apple'
              ? 'Check iPhone Default Voice Line & Messages Number Selection'
              : 'Check SIM Preferences for Calls & SMS',
          instruction: dualSimVoiceInstruction,
          pathBadge:
            brand === 'apple'
              ? 'Settings > Cellular > Default Voice Line & Messages (tap number at top of conversation)'
              : getSimPath(),
        },
      ]),
      providerSpecificNote: `${providerName} details: ${providerInfo.notes || 'Check provider portal or receipt to confirm plan inclusions.'}`,
      preventionAdvice:
        'Confirm whether an eSIM package includes voice minutes and carrier SMS before purchase if standard calling or SMS OTPs are required.',
    };
  }

  // =========================================================================
  // PRIORITY 3: QR CODE & INSTALLATION PROBLEMS (cant_install, qr_code_error)
  // =========================================================================
  if (issue === 'cant_install' || issue === 'qr_code_error') {
    const isInstalled = answers.esim_installed === 'yes';
    const isNotInstalled = answers.esim_installed === 'no';
    const matchesOrder = answers.profile_matches_order === 'yes';
    const differentProfile = answers.profile_matches_order === 'no';
    const identityUnconfirmed =
      isInstalled &&
      answers.profile_matches_order !== 'yes' &&
      answers.profile_matches_order !== 'no';

    const qrSymptom = answers.qr_error_symptom;
    const isCameraNoDetect =
      qrSymptom === 'no_detect' || qrSymptom === 'manual_needed';
    const isAlreadyUsed = qrSymptom === 'already_used';
    const isCarrierError = qrSymptom === 'carrier_error';
    const isWifiUnstable = answers.wifi_stable_during_install === 'no';
    const isActivationPending = answers.carrier_activation_status === 'pending';

    // 3A. Profile IS already installed and confirmed to match the current order
    if (isInstalled && matchesOrder) {
      const isAccountActive = answers.carrier_activation_status === 'active';
      return {
        id: 'qr_profile_already_installed_check_activation',
        title: isActivationPending
          ? `eSIM Profile Already Installed — Activation Pending (${providerName})`
          : isCarrierError
          ? `eSIM Profile Already Installed — Activation Unsuccessful (${providerName})`
          : `eSIM Profile Already Installed — Do Not Reinstall (${providerName})`,
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Activation problem',
        summaryReason: isAccountActive
          ? `Your ${providerName} eSIM profile for this order is already installed on your ${model || 'device'} and your account is Active. You do not need to scan the QR code again — a "Code no longer valid / Already used" response does not by itself mean the installed eSIM has failed. Do NOT delete or reinstall the profile; verify the existing line is enabled and test cellular service.`
          : isActivationPending
          ? `Your ${providerName} eSIM profile for this order is already installed on your ${model || 'device'}, and your service status is pending or incomplete. Rescanning the QR code is unnecessary; do NOT delete or reinstall the eSIM unless ${providerName} confirms it and you have checked their reinstallation policy.`
          : `Your ${providerName} eSIM profile for this order is already listed on your ${model || 'device'}. Attempting to rescan the QR code is unnecessary and can trigger single-use token errors or scan failures. Do NOT delete or reinstall the profile without first checking ${providerName}'s reinstallation policy.`,
        whyIdentified: [
          `You confirmed the eSIM profile listed in settings matches your current ${providerName} order.`,
          ...(isAlreadyUsed
            ? [
                isAccountActive
                  ? 'Single-use QR activation codes commonly return "Code no longer valid / Already used" when rescanned after the profile was already downloaded — this does not mean your installed Active profile failed.'
                  : 'Single-use QR activation codes commonly return "Code no longer valid / Already used" when rescanned after the profile was already downloaded.',
              ]
            : []),
          ...(isCameraNoDetect
            ? [
                'Because the matching eSIM is already installed, camera scan issues do not require re-downloading the profile.',
              ]
            : []),
          ...(isCarrierError
            ? [
                'An activation error on an already-installed profile points to incomplete carrier provisioning or line configuration rather than missing installation.',
              ]
            : []),
          ...(isAccountActive
            ? [
                `Service activation is confirmed Active in your ${providerName} account.`,
              ]
            : []),
          ...(isActivationPending
            ? [
                `Service activation is reported as pending in your ${providerName} account.`,
              ]
            : []),
          SAFE_DEFAULT_DELETE_WARNING,
          ...(providerInfo.activationPolicy?.reinstallPolicySummary
            ? [
                `${providerName} recovery policy (${providerInfo.activationPolicy.status.replace('_', ' ')}): ${providerInfo.activationPolicy.reinstallPolicySummary}`,
              ]
            : []),
        ],
        solutionSteps: renumberSolutionSteps([
          ...(isAccountActive || answers.esim_enabled !== 'yes'
            ? [
                {
                  title: isAccountActive
                    ? 'Verify the Existing eSIM Line Is Enabled & Test Service (Do Not Delete)'
                    : 'Verify the Installed eSIM Line is Switched ON',
                  instruction:
                    brand === 'apple'
                      ? 'Open Settings > Cellular > Tap your installed eSIM > Ensure "Turn On This Line" is ON, without deleting the profile, and verify cellular signal / service works.'
                      : brand === 'samsung'
                      ? 'Open Settings > Connections > SIM manager > Confirm the installed eSIM toggle is ON, without deleting the profile, and test cellular service.'
                      : 'Open Settings > Network & internet > SIMs > Confirm your installed eSIM is enabled, without deleting the profile, and test cellular service.',
                  pathBadge: getSimPath(),
                },
              ]
            : []),
          ...(!isAccountActive
            ? [
                {
                  title: `Verify Line Activation Status in ${providerName} Account`,
                  instruction: providerInfo.supportWebsite
                    ? `Log in to your ${providerName} app or ${providerInfo.supportWebsite} to confirm backend provisioning is Active (activation method: ${providerInfo.activationMethod}).`
                    : `Check your ${providerName} app or portal to confirm line provisioning has completed.`,
                },
              ]
            : []),
          ...(answers.restarted_device !== 'yes'
            ? [
                {
                  title: 'Restart Phone to Refresh Installed Profile',
                  instruction:
                    'Power off your device for 30–60 seconds and turn it back on to refresh the installed eSIM registration without removing the profile.',
                },
              ]
            : []),
          isAccountActive
            ? {
                title: `Escalate to ${providerName} Only If the Installed Line Fails to Provide Service`,
                instruction: `Escalate to ${providerName} only if the installed eSIM line fails to provide cellular service after verifying it is switched ON. Do NOT delete the profile blindly — ask ${providerName} to verify your existing profile and network registration.`,
              }
            : {
                title: `Check ${providerName} Reinstallation Policy Before Any Removal`,
                instruction: `If activation remains unsuccessful after verifying account status, contact ${providerName} support to refresh provisioning. Do NOT delete or reinstall the eSIM until ${providerName} confirms their reinstallation policy and whether a replacement QR is required.`,
              },
        ]),
        providerSpecificNote: `${providerName} setup & policy note: ${providerInfo.activationMethod}. Many eSIM profiles cannot be reinstalled once deleted unless reissued by ${providerName}.`,
        preventionAdvice:
          'Never delete an installed eSIM profile for the current order before checking the provider’s reinstallation policy.',
      };
    }

    // 3B. Profile IS listed in settings, but whether it matches the current order is unconfirmed
    if (identityUnconfirmed) {
      return {
        id: 'qr_profile_listed_identity_unconfirmed',
        title: 'eSIM Profile Listed in Settings — Verify Order Match First',
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: isActivationPending ? 'Activation problem' : 'Configuration',
        summaryReason: `An eSIM profile is already listed on your ${model || 'device'}, but it has not yet been confirmed whether it belongs to your current ${providerName} order or an older SIM. Verify the profile identity before rescanning the QR code or deleting any eSIM.`,
        whyIdentified: [
          'An eSIM profile is present in your Cellular / SIM Manager settings.',
          'Order match (carrier label / ICCID) has not yet been confirmed against your current order.',
          ...(isCameraNoDetect
            ? [
                'Camera scan issues cannot be diagnosed as a profile download failure while an unverified eSIM is already listed.',
              ]
            : []),
          ...(isActivationPending
            ? [
                `Provider activation status is reported as pending in your ${providerName} account.`,
              ]
            : []),
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: 'Compare Listed eSIM Label & ICCID Against Your Order',
            instruction:
              brand === 'apple'
                ? `Open Settings > General > About and compare the eSIM ICCID and carrier label with your ${providerName} order confirmation.`
                : `Open SIM Manager / SIMs and compare the listed eSIM provider label and ICCID with your ${providerName} order confirmation.`,
            pathBadge: getSimPath(),
          },
          {
            title: 'If It Matches This Order: Check Activation (Do Not Reinstall)',
            instruction: `Do NOT delete the profile or rescan the QR code. Confirm the line is toggled ON and check ${providerName} account activation status (${providerInfo.activationMethod}).`,
          },
          {
            title: 'Only If Confirmed Different/Older SIM: Add New Order Profile',
            instruction: isCameraNoDetect
              ? `If the listed SIM is an older plan, install the new order using a second screen, iOS Photos QR long-press, or manual SM-DP+ entry. Check ${providerName}'s reinstallation policy before deleting any existing eSIM.`
              : `If the listed SIM is an older plan, add the new order over stable Wi-Fi or contact ${providerName} if the new QR token returns an error.`,
          },
        ]),
        providerSpecificNote: `${providerName} activation method: ${providerInfo.activationMethod}. Always confirm ICCID/order match and provider reinstallation policy before removing a listed eSIM.`,
        preventionAdvice:
          'Label eSIM lines clearly after installation to avoid confusing new orders with older profiles.',
      };
    }

    // 3C. Camera cannot detect or scan QR code (no supporting evidence of installation failure)
    if (isCameraNoDetect) {
      return {
        id: 'qr_camera_scan_failure_new_profile',
        title: differentProfile
          ? 'QR Camera Scan Issue — Listed Profile Does Not Match Current Order'
          : qrSymptom === 'manual_needed'
          ? 'Manual SM-DP+ eSIM Entry Needed (Not an Installation Failure)'
          : 'QR Code Camera Scan Issue (Not an Installation Failure)',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Configuration',
        summaryReason: differentProfile
          ? `The eSIM currently listed in your settings belongs to an older or different SIM, so your new ${providerName} eSIM still needs to be added. Your camera is unable to detect or read the QR code (or manual SM-DP+ entry is needed) — this is an optical scanning/input issue, not confirmed evidence of a failed profile installation.`
          : `Your phone camera is unable to detect or read the ${providerName} QR code (or manual SM-DP+ entry is needed). Because no download timeout or carrier rejection error occurred, this is an optical scanning/input issue rather than a confirmed eSIM installation failure.`,
        whyIdentified: [
          qrSymptom === 'manual_needed'
            ? 'You indicated manual SM-DP+ activation code entry is needed rather than camera QR scanning.'
            : 'Camera could not detect or read the QR code — no profile download failure or carrier rejection was reported.',
          ...(differentProfile
            ? [
                `You confirmed the eSIM listed in settings belongs to an older or different SIM, not your current ${providerName} order.`,
              ]
            : isNotInstalled
            ? [
                'No eSIM profile for this order is currently listed in your device settings.',
              ]
            : [
                'Verify SIM settings before installing in case the profile was previously added.',
              ]),
          ...(isWifiUnstable
            ? [
                'Unstable or weak Wi-Fi was also reported; switch to stable Wi-Fi before downloading once the code is scanned.',
              ]
            : []),
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: 'Use Alternative QR Scanning Methods',
            instruction:
              brand === 'apple'
                ? 'Display the QR code on another bright screen with full white border visible, scan from Settings > Cellular > Add eSIM > Use QR Code (not the standard Camera app), or save the QR screenshot to Photos and long-press it to tap "Add eSIM".'
                : 'Display the QR code cleanly on a second bright screen with full white border visible, avoid glare, and scan directly inside Settings > SIM manager / SIMs > Add eSIM (or import QR from Gallery if supported).',
            pathBadge: getSimPath(),
          },
          {
            title: 'Enter SM-DP+ Details Manually or Use Provider App',
            instruction:
              brand === 'apple'
                ? `In Settings > Cellular > Add eSIM > Use QR Code, tap "Enter Details Manually" and paste the SM-DP+ Address & Activation Code from ${providerName} (or use: ${providerInfo.activationMethod}).`
                : brand === 'samsung'
                ? `In Settings > Connections > SIM manager > Add eSIM > Scan QR code, tap "Enter activation code" and enter the SM-DP+ details from ${providerName} (or use: ${providerInfo.activationMethod}).`
                : `Choose "Enter it manually" in Add eSIM settings and input the SM-DP+ Address & Activation Code from ${providerName} (or use: ${providerInfo.activationMethod}).`,
            pathBadge: 'Add eSIM > Enter Details Manually',
          },
          ...(answers.wifi_stable_during_install !== 'yes'
            ? [
                {
                  title: 'Connect to Stable Private Wi-Fi Before Download',
                  instruction:
                    'Ensure you are on reliable Wi-Fi with VPNs disabled before confirming the download step.',
                },
              ]
            : []),
          ...(answers.carrier_activation_status !== 'active'
            ? [
                {
                  title: `Confirm Order Readiness in ${providerName} App / Portal`,
                  instruction: `Verify in your ${providerName} account that your order is ready for download before contacting support.`,
                },
              ]
            : []),
        ]),
        providerSpecificNote: `${providerName} supported setup methods: ${providerInfo.activationMethod}.`,
        preventionAdvice:
          'Scan QR codes directly inside your device eSIM settings on a bright, glare-free second screen or use manual SM-DP+ entry.',
      };
    }

    // 3D. Genuine token / QR already used failure
    if (isAlreadyUsed) {
      return {
        id: 'qr_code_already_used',
        title: differentProfile
          ? 'QR Activation Token Invalid — Listed Profile Does Not Match Order'
          : 'QR Code / eSIM Activation Token Error',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Installation problem',
        summaryReason: differentProfile
          ? `The eSIM currently in settings belongs to an older or different SIM, while the QR code for your new ${providerName} order returned "Code no longer valid" or "Already used". Many providers treat QR activation tokens as single-use once a download attempt begins; check ${providerName}'s reinstallation/reissue policy before deleting any existing eSIM.`
          : `The QR scanner returned "Code no longer valid" or "Already used", indicating a consumed, expired, or invalidated activation token. Check SIM settings and ${providerName}'s reinstallation/reissue policy before deleting any eSIM or requesting a replacement.`,
        whyIdentified: [
          'Scanner returned "Code no longer valid", "Already used", or token error.',
          ...(differentProfile
            ? [
                `You confirmed the listed eSIM belongs to an older or different SIM, not this ${providerName} order.`,
              ]
            : []),
          'Many QR activation tokens cannot be rescanned once an initial download attempt occurs or is interrupted.',
          'Depending on provider policy, manual activation details or a reissued eSIM profile from support may be required.',
        ],
        solutionSteps: renumberSolutionSteps([
          ...(isNotInstalled || answers.esim_installed === 'not_sure'
            ? [
                {
                  title: 'Check SIM Settings for Any Newly Created Untitled Profile',
                  instruction:
                    brand === 'apple'
                      ? `Check Settings > Cellular > SIMs to ensure an untitled ${providerName} profile was not already saved during the earlier attempt. Do not delete any profile before checking ${providerName}'s reinstallation policy.`
                      : `Check SIM manager / SIMs to verify whether a new ${providerName} profile was partially saved. Do not delete any profile before checking ${providerName}'s reinstallation policy.`,
                  pathBadge: getSimPath(),
                },
              ]
            : []),
          ...(answers.wifi_stable_during_install !== 'yes'
            ? [
                {
                  title: 'Connect to Stable Wi-Fi (Disable VPNs)',
                  instruction:
                    'Before retrying or using a replacement token, connect to stable private Wi-Fi with any VPN disabled.',
                },
              ]
            : []),
          {
            title: 'Try Manual SM-DP+ Code Entry if Available',
            instruction:
              brand === 'apple'
                ? 'Settings > Cellular > Add eSIM > Use QR Code > Tap "Enter Details Manually" at the bottom. Enter the SM-DP+ address and activation code from your order if provided.'
                : brand === 'samsung'
                ? 'Settings > Connections > SIM manager > Add eSIM > Scan QR code > Tap "Enter activation code".'
                : 'Settings > Network & internet > SIMs > Add eSIM > Tap "Enter it manually".',
            pathBadge: 'Add eSIM > Enter Details Manually',
          },
          {
            title: `Check Reinstallation Policy & Request Replacement from ${providerName}`,
            instruction: providerInfo.supportWebsite
              ? `Visit ${providerInfo.supportWebsite} or open the ${providerName} app to verify order/RSP token status and request a replacement eSIM QR code under their reinstallation policy.`
              : `Contact ${providerName} customer support to check RSP reservation status and reissue your activation QR code.`,
          },
        ]),
        providerSpecificNote: `${providerName} technical note: Check ${providerName}'s reinstallation/reissue policy before deleting profiles (${providerInfo.activationMethod}).`,
        preventionAdvice:
          'Ensure an uninterrupted Wi-Fi connection when scanning single-use QR codes.',
      };
    }

    // 3E. Genuine carrier / RSP activation rejection ("Unable to activate eSIM")
    if (isCarrierError) {
      return {
        id: 'qr_carrier_rejected',
        title: isActivationPending
          ? `eSIM Activation Pending or Unsuccessful (${providerName})`
          : `eSIM Installation Rejected by Carrier / RSP Server (${providerName})`,
        evidenceStrength: 'High',
        confidence: 'High',
        category: isActivationPending ? 'Activation problem' : 'Installation problem',
        summaryReason: isActivationPending
          ? `Your device received an "Unable to activate eSIM" or carrier error while your ${providerName} account status is still pending or incomplete. Backend provisioning must finish before the eSIM can activate.`
          : `Your device scanned the QR code, but the carrier / Remote SIM Provisioning handshake returned "Unable to activate eSIM" or "Carrier unsupported", indicating a genuine installation or provisioning rejection.`,
        whyIdentified: [
          'System installer returned "Unable to activate eSIM" or carrier rejection.',
          ...(differentProfile
            ? [
                `You confirmed the currently listed eSIM belongs to an older or different SIM, not this ${providerName} order.`,
              ]
            : []),
          ...(isActivationPending
            ? [
                `Service activation in your ${providerName} account is reported as pending or incomplete.`,
              ]
            : []),
          ...(answers.carrier_locked !== 'unlocked'
            ? [
                'Device carrier-lock status has not been confirmed as unlocked.',
              ]
            : []),
        ],
        solutionSteps: renumberSolutionSteps([
          ...(answers.carrier_locked !== 'unlocked'
            ? [
                {
                  title:
                    brand === 'apple'
                      ? 'Verify Device Carrier Lock Status ("No SIM restrictions")'
                      : 'Verify Device Carrier Lock Status',
                  instruction:
                    brand === 'apple'
                      ? 'Open Settings > General > About > Carrier Lock and confirm it shows "No SIM restrictions".'
                      : 'Verify in Android settings or with your original carrier that the device is carrier-unlocked.',
                },
              ]
            : []),
          ...(answers.wifi_stable_during_install !== 'yes'
            ? [
                {
                  title: 'Connect to Stable Private Wi-Fi (VPN Off)',
                  instruction:
                    'Connect to reliable Wi-Fi and disable VPNs/Private Relay so the GSMA RSP certificate handshake can complete.',
                },
              ]
            : []),
          ...(answers.carrier_activation_status !== 'active'
            ? [
                {
                  title: `Verify Order & Activation Status in ${providerName} Portal`,
                  instruction: providerInfo.supportWebsite
                    ? `Log in to ${providerName} (${providerInfo.supportWebsite}) or your app to check if ID verification, payment, or backend provisioning is still pending.`
                    : `Check your ${providerName} account or app to ensure the order is marked Active.`,
                },
              ]
            : []),
          {
            title: `Contact ${providerName} Support (Check Reinstallation Policy)`,
            instruction: `Ask ${providerName} support to verify RSP provisioning for your EID/order and confirm their reinstallation policy before removing any partially created profile or requesting a replacement QR.`,
          },
        ]),
        providerSpecificNote: `${providerName} activation method: ${providerInfo.activationMethod}. Do not delete any newly listed profile until ${providerName} confirms whether reinstallation is permitted.`,
        preventionAdvice:
          'Confirm carrier unlock status, stable Wi-Fi, and active order status before installing a new eSIM.',
      };
    }

    // 3F. Unstable Wi-Fi timeout during download
    if (isWifiUnstable) {
      return {
        id: 'wifi_handshake_failed',
        title: 'Network Timeout During eSIM Profile Download',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Installation problem',
        summaryReason: `Downloading the encrypted eSIM security certificate from the GSMA Remote SIM Provisioning (RSP) server requires a stable, uninterrupted internet connection.`,
        whyIdentified: [
          'You reported Wi-Fi was weak, unstable, or disconnected during the installation attempt.',
          ...(differentProfile
            ? [
                `You confirmed the currently listed eSIM belongs to an older or different SIM, not this ${providerName} order.`,
              ]
            : []),
          'eSIM profile download requires a secure SSL handshake between your phone and the carrier server.',
          'Connection interruptions cause the download handshake to time out before completing.',
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: 'Connect to Stable Wi-Fi (Disable VPNs)',
            instruction:
              'Connect to a reliable private Wi-Fi network (avoid restrictive hotel/public captive portals) and disable active VPN connections or Apple Private Relay.',
          },
          {
            title: 'Retry eSIM Installation via Settings',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Add eSIM > Use QR Code > Scan your QR code again (or enter SM-DP+ manually).'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > SIM manager > Add eSIM > Scan QR code.'
                : 'Go to Settings > Network & internet > SIMs > Add eSIM.',
            pathBadge: getSimPath(),
          },
        ]),
        providerSpecificNote: `${providerName} profiles require continuous internet access during the initial download handshake.`,
        preventionAdvice:
          'Always complete eSIM installation while connected to stable Wi-Fi.',
      };
    }

    // 3G. Pending backend activation preventing QR setup
    if (isActivationPending) {
      return {
        id: issue === 'qr_code_error' ? 'qr_activation_pending' : 'carrier_activation_pending',
        title: `Order / Service Activation Pending (${providerName})`,
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Activation problem',
        summaryReason: `Your ${providerName} service or order status is currently reported as pending or incomplete, which can block QR activation until backend provisioning finishes.`,
        whyIdentified: [
          `Service activation is reported as pending in your ${providerName} account.`,
          ...(differentProfile
            ? [
                `The eSIM currently listed in settings belongs to an older or different SIM, not this ${providerName} order.`,
              ]
            : []),
          'Some carriers require order processing, ID checks, or SIM swap provisioning to complete before QR installation succeeds.',
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: `Check Order & Provisioning Status in ${providerName} App / Portal`,
            instruction: providerInfo.supportWebsite
              ? `Log in to ${providerName} (${providerInfo.supportWebsite}) or your mobile app to confirm whether ID verification or order provisioning is still pending.`
              : `Check your ${providerName} account or confirmation email for pending provisioning steps.`,
          },
          ...(answers.restarted_device !== 'yes'
            ? [
                {
                  title: 'Restart Device Once Order Shows Active',
                  instruction:
                    'Once provisioning is confirmed active, restart your phone and complete eSIM setup over stable Wi-Fi.',
                },
              ]
            : []),
          {
            title: `Contact ${providerName} Support if Pending Persists`,
            instruction: `Contact ${providerName} support to finalize backend provisioning or reissue activation credentials if needed.`,
          },
        ]),
        providerSpecificNote: `${providerName} activation method: ${providerInfo.activationMethod}.`,
        preventionAdvice:
          'Wait for confirmation that your eSIM order is ready before attempting repeated QR scans.',
      };
    }

    // 3H. Listed profile confirmed to belong to a different/older SIM (new order not yet installed)
    if (differentProfile) {
      return {
        id: 'qr_different_profile_order_mismatch',
        title: `Installed eSIM Does Not Match Current Order (${providerName})`,
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Installation problem',
        summaryReason: `The eSIM profile currently listed on your ${model || 'device'} belongs to an older or different SIM, not your current ${providerName} order. Your new order's eSIM still needs to be installed.`,
        whyIdentified: [
          `You confirmed the listed eSIM in settings belongs to an older or different SIM rather than your current ${providerName} order.`,
          'Your current order profile has not yet been downloaded to device settings.',
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: `Install Your New ${providerName} eSIM Order`,
            instruction:
              brand === 'apple'
                ? `Go to Settings > Cellular > Add eSIM > Use QR Code (or "Enter Details Manually") to add your new ${providerName} order. Do not delete older profiles unless you no longer need them and have checked provider reinstallation rules.`
                : brand === 'samsung'
                ? `Go to Settings > Connections > SIM manager > Add eSIM to install your new ${providerName} order.`
                : `Go to Settings > Network & internet > SIMs > Add eSIM to install your new ${providerName} order.`,
            pathBadge: getSimPath(),
          },
          ...(answers.wifi_stable_during_install !== 'yes'
            ? [
                {
                  title: 'Ensure Stable Wi-Fi During Download',
                  instruction:
                    'Connect to reliable Wi-Fi (VPN off) while downloading the new eSIM profile.',
                },
              ]
            : []),
          ...(answers.carrier_activation_status !== 'active'
            ? [
                {
                  title: `Verify Order Status in ${providerName} App / Portal`,
                  instruction: `Confirm your new ${providerName} order is marked Active / Ready for Download.`,
                },
              ]
            : []),
        ]),
        providerSpecificNote: `${providerName} activation method: ${providerInfo.activationMethod}.`,
        preventionAdvice:
          'Rename or label each eSIM in settings by order or trip so older profiles are easy to tell apart.',
      };
    }

    // 3I. General installation fallback (profile not installed, no specific QR error symptom)
    return {
      id: 'general_cant_install_profile',
      title: 'eSIM Profile Installation Issue',
      evidenceStrength: 'Medium',
      confidence: 'Medium',
      category: 'Installation problem',
      summaryReason: `Your ${model || 'device'} was unable to complete the eSIM profile installation for ${providerName}.`,
      whyIdentified: [
        'Reported issue is eSIM profile installation failure.',
        'eSIM installation requires EID compatibility, carrier unlock status, stable Wi-Fi, and a valid activation token.',
      ],
      solutionSteps: renumberSolutionSteps([
        {
          title: 'Verify Device eSIM Hardware Compatibility (EID Check)',
          instruction:
            brand === 'apple'
              ? 'Settings > General > About > Scroll to EID, or dial *#06# to verify a 32-digit EID number exists.'
              : 'Settings > About phone > Status information > EID, or dial *#06#.',
          pathBadge:
            brand === 'apple'
              ? 'Settings > General > About'
              : 'Settings > About phone',
        },
        ...(answers.carrier_locked !== 'unlocked'
          ? [
              {
                title: 'Verify Device is Carrier-Unlocked',
                instruction:
                  brand === 'apple'
                    ? 'Confirm Settings > General > About > Carrier Lock displays "No SIM restrictions".'
                    : 'Confirm your device is unlocked and accepts third-party carrier SIMs.',
              },
            ]
          : []),
        ...(answers.wifi_stable_during_install !== 'yes'
          ? [
              {
                title: 'Connect to Stable Wi-Fi and Retry Installation',
                instruction:
                  'Connect to reliable Wi-Fi (VPN off) and retry scanning the QR code or entering SM-DP+ details manually.',
                pathBadge: getSimPath(),
              },
            ]
          : [
              {
                title: 'Try Manual SM-DP+ or Provider App Installation',
                instruction: `Use "Enter Details Manually" in Add eSIM settings or install directly via ${providerName} (${providerInfo.activationMethod}).`,
                pathBadge: getSimPath(),
              },
            ]),
        {
          title: `Contact ${providerName} Support if Needed`,
          instruction: `Contact ${providerName} to verify profile state on the RSP server, confirm reinstallation policy, or request a replacement QR code.`,
        },
      ]),
      providerSpecificNote: `${providerName} activation method: ${providerInfo.activationMethod}.`,
      preventionAdvice:
        'Verify carrier unlock status and connect to stable Wi-Fi before installing eSIM profiles.',
    };
  }

  // =========================================================================
  // PRIORITY 4: SHARED ACTIVATION DECISION SYSTEM (wont_activate)
  // =========================================================================
  if (issue === 'wont_activate') {
    const normalizedActivationSession: DiagnosticSession = {
      device: { brand, model },
      provider: {
        providerId,
        customName: customProviderName,
        countryCode: providerInfo.countryCode,
        countryName: providerCountryLabel,
      },
      problem: issue,
      location,
      answers,
    };
    return evaluateActivationDecision(
      normalizedActivationSession,
      providerInfo,
      providerName
    ).evaluation;
  }

  // =========================================================================
  // CONTRADICTION GUARD: "Signal available but no internet" + "No Service/SOS"
  // Returns a cautious Low-evidence clarification diagnosis if evaluated directly
  // without first resolving the UI ClarificationDialog.
  // =========================================================================
  if (issue === 'signal_no_internet' && answers.signal_bars === 'no') {
    return {
      id: 'signal_contradiction_clarification_needed',
      title: 'Conflicting Signal Status Reported — Verify Status Bar First',
      evidenceStrength: 'Low',
      confidence: 'Low',
      category: 'Unknown issue',
      summaryReason: `Your answers contain conflicting signal details on your ${model || 'device'}: you selected "Signal available but no internet", yet also reported "No Service / SOS" (zero signal bars). Confirm your actual status bar indicator on the ${providerName} eSIM before following either the radio registration path or the mobile data path.`,
      whyIdentified: [
        'Primary symptom selected was "Signal available but no internet".',
        'Signal bar question was answered "No (No Service or SOS)".',
        'Mobile data troubleshooting requires active tower reception, whereas No Service/SOS requires radio registration checks — evidence strength is kept Low until the status bar is verified.',
      ],
      solutionSteps: renumberSolutionSteps([
        {
          title: 'Verify Actual Signal Indicator for This eSIM Line',
          instruction:
            brand === 'apple'
              ? 'Swipe down Control Center from the top-right corner and check whether your eSIM line shows signal bars/4G/5G or "No Service / SOS Only".'
              : brand === 'samsung'
              ? 'Swipe down Quick Settings twice and check whether your eSIM line shows signal bars/4G/5G or "No Service / Emergency calls only".'
              : 'Swipe down the notification shade twice and inspect whether your eSIM line shows signal bars/LTE/5G or "No Service".',
        },
        {
          title: 'If Status Bar Shows No Service / SOS (Zero Bars)',
          instruction:
            'Toggle Airplane Mode ON for 15 seconds and OFF, test outdoors, and check Manual Network Selection before contacting support.',
          pathBadge: getManualNetworkPath(),
        },
        {
          title: 'If Status Bar Shows Signal Bars (No Internet)',
          instruction:
            'Verify Master Mobile Data is ON, confirm this eSIM is assigned as the active Mobile Data line, check Data Roaming if abroad or using a travel eSIM, and verify APN/plan balance.',
          pathBadge: getSimPath(),
        },
        {
          title: `Contact ${providerName} Support After Confirming Status Bar State`,
          instruction: `Once you confirm whether your device shows No Service/SOS or visible signal bars without mobile data, share that confirmed state with ${providerName} support. ${SAFE_DEFAULT_DELETE_WARNING}`,
        },
      ]),
      providerSpecificNote: `${providerName} troubleshooting depends on whether cellular signal is absent (radio registration) or present without internet (data routing/allowance).`,
      preventionAdvice: SAFE_DEFAULT_DELETE_WARNING,
    };
  }

  // =========================================================================
  // PRIMARY SYMPTOM ROUTING: DATA / INTERNET BRANCH
  // (Symptom is 'signal_no_internet' or 'slow_internet' or customer confirmed signal bars)
  // =========================================================================
  const isDataInternetBranch =
    issue === 'signal_no_internet' ||
    issue === 'slow_internet' ||
    (issue !== 'installed_no_signal' && answers.signal_bars === 'yes');

  if (isDataInternetBranch) {
    // 1. Mobile Data enabled
    if (answers.mobile_data_turned_on === 'no') {
      const signalWhy =
        answers.signal_bars === 'yes'
          ? 'Although signal bars are visible, cellular IP data transmission is blocked while the master Mobile Data toggle is OFF.'
          : answers.signal_bars === 'no'
          ? 'You also reported No Service / SOS (no signal bars), so after switching master Mobile Data ON you will still need cellular signal registration.'
          : 'Signal bar visibility on this eSIM was reported as Not Sure / unconfirmed; regardless of tower signal, no cellular internet traffic can transmit while the master Mobile Data toggle is OFF.';
      return {
        id: 'master_mobile_data_disabled',
        title: 'Master Mobile Data Toggle is Switched OFF',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Mobile data configuration problem',
        summaryReason: `Cellular mobile data is disabled at the master system level on your ${model || 'device'}. No internet traffic can transmit over any cellular line until this master toggle is enabled.`,
        whyIdentified: [
          'You indicated Cellular / Mobile Data is turned OFF in device settings.',
          signalWhy,
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Turn ON Master Mobile Data',
            instruction:
              brand === 'apple'
                ? 'Open Settings > Cellular > Switch "Cellular Data" to ON (green).'
                : brand === 'samsung'
                ? 'Open Settings > Connections > Data usage > Switch "Mobile data" to ON (blue).'
                : 'Open Settings > Network & internet > Switch "Mobile data" to ON.',
            pathBadge: getSimPath(),
          },
          {
            stepNumber: 2,
            title: 'Verify Quick Settings / Control Center Icon',
            instruction:
              'Swipe down Control Center or Quick Settings and verify the cellular data antenna icon is active.',
          },
        ],
        providerSpecificNote: `General device setting prerequisite (not ${providerName}-specific): Master Cellular / Mobile Data must be switched ON in device settings before any cellular internet traffic can work.`,
        preventionAdvice:
          'Keep cellular data active when away from trusted Wi-Fi networks.',
      };
    }

    // 2. Correct eSIM selected for mobile data
    if (answers.esim_selected_for_data === 'no') {
      return {
        id: 'wrong_data_sim_selected',
        title: 'Mobile Data Assigned to Wrong SIM Line',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'SIM selection problem',
        summaryReason: `Your ${model || 'device'} has dual SIMs active, but mobile internet is currently routed through your Primary / Home SIM rather than your ${providerName} eSIM.`,
        whyIdentified: [
          'You indicated your Primary/Other SIM is currently selected as the active Mobile Data line.',
          'Dual-SIM smartphones only route packet internet data through ONE designated SIM card at a time.',
          'Internet requests are failing because data priority is pointing to an inactive or non-data line.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: `Select ${providerName} for Mobile Data`,
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap "Cellular Data" > Select your eSIM profile.'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > SIM manager > Under "Preferred SIMs", tap Mobile data and select your eSIM.'
                : 'Go to Settings > Network & internet > SIMs > Select your eSIM > Enable "Mobile data".',
            pathBadge: getSimPath(),
          },
          {
            stepNumber: 2,
            title: 'Disable Automatic Cellular Data Switching',
            instruction:
              brand === 'apple'
                ? 'In Settings > Cellular > Cellular Data, turn OFF "Allow Cellular Data Switching" to prevent iOS from silently falling back to your other SIM.'
                : 'Ensure auto-data switching between SIMs is turned off in SIM manager.',
            pathBadge:
              brand === 'apple'
                ? 'Settings > Cellular > Cellular Data'
                : undefined,
          },
        ],
        providerSpecificNote: `${providerName} data will only flow when this eSIM line is explicitly chosen for Mobile Data.`,
        preventionAdvice:
          'Label your SIMs clearly in settings to prevent assignment confusion.',
      };
    }

    // 3. Data roaming if outside home country
    if (
      (isTravelEsim || location === 'international') &&
      (answers.roaming_enabled === 'no' ||
        answers.data_roaming_on === 'no' ||
        answers.roaming_enabled === 'not_sure')
    ) {
      if (isDomesticCarrier && location === 'international') {
        return {
          id: 'domestic_esim_roaming_abroad',
          title: `Domestic ${providerName} eSIM Abroad: International Roaming Add-On Required`,
          evidenceStrength: 'High',
          confidence: 'High',
          category: 'Roaming problem',
          summaryReason: `Your ${model || 'phone'} is connected to foreign cell towers abroad with your domestic ${providerName} (${providerCountryLabel}) eSIM. Domestic mobile carriers generally require an active International Roaming Pack or roaming pass to pass data outside ${providerCountryLabel}.`,
          whyIdentified: [
            `You are traveling abroad outside ${providerCountryLabel} with your ${providerName} domestic eSIM.`,
            'The phone is connected to a local tower but mobile data routing is restricted by roaming policy or device Data Roaming toggle.',
            `${providerName} (${providerInfo.hostNetwork || providerCountryLabel}) requires an active roaming pass or international roaming activation for data outside ${providerCountryLabel}.`,
          ],
          solutionSteps: [
            {
              stepNumber: 1,
              title: `Activate an International Roaming Pack in ${providerName} App`,
              instruction: `Open the ${providerName} mobile app or log into your account portal to confirm an International Roaming Pack is active and check roaming rates for your destination country.`,
            },
            {
              stepNumber: 2,
              title: 'Turn ON Data Roaming in Device Settings',
              instruction:
                brand === 'apple'
                  ? 'Go to Settings > Cellular > Tap your eSIM > Turn ON "Data Roaming".'
                  : brand === 'samsung'
                  ? 'Go to Settings > Connections > Mobile networks > Turn ON "Data roaming".'
                  : 'Go to Settings > Network & internet > SIMs > Tap eSIM > Turn ON "Roaming".',
              pathBadge: getRoamingPath(),
            },
          ],
          providerSpecificNote: `${providerName} is a ${providerCountryLabel} domestic provider. International roaming requires an active roaming add-on or international roaming allowance in your account.`,
          preventionAdvice:
            'Purchase your domestic carrier roaming pack or a dedicated travel eSIM before boarding your flight.',
        };
      }

      return {
        id: 'roaming_disabled_travel',
        title: isTravelEsim
          ? 'Data Roaming is Disabled on Travel eSIM'
          : 'Data Roaming is Disabled While Abroad',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Roaming problem',
        summaryReason: isTravelEsim
          ? `Travel eSIMs from ${providerName} operate via partner roaming agreements. With Data Roaming turned OFF on the eSIM line, your phone blocks all internet data packets even though signal bars show tower reception.`
          : `While using your eSIM outside its home country, Data Roaming is turned OFF on the eSIM line, blocking internet data packets even though signal bars show tower reception.`,
        whyIdentified: [
          'You reported that Data Roaming is turned OFF or unconfirmed in your eSIM settings.',
          'Signal bars confirm radio tower reception, but they do not guarantee data routing — internet packets are blocked when Data Roaming is OFF.',
          isTravelEsim
            ? 'Travel eSIMs require Data Roaming turned ON to route data through local partner networks.'
            : 'International roaming requires Data Roaming turned ON for this eSIM and an active roaming allowance if using a domestic carrier.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: isTravelEsim
              ? 'Turn ON Data Roaming for the Travel eSIM'
              : 'Turn ON Data Roaming for This eSIM Line Only',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap this eSIM line > Turn ON "Data Roaming" (keep Data Roaming OFF on any other primary SIM).'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Turn ON "Data roaming" for this eSIM.'
                : 'Go to Settings > Network & internet > SIMs > Tap this eSIM > Turn ON "Roaming".',
            pathBadge: getRoamingPath(),
          },
          {
            stepNumber: 2,
            title: 'Toggle Airplane Mode to Refresh Session',
            instruction:
              'Turn ON Airplane Mode for 10 seconds, then turn it OFF. Open a browser and load a test webpage.',
          },
        ],
        providerSpecificNote: isTravelEsim
          ? `${providerName} travel packages are prepaid; turning Data Roaming ON for the ${providerName} eSIM does not add home-carrier roaming fees (keep your home SIM's Data Roaming OFF).`
          : `Keep Data Roaming OFF on any separate primary home SIM to prevent unintended international roaming charges.`,
        preventionAdvice: isTravelEsim
          ? 'Turn Data Roaming ON for your travel eSIM upon landing, while checking your home carrier’s policy before roaming abroad.'
          : 'Enable Data Roaming when roaming abroad with an active pack or when your domestic carrier specifies Data Roaming ON for domestic extended partner coverage.',
      };
    }

    // 4. APN configuration (Check if 'no' or 'not_sure')
    // Differentiate verified, partially_verified (plan/device-dependent), and unverified/automatic carriers.
    if (
      answers.apn_configured === 'no' ||
      answers.apn_configured === 'not_sure'
    ) {
      const isUnsure = answers.apn_configured === 'not_sure';
      return {
        id: isUnsure ? 'apn_verification_required' : 'apn_configuration_needed',
        title: hasVerifiedApn
          ? isUnsure
            ? `APN (Access Point Name) Verification Required: "${defaultApn}"`
            : `APN (Access Point Name) Missing or Incorrect: "${defaultApn}"`
          : hasPartiallyVerifiedApn
          ? `APN Configuration Needs Official ${providerName} Check`
          : 'APN Uses Automatic Carrier Settings / Provider Verification Needed',
        evidenceStrength: hasVerifiedApn
          ? 'High'
          : hasPartiallyVerifiedApn
          ? 'Medium'
          : isUnsure
          ? 'Low'
          : 'Medium',
        confidence: hasVerifiedApn
          ? 'High'
          : hasPartiallyVerifiedApn
          ? 'Medium'
          : 'Low',
        category: 'APN/configuration problem',
        summaryReason: hasVerifiedApn
          ? isUnsure
            ? `Your device shows signal bars, which confirm radio reception but not active internet routing. Because APN configuration for ${providerName} is unconfirmed, verify it is set to "${defaultApn}".`
            : `Your ${model || 'phone'} has radio signal with the tower, which does not prove internet data routing is active. The APN for ${providerName} is reported unconfigured and should be set to "${defaultApn}".`
          : hasPartiallyVerifiedApn
          ? `Your device has radio signal, but signal bars alone do not prove data packets are routing. APN values for ${providerName} vary by device type or plan (${providerInfo.apnNote || `commonly "${partialApnHint}"`}), so check official ${providerName} instructions before editing automatic settings.`
          : `Your device shows radio signal, but signal bars alone do not prove internet routing, plan allowance, or gateway status. Exact manual APN details for ${providerName} are unverified or carrier-managed automatically — keep automatic carrier settings unless ${providerName}'s official portal specifies otherwise.`,
        whyIdentified: [
          'Signal bars confirm radio tower reception, but they do not prove internet packet routing or active plan allowance.',
          isUnsure
            ? 'Your APN configuration has not been confirmed yet.'
            : 'APN was reported blank, missing, or unconfigured.',
          hasVerifiedApn
            ? `${providerName}'s officially verified APN string is "${defaultApn}".`
            : hasPartiallyVerifiedApn
            ? `${providerName}'s APN depends on device/package (see official notes: ${providerInfo.apnNote || partialApnHint}).`
            : `No universal manual APN is verified for ${providerName}; carrier settings are typically pushed automatically.`,
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Inspect APN Settings (Keep Automatic Bundle If Locked)',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap your eSIM > Check if "Cellular Data Network" appears (many carriers lock and manage APN automatically).'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Access Point Names > Select your eSIM.'
                : 'Go to Settings > Network & internet > SIMs > Tap your eSIM > Access Point Names.',
            pathBadge: getApnPath(),
          },
          hasVerifiedApn
            ? {
                stepNumber: 2,
                title: `Set / Verify APN field is exactly: "${defaultApn}"`,
                instruction: `In the "APN" field (and LTE Setup APN if shown), verify or enter "${defaultApn}". Leave Username and Password blank unless specifically instructed by ${providerName}.`,
                copyableValue: defaultApn,
                copyableLabel: `${providerName} APN`,
              }
            : hasPartiallyVerifiedApn
            ? {
                stepNumber: 2,
                title: `Verify Official ${providerName} APN for Your Specific Device / Plan`,
                instruction: `${providerInfo.apnNote || `Check your ${providerName} app or official support email before editing.`}${providerInfo.apnNote ? '' : ` Standard smartphones often use "${partialApnHint}", while hotspots/data plans or destination eSIMs may differ.`}`,
              }
            : {
                stepNumber: 2,
                title: `Check Official ${providerName} Portal & Remaining Data Balance`,
                instruction: `Confirm in your ${providerName} app, welcome email, or official website whether any manual APN is required, and verify that your plan is active with remaining data balance.`,
              },
          {
            stepNumber: 3,
            title:
              answers.restarted_device === 'yes'
                ? 'Save (If Updated) & Toggle Airplane Mode'
                : 'Save (If Updated) & Restart / Toggle Airplane Mode',
            instruction:
              answers.restarted_device === 'yes'
                ? 'If you updated an editable APN field, tap Save, select it, and toggle Airplane Mode ON for 10 seconds and OFF to refresh your data session.'
                : 'If you updated an editable APN field, tap Save, select it, and restart your phone (or toggle Airplane Mode ON for 10s and OFF).',
          },
        ],
        providerSpecificNote: hasVerifiedApn
          ? `${providerName} verified APN: "${defaultApn}". ${providerInfo.apnNote || providerInfo.notes || ''}`.trim()
          : hasPartiallyVerifiedApn
          ? `${providerName} (Partially verified APN): ${providerInfo.apnNote || `Varies by plan/device (e.g. "${partialApnHint}").`}`
          : `${providerName}: Exact manual APN is unverified / carrier-managed. Rely on automatic carrier settings unless official ${providerName} support specifies an APN.`,
        preventionAdvice:
          'Avoid typing unverified APNs from third-party blogs; match your provider’s official confirmation email or keep automatic carrier settings.',
      };
    }

    // 5. Network mode / Slow internet
    if (issue === 'slow_internet') {
      return {
        id: 'slow_internet_network_mode',
        title: 'Network Mode / Data Throttling Check',
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Mobile data configuration problem',
        summaryReason: `Your ${model || 'device'} has active cellular data connectivity, but speeds are slow. This may be due to 5G/LTE mode preferences, regional tower congestion, or carrier fair usage policy throttling.`,
        whyIdentified: [
          'You reported cellular data is operational but running at degraded speeds.',
          'Selecting 5G Auto or LTE preferred network modes optimizes radio tower bandwidth.',
          'Checking high-speed quota balance confirms whether speed throttling has occurred.',
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: 'Set Preferred Network Mode to 5G Auto / LTE',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap eSIM > Voice & Data > Select "5G Auto" or "LTE".'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Network mode > Select "5G/LTE/3G/2G (auto connect)".'
                : 'Go to Settings > Network & internet > SIMs > Tap eSIM > Preferred network type > Select "5G" or "LTE".',
            pathBadge: getVoltePath(),
          },
          ...(answers.restarted_device !== 'yes'
            ? [
                {
                  title: 'Restart Phone to Clear Tower Congestion Session',
                  instruction:
                    'Power off your device completely, wait 30 seconds, and turn back on to connect to a less congested carrier sector.',
                },
              ]
            : [
                {
                  title: 'Toggle Airplane Mode to Switch Cell Sector',
                  instruction:
                    'Turn Airplane Mode ON for 30 seconds and OFF to attach to a less congested carrier sector.',
                },
              ]),
          {
            title: `Check High-Speed Data Allowance in ${providerName} Portal`,
            instruction: `Log into ${providerName} app/portal to verify if your high-speed quota was reached.`,
          },
        ]),
        providerSpecificNote: `${providerName} network operates on ${providerInfo.hostNetwork || 'authorized high-speed network'}.`,
        preventionAdvice:
          'Monitor data usage in your provider app to avoid fair usage throttling.',
      };
    }

    // 6. Device restart required
    if (answers.restarted_device === 'no') {
      return {
        id: 'stuck_baseband_reboot_needed',
        title: 'Phone Requires Restart to Refresh Data Session',
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Mobile data configuration problem',
        summaryReason: `Your ${model || 'device'} has not been restarted since configuring mobile data settings for ${providerName}. Restarting the phone clears the IP routing cache and establishes a clean PDP data context.`,
        whyIdentified: [
          'You indicated the phone has not been restarted after adding the eSIM profile.',
          'Restarting the device refreshes SIM profile state and initiates a clean data session.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Perform a Complete Restart',
            instruction:
              brand === 'apple'
                ? 'Hold Side Button + Volume Down until "Slide to Power Off" appears. Power down completely, wait 30–60 seconds, then turn back on.'
                : 'Press and hold Power button > select "Power Off" or "Restart". Wait 30–60 seconds and turn back on.',
          },
          {
            stepNumber: 2,
            title: 'Reconnect to the mobile network',
            instruction:
              'Turn ON Airplane Mode for 10 seconds, then turn it OFF to refresh the cellular data link.',
          },
        ],
        providerSpecificNote: `General device guidance: Restarting your phone refreshes cellular gateway routing (check official ${providerName} support for carrier-specific instructions).`,
        preventionAdvice:
          'Always restart your device after changing cellular configuration.',
      };
    }

    // 7. Data allowance / Provider provisioning
    if (
      answers.carrier_activation_status === 'pending' ||
      answers.carrier_activation_status === 'not_sure'
    ) {
      return {
        id: 'carrier_activation_pending',
        title: `Service Activation / Data Allowance Check (${providerName})`,
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Activation problem',
        summaryReason: `Your ${model || 'device'} has signal bars, but mobile internet data is not flowing. This may indicate a pending activation or depleted data allowance with ${providerName}.`,
        whyIdentified: [
          'Signal bars are active on the device.',
          'Account status is unconfirmed or marked pending.',
          'Verifying active data balance in your provider portal ensures high-speed data is available.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: `Check Account Status & Balance in ${providerName} App`,
            instruction: providerInfo.supportWebsite
              ? `Open the ${providerName} app or visit ${providerInfo.supportWebsite} to check your remaining high-speed data balance and line status.`
              : `Check your ${providerName} account portal.`,
          },
          {
            stepNumber: 2,
            title: 'Toggle Airplane Mode After Confirming Active Balance',
            instruction:
              'Toggle Airplane Mode ON for 10 seconds and OFF to re-authenticate with the data network.',
          },
        ],
        providerSpecificNote: `${providerName} support: ${providerInfo.supportWebsite || 'Check provider help portal.'}`,
        preventionAdvice:
          'Check plan balance in your account app if data stops working unexpectedly.',
      };
    }

    // 8. Possible provider-side issue across all locations (outage cannot be confirmed offline)
    if (answers.location_scope === 'everywhere') {
      const settingsSummary = hasVerifiedApn
        ? 'reported device settings and verified APN details'
        : 'reported device settings';
      const statusPageUrl =
        providerInfo.supportDirectory?.networkStatusPage || providerInfo.supportWebsite;
      return {
        id: 'possible_carrier_outage',
        title: `Possible Provider-Side Issue; Outage Not Confirmed (${providerName})`,
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Possible provider outage',
        summaryReason: `Your ${model || 'phone'} shows signal bars and ${settingsSummary} appear enabled, yet data fails across multiple locations. Signal bars only show radio tower reception — not active internet routing or account allowance. An outage cannot be confirmed offline; this points to a possible provider-side data provisioning, gateway routing, plan balance, or unconfirmed network incident on ${providerInfo.hostNetwork || providerName}.`,
        whyIdentified: [
          'Signal bars confirm radio tower reception, but do not prove data routing or account allowance are active.',
          'Reported device toggles (eSIM enabled, Mobile Data ON, SIM selection) are confirmed.',
          'Failure occurs across multiple locations rather than one indoor deadzone.',
          'Live carrier outage status cannot be confirmed offline; check the official status page and account data allowance.',
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: `Check ${providerName} Official Status Page (Outage Not Confirmed) & Plan Balance`,
            instruction: statusPageUrl
              ? `Open ${statusPageUrl} (over Wi-Fi) to check for any official service disruption, and verify in the ${providerName} app that high-speed data allowance and account provisioning are active.`
              : `Open the ${providerName} app or help center over Wi-Fi to check plan balance and any official service disruption notices.`,
          },
          ...(isTravelEsim || location === 'international'
            ? [
                {
                  title: 'Test an Alternate Authorized Roaming Partner Network',
                  instruction:
                    brand === 'apple'
                      ? 'Go to Settings > Cellular > Network Selection > Turn OFF Automatic, and test another partner operator authorized by your roaming plan.'
                      : brand === 'samsung'
                      ? 'Go to Settings > Connections > Mobile networks > Network operators > Turn OFF Select automatically, and test another authorized partner.'
                      : 'Go to Settings > Network & internet > SIMs > Tap your eSIM > Turn OFF Automatically select network, and test an authorized partner.',
                  pathBadge: getManualNetworkPath(),
                },
              ]
            : []),
          {
            title: 'Contact Provider Support for Account & Gateway Check',
            instruction:
              'Share this diagnostic summary with customer support so they can inspect your account provisioning, data allowance, and packet gateway routing.',
          },
        ]),
        providerSpecificNote: `${providerName} official support: ${providerInfo.supportWebsite || 'Check provider help center'}. (Outage status is not verified offline.)`,
        preventionAdvice:
          'Verify plan validity and official carrier status announcements before resetting network settings or removing your eSIM.',
      };
    }

    // 9. Location-specific indoor / basement / remote in Data Branch
    // If signal exists and settings are verified, localized data attenuation / tower sector congestion
    if (answers.location_scope === 'specific_spot') {
      return {
        id: 'local_data_congestion_or_attenuation',
        title: 'Localized Mobile Data Signal Attenuation',
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Mobile data configuration problem',
        summaryReason: `Signal bars are present, but mobile data throughput is degraded in this specific indoor, basement, or remote location. Building materials and physical obstacles can impede high-frequency data carrier bands while low-frequency signal remains visible.`,
        whyIdentified: [
          'Signal bars are visible on your device.',
          'You reported the issue only occurs in one specific location (e.g. basement, indoor concrete building, or remote area).',
          'High-frequency 4G/5G data carrier frequencies experience heavy physical attenuation through reinforced concrete and subterranean walls.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Test Data Outdoors or Near an Exterior Window',
            instruction:
              'Move toward a window or outdoors to verify whether data throughput resumes without physical building interference.',
          },
          {
            stepNumber: 2,
            title: 'Toggle Airplane Mode to Connect to Stronger Sector',
            instruction:
              'Turn ON Airplane Mode for 10-15 seconds and turn it OFF to reconnect to the strongest local cell tower sector.',
          },
          {
            stepNumber: 3,
            title: 'Enable Wi-Fi Calling for Indoor Coverage',
            instruction:
              'If available on your device, enable Wi-Fi Calling to route communications seamlessly over local Wi-Fi.',
          },
        ],
        providerSpecificNote: `${providerName} operates on ${providerInfo.hostNetwork || 'authorized carrier infrastructure'}.`,
        preventionAdvice:
          'Use Wi-Fi in subterranean or heavily insulated indoor areas.',
      };
    }

    // 10. Fallback data troubleshooting
    return {
      id: 'systematic_data_troubleshooting',
      title: 'Systematic Mobile Data Verification Required',
      evidenceStrength: 'Medium',
      confidence: 'Medium',
      category: 'Mobile data configuration problem',
      summaryReason: `Your ${model || 'device'} has radio signal bars, but radio reception alone does not prove mobile data packets are routing through ${providerName}. Follow this verification sequence to isolate the data layer.`,
      whyIdentified: [
        'Signal bars confirm cell tower reception, but mobile internet packets are failing.',
        'Checking SIM data assignment, official APN rules, device restart, and plan balance isolates most routing issues.',
      ],
      solutionSteps: renumberSolutionSteps([
        ...(answers.esim_selected_for_data !== 'yes'
          ? [
              {
                title: 'Confirm Mobile Data is Assigned to eSIM',
                instruction:
                  brand === 'apple'
                    ? 'Settings > Cellular > Cellular Data > Select your eSIM profile.'
                    : brand === 'samsung'
                    ? 'Settings > Connections > SIM manager > Preferred SIMs > Mobile data > Select your eSIM.'
                    : 'Settings > Network & internet > SIMs > Select your eSIM > Enable "Mobile data".',
                pathBadge: getSimPath(),
              },
            ]
          : []),
        ...(answers.apn_configured !== 'yes'
          ? [
              hasVerifiedApn
                ? {
                    title: `Verify APN is Set to: "${defaultApn}"`,
                    instruction: `Check Cellular Data Network / Access Point Names and ensure APN is typed as "${defaultApn}".`,
                    copyableValue: defaultApn,
                    copyableLabel: 'APN Setting',
                    pathBadge: getApnPath(),
                  }
                : hasPartiallyVerifiedApn
                ? {
                    title: `Check Official ${providerName} APN Note`,
                    instruction: `${providerInfo.apnNote || `Check your ${providerName} app or confirmation email before editing APN defaults.`}`,
                    pathBadge: getApnPath(),
                  }
                : {
                    title: `Check Official APN Instructions for ${providerName}`,
                    instruction: `Check your ${providerName} welcome email or official support portal to verify whether a custom APN is needed or automatic carrier settings apply.`,
                    pathBadge: getApnPath(),
                  },
            ]
          : []),
        ...(answers.restarted_device !== 'yes'
          ? [
              {
                title: 'Restart Phone to Reset Data Connection',
                instruction:
                  'Turn your device off completely for 30 seconds and turn back on.',
              },
            ]
          : []),
        {
          title: `Verify Data Balance & Gateway Routing with ${providerName}`,
          instruction: `Confirm remaining high-speed data balance in your ${providerName} app/portal and contact support if data packets still fail to route.`,
        },
      ]),
      providerSpecificNote: hasVerifiedApn
        ? `${providerName} verified APN is "${defaultApn}".`
        : hasPartiallyVerifiedApn
        ? `${providerName} (Partially verified APN): ${providerInfo.apnNote || `Commonly "${partialApnHint}" — varies by device or plan.`}`
        : `${providerName}: exact manual APN is unverified / carrier-managed.`,
      preventionAdvice:
        'Always check SIM data line assignment when using dual SIMs.',
    };
  }

  // =========================================================================
  // PRE-DEPARTURE TRAVEL eSIM CHECK (before ordinary No Service branch)
  // =========================================================================
  if (
    providerInfo.providerType === 'travel_esim' &&
    location === 'home_country' &&
    answers.signal_bars === 'no' &&
    answers.activation_device_status !== 'unable_to_activate'
  ) {
    const preDepartureSession: DiagnosticSession = {
      device: { brand, model },
      provider: {
        providerId,
        customName: customProviderName,
        countryCode: providerInfo.countryCode,
        countryName: providerCountryLabel,
      },
      problem: issue,
      location,
      answers: {
        ...answers,
        activation_device_status:
          answers.activation_device_status || 'travel_before_departure',
      },
    };
    return evaluateActivationDecision(
      preDepartureSession,
      providerInfo,
      providerName
    ).evaluation;
  }

  // =========================================================================
  // NO SERVICE / NO SIGNAL BRANCH
  // (Customer confirmed No Service/SOS. APN is NEVER used as primary explanation!)
  // =========================================================================

  // Check 1: Location-specific coverage limitation (evaluate before unperformed restart):
  // Distinguish visible signal bars (weak/intermittent reception) from genuine No Service/SOS
  if (answers.location_scope === 'specific_spot') {
    const statusUrl =
      providerInfo.supportDirectory?.networkStatusPage || providerInfo.supportWebsite;
    const needsRoamingCheck =
      (location === 'international' || isTravelEsim) &&
      (answers.roaming_enabled === 'no' || answers.data_roaming_on === 'no');
    const hasVisibleSignal = answers.signal_bars === 'yes';

    return {
      id: hasVisibleSignal
        ? 'local_weak_intermittent_reception'
        : 'local_deadzone_signal_drop',
      title: hasVisibleSignal
        ? 'Likely Location-Specific Weak or Intermittent Reception (Test Outdoors)'
        : 'Likely Location-Specific Coverage Limitation (Test Outdoors)',
      evidenceStrength: 'Medium',
      confidence: 'Medium',
      category: 'Network coverage problem',
      summaryReason: hasVisibleSignal
        ? `Although you selected "eSIM installed but no signal", you reported that signal bars are visible on your ${model || 'device'} and the problem occurs only in a specific basement, indoor building, or remote area. This points to likely location-specific weak or intermittent reception rather than confirmed No Service/SOS; an outdoor or near-window comparison test is needed to confirm whether signal strength and stability improve outside this spot.`
        : `Your ${model || 'device'} shows No Service/SOS primarily in a specific basement, indoor building, or remote area. Physical shielding or localized weak tower coverage is a likely explanation, though an outdoor or near-window comparison test is needed to confirm whether signal returns outside this spot.`,
      whyIdentified: hasVisibleSignal
        ? [
            'You reported that signal bars are visible on the device (not confirmed No Service/SOS or zero signal).',
            'You reported the issue only occurs in one specific location (e.g. basement, indoor concrete building, or remote area).',
            'eSIM profile is installed and enabled.',
            'Localized indoor shielding or fringe tower coverage causing weak or intermittent reception is a likely explanation requiring an outdoor comparison test.',
          ]
        : [
            'You confirmed No Service/SOS status on the device.',
            'You reported the issue only occurs in one specific location (e.g. basement, indoor concrete building, or remote area).',
            'eSIM profile is installed and enabled.',
            'Location-specific coverage attenuation is a likely explanation requiring an outdoor comparison test, rather than independently confirmed physical interference.',
          ],
      solutionSteps: renumberSolutionSteps([
        {
          title: 'Test Outdoors or Near an Exterior Window',
          instruction: hasVisibleSignal
            ? 'Move outdoors or near an exterior window, away from basements or heavily shielded structures, to compare whether signal strength and connection stability improve outside this spot.'
            : 'Move outdoors or near an exterior window, away from basements or heavily shielded structures, to compare whether signal bars return outside this spot.',
        },
        ...(answers.restarted_device !== 'yes'
          ? [
              {
                title: 'Perform a Complete Device Restart',
                instruction:
                  brand === 'apple'
                    ? 'Hold Side Button + Volume Down until "Slide to Power Off" appears. Power down completely, wait 30–60 seconds, then turn back on.'
                    : 'Press and hold the Power button > select "Power Off" or "Restart". Wait 30–60 seconds and turn back on.',
              },
            ]
          : []),
        ...(needsRoamingCheck
          ? [
              {
                title: 'Turn ON Data Roaming if Abroad or Using a Travel eSIM',
                instruction:
                  brand === 'apple'
                    ? 'Go to Settings > Cellular > Tap your eSIM > Turn ON "Data Roaming".'
                    : brand === 'samsung'
                    ? 'Go to Settings > Connections > Mobile networks > Turn ON "Data roaming".'
                    : 'Go to Settings > Network & internet > SIMs > Tap eSIM > Turn ON "Roaming".',
                pathBadge: getRoamingPath(),
              },
            ]
          : []),
        {
          title: 'Reconnect to the mobile network',
          instruction:
            'Turn Airplane Mode ON for 10-15 seconds, then turn it OFF to force your phone to scan for the nearest cell tower.',
        },
        {
          title: 'Check Available Networks',
          instruction:
            'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
          pathBadge: getManualNetworkPath(),
        },
        {
          title: `Check ${providerName} Service Status`,
          instruction: statusUrl
            ? `Check ${statusUrl} for any local network maintenance or coverage updates (outage status cannot be confirmed offline).`
            : `Check ${providerName} status page (outage status cannot be confirmed offline).`,
        },
      ]),
      providerSpecificNote: `${providerName} operates on ${providerInfo.hostNetwork || 'authorized carrier infrastructure'}. Comparing signal outdoors or near a window helps distinguish localized indoor or remote coverage gaps from broader network or line issues.`,
      preventionAdvice:
        'If available, enable Wi-Fi Calling to maintain reliable voice calls and connectivity in indoor or basement weak-signal areas.',
    };
  }

  // Check 1B: Visible signal bars reported outside a specific indoor/remote spot
  // Never claim confirmed No Service/SOS or zero signal bars when signal_bars === 'yes'.
  if (answers.signal_bars === 'yes') {
    const isRoamingNeeded =
      (location === 'international' || isTravelEsim) &&
      (answers.roaming_enabled === 'no' || answers.data_roaming_on === 'no');

    if (isRoamingNeeded) {
      return {
        id: 'signal_visible_roaming_disabled',
        title: isTravelEsim
          ? 'Signal Bars Visible — Data Roaming Disabled on Travel eSIM'
          : 'Signal Bars Visible — Data Roaming Disabled While Abroad',
        evidenceStrength: issue === 'installed_no_signal' ? 'Medium' : 'High',
        confidence: issue === 'installed_no_signal' ? 'Medium' : 'High',
        category: 'Roaming problem',
        summaryReason: `Signal bars are reported as visible on your ${model || 'device'} (not confirmed No Service/SOS), but Data Roaming is turned OFF on your ${providerName} eSIM while traveling abroad or using a travel eSIM. Enabling Data Roaming is required to pass data over partner networks.`,
        whyIdentified: [
          'You reported that signal bars are visible on the device (not confirmed No Service/SOS or zero signal).',
          'Data Roaming is currently switched OFF on this eSIM line.',
          isTravelEsim
            ? `${providerName} travel eSIMs require Data Roaming ON to route connectivity over local partner towers.`
            : `International roaming with ${providerName} requires Data Roaming ON (and an active international roaming pack if using a domestic plan).`,
        ],
        solutionSteps: renumberSolutionSteps([
          {
            title: 'Turn ON Data Roaming in Device Settings',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap your eSIM > Turn ON "Data Roaming" (keep Data Roaming OFF on your home primary SIM).'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Turn ON "Data roaming" for this eSIM.'
                : 'Go to Settings > Network & internet > SIMs > Tap eSIM > Turn ON "Roaming".',
            pathBadge: getRoamingPath(),
          },
          {
            title: 'Toggle Airplane Mode to Refresh Connection',
            instruction:
              'Turn Airplane Mode ON for 10–15 seconds and turn it OFF to refresh partner network routing.',
          },
          {
            title: 'Check Mobile Data & Active Data SIM Selection',
            instruction:
              'Confirm Master Mobile Data is ON and this eSIM is selected as the active Mobile Data line.',
            pathBadge: getSimPath(),
          },
        ]),
        providerSpecificNote: `${providerName} operates via roaming partner agreements abroad. Keep Data Roaming OFF on any separate home SIM to minimize unintended charges.`,
        preventionAdvice: SAFE_DEFAULT_DELETE_WARNING,
      };
    }

    const lockNote =
      answers.carrier_locked === 'unlocked'
        ? 'device is unlocked'
        : answers.carrier_locked === 'locked'
        ? 'device is reported as carrier-locked'
        : 'carrier-lock status has not yet been verified';
    const statusUrl =
      providerInfo.supportDirectory?.networkStatusPage || providerInfo.supportWebsite;
    const isContradictoryNoSignalSelection = issue === 'installed_no_signal';

    return {
      id: 'signal_visible_connectivity_check',
      title: 'Signal Bars Visible — Network Connectivity & Carrier Service Check',
      evidenceStrength: isContradictoryNoSignalSelection ? 'Low' : 'Medium',
      confidence: isContradictoryNoSignalSelection ? 'Low' : 'Medium',
      category: 'Carrier/network registration problem',
      summaryReason: isContradictoryNoSignalSelection
        ? `Although you selected "eSIM installed but no signal", you also reported that signal bars are visible on your ${model || 'device'} across locations. Because signal bars are visible, this is not confirmed No Service/SOS (zero signal bars); verify which SIM shows bars, check mobile data/line settings, and inspect ${providerName} network registration and carrier service.`
        : `Your ${model || 'device'} reports visible signal bars with an enabled ${providerName} eSIM rather than confirmed No Service/SOS. Verify network connectivity, active SIM settings, and ${providerName} carrier service registration.`,
      whyIdentified: [
        'You reported that signal bars are visible on the device (not confirmed No Service/SOS or zero signal).',
        ...(isContradictoryNoSignalSelection
          ? [
              'Your primary symptom ("eSIM installed but no signal") conflicts with reporting visible signal bars everywhere, so evidence strength is kept Low until the status bar and active line are verified.',
            ]
          : []),
        `eSIM profile is installed and enabled (${lockNote}; account status is ${answers.carrier_activation_status === 'active' ? 'marked Active' : 'being verified'}).`,
        'Visible signal bars confirm radio reception, but calls, SMS, or mobile data still depend on active SIM assignment and carrier service provisioning.',
      ],
      solutionSteps: renumberSolutionSteps([
        {
          title: 'Confirm Which SIM Line Shows Signal Bars & Check Mobile Data Settings',
          instruction:
            brand === 'apple'
              ? 'Swipe down Control Center to verify signal bars belong to this eSIM line, then check Settings > Cellular to confirm Cellular Data is ON and assigned to this eSIM.'
              : brand === 'samsung'
              ? 'Swipe down Quick Settings to verify signal bars belong to this eSIM line, then check Settings > Connections > SIM manager to verify Mobile Data assignment.'
              : 'Swipe down Quick Settings to verify signal bars belong to this eSIM line, then check Settings > Network & internet > SIMs to confirm Mobile Data is enabled for this eSIM.',
          pathBadge: getSimPath(),
        },
        ...(answers.restarted_device !== 'yes'
          ? [
              {
                title: 'Perform a Complete Device Restart',
                instruction:
                  brand === 'apple'
                    ? 'Hold Side Button + Volume Down until "Slide to Power Off" appears. Power down completely, wait 30–60 seconds, then turn back on.'
                    : 'Press and hold the Power button > select "Power Off" or "Restart". Wait 30–60 seconds and turn back on.',
              },
            ]
          : [
              {
                title: 'Reconnect to the mobile network',
                instruction:
                  'Turn Airplane Mode ON for 10–15 seconds, then turn it OFF to refresh your phone\'s carrier registration and service session.',
              },
            ]),
        {
          title: 'Check Available Networks',
          instruction:
            'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
          pathBadge: getManualNetworkPath(),
        },
        {
          title: `Check ${providerName} Service Status`,
          instruction: statusUrl
            ? `Visit ${statusUrl} to check for local network maintenance or incidents (outage status cannot be confirmed offline).`
            : `Check ${providerName} service status for reported network incidents.`,
        },
        {
          title: `Ask ${providerName} to Check or Refresh Service`,
          instruction: `Contact ${providerName} customer support and share that signal bars are visible on an enabled eSIM while connectivity is unavailable, so they can check line provisioning or refresh your service.`,
        },
      ]),
      providerSpecificNote: `${providerName} operates on ${providerInfo.hostNetwork || 'authorized carrier network'}. Confirming which SIM shows signal and requesting a carrier service refresh resolves registration or provisioning blocks without deleting the eSIM.`,
      preventionAdvice: SAFE_DEFAULT_DELETE_WARNING,
    };
  }

  // Check 2: Device restart (when issue is not already isolated to one specific spot)
  if (answers.restarted_device === 'no') {
    return {
      id: 'stuck_baseband_reboot_needed',
      title: 'Phone Requires Restart to Refresh Connection',
      evidenceStrength: 'Medium',
      confidence: 'Medium',
      category: 'Carrier/network registration problem',
      summaryReason: `Your ${model || 'device'} has not been restarted since installing the ${providerName} eSIM profile. Restarting the phone re-initializes the mobile network connection.`,
      whyIdentified: [
        'You indicated the phone has not been restarted after adding the eSIM profile.',
        'Restarting the device refreshes SIM profile state and initiates a clean network registration attempt.',
        'Many mobile connection and profile activation issues resolve following a reboot.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Perform a Complete Restart',
          instruction:
            brand === 'apple'
              ? 'Hold Side Button + Volume Down until "Slide to Power Off" appears. Power down completely, wait 30–60 seconds, then turn back on.'
              : 'Press and hold the Power button > select "Power Off" or "Restart". Wait 30–60 seconds and turn back on.',
        },
        {
          stepNumber: 2,
          title: 'Reconnect to the mobile network',
          instruction:
            'Turn ON Airplane Mode for 10 seconds, then turn OFF to force tower connection.',
        },
      ],
      providerSpecificNote: `General device guidance: Restarting your phone helps re-initialize cellular registration after installing or toggling an eSIM (check official ${providerName} support for carrier-specific instructions).`,
      preventionAdvice:
        'Always restart your device right after landing or swapping cellular profiles.',
    };
  }

  // Check 3: Roaming abroad with travel eSIM and no signal
  if (
    (location === 'international' || isTravelEsim) &&
    (answers.roaming_enabled === 'no' || answers.data_roaming_on === 'no')
  ) {
    return {
      id: 'dual_issue_no_signal_and_roaming_off',
      title: 'Dual Factor: No Foreign Network Registration & Data Roaming Disabled',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Roaming problem',
      summaryReason: `Your ${model || 'device'} is traveling abroad with ${providerName}, but both cellular tower registration (no signal / SOS) and Data Roaming are inactive. Your device cannot access mobile data until signal is established with a local partner tower and Data Roaming is enabled.`,
      whyIdentified: [
        `You are traveling internationally abroad with your ${providerName} eSIM.`,
        'You confirmed no signal bars or SOS status on the device.',
        'Data Roaming is currently switched OFF in your eSIM settings.',
        'Both establishing a network connection (via restart or manual network search) and enabling Data Roaming are required for connectivity abroad.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Turn ON Data Roaming in Device Settings',
          instruction:
            brand === 'apple'
              ? 'Go to Settings > Cellular > Tap your eSIM > Turn ON "Data Roaming" (toggle turns green).'
              : brand === 'samsung'
              ? 'Go to Settings > Connections > Mobile networks > Turn ON "Data roaming".'
              : 'Go to Settings > Network & internet > SIMs > Tap eSIM > Turn ON "Roaming".',
          pathBadge: getRoamingPath(),
        },
        {
          stepNumber: 2,
          title: 'Reconnect to the Mobile Network / Toggle Airplane Mode',
          instruction:
            'Turn Airplane Mode ON for 10-15 seconds and turn it OFF to force your phone to scan for local roaming partner cell towers.',
        },
        {
          stepNumber: 3,
          title: 'Check Available Networks (Manual Network Selection)',
          instruction:
            'Turn off automatic network selection and check the available networks. If your provider recommends a specific partner network, select that network.',
          pathBadge: getManualNetworkPath(),
        },
      ],
      providerSpecificNote: `${providerName} operates via roaming partner agreements abroad. Both network connection and Data Roaming are required.`,
      preventionAdvice:
        'Always verify Data Roaming is turned ON and restart your phone upon arrival in a new destination country.',
    };
  }

  // Check 4: Everywhere / Network Outage / Network Registration Failed
  if (
    location === 'home_country' ||
    answers.location_scope === 'everywhere'
  ) {
    const lockNote =
      answers.carrier_locked === 'unlocked'
        ? 'device is unlocked'
        : answers.carrier_locked === 'locked'
        ? 'device is reported as carrier-locked'
        : 'carrier-lock status has not yet been verified';
    const lockPrefix =
      answers.carrier_locked === 'unlocked' ? 'active, unlocked ' : 'enabled ';
    const statusUrl =
      providerInfo.supportDirectory?.networkStatusPage || providerInfo.supportWebsite;
    const isCallsOrSmsNoService =
      issue === 'sms_doesnt_work' || issue === 'calls_dont_work';
    return {
      id: 'domestic_network_registration_failed',
      title: 'No Service / SOS — Cellular Network Registration & Tower Availability Issue',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Carrier/network registration problem',
      summaryReason: `Your ${model || 'device'} displays No Service / SOS with an ${lockPrefix}${providerName} eSIM line, so the phone cannot complete network registration with local ${providerInfo.hostNetwork || providerName} network towers${isCallsOrSmsNoService ? ' (blocking carrier SMS and calls until cellular service is restored)' : ''}.`,
      whyIdentified: [
        `You confirmed No Service / SOS (zero signal bars) as the immediate network status on ${providerName} (${providerInfo.hostNetwork || 'authorized network'}).`,
        `eSIM profile is installed, line is enabled, ${lockNote}, and service status is ${answers.carrier_activation_status === 'active' ? 'marked Active' : 'being verified'}.`,
        isCallsOrSmsNoService
          ? 'While the device shows No Service / SOS, carrier SMS and calls cannot send or receive until tower registration succeeds.'
          : 'Status bar displays "No Service", "SOS", or zero signal bars.',
      ],
      solutionSteps: renumberSolutionSteps([
        {
          title: 'Reconnect to the mobile network',
          instruction:
            'Turn Airplane Mode ON for 10-15 seconds, then turn it OFF to refresh your phone\'s mobile network connection.',
        },
        {
          title: 'Check Available Networks',
          instruction:
            'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
          pathBadge: getManualNetworkPath(),
        },
        ...(answers.location_scope !== 'everywhere'
          ? [
              {
                title: 'Test in Another Location',
                instruction:
                  'Test your phone outdoors or in another location to rule out localized physical interference.',
              },
            ]
          : []),
        {
          title: `Check ${providerName} Network Status`,
          instruction: statusUrl
            ? `Visit ${statusUrl} to check for local cell tower maintenance or unplanned network outages in your area (outage status cannot be confirmed offline).`
            : `Check ${providerName} service status for reported network outages.`,
        },
        {
          title: `Ask ${providerName} to Check or Refresh Service`,
          instruction:
            `Contact ${providerName} customer support. Ask the provider to check or refresh your mobile service to clear any provisioning blocks.`,
        },
      ]),
      providerSpecificNote: `${providerName} operates on ${providerInfo.hostNetwork || 'authorized carrier network'}. Requesting a service refresh from support typically resolves network blocks.`,
      preventionAdvice:
        'Do not delete the eSIM profile from settings; network connection issues are solved by manual operator search or provider service refresh.',
    };
  }

  // Check 5: General No Service Fallback
  return {
    id: 'manual_network_search_required',
    title: 'Automatic Network Selection Needs Manual Check',
    evidenceStrength: 'High',
    confidence: 'High',
    category: 'Carrier/network registration problem',
    summaryReason: `Your ${model || 'device'} is set to automatic network selection and is having difficulty connecting to ${providerName}'s partner towers (${providerInfo.hostNetwork || 'authorized network'}).`,
    whyIdentified: [
      'eSIM is installed and enabled.',
      'Automatic carrier negotiation failed to select the preferred partner tower on the SIM profile.',
      'Checking available network operators and selecting the recommended network helps establish a clean connection.',
    ],
    solutionSteps: renumberSolutionSteps([
      {
        title: 'Reconnect to the mobile network',
        instruction: 'Turn ON Airplane Mode for 10-15 seconds and turn it OFF.',
      },
      {
        title: 'Check Available Networks',
        instruction:
          'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
        pathBadge: getManualNetworkPath(),
      },
      ...(answers.location_scope !== 'everywhere'
        ? [
            {
              title: 'Test in Another Location',
              instruction:
                'Test connectivity in an open outdoor location to rule out localized physical interference.',
            },
          ]
        : []),
      {
        title: `Check ${providerName} Network Status`,
        instruction: providerInfo.supportWebsite
          ? `Check ${providerInfo.supportWebsite} for any local network maintenance.`
          : `Check ${providerName} status page.`,
      },
      {
        title: `Ask ${providerName} to Check or Refresh Service`,
        instruction: `Contact ${providerName} support. Ask the provider to check or refresh your mobile service.`,
      },
    ]),
    providerSpecificNote: `${providerName} network details: ${providerInfo.hostNetwork || 'Check provider app for recommended network names'}.`,
    preventionAdvice:
      'If signal drops in rural areas, try testing an alternate authorized partner in the manual network list.',
  };
}

/**
 * Public deterministic evaluation entry point.
 * Runs core evaluation, generates the practical Troubleshooting Action Plan & Escalation Guidance,
 * and enriches the evaluation with diagram, severity, confirmed facts, possible causes, and contextual warnings.
 */
export function evaluateDiagnosis(
  input: DiagnosticSession | RuleContext
): DiagnosticEvaluation {
  // Normalize to DiagnosticSession structure without mutating caller input
  let session: DiagnosticSession;
  if ('device' in input && input.device) {
    session = {
      ...input,
      device: { ...input.device },
      provider: { ...input.provider },
      answers: { ...(input.answers || {}) },
    };
  } else {
    const ctx = input as RuleContext;
    session = {
      device: { brand: ctx.brand, model: ctx.model },
      provider: {
        providerId: ctx.provider,
        customName: ctx.customProviderName,
      },
      problem: ctx.issue,
      location: ctx.location || 'unknown',
      answers: { ...(ctx.answers || {}) },
    };
  }

  // Canonicalize roaming & location fields on the normalized session
  const canonicalRoaming =
    session.answers.roaming_enabled ?? session.answers.data_roaming_on;
  if (canonicalRoaming !== undefined) {
    session.answers.roaming_enabled = canonicalRoaming;
    session.answers.data_roaming_on = canonicalRoaming;
  }

  if (session.answers.is_traveling_abroad) {
    if (
      session.answers.is_traveling_abroad === 'home_country' ||
      session.answers.is_traveling_abroad === 'domestic'
    ) {
      session.location = 'home_country';
    } else if (
      session.answers.is_traveling_abroad === 'international' ||
      session.answers.is_traveling_abroad === 'traveling'
    ) {
      session.location = 'international';
    }
  }

  const result = evaluateDiagnosisInternal(session);

  const { troubleshootingPlan, whenToEscalate, escalationMessage } =
    generateTroubleshootingPlan(session, result);

  const insights = buildEnrichedDiagnosticInsights(
    session,
    result,
    troubleshootingPlan
  );

  return {
    ...result,
    ...insights,
    troubleshootingPlan,
    whenToEscalate,
    escalationMessage,
  };
}
