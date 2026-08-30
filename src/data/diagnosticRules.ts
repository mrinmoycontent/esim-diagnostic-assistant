import {
  DeviceBrand,
  DiagnosticAnswers,
  DiagnosticEvaluation,
  DiagnosticSession,
  EsimProviderId,
  IssueType,
  LocationStatus,
  SolutionStep,
} from '../types';
import { getProviderById } from './providerData';
import { generateTroubleshootingPlan } from './troubleshootingFlows';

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
  let issue: IssueType = 'signal_no_internet';
  let location: LocationStatus = 'unknown';
  let answers: DiagnosticAnswers = {};

  if ('device' in input && input.device) {
    brand = input.device.brand || 'apple';
    model = input.device.model || '';
    providerId = input.provider.providerId || 'other';
    issue = input.problem || 'signal_no_internet';
    location = input.location || 'unknown';
    answers = input.answers || {};
  } else {
    const ctx = input as RuleContext;
    brand = ctx.brand;
    model = ctx.model;
    providerId = ctx.provider;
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
  const defaultApn = providerInfo.defaultApn || 'globaldata';
  const providerName =
    providerInfo.providerName || providerInfo.name || 'eSIM Provider';
  const isDomesticAu = providerInfo.regionCategory === 'australia';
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

  // 1C. Profile Missing from Settings
  if (answers.esim_installed === 'no') {
    return {
      id: 'esim_not_installed_in_settings',
      title: 'eSIM Profile Not Found in Device Settings',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Installation problem',
      summaryReason: `Your ${providerName} eSIM profile does not appear in your phone's SIM settings. The profile was either never downloaded or the installation process did not complete.`,
      whyIdentified: [
        'You indicated the eSIM profile is not listed in your Cellular / SIM Manager settings.',
        'Without the downloaded profile, the device cannot communicate with any cellular network.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Install the eSIM Profile',
          instruction:
            brand === 'apple'
              ? 'Go to Settings > Cellular > Add eSIM > Scan the QR code from your confirmation email.'
              : brand === 'samsung'
              ? 'Go to Settings > Connections > SIM manager > Add eSIM > Scan QR code.'
              : 'Go to Settings > Network & internet > SIMs > Add eSIM.',
          pathBadge: getSimPath(),
        },
        {
          stepNumber: 2,
          title: 'Verify Stable Wi-Fi Connection',
          instruction:
            'Ensure your device is connected to reliable Wi-Fi during the installation process.',
        },
        {
          stepNumber: 3,
          title: 'Enable the Line After Installation',
          instruction:
            'Once the profile appears in your SIM list, toggle the line to ON and assign Mobile Data to it.',
        },
      ],
      providerSpecificNote: `${providerName} installation instructions: ${providerInfo.activationMethod}.`,
      preventionAdvice:
        'Always verify the eSIM appears in your SIM list before troubleshooting network settings.',
    };
  }

  // 1D. eSIM Line Switched OFF in Settings
  if (answers.esim_enabled === 'no') {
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
  // =========================================================================
  if (issue === 'calls_dont_work' || issue === 'sms_doesnt_work') {
    // 2A. Data-Only Plan
    if (answers.plan_voice_capability === 'data_only') {
      return {
        id: 'data_only_plan_voice_sms_not_supported',
        title: 'Data-Only eSIM Plan (Voice Minutes & SMS Not Included)',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Plan Limitation',
        summaryReason: `Your ${providerName} plan is a Data-Only eSIM package. It provides cellular data but does not include traditional cellular voice minutes, standard phone dialer calls, or carrier SMS text messages.`,
        whyIdentified: [
          'You reported that your eSIM package is a Data-Only plan.',
          'Data-only eSIM profiles provide high-speed mobile data access but do not include a standard cellular phone number, cellular voice minutes, or carrier SMS text messaging.',
          'Traditional cellular calls and SMS over the mobile network require a voice-provisioned plan.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Confirm Plan Type (Data-Only Profile)',
            instruction: `The selected ${providerName} plan is data-only. Normal carrier voice calls and carrier SMS are not included in that plan.`,
          },
          {
            stepNumber: 2,
            title: 'Use Internet-Based Calling / Messaging (VoIP / App Calls)',
            instruction:
              'Make voice calls and send messages over your high-speed cellular data connection using internet apps such as WhatsApp, FaceTime, iMessage, Skype, Viber, Telegram, or Zoom.',
          },
          {
            stepNumber: 3,
            title: 'Assign Default Voice Line to a Voice-Enabled SIM (If Dual SIM)',
            instruction: `If you have a physical SIM or second eSIM that includes voice/SMS, assign that line as your Default Voice & SMS Line in SIM Manager while keeping the ${providerName} eSIM for mobile data.`,
            pathBadge: getSimPath(),
          },
        ],
        providerSpecificNote: `${providerName} details: ${providerInfo.notes || 'Data-only packages provide cellular data without standard phone dialer minutes.'}`,
        preventionAdvice:
          'Check package specifications before purchasing if you require a local phone number for standard phone dialer calls or SMS verifications.',
      };
    }

    // 2B. VoLTE Disabled
    if (answers.volte_status === 'no') {
      return {
        id: 'volte_disabled_calls_failed',
        title: 'VoLTE (Voice over LTE) is Disabled (3G Network Shutdown)',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Device compatibility problem',
        summaryReason: `Traditional 3G cellular networks have been decommissioned across Australia and globally. Because VoLTE is turned OFF on your ${model || 'phone'}, voice calls and SMS cannot transmit over modern 4G/5G networks.`,
        whyIdentified: [
          'You reported outgoing/incoming voice calls or SMS are failing.',
          'VoLTE (Voice over LTE) is disabled in your phone settings or not supported on this SIM profile.',
          `Telco networks (including ${providerInfo.hostNetwork || 'all major carriers'}) require VoLTE for voice call routing post-3G closure.`,
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Enable VoLTE / 4G Voice Calling in Settings',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap your eSIM > Voice & Data > Select "5G Auto" or "LTE", and ensure VoLTE is toggled ON.'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Toggle ON "VoLTE calls SIM 1 / eSIM".'
                : 'Go to Settings > Network & internet > SIMs > Tap your eSIM > Turn ON "VoLTE / 4G Calling".',
            pathBadge: getVoltePath(),
          },
          {
            stepNumber: 2,
            title: 'Restart Phone and Make a Test Call',
            instruction:
              'Reboot your device to register VoLTE with the carrier core, then dial a test number (e.g. voicemail or automated service).',
          },
        ],
        providerSpecificNote: `${providerName} requires VoLTE for all cellular voice calls.`,
        preventionAdvice:
          'Keep your smartphone OS updated to maintain updated carrier profile bundles.',
      };
    }

    // 2C. Unconfirmed Plan Voice Capability
    if (answers.plan_voice_capability === 'not_sure') {
      return {
        id: 'unconfirmed_plan_voice_capability',
        title: 'Unconfirmed Plan Capability (Voice & SMS Support)',
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Plan Limitation',
        summaryReason: `It is unconfirmed whether your ${providerName} eSIM plan includes cellular voice minutes and SMS or is a data-only package. Many eSIM profiles provide data only.`,
        whyIdentified: [
          'You indicated it is unconfirmed whether your package includes voice minutes and SMS.',
          'Many eSIM profiles are data-only and do not include cellular voice calling or SMS.',
          'Checking your provider purchase receipt or account portal confirms if voice service is supported.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: `Check Plan Details in ${providerName} App / Portal`,
            instruction: `Check your ${providerName} purchase receipt or account portal to verify whether your plan includes cellular voice minutes or is a data-only profile.`,
          },
          {
            stepNumber: 2,
            title: 'Use Internet-Based Calling / Messaging if Data-Only',
            instruction:
              'If your package is data-only, use apps like WhatsApp, FaceTime, iMessage, Skype, or Viber for calls and messaging over cellular data.',
          },
        ],
        providerSpecificNote: `${providerName} details: ${providerInfo.notes || 'Check provider portal to confirm plan inclusions.'}`,
        preventionAdvice:
          'Confirm whether an eSIM package includes voice minutes before purchase if standard calling is required.',
      };
    }

    // 2D. Voice Plan Active with Calls Failing
    if (answers.plan_voice_capability === 'voice_included') {
      return {
        id: 'voice_plan_routing_or_barring_issue',
        title: `Voice Service Routing & Account Provisioning Check (${providerName})`,
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Carrier/network registration problem',
        summaryReason: `Your ${providerName} eSIM plan is confirmed to include voice/SMS and VoLTE is active, but voice calls or SMS are not completing. This may be caused by Default Voice Line assignment in SIM Manager or a carrier account provisioning / call barring status.`,
        whyIdentified: [
          `You confirmed your ${providerName} plan includes voice minutes and SMS.`,
          'VoLTE is enabled on the device.',
          'Voice routing, SIM line assignment, or carrier-side call barring may be preventing voice traffic.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Verify Default Voice & SMS Line Assignment',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Default Voice Line > Ensure your voice-enabled line is selected.'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > SIM manager > Preferred SIMs > Calls / Messages > Ensure your voice SIM is selected.'
                : 'Go to Settings > Network & internet > SIMs > Verify Calls & SMS preferences.',
            pathBadge: getSimPath(),
          },
          {
            stepNumber: 2,
            title: 'Restart Phone to Re-register Voice Core',
            instruction:
              'Power off your device completely, wait 30–60 seconds, and turn back on to refresh registration with the carrier voice core.',
          },
          {
            stepNumber: 3,
            title: `Contact ${providerName} Support for Call Barring Check`,
            instruction: `Contact ${providerName} customer support to confirm that outgoing call barring is not active and your line is fully provisioned for voice and SMS.`,
          },
        ],
        providerSpecificNote: `${providerName} voice service requires active line provisioning on ${providerInfo.hostNetwork || 'the carrier network'}.`,
        preventionAdvice:
          'Ensure the correct Default Voice Line is assigned when using dual SIMs.',
      };
    }
  }

  // =========================================================================
  // PRIORITY 3: INSTALLATION PROBLEMS (cant_install, qr_code_error, etc.)
  // =========================================================================
  if (issue === 'cant_install' || issue === 'qr_code_error') {
    if (answers.qr_error_symptom === 'already_used') {
      return {
        id: 'qr_code_already_used',
        title: 'QR Code / eSIM Activation Token Error',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Installation problem',
        summaryReason: `Some eSIM activation codes or QR codes may be single-use or may become invalid after activation attempts. Follow ${providerName}'s instructions before deleting an installed eSIM.`,
        whyIdentified: [
          'Scanner returned "Code no longer valid", "Already used", or installation error.',
          'Activation codes become invalid once an initial download attempt occurs or if interrupted.',
          'Depending on provider instructions, manual activation details or a replacement eSIM profile may be required.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Verify SIM Settings One More Time',
            instruction:
              brand === 'apple'
                ? 'Check Settings > Cellular > SIMs to ensure an untitled profile was not created during a previous attempt.'
                : 'Check Settings > Connections > SIM manager to ensure the profile is not partially listed.',
            pathBadge: getSimPath(),
          },
          {
            stepNumber: 2,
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
            stepNumber: 3,
            title: `Request Replacement QR Code from ${providerName}`,
            instruction: providerInfo.supportWebsite
              ? `Visit ${providerInfo.supportWebsite} or open the ${providerName} app to request a replacement eSIM QR code.`
              : `Contact ${providerName} customer support to reissue your activation QR code.`,
          },
        ],
        providerSpecificNote: `${providerName} technical note: Most providers allow QR code reissuance via their app or support portal.`,
        preventionAdvice:
          'Ensure an uninterrupted Wi-Fi connection when scanning QR codes.',
      };
    }

    if (answers.wifi_stable_during_install === 'no') {
      return {
        id: 'wifi_handshake_failed',
        title: 'Network Timeout During eSIM Profile Download',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Installation problem',
        summaryReason: `Downloading the encrypted eSIM security certificate from the GSMA Remote SIM Provisioning (RSP) server requires a stable, uninterrupted internet connection.`,
        whyIdentified: [
          'You reported Wi-Fi was weak, unstable, or disconnected during the installation attempt.',
          'eSIM profile download requires a secure SSL handshake between your phone and the carrier server.',
          'Connection interruptions cause the download handshake to time out before completing.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Connect to Stable Wi-Fi (Disable VPNs)',
            instruction:
              'Connect to a reliable private Wi-Fi network (avoid restrictive hotel/public captive portals) and disable active VPN connections or Apple Private Relay.',
          },
          {
            stepNumber: 2,
            title: 'Retry eSIM Installation via Settings',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Add eSIM > Use QR Code > Scan your QR code again.'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > SIM manager > Add eSIM > Scan QR code.'
                : 'Go to Settings > Network & internet > SIMs > Add eSIM.',
            pathBadge: getSimPath(),
          },
        ],
        providerSpecificNote: `${providerName} profiles require continuous internet access during the initial download handshake.`,
        preventionAdvice:
          'Always complete eSIM installation while connected to stable Wi-Fi.',
      };
    }

    return {
      id: 'general_cant_install_profile',
      title: 'eSIM Profile Installation Issue',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Installation problem',
      summaryReason: `Your ${model || 'device'} was unable to complete the eSIM profile installation for ${providerName}.`,
      whyIdentified: [
        'Reported issue is eSIM profile installation failure.',
        'eSIM installation requires EID compatibility, carrier unlock status, stable Wi-Fi, and a valid activation token.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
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
        {
          stepNumber: 2,
          title: 'Connect to Stable Wi-Fi and Retry Installation',
          instruction:
            'Connect to reliable Wi-Fi and retry scanning the QR code or entering SM-DP+ details manually.',
          pathBadge: getSimPath(),
        },
        {
          stepNumber: 3,
          title: `Contact ${providerName} Support if Needed`,
          instruction: `Contact ${providerName} to verify profile state on the RSP server or request a replacement QR code.`,
        },
      ],
      providerSpecificNote: `${providerName} activation method: ${providerInfo.activationMethod}.`,
      preventionAdvice:
        'Verify carrier unlock status and connect to stable Wi-Fi before installing eSIM profiles.',
    };
  }

  // =========================================================================
  // PRIORITY 4: ACTIVATION BRANCH (wont_activate)
  // =========================================================================
  if (issue === 'wont_activate') {
    return {
      id: 'carrier_activation_pending',
      title: `eSIM Activation Incomplete / Pending (${providerName})`,
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Activation problem',
      summaryReason: `The eSIM profile is downloaded on your ${model || 'device'}, but the service is reported as pending or not active in your ${providerName} account.`,
      whyIdentified: [
        `The eSIM profile is installed on your device, but activation has not completed with ${providerName}.`,
        'Activation may be delayed by provider-side provisioning, account configuration, or network authentication.',
        'Verifying account status with your provider or performing a clean device restart can help complete the activation.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: `Check Account & Activation Status in ${providerName} Portal`,
          instruction: providerInfo.supportWebsite
            ? `Log in to your ${providerName} account or mobile app to verify whether your line status shows active with no pending setup requirements. ${providerInfo.activationMethod}`
            : `Check your ${providerName} account or confirmation email to verify your service status.`,
        },
        {
          stepNumber: 2,
          title: 'Keep Device Connected to Wi-Fi and Restart',
          instruction:
            'Keep your device connected to stable Wi-Fi, then restart your phone to refresh the profile state and request a new network registration.',
        },
        {
          stepNumber: 3,
          title: `Contact ${providerName} Support if Activation Does Not Complete`,
          instruction: `If the service does not become active, contact ${providerName} customer support to confirm your line is properly provisioned on the network.`,
        },
      ],
      providerSpecificNote: `${providerName} activation details: ${providerInfo.activationMethod}.`,
      preventionAdvice:
        'Verify service status in your provider portal and restart your device after setting up a new eSIM profile.',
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
      return {
        id: 'master_mobile_data_disabled',
        title: 'Master Mobile Data Toggle is Switched OFF',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Mobile data configuration problem',
        summaryReason: `Cellular mobile data is disabled at the master system level on your ${model || 'device'}. No internet traffic can transmit over any cellular line until this master toggle is enabled.`,
        whyIdentified: [
          'You indicated Cellular / Mobile Data is turned OFF in device settings.',
          'Signal bars connect to the tower for network presence, but all IP data transmission is blocked by the master toggle.',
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
        providerSpecificNote: `${providerName} requires master cellular data to be active.`,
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
      if (isDomesticAu && location === 'international') {
        return {
          id: 'domestic_esim_roaming_abroad',
          title: `Domestic ${providerName} eSIM Abroad: International Roaming Add-On Required`,
          evidenceStrength: 'High',
          confidence: 'High',
          category: 'Roaming problem',
          summaryReason: `Your ${model || 'phone'} is connected to foreign cell towers abroad with your domestic ${providerName} (Australia) eSIM. Domestic Australian mobile carriers do not automatically connect to overseas data networks without an active International Roaming Pack or bolt-on.`,
          whyIdentified: [
            `You are traveling abroad outside Australia with your ${providerName} domestic eSIM.`,
            'The phone is connected to a local tower but mobile data routing is restricted by roaming policy.',
            `${providerName}'s domestic host network (${providerInfo.hostNetwork || 'Telstra/Optus/Vodafone'}) requires an active roaming partner pack for data outside Australia.`,
          ],
          solutionSteps: [
            {
              stepNumber: 1,
              title: `Activate an International Roaming Pack in ${providerName} App`,
              instruction: `Open the ${providerName} mobile app or log into your account portal and purchase/activate an International Roaming Pack for your current destination country.`,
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
          providerSpecificNote: `${providerName} is an Australian domestic provider. International roaming requires an active roaming bolt-on in your account.`,
          preventionAdvice:
            'Purchase your domestic carrier roaming pack or a dedicated travel eSIM before boarding your flight.',
        };
      }

      return {
        id: 'roaming_disabled_travel',
        title: 'Data Roaming is Disabled on Travel eSIM',
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Roaming problem',
        summaryReason: `Travel eSIMs from ${providerName} operate exclusively via international roaming partner agreements. With Data Roaming turned OFF on the eSIM line, your phone blocks all internet data packets despite showing active signal bars.`,
        whyIdentified: [
          'You reported that Data Roaming is turned OFF or unconfirmed in your eSIM settings.',
          'Signal bars are present, indicating a radio tower connection, but internet data packets are blocked by the operating system.',
          'All international travel eSIMs require Data Roaming turned ON to route data through local partner networks.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Turn ON Data Roaming for the Travel eSIM',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap your travel eSIM line > Turn ON "Data Roaming" (toggle turns green).'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Turn ON "Data roaming".'
                : 'Go to Settings > Network & internet > SIMs > Tap your travel eSIM > Turn ON "Roaming".',
            pathBadge: getRoamingPath(),
          },
          {
            stepNumber: 2,
            title: 'Toggle Airplane Mode to Refresh Session',
            instruction:
              'Turn ON Airplane Mode for 10 seconds, then turn it OFF. Open a browser and load a test webpage.',
          },
        ],
        providerSpecificNote: `${providerName} travel packages are prepaid. Turning Data Roaming ON for the ${providerName} eSIM will NOT generate extra surprise fees.`,
        preventionAdvice:
          'Always turn Data Roaming ON for travel eSIMs immediately upon landing in your destination country.',
      };
    }

    // 4. APN configuration (Check if 'no' or 'not_sure')
    // If APN is "Not Sure", do NOT treat it as a confirmed correct APN. Give customer an APN verification step.
    if (
      answers.apn_configured === 'no' ||
      answers.apn_configured === 'not_sure'
    ) {
      const isUnsure = answers.apn_configured === 'not_sure';
      return {
        id: isUnsure ? 'apn_verification_required' : 'apn_configuration_needed',
        title: isUnsure
          ? `APN (Access Point Name) Verification Required: "${defaultApn}"`
          : `APN (Access Point Name) Missing or Incorrect: "${defaultApn}"`,
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'APN/configuration problem',
        summaryReason: isUnsure
          ? `Your device has active signal, but the APN (Access Point Name) configuration for ${providerName} is unverified ("Not Sure"). Mobile internet packets cannot be transmitted without verifying the APN setting is set to "${defaultApn}".`
          : `Your ${model || 'phone'} is connected to the radio cell tower, but the data gateway APN for ${providerName} is missing or improperly configured. Internet packets cannot route without the exact APN string "${defaultApn}".`,
        whyIdentified: [
          'You reported that signal bars are present, but internet connectivity is failing.',
          isUnsure
            ? 'The APN (Access Point Name) configuration is unverified ("Not Sure").'
            : 'The APN is confirmed not configured or left as default/blank.',
          `${providerName} requires the specific APN: "${defaultApn}".`,
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Open APN Settings on Your Phone',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap your eSIM > Tap "Cellular Data Network".'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Access Point Names > Select eSIM at the bottom > Tap "Add" or edit existing APN.'
                : 'Go to Settings > Network & internet > SIMs > Tap eSIM > Access Point Names > Tap "+" to add a new APN.',
            pathBadge: getApnPath(),
          },
          {
            stepNumber: 2,
            title: `Set / Verify APN field is exactly: "${defaultApn}"`,
            instruction: `In the "APN" field (and LTE Setup APN if present), type exactly: ${defaultApn}. Leave Username and Password blank unless specifically instructed by ${providerName}.`,
            copyableValue: defaultApn,
            copyableLabel: `${providerName} APN`,
          },
          {
            stepNumber: 3,
            title: 'Save APN & Toggle Airplane Mode',
            instruction:
              'Tap Save, select the new APN, and toggle Airplane Mode ON for 10 seconds and OFF to force data reconnection with the new gateway.',
          },
        ],
        providerSpecificNote: `${providerName} official APN recommendation: "${defaultApn}". ${providerInfo.notes || ''}`,
        preventionAdvice:
          'Double check for accidental spaces or typos when entering APN names.',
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
        solutionSteps: [
          {
            stepNumber: 1,
            title: 'Set Preferred Network Mode to 5G Auto / LTE',
            instruction:
              brand === 'apple'
                ? 'Go to Settings > Cellular > Tap eSIM > Voice & Data > Select "5G Auto" or "LTE".'
                : brand === 'samsung'
                ? 'Go to Settings > Connections > Mobile networks > Network mode > Select "5G/LTE/3G/2G (auto connect)".'
                : 'Go to Settings > Network & internet > SIMs > Tap eSIM > Preferred network type > Select "5G" or "LTE".',
            pathBadge: getVoltePath(),
          },
          {
            stepNumber: 2,
            title: 'Restart Phone to Clear Tower Congestion Session',
            instruction:
              'Power off your device completely, wait 30 seconds, and turn back on to connect to a less congested carrier sector.',
          },
          {
            stepNumber: 3,
            title: `Check High-Speed Data Allowance in ${providerName} Portal`,
            instruction: `Log into ${providerName} app/portal to verify if your high-speed quota was reached.`,
          },
        ],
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
        providerSpecificNote: `${providerName} technical guidance: Restarting your phone refreshes cellular gateway routing.`,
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

    // 8. Outage across all locations
    if (answers.location_scope === 'everywhere') {
      return {
        id: 'possible_carrier_outage',
        title: `Possible ${providerName} Network Outage or Carrier Data Gateway Issue`,
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Possible provider outage',
        summaryReason: `Your ${model || 'phone'} configuration, SIM line settings, and APN parameters are all verified correct. The persistent connection failure across multiple locations suggests a regional carrier network outage or tower maintenance on ${providerInfo.hostNetwork || providerName}.`,
        whyIdentified: [
          'All device settings (eSIM enabled, Mobile Data ON, APN verified) are confirmed correct.',
          'The issue occurs everywhere across multiple locations.',
          'Signal is present and settings are verified, but data routing fails across multiple locations, suggesting a carrier gateway or service outage.',
        ],
        solutionSteps: [
          {
            stepNumber: 1,
            title: `Check ${providerName} Official Service Status Page`,
            instruction: providerInfo.supportWebsite
              ? `Check live outage reports and network maintenance on ${providerInfo.supportWebsite}.`
              : 'Check your carrier mobile app for network incident notifications.',
          },
          {
            stepNumber: 2,
            title: 'Switch to Alternate Carrier Partner (If Roaming / Travel)',
            instruction:
              'If using a multi-network travel eSIM, go to Settings > Network Selection > Turn OFF Automatic, and choose an alternate local network operator.',
            pathBadge: getManualNetworkPath(),
          },
          {
            stepNumber: 3,
            title: 'Report Incident to Provider Support',
            instruction:
              'Share the technical diagnostic audit report with customer support to request a line reset or network investigation.',
          },
        ],
        providerSpecificNote: `${providerName} support page: ${providerInfo.supportWebsite || 'Check provider help center'}`,
        preventionAdvice:
          'Carrier outages are usually resolved by telecom network engineers within 1–3 hours.',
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
      summaryReason: `Your ${model || 'device'} has signal bars, but mobile data packets are not routing through ${providerName}. Follow this structured verification sequence to isolate the connection layer.`,
      whyIdentified: [
        'Reported issue is internet connectivity failure with signal present.',
        'Verifying SIM data assignment, APN, and restarting device resolves most data routing blocks.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Confirm Mobile Data is Assigned to eSIM',
          instruction:
            brand === 'apple'
              ? 'Settings > Cellular > Cellular Data > Select your eSIM profile.'
              : 'Settings > Connections > SIM manager > Mobile data > Select your eSIM.',
          pathBadge: getSimPath(),
        },
        {
          stepNumber: 2,
          title: `Verify APN is Set to: "${defaultApn}"`,
          instruction: `Check Cellular Data Network / Access Point Names and ensure APN is typed as "${defaultApn}".`,
          copyableValue: defaultApn,
          copyableLabel: 'APN Setting',
          pathBadge: getApnPath(),
        },
        {
          stepNumber: 3,
          title: 'Restart Phone to Reset Data Connection',
          instruction:
            'Turn your device off completely for 30 seconds and turn back on.',
        },
      ],
      providerSpecificNote: `${providerName} APN is "${defaultApn}".`,
      preventionAdvice:
        'Always check SIM data line assignment when using dual SIMs.',
    };
  }

  // =========================================================================
  // NO SERVICE / NO SIGNAL BRANCH
  // (Customer confirmed No Service/SOS. APN is NEVER used as primary explanation!)
  // =========================================================================

  // Check 1: Device restart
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
      providerSpecificNote: `${providerName} technical guidance: Always restart your phone after installing a new eSIM profile.`,
      preventionAdvice:
        'Always restart your device right after landing or swapping cellular profiles.',
    };
  }

  // Check 2: Roaming abroad with travel eSIM and no signal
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

  // Check 3: Location-specific coverage limitation:
  // Customer confirmed No Service/SOS AND problem occurs only in basement/indoors/remote
  if (answers.location_scope === 'specific_spot') {
    return {
      id: 'local_deadzone_signal_drop',
      title: 'Location-Specific Coverage Limitation / Local Signal Deadzone',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Network coverage problem',
      summaryReason: `Your ${model || 'device'} shows No Service/SOS specifically in a basement, indoor building, or remote area. Physical obstacles, reinforced concrete, or geographical valleys prevent cellular radio signals from reaching the device antenna.`,
      whyIdentified: [
        'You confirmed No Service/SOS status on the device.',
        'You reported the issue only occurs in one specific location (e.g. basement, indoor concrete building, or remote area).',
        'eSIM profile is installed and enabled.',
        'Physical structures and remote terrain prevent mobile network signals from reaching the device.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Test in Another Location',
          instruction:
            'Move toward an exterior window, outdoors, or a higher floor to verify if signal bars return outside the shielded structure.',
        },
        {
          stepNumber: 2,
          title: 'Reconnect to the mobile network',
          instruction:
            'Turn Airplane Mode ON for 10-15 seconds, then turn it OFF to force your phone to reconnect to the nearest cell tower.',
        },
        {
          stepNumber: 3,
          title: 'Check Available Networks',
          instruction:
            'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
          pathBadge: getManualNetworkPath(),
        },
        {
          stepNumber: 4,
          title: `Check ${providerName} Service Status`,
          instruction: providerInfo.supportWebsite
            ? `Check ${providerInfo.supportWebsite} for any local network maintenance or coverage updates.`
            : `Check ${providerName} status page.`,
        },
      ],
      providerSpecificNote: `${providerName} operates on ${providerInfo.hostNetwork || 'authorized carrier infrastructure'}. Signal drops in basements, subterranean parking, or remote areas are physical radio limitations.`,
      preventionAdvice:
        'If available, enable Wi-Fi Calling to maintain reliable voice calls and connectivity in indoor or basement blackspots.',
    };
  }

  // Check 4: Everywhere / Network Outage / Network Registration Failed
  if (
    location === 'home_country' ||
    answers.location_scope === 'everywhere'
  ) {
    return {
      id: 'domestic_network_registration_failed',
      title: 'Cellular Network Registration & Tower Availability Issue',
      evidenceStrength: 'High',
      confidence: 'High',
      category: 'Carrier/network registration problem',
      summaryReason: `Your ${model || 'device'} has an active, unlocked ${providerName} eSIM line enabled, but the phone's mobile network connection cannot complete network registration with local ${providerInfo.hostNetwork || providerName} network towers.`,
      whyIdentified: [
        `You are using ${providerName} (${providerInfo.hostNetwork || 'authorized network'}).`,
        'eSIM profile is installed, line is enabled, device is unlocked, and service is active.',
        'Status bar displays "No Service", "SOS", or zero signal bars across multiple locations.',
      ],
      solutionSteps: [
        {
          stepNumber: 1,
          title: 'Reconnect to the mobile network',
          instruction:
            'Turn Airplane Mode ON for 10-15 seconds, then turn it OFF to refresh your phone\'s mobile network connection.',
        },
        {
          stepNumber: 2,
          title: 'Check Available Networks',
          instruction:
            'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
          pathBadge: getManualNetworkPath(),
        },
        {
          stepNumber: 3,
          title: 'Test in Another Location',
          instruction:
            'Test your phone outdoors or in another location to rule out localized physical interference.',
        },
        {
          stepNumber: 4,
          title: `Check ${providerName} Network Status`,
          instruction: providerInfo.supportWebsite
            ? `Visit ${providerInfo.supportWebsite} to check for local cell tower maintenance or unplanned network outages in your area.`
            : `Check ${providerName} service status for reported network outages.`,
        },
        {
          stepNumber: 5,
          title: `Ask ${providerName} to Check or Refresh Service`,
          instruction:
            `Contact ${providerName} customer support. Ask the provider to check or refresh your mobile service to clear any provisioning blocks.`,
        },
      ],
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
    solutionSteps: [
      {
        stepNumber: 1,
        title: 'Reconnect to the mobile network',
        instruction: 'Turn ON Airplane Mode for 10-15 seconds and turn it OFF.',
      },
      {
        stepNumber: 2,
        title: 'Check Available Networks',
        instruction:
          'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
        pathBadge: getManualNetworkPath(),
      },
      {
        stepNumber: 3,
        title: 'Test in Another Location',
        instruction:
          'Test connectivity in an open outdoor location to rule out localized physical interference.',
      },
      {
        stepNumber: 4,
        title: `Check ${providerName} Network Status`,
        instruction: providerInfo.supportWebsite
          ? `Check ${providerInfo.supportWebsite} for any local network maintenance.`
          : `Check ${providerName} status page.`,
      },
      {
        stepNumber: 5,
        title: `Ask ${providerName} to Check or Refresh Service`,
        instruction: `Contact ${providerName} support. Ask the provider to check or refresh your mobile service.`,
      },
    ],
    providerSpecificNote: `${providerName} network details: ${providerInfo.hostNetwork || 'Check provider app for recommended network names'}.`,
    preventionAdvice:
      'If signal drops in rural areas, try testing an alternate authorized partner in the manual network list.',
  };
}

/**
 * Public deterministic evaluation entry point.
 * Runs core evaluation and generates the practical Troubleshooting Action Plan & Escalation Guidance.
 */
export function evaluateDiagnosis(
  input: DiagnosticSession | RuleContext
): DiagnosticEvaluation {
  const result = evaluateDiagnosisInternal(input);

  // Normalize to DiagnosticSession structure
  let session: DiagnosticSession;
  if ('device' in input && input.device) {
    session = input as DiagnosticSession;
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
      answers: ctx.answers || {},
    };
  }

  const { troubleshootingPlan, whenToEscalate, escalationMessage } =
    generateTroubleshootingPlan(session, result);

  return {
    ...result,
    troubleshootingPlan,
    whenToEscalate,
    escalationMessage,
  };
}
