import {
  DiagnosticEvaluation,
  DiagnosticFlowType,
  DiagnosticSession,
  DiagnosticWarningItem,
  TroubleshootingStep,
  WarningSeverity,
} from '../types';
import { getProviderById } from './providerData';
import { ESIM_ISSUES } from './issuesData';
import { DEVICE_BRANDS } from './deviceData';
import { getQuestionsForIssue } from './questionsData';
import {
  getActivationPolicyByProviderId,
  getTimingRuleForProcess,
  SAFE_DEFAULT_DELETE_WARNING,
} from './activationPolicies';

export type DiagramNodeStatus =
  | 'confirmed'
  | 'attention'
  | 'critical'
  | 'action'
  | 'escalation';

export interface DiagnosticDiagramNode {
  id: string;
  stageLabel: string;
  title: string;
  detail: string;
  status: DiagramNodeStatus;
  badge?: string;
}

export interface DiagnosticDiagramModel {
  flowType: DiagnosticFlowType;
  flowTitle: string;
  flowSubtitle: string;
  branchBadge: string;
  branchTone: 'critical' | 'caution' | 'info' | 'verified';
  branchExplanation: string;
  nodes: DiagnosticDiagramNode[];
  /** Optional parallel branch note for already-installed vs new eSIM distinction */
  profileStateComparison?: {
    activeState: 'already_installed' | 'awaiting_installation' | 'unverified';
    alreadyInstalledLabel: string;
    awaitingInstallationLabel: string;
  };
}

export interface EnrichedDiagnosticInsights {
  diagramType: DiagnosticFlowType;
  severity: WarningSeverity;
  confirmedFacts: string[];
  providerVerifiedFacts: string[];
  possibleCauses: string[];
  contextualWarnings: DiagnosticWarningItem[];
}

function getProviderName(session: DiagnosticSession): string {
  const providerInfo = getProviderById(session.provider.providerId || 'other');
  return session.provider.providerId === 'other' && session.provider.customName
    ? session.provider.customName
    : providerInfo.providerName || providerInfo.name || 'your provider';
}

function getDeviceLabel(session: DiagnosticSession): string {
  const brandMeta =
    DEVICE_BRANDS.find((b) => b.id === session.device.brand) || DEVICE_BRANDS[0];
  if (session.device.model) {
    return session.device.model;
  }
  return brandMeta.name;
}

function getSymptomTitle(session: DiagnosticSession): string {
  const issueMeta = ESIM_ISSUES.find((i) => i.id === session.problem);
  return issueMeta?.title || 'eSIM Connectivity Issue';
}

/**
 * Determines which of the 7 visual troubleshooting flows applies to this session & diagnosis.
 */
export function resolveDiagnosticFlowType(
  session: DiagnosticSession,
  evaluation: Pick<DiagnosticEvaluation, 'id' | 'category'>
): DiagnosticFlowType {
  const issue = session.problem;
  const answers = session.answers || {};
  const isInternational =
    session.location === 'international' ||
    answers.is_traveling_abroad === 'international' ||
    answers.is_traveling_abroad === 'traveling';
  const roamingOff =
    answers.roaming_enabled === 'no' || answers.data_roaming_on === 'no';

  // 1. Device incompatibility / Carrier lock
  if (
    evaluation.id === 'device_incompatible_esim' ||
    evaluation.id === 'carrier_lock_confirmed' ||
    evaluation.category === 'Device compatibility problem' ||
    evaluation.category === 'Hardware/Carrier Lock'
  ) {
    return 'device_incompatibility';
  }

  // 2. QR code scanning failure
  if (
    issue === 'qr_code_error' ||
    evaluation.id.startsWith('qr_')
  ) {
    return 'qr_scanning_failure';
  }

  // 3. eSIM installation failure
  if (
    issue === 'cant_install' ||
    evaluation.category === 'Installation problem' ||
    evaluation.id === 'esim_not_installed_in_settings' ||
    evaluation.id === 'wifi_handshake_failed' ||
    evaluation.id === 'general_cant_install_profile'
  ) {
    return 'installation_failure';
  }

  // 4. eSIM activation failure
  if (
    issue === 'wont_activate' ||
    evaluation.category === 'Activation problem' ||
    evaluation.id === 'carrier_activation_pending' ||
    evaluation.id.startsWith('activation_') ||
    evaluation.id === 'travel_esim_awaiting_destination'
  ) {
    return 'activation_failure';
  }

  // 5. Roaming configuration failure
  if (
    evaluation.category === 'Roaming problem' ||
    evaluation.id === 'roaming_disabled' ||
    evaluation.id === 'dual_issue_no_signal_and_roaming_off' ||
    (isInternational && roamingOff)
  ) {
    return 'roaming_configuration_failure';
  }

  const isVoiceSmsWithoutSignalDrop =
    (issue === 'calls_dont_work' || issue === 'sms_doesnt_work') &&
    answers.signal_bars !== 'no';

  // 6. No Service / SOS
  if (
    issue === 'installed_no_signal' ||
    (!isVoiceSmsWithoutSignalDrop &&
      (evaluation.category === 'Network coverage problem' ||
        evaluation.category === 'Carrier/network registration problem')) ||
    evaluation.id === 'domestic_network_registration_failed' ||
    evaluation.id === 'local_deadzone_signal_drop' ||
    evaluation.id === 'local_weak_intermittent_reception' ||
    evaluation.id === 'signal_visible_connectivity_check' ||
    evaluation.id === 'signal_contradiction_clarification_needed' ||
    evaluation.id === 'manual_network_search_required' ||
    (evaluation.id === 'esim_line_disabled' && answers.signal_bars === 'no')
  ) {
    return 'no_service_sos';
  }

  // 7. Mobile data not working (default for data / APN / SIM selection / slow internet / plan)
  return 'mobile_data_not_working';
}

/**
 * Computes diagnosis severity badge (critical / caution / info)
 */
export function resolveDiagnosticSeverity(
  session: DiagnosticSession,
  evaluation: Pick<DiagnosticEvaluation, 'id' | 'category'>
): WarningSeverity {
  if (
    evaluation.id === 'device_incompatible_esim' ||
    evaluation.id === 'carrier_lock_confirmed' ||
    evaluation.id === 'esim_not_installed_in_settings' ||
    evaluation.id === 'qr_code_already_used' ||
    evaluation.id === 'qr_carrier_rejected' ||
    evaluation.category === 'Device compatibility problem' ||
    evaluation.category === 'Hardware/Carrier Lock'
  ) {
    return 'critical';
  }

  if (
    evaluation.id === 'data_only_plan_voice_sms_not_supported' ||
    evaluation.id === 'unconfirmed_plan_voice_capability'
  ) {
    return 'info';
  }

  // Missing Wi-Fi, unconfirmed profile identity, roaming off, no service, activation pending -> caution
  if (
    evaluation.id === 'signal_contradiction_clarification_needed' ||
    session.answers?.wifi_stable_during_install === 'no' ||
    session.answers?.roaming_enabled === 'no' ||
    session.answers?.data_roaming_on === 'no' ||
    evaluation.category === 'Installation problem' ||
    evaluation.category === 'Activation problem' ||
    evaluation.category === 'Roaming problem' ||
    evaluation.category === 'Network coverage problem' ||
    evaluation.category === 'Carrier/network registration problem' ||
    evaluation.category === 'Possible provider outage' ||
    evaluation.category === 'Mobile data configuration problem' ||
    evaluation.category === 'APN/configuration problem' ||
    evaluation.category === 'SIM selection problem'
  ) {
    return 'caution';
  }

  return 'info';
}

/**
 * Extracts ONLY facts explicitly reported by the customer — never invents facts
 * and never claims installation/activation succeeded unless confirmed.
 */
export function extractConfirmedFacts(session: DiagnosticSession): string[] {
  const facts: string[] = [];
  const a = session.answers || {};
  const deviceLabel = getDeviceLabel(session);
  const providerName = getProviderName(session);
  const providerInfo = getProviderById(session.provider.providerId || 'other');
  const isTravelEsim =
    providerInfo.regionCategory === 'travel' ||
    providerInfo.providerType === 'travel_esim';
  const symptomTitle = getSymptomTitle(session);
  const activeQuestionIds = new Set(
    getQuestionsForIssue(session.problem, a).map((q) => q.id)
  );
  const profileMissing = a.esim_installed === 'no';
  const isApplicable = (questionId: string) => activeQuestionIds.has(questionId);

  facts.push(`Reported symptom: ${symptomTitle}.`);
  facts.push(`Device & provider selected: ${deviceLabel} with ${providerName}.`);

  if (isApplicable('esim_installed')) {
    if (a.esim_installed === 'yes') {
      facts.push(
        'An eSIM profile is currently listed in your device SIM settings (note: listing alone does not confirm whether it matches the current order or is active on the network).'
      );
    } else if (a.esim_installed === 'no') {
      facts.push('No eSIM profile for this service is currently listed in device SIM settings.');
    } else if (a.esim_installed === 'not_sure') {
      facts.push('Whether an eSIM profile is currently listed in SIM settings has not been confirmed.');
    }
  }

  if (!profileMissing && isApplicable('profile_matches_order')) {
    if (a.profile_matches_order === 'yes') {
      facts.push('You confirmed the listed eSIM profile matches your current order.');
    } else if (a.profile_matches_order === 'no') {
      facts.push('You confirmed the listed eSIM profile belongs to an older or different SIM, not this order.');
    } else if (a.profile_matches_order === 'not_sure') {
      facts.push('It has not yet been confirmed whether the listed eSIM profile matches this current order.');
    } else if (a.esim_installed === 'yes' && (session.problem === 'qr_code_error' || session.problem === 'cant_install')) {
      facts.push('Profile identity (whether the listed eSIM belongs to this exact order or an older SIM) has not yet been verified.');
    }
  }

  if (!profileMissing && isApplicable('esim_enabled')) {
    if (a.esim_enabled === 'yes') {
      facts.push('The eSIM line toggle is reported as switched ON.');
    } else if (a.esim_enabled === 'no') {
      facts.push('The eSIM line toggle is reported as switched OFF.');
    }
  }

  if (isApplicable('carrier_locked')) {
    if (a.carrier_locked === 'unlocked') {
      facts.push(
        session.device.brand === 'apple'
          ? 'User-reported lock state: Device is carrier-unlocked ("No SIM restrictions").'
          : 'User-reported lock state: Device is carrier-unlocked (not network-locked).'
      );
    } else if (a.carrier_locked === 'locked') {
      facts.push('You reported the device is carrier-locked to another network.');
    } else if (a.carrier_locked === 'not_sure') {
      facts.push('Device carrier-lock status has not been confirmed.');
    }
  }

  if (isApplicable('wifi_stable_during_install')) {
    if (a.wifi_stable_during_install === 'yes') {
      facts.push('You reported a stable Wi-Fi connection was available during setup.');
    } else if (a.wifi_stable_during_install === 'no') {
      facts.push('You reported weak, unstable, or no Wi-Fi during the installation attempt.');
    } else if (a.wifi_stable_during_install === 'not_sure') {
      facts.push('Installation was attempted on cellular data/tethering rather than confirmed stable Wi-Fi.');
    }
  }

  if (isApplicable('qr_error_symptom')) {
    if (a.qr_error_symptom === 'no_detect') {
      facts.push('QR scan response reported: camera cannot detect or read the QR code.');
    } else if (a.qr_error_symptom === 'already_used') {
      facts.push('QR scan response reported: "Code no longer valid" or "Already used".');
    } else if (a.qr_error_symptom === 'carrier_error') {
      facts.push('QR scan response reported: "Unable to activate eSIM" or carrier rejection error.');
    } else if (a.qr_error_symptom === 'manual_needed') {
      facts.push('You indicated manual SM-DP+ activation code entry is needed.');
    }
  }

  if (!profileMissing && isApplicable('signal_bars')) {
    if (a.signal_bars === 'yes') {
      facts.push(
        'Signal bars / carrier indicator are visible on the device (confirms radio reception, not necessarily active data routing or plan allowance).'
      );
    } else if (a.signal_bars === 'no') {
      facts.push('Device displays No Service, SOS Only, or zero signal bars.');
    } else if (a.signal_bars === 'not_sure') {
      facts.push('Signal bar visibility on this eSIM was reported as Not Sure / unconfirmed (only Wi-Fi indicator or unclear status bar).');
    }
  }

  if (!profileMissing && isApplicable('mobile_data_turned_on')) {
    if (a.mobile_data_turned_on === 'yes') {
      facts.push('Master Mobile / Cellular Data toggle is switched ON.');
    } else if (a.mobile_data_turned_on === 'no') {
      facts.push('Master Mobile / Cellular Data toggle is switched OFF.');
    }
  }

  if (!profileMissing && isApplicable('esim_selected_for_data')) {
    if (a.esim_selected_for_data === 'yes') {
      facts.push('This eSIM is assigned as the active Mobile Data line.');
    } else if (a.esim_selected_for_data === 'no') {
      facts.push('Another SIM (not this eSIM) is currently selected for Mobile Data.');
    } else if (a.esim_selected_for_data === 'not_sure') {
      facts.push('Active Mobile Data SIM selection has not yet been confirmed.');
    }
  }

  if (!profileMissing && isApplicable('roaming_enabled')) {
    if (a.roaming_enabled === 'yes' || a.data_roaming_on === 'yes') {
      if (
        session.location === 'home_country' &&
        providerInfo.roamingProfile?.domesticPolicy === 'conditional_domestic_extended'
      ) {
        facts.push(
          `Data Roaming is switched ON for this eSIM (supports ${providerName}${providerName.endsWith('s') ? "'" : "'s"} domestic extended/partner coverage without paid international roaming).`
        );
      } else {
        facts.push('Data Roaming is switched ON for this eSIM.');
      }
    } else if (a.roaming_enabled === 'no' || a.data_roaming_on === 'no') {
      facts.push(
        session.location === 'home_country' &&
          providerInfo.roamingProfile?.domesticPolicy === 'conditional_domestic_extended'
          ? `Data Roaming is switched OFF for this eSIM (works on native ${providerName} towers, but must be ON for domestic Extended/partner zones).`
          : session.location === 'home_country' &&
            !isTravelEsim &&
            providerInfo.roamingProfile?.domesticPolicy === 'off_at_home'
          ? 'Data Roaming is switched OFF for this eSIM (standard on native domestic home-country towers).'
          : 'Data Roaming is switched OFF for this eSIM.'
      );
    }
  }

  if (!profileMissing && isApplicable('apn_configured')) {
    if (a.apn_configured === 'yes') {
      facts.push('APN settings were reported as matching provider instructions or carrier defaults.');
    } else if (a.apn_configured === 'no') {
      facts.push('APN field was reported blank or not manually configured.');
    } else if (a.apn_configured === 'not_sure') {
      facts.push('APN configuration has not yet been verified.');
    }
  }

  if (isApplicable('carrier_activation_status')) {
    if (a.carrier_activation_status === 'active') {
      facts.push(`User-reported account state: Line shows Active in your ${providerName} account.`);
    } else if (a.carrier_activation_status === 'pending') {
      facts.push(`User-reported account state: Service status is Pending or incomplete with ${providerName}.`);
    } else if (a.carrier_activation_status === 'not_sure') {
      facts.push(`User-reported account state: Provider activation status with ${providerName} is not yet verified.`);
    }
  }

  if (isApplicable('activation_order_type') && a.activation_order_type) {
    const orderMap: Record<string, string> = {
      new_service: 'New eSIM order / newly activated plan',
      sim_swap: 'Existing number transferred from physical SIM or another phone',
      number_port: 'Mobile number port-in from another carrier',
      travel_esim: 'Prepaid travel / destination eSIM',
      not_sure: 'Order type not specified',
    };
    facts.push(`User-reported activation process: ${orderMap[a.activation_order_type] || a.activation_order_type}.`);
  }

  if (isApplicable('activation_elapsed_time') && a.activation_elapsed_time) {
    const elapsedMap: Record<string, string> = {
      under_30_mins: 'Less than 30 minutes elapsed since activation started',
      '30_to_120_mins': '30 minutes to 2 hours elapsed since activation started',
      '2_to_4_hours': '2 to 4 hours elapsed since activation started',
      '4_to_24_hours': '4 to 24 hours elapsed since activation started',
      over_24_hours: 'More than 24 hours elapsed since activation started',
      not_sure: 'Elapsed wait time unknown',
    };
    facts.push(`User-reported wait time: ${elapsedMap[a.activation_elapsed_time] || a.activation_elapsed_time}.`);
  }

  if (isApplicable('activation_device_status') && a.activation_device_status) {
    const deviceStateMap: Record<string, string> = {
      stuck_activating: 'Device shows "Activating..." or spinning setup status',
      waiting_activation: 'Device shows "Waiting for Activation" / incomplete prompt',
      unable_to_activate: 'Device displayed an "Unable to Activate eSIM" or activation failure alert',
      no_service_sos: 'Profile shows installed/on, with No Service / SOS Only',
      signal_bars_inactive: 'Signal bars are present, but line / service still appears inactive',
      travel_before_departure: 'Travel eSIM installed at home before departure',
      other_or_unknown: 'Specific device activation indicator not confirmed',
    };
    facts.push(`Device-reported indicator: ${deviceStateMap[a.activation_device_status] || a.activation_device_status}.`);
  }

  if (!profileMissing && isApplicable('restarted_device')) {
    if (a.restarted_device === 'yes') {
      facts.push('User-reported action: You have already restarted the device.');
    } else if (a.restarted_device === 'no') {
      facts.push('User-reported action: The device has not been restarted yet.');
    }
  }

  if (isApplicable('plan_voice_capability')) {
    if (a.plan_voice_capability === 'data_only') {
      facts.push('User-reported plan type: Data-Only package (not independently verified by provider records).');
    } else if (a.plan_voice_capability === 'voice_included') {
      facts.push('User-reported plan type: Reported to include voice minutes and SMS (not independently verified by provider records).');
    } else if (a.plan_voice_capability === 'not_sure') {
      facts.push('Plan voice/SMS inclusions were reported as unconfirmed.');
    }
  }

  if (!profileMissing && isApplicable('volte_status')) {
    if (a.volte_status === 'no') {
      facts.push('VoLTE / 4G Voice Calling is reported as switched OFF.');
    } else if (a.volte_status === 'yes') {
      facts.push('VoLTE / 4G Voice Calling is reported as switched ON.');
    }
  }

  if (
    session.location === 'international' ||
    (isApplicable('is_traveling_abroad') && a.is_traveling_abroad === 'international')
  ) {
    facts.push('Current location context: traveling internationally abroad.');
  } else if (
    session.location === 'home_country' ||
    (isApplicable('is_traveling_abroad') && a.is_traveling_abroad === 'home_country')
  ) {
    facts.push('Current location context: in provider home country (domestic).');
  }

  if (!profileMissing && isApplicable('location_scope')) {
    if (a.location_scope === 'specific_spot') {
      facts.push('Issue scope reported: occurs only in a specific indoor, basement, or remote spot.');
    } else if (a.location_scope === 'everywhere') {
      facts.push('Issue scope reported: occurs across multiple locations.');
    } else if (a.location_scope === 'just_landed') {
      facts.push('Issue scope reported: recently arrived at the destination airport.');
    }
  }

  return facts;
}

/**
 * Extracts verified or explicitly unverified provider-documented policies (timings, triggers,
 * recovery rules, APN separation, and roaming requirements) strictly from local verified metadata,
 * never mixing user-reported answers or unconfirmed guesses.
 */
export function extractProviderVerifiedFacts(
  session: DiagnosticSession,
  evaluation?: Pick<DiagnosticEvaluation, 'id' | 'category' | 'title'>
): string[] {
  const providerId = session.provider.providerId || 'other';
  const providerInfo = getProviderById(providerId);
  const providerName = getProviderName(session);
  const a = session.answers || {};
  const facts: string[] = [];

  const isMissingProfileInstall =
    evaluation?.id === 'esim_not_installed_in_settings' ||
    evaluation?.category === 'Installation problem' ||
    a.esim_installed === 'no';
  const isInstallOrActivationIssue =
    session.problem === 'cant_install' ||
    session.problem === 'qr_code_error' ||
    session.problem === 'wont_activate' ||
    isMissingProfileInstall;
  const isVoiceOrSmsIssue =
    session.problem === 'calls_dont_work' || session.problem === 'sms_doesnt_work';
  const isActivationRelevant =
    isInstallOrActivationIssue ||
    a.carrier_activation_status === 'pending' ||
    evaluation?.category === 'Activation problem' ||
    evaluation?.category === 'Installation problem';

  if (providerId === 'other' || providerId === 'unknown') {
    facts.push(
      isActivationRelevant
        ? `${providerName}: Custom or unlisted provider — official activation timeframes and eSIM recovery policies are unverified and must be checked in your order confirmation.`
        : `${providerName}: Custom or unlisted provider — official APN strings, extended domestic roaming rules, and outage portals are unverified and must be checked in your order confirmation.`
    );
    return facts;
  }

  const policy = getActivationPolicyByProviderId(providerId);
  const alreadyInstalledAndActive =
    a.esim_installed === 'yes' &&
    a.profile_matches_order === 'yes' &&
    a.carrier_activation_status === 'active';
  const isTravelActivation =
    providerInfo.regionCategory === 'travel' ||
    a.activation_order_type === 'travel_esim';

  if (policy && isActivationRelevant) {
    if (!alreadyInstalledAndActive) {
      const processType =
        a.activation_order_type === 'number_port'
          ? 'number_port'
          : a.activation_order_type === 'sim_swap'
          ? 'sim_swap'
          : a.activation_order_type === 'travel_esim' || providerInfo.regionCategory === 'travel'
          ? 'travel_esim'
          : 'new_service';

      const { label: processLabel, rule: timingRule } = getTimingRuleForProcess(policy, processType);
      const timingStatusLabel =
        timingRule.status === 'verified'
          ? 'Verified official documentation'
          : timingRule.status === 'partially_verified'
          ? 'Partially verified'
          : 'Unpublished / not verified in official provider docs';

      facts.push(
        `Provider activation timing (${processLabel} — ${timingStatusLabel}): ${timingRule.timeframeLabel}${timingRule.sourceUrl ? ` (${timingRule.sourceUrl})` : ''}`
      );
    }

    if (policy.travelActivationTrigger && isTravelActivation) {
      facts.push(`Travel activation trigger: ${policy.travelActivationTrigger}`);
    }

    const recoveryStatusLabel =
      policy.status === 'verified'
        ? 'Verified policy'
        : policy.status === 'partially_verified'
        ? 'Partially verified policy'
        : 'Policy unverified';
    facts.push(
      `Profile recovery & deletion rule (${recoveryStatusLabel}): ${policy.reinstallPolicySummary}`
    );
  }

  const apnRecord = providerInfo.apnRecord;
  if (isMissingProfileInstall && session.problem !== 'cant_install' && session.problem !== 'qr_code_error' && session.problem !== 'wont_activate') {
    // Missing eSIM profile on post-install symptom: omit APN configuration notes until installation completes
  } else if (isInstallOrActivationIssue) {
    facts.push(
      `APN applicability (${providerName}): Manual APN settings are not used for eSIM profile download or carrier activation and apply only to data routing after activation.`
    );
  } else if (!isVoiceOrSmsIssue) {
    if (providerInfo.apnStatus === 'verified' && providerInfo.defaultApn) {
      facts.push(
        `Verified smartphone APN (${providerName}): "${providerInfo.defaultApn}"${providerInfo.apnNote ? ` (${providerInfo.apnNote})` : ''}${apnRecord?.sourceUrl ? ` (${apnRecord.sourceUrl})` : ''}.`
      );
    } else if (providerInfo.apnStatus === 'partially_verified' && providerInfo.defaultApn) {
      facts.push(
        `Partially verified APN reference (${providerName}): "${providerInfo.defaultApn}"${providerInfo.apnNote ? ` — ${providerInfo.apnNote}` : ''}. Keep automatic carrier settings unless instructed otherwise.`
      );
    } else if (providerInfo.apnStatus === 'automatic') {
      facts.push(
        `APN configuration (${providerName}): Automatic via carrier settings${providerInfo.apnNote ? ` (${providerInfo.apnNote})` : ''}.`
      );
    } else {
      facts.push(
        `APN configuration (${providerName}): Specific manual smartphone APN string is unverified — keep device defaults or check official ${providerName} support pages.`
      );
    }
  }

  if (providerInfo.roamingProfile && (!isInstallOrActivationIssue || providerInfo.regionCategory === 'travel')) {
    const roam = providerInfo.roamingProfile;
    if (providerInfo.regionCategory === 'travel') {
      facts.push(
        `Travel roaming requirement (${providerName}): ${roam.internationalRoamingSummary}`
      );
    } else if (!isVoiceOrSmsIssue || session.location === 'international') {
      facts.push(
        `Domestic & extended roaming (${providerName}): ${roam.domesticSummary}${roam.officialRoamingUrl ? ` (${roam.officialRoamingUrl})` : ''}`
      );
      if (roam.domesticPolicy === 'conditional_domestic_extended') {
        facts.push(
          `International vs. domestic extended roaming (${providerName}): ${roam.internationalRoamingSummary} (distinct from domestic Extended Coverage).`
        );
      } else {
        facts.push(
          `International roaming (${providerName}): ${roam.internationalRoamingSummary}`
        );
      }
    }
  }

  if (
    providerInfo.supportDirectory?.networkStatusPage &&
    evaluation?.id !== 'travel_esim_awaiting_destination' &&
    !isMissingProfileInstall &&
    (session.problem === 'signal_no_internet' ||
      session.problem === 'slow_internet' ||
      session.problem === 'installed_no_signal' ||
      session.problem === 'other_issue' ||
      evaluation?.category === 'Carrier/network registration problem' ||
      evaluation?.category === 'Network coverage problem')
  ) {
    facts.push(
      `Official outage / status page (${providerName}): ${providerInfo.supportDirectory.networkStatusPage} (outage status cannot be confirmed offline).`
    );
  }

  if (providerInfo.volteRequired && (isVoiceOrSmsIssue || !isInstallOrActivationIssue)) {
    facts.push(
      `Network technology (${providerName}): VoLTE / 4G/5G calling is required where legacy 3G networks have been retired.`
    );
  }

  return facts;
}

/**
 * Produces clearly labelled possible causes / unverified factors distinct from confirmed facts.
 */
export function extractPossibleCauses(
  session: DiagnosticSession,
  evaluation: Pick<DiagnosticEvaluation, 'id' | 'category' | 'title'>
): string[] {
  const a = session.answers || {};
  const providerName = getProviderName(session);
  const causes: string[] = [];

  if (evaluation.id === 'qr_profile_listed_identity_unconfirmed') {
    causes.push(
      `The listed eSIM profile in your settings may already be the ${providerName} profile for this order, in which case re-scanning the QR code is unnecessary and activation status should be verified instead.`
    );
    causes.push(
      'Alternatively, the listed eSIM may be an older or unrelated SIM profile, while the camera is failing to optically detect the new QR code (due to screen glare, low contrast, small image size, or trying to scan a QR code on the same phone).'
    );
    causes.push(
      `The ${providerName} order or eSIM activation may still be pending backend provisioning and not yet confirmed active.`
    );
    return causes;
  }

  if (evaluation.id === 'qr_profile_already_installed_check_activation') {
    if (a.carrier_activation_status === 'active') {
      causes.push(
        `The ${providerName} eSIM for this order is already installed on your phone${
          a.qr_error_symptom === 'already_used'
            ? ', so rescanning the single-use QR code returns "Code no longer valid / Already used" because the token was already redeemed (this does not by itself mean the installed eSIM has failed).'
            : ', so rescanning the QR code is unnecessary and does not mean the installed eSIM has failed.'
        }`
      );
      causes.push(
        'The existing installed eSIM line toggle, Mobile Data / voice SIM selection, or cellular network registration may simply need verification.'
      );
      causes.push(
        `Only if the installed eSIM line itself fails to connect despite an Active account would ${providerName} need to inspect the existing profile and network registration.`
      );
      return causes;
    }

    causes.push(
      `The ${providerName} eSIM for this order is already on your phone, so attempting to rescan the QR code is unnecessary and may fail optically or return a single-use token warning.`
    );
    causes.push(
      `Backend line activation or SIM swap provisioning with ${providerName} may not have completed yet.`
    );
    causes.push(
      'The installed eSIM line toggle or mobile data assignment may need verification once activation is confirmed.'
    );
    return causes;
  }

  if (evaluation.id === 'qr_camera_scan_failure_new_profile') {
    if (a.profile_matches_order === 'no') {
      causes.push(
        `The eSIM currently listed in your device settings belongs to an older or different SIM, so your new ${providerName} order still needs to be installed.`
      );
    }
    causes.push(
      'Optical QR detection failure (camera glare, dim display, cropped quiet zone around the QR border, or viewing the QR on the same device) — distinct from a failed profile download.'
    );
    causes.push(
      'Using the standard camera app instead of the device eSIM installer or iOS Photos QR long-press.'
    );
    causes.push(
      `If manual activation details (SM-DP+ address and activation code) are not supplied by ${providerName}, in-app installation or checking order status in the ${providerName} app may be required.`
    );
    return causes;
  }

  if (evaluation.id === 'qr_different_profile_order_mismatch') {
    causes.push(
      `The eSIM profile currently visible in device settings belongs to an older or different SIM, not your current ${providerName} order.`
    );
    causes.push(
      `Your new ${providerName} eSIM profile still needs to be downloaded via QR code, manual SM-DP+ entry, or in-app setup.`
    );
    return causes;
  }

  if (evaluation.id === 'qr_code_already_used' || evaluation.id === 'qr_carrier_rejected') {
    if (a.profile_matches_order === 'no') {
      causes.push(
        `The eSIM profile currently listed in settings belongs to an older or unrelated SIM, while the new ${providerName} order encountered a token or carrier error.`
      );
    }
    causes.push('Single-use QR activation token has already been consumed, expired, or invalidated by an earlier attempt.');
    causes.push(`Provider-side reservation or RSP server provisioning error on ${providerName}'s backend.`);
    if (a.carrier_locked !== 'unlocked') {
      causes.push('Possible unverified carrier lock restriction rejecting the new eSIM profile.');
    }
    return causes;
  }

  if (evaluation.id === 'device_incompatible_esim') {
    causes.push('Selected model lacks embedded eSIM (eUICC) hardware.');
    causes.push('Regional hardware variants (such as certain Mainland China / Hong Kong models) may also omit eSIM hardware.');
    return causes;
  }

  if (evaluation.id === 'carrier_lock_confirmed') {
    causes.push('Original carrier SIM-lock policy is actively blocking installation or activation of third-party eSIM profiles.');
    return causes;
  }

  if (evaluation.id === 'wifi_handshake_failed') {
    causes.push('Unstable, weak, or firewalled Wi-Fi interrupted the secure TLS download from the GSMA RSP server.');
    causes.push('Active VPN or captive portal login may be blocking eSIM certificate delivery.');
    return causes;
  }

  if (evaluation.id === 'esim_not_installed_in_settings') {
    causes.push('The eSIM profile download was never completed, failed during setup, or was removed from device SIM settings.');
    causes.push('The provider order or single-use QR / activation profile may already have been redeemed, expired, or require verification/reissue.');
    causes.push('Unstable Wi-Fi, VPN interference, or incomplete installation prerequisites may have prevented profile download.');
    return causes;
  }

  if (
    evaluation.id === 'carrier_activation_pending' ||
    evaluation.id === 'qr_activation_pending' ||
    evaluation.id === 'activation_account_active_device_incomplete' ||
    evaluation.id === 'activation_no_service_registration' ||
    evaluation.id === 'activation_signal_bars_not_provisioned' ||
    evaluation.id === 'activation_error_device_rejected' ||
    evaluation.id === 'travel_esim_awaiting_destination' ||
    evaluation.category === 'Activation problem'
  ) {
    if (evaluation.id === 'travel_esim_awaiting_destination') {
      causes.push('Profile installation over Wi-Fi and destination cellular activation are separate stages; many travel eSIMs only activate once connected to a supported network at the destination.');
      causes.push('Showing No Service in your home country does not by itself prove the travel eSIM is faulty.');
      causes.push('Exact activation trigger and validity start depend on your plan type (monthly or annual subscriptions may differ from standard daily travel plans).');
      return causes;
    }
    if (
      evaluation.id === 'activation_account_active_device_incomplete' ||
      evaluation.id === 'activation_no_service_registration' ||
      evaluation.id === 'activation_signal_bars_not_provisioned'
    ) {
      causes.push(`You reported ${providerName} shows Active, but handset registration / backend SIM provisioning is not yet confirmed complete on the radio network.`);
      causes.push('Possible delayed SIM swap push, incomplete handset handshake, local signal/tower block, or eSIM line toggle OFF.');
      return causes;
    }
    if (evaluation.id === 'activation_error_device_rejected') {
      causes.push('Handset or carrier RSP server rejected the activation handshake (could be carrier lock, expired/consumed reservation, or interrupted Wi-Fi sync).');
      return causes;
    }
    causes.push(`Backend provisioning, ID/KYC check, SIM swap, or port-in with ${providerName} may still be in progress.`);
    causes.push('Device may require a fresh cellular registration handshake once provider activation completes.');
    return causes;
  }

  if (
    evaluation.id === 'roaming_disabled' ||
    evaluation.id === 'dual_issue_no_signal_and_roaming_off'
  ) {
    causes.push(`Data Roaming is disabled on the ${providerName} eSIM, preventing data forwarding on foreign partner networks.`);
    if (a.signal_bars === 'no') {
      causes.push('Device has not yet registered with an authorized local partner tower at the destination.');
    }
    return causes;
  }

  if (evaluation.category === 'Network coverage problem') {
    if (a.signal_bars === 'yes') {
      causes.push('Likely localized indoor building attenuation (concrete, basement, subterranean walls) or remote terrain causing weak or intermittent reception — compare signal strength and stability outdoors or near a window to confirm.');
      causes.push('If weak or intermittent reception persists outdoors, check device restart, manual network selection, carrier lock status, and official provider status.');
      return causes;
    }
    causes.push('Likely localized indoor building attenuation (concrete, basement, subterranean walls) or remote terrain — compare signal outdoors or near a window to confirm.');
    causes.push('If No Service persists outdoors, check device restart, manual network selection, carrier lock status, and official provider status.');
    return causes;
  }

  if (
    evaluation.id === 'possible_carrier_outage' ||
    evaluation.category === 'Possible provider outage'
  ) {
    causes.push('Possible provider-side issue (data gateway block, exhausted/suspended allowance, or local network incident); outage not confirmed offline.');
    causes.push('Signal bars alone indicate tower reception, not active internet packet routing.');
    return causes;
  }

  if (evaluation.id === 'signal_contradiction_clarification_needed') {
    causes.push('Primary symptom ("Signal available but no internet") and signal status answer ("No Service / SOS") contradict each other — confirm the actual status bar indicator on your eSIM line first.');
    causes.push('If the status bar truly shows No Service / SOS, investigate radio registration, manual network selection, and coverage; if it shows signal bars, investigate Mobile Data, SIM assignment, Data Roaming, APN, and plan balance.');
    return causes;
  }

  if (evaluation.id === 'voice_plan_routing_or_barring_issue') {
    causes.push('Signal bars confirm radio tower reception (not No Service/SOS); failing calls or carrier SMS likely stem from Dual-SIM voice/Messages line selection, package terms, or carrier-side call/SMS barring.');
    causes.push(`Voice/SMS provisioning on ${providerName}'s carrier core may need verification or a service refresh.`);
    return causes;
  }

  if (evaluation.category === 'Carrier/network registration problem') {
    if (a.signal_bars === 'yes') {
      causes.push(`Signal bars are reported as visible (not confirmed No Service/SOS); verify whether those bars belong to this ${providerName} eSIM and whether carrier service provisioning or mobile data/line settings are blocking connectivity.`);
      causes.push('Line provisioning, SIM service refresh on the carrier core, or active data/voice SIM assignment may be required.');
      if (a.location_scope === 'everywhere') {
        causes.push('Possible provider-side service provisioning issue or unconfirmed local network disruption (check official status page).');
      }
      return causes;
    }
    causes.push(`Device modem failed automatic registration with ${providerName} host network towers.`);
    causes.push('Line provisioning or SIM authentication on the carrier core may require a service refresh.');
    if (a.location_scope === 'everywhere') {
      causes.push('Possible provider-side incident or unconfirmed local network disruption (check official status page).');
    }
    return causes;
  }

  if (evaluation.category === 'APN/configuration problem') {
    causes.push(`Access Point Name (APN) may be missing, mismatched, or require verification against ${providerName}'s official guidance.`);
    causes.push('Signal bars confirm radio reception, not active data routing or remaining plan allowance.');
    return causes;
  }

  if (evaluation.category === 'Plan Limitation') {
    if (a.plan_voice_capability === 'data_only') {
      causes.push('Based on your answer, the package may be data-only (no carrier voice minutes or carrier SMS), though package inclusions have not been verified against provider records.');
    } else {
      causes.push('Your package inclusions are unconfirmed; many eSIM profiles provide mobile data only without carrier voice minutes or SMS.');
    }
    causes.push('Signal bars confirm radio reception on nearby towers, not cellular voice or carrier SMS provisioning.');
    causes.push(
      'If another SIM/eSIM provides voice and carrier SMS, Default Voice Line, in-thread Messages number selection, or iMessage Send & Receive identities may need adjustment.'
    );
    return causes;
  }

  if (evaluation.id === 'master_mobile_data_disabled') {
    causes.push('The device master Mobile / Cellular Data toggle is switched OFF, blocking all cellular internet traffic.');
    if (a.signal_bars !== 'yes') {
      causes.push('Cellular signal bar visibility on this eSIM has not yet been confirmed.');
    }
    if (a.esim_selected_for_data !== 'yes') {
      causes.push('Whether this eSIM is assigned as the active Mobile Data line has not yet been confirmed.');
    }
    if (a.apn_configured === 'no' || a.apn_configured === 'not_sure') {
      causes.push('APN configuration remains unverified and may need checking once Mobile Data is switched ON.');
    }
    if (a.location_scope === 'specific_spot') {
      causes.push('Because issues were reported in a specific indoor or remote spot, localized signal attenuation may also need checking outdoors once Mobile Data is enabled.');
    }
    return causes;
  }

  // Generic accurate fallback
  causes.push(`Primary likely cause identified: ${evaluation.title}.`);
  if (a.carrier_activation_status !== 'active') {
    causes.push(`Provider account activation or data allowance status with ${providerName} has not been verified.`);
  }
  if (a.apn_configured === 'not_sure') {
    causes.push('APN configuration remains unverified.');
  }
  return causes;
}

/**
 * Helper to find the 1-based stepNumber of a troubleshooting step matching keywords
 */
function findMatchingStepNumber(
  steps: TroubleshootingStep[],
  keywords: string[]
): number | undefined {
  for (const step of steps) {
    const haystack = `${step.title} ${step.whatToCheck}`.toLowerCase();
    if (keywords.some((kw) => haystack.includes(kw.toLowerCase()))) {
      return step.stepNumber;
    }
  }
  return undefined;
}

/**
 * Generates contextual 3-level (RED Critical, AMBER Caution, BLUE Information) warning panels
 * aligned to the customer's actual answers and anchored next to relevant troubleshooting steps.
 */
export function buildContextualWarnings(
  session: DiagnosticSession,
  evaluation: Pick<DiagnosticEvaluation, 'id' | 'category'>,
  steps: TroubleshootingStep[]
): DiagnosticWarningItem[] {
  const warnings: DiagnosticWarningItem[] = [];
  const a = session.answers || {};
  const providerInfo = getProviderById(session.provider.providerId || 'other');
  const providerName = getProviderName(session);
  const deviceLabel = getDeviceLabel(session);
  const brand = session.device.brand || 'apple';
  const isInternational =
    session.location === 'international' ||
    a.is_traveling_abroad === 'international' ||
    a.is_traveling_abroad === 'traveling';
  const isTravelEsim =
    providerInfo.regionCategory === 'travel' ||
    providerInfo.providerType === 'travel_esim';

  // ---------------- RED – CRITICAL WARNINGS ----------------

  if (evaluation.id === 'device_incompatible_esim') {
    warnings.push({
      id: 'crit_device_incompatible',
      severity: 'critical',
      title: 'Confirmed Hardware Incompatibility',
      message: `${deviceLabel} does not include an embedded eSIM (eUICC) chip. Software updates cannot add eSIM support.`,
      detail: `Do not purchase or repeatedly scan digital eSIM QR codes on this device. Request a physical SIM card from ${providerName} or use an eSIM-compatible device.`,
      stepNumber: findMatchingStepNumber(steps, ['hardware', 'eid', 'physical sim']),
    });
  }

  if (evaluation.id === 'carrier_lock_confirmed' || a.carrier_locked === 'locked') {
    warnings.push({
      id: 'crit_carrier_locked',
      severity: 'critical',
      title: 'Device Carrier-Locked — Activation Blocked',
      message: 'A carrier-locked phone will reject eSIM profiles from other providers regardless of QR code validity.',
      detail: 'Contact your original carrier to request an official network unlock before attempting further eSIM installation.',
      stepNumber: findMatchingStepNumber(steps, ['lock', 'unlock']),
    });
  }

  const alreadyInstalledForOrder =
    a.esim_installed === 'yes' && a.profile_matches_order === 'yes';

  if (
    evaluation.id === 'qr_code_already_used' ||
    evaluation.id === 'qr_carrier_rejected' ||
    (!alreadyInstalledForOrder &&
      (a.qr_error_symptom === 'already_used' ||
        a.qr_error_symptom === 'carrier_error'))
  ) {
    warnings.push({
      id: 'crit_invalid_activation_credentials',
      severity: 'critical',
      title: 'Invalid or Rejected Activation Credentials',
      message: 'The eSIM activation token or carrier handshake was rejected. Repeatedly scanning a consumed or invalid QR code will not resolve the issue.',
      detail: `Verify whether a profile already appeared in SIM settings, check ${providerName}'s reinstallation policy before removing anything, and contact ${providerName} to check RSP reservation status or reissue valid activation credentials.`,
      stepNumber: findMatchingStepNumber(steps, ['replacement', 'escalate', 'provider', 'contact', 'activation status', 'reinstallation policy']),
    });
  }

  if (evaluation.id === 'esim_not_installed_in_settings') {
    warnings.push({
      id: 'crit_missing_installation',
      severity: 'critical',
      title: 'eSIM Profile Missing From Device Settings',
      message: `No ${providerName} eSIM profile is stored on this device. Network connectivity cannot work until installation completes.`,
      detail: `If your original QR code was already used during a failed attempt, ${providerName} support intervention may be needed to reissue a new activation profile.`,
      stepNumber: findMatchingStepNumber(steps, ['install', 'qr', 'escalate', 'provider']),
    });
  }

  // ---------------- AMBER – CAUTION WARNINGS ----------------

  if (
    a.esim_installed === 'yes' &&
    (session.problem === 'qr_code_error' || session.problem === 'cant_install')
  ) {
    warnings.push({
      id: 'caution_profile_already_listed',
      severity: 'caution',
      title: 'Profile Already Listed — Do Not Delete or Reinstall Blindly',
      message:
        a.profile_matches_order === 'yes'
          ? `Because the ${providerName} profile for this order is already installed, do NOT delete it and do NOT try to reinstall it by rescanning the QR code unless ${providerName}'s reinstallation policy has been checked and support confirms it.`
          : 'An eSIM profile is already listed in your phone settings. Verify whether it belongs to this exact order before attempting another installation or deleting anything.',
      detail: `${SAFE_DEFAULT_DELETE_WARNING} ${
        getActivationPolicyByProviderId(providerInfo.id)?.reinstallPolicySummary ||
        `Check ${providerName}'s reinstallation policy first.`
      }`,
      stepNumber: findMatchingStepNumber(steps, ['verify whether', 'identity', 'listed', 'profile', 'toggle', 'reinstallation policy']),
    });
  }

  if (
    session.problem === 'qr_code_error' ||
    session.problem === 'cant_install' ||
    evaluation.category === 'Installation problem'
  ) {
    const providerQrPolicy =
      getActivationPolicyByProviderId(providerInfo.id)?.reinstallPolicySummary ||
      `Check ${providerName}'s reinstallation and QR reissue policy first.`;
    warnings.push({
      id: 'caution_single_use_qr',
      severity: 'caution',
      title: `DO NOT DELETE Profiles & Check ${providerName} QR Policy`,
      message: `${SAFE_DEFAULT_DELETE_WARNING} Many ${providerName} eSIM QR codes can only be redeemed once—check order and QR redemption status before requesting a replacement.`,
      detail: `${providerName} policy: ${providerQrPolicy}`,
      stepNumber: findMatchingStepNumber(steps, ['activation status', 'qr', 'scan', 'manual', 'reinstallation policy', 'redemption', 'reissue']),
    });
  }

  if (a.wifi_stable_during_install === 'no' || a.wifi_stable_during_install === 'not_sure') {
    warnings.push({
      id: 'caution_unstable_internet',
      severity: 'caution',
      title: 'Unreliable Internet Connection During Installation',
      message: 'eSIM profile downloads require a continuous, unrestricted internet connection to reach GSMA provisioning servers.',
      detail: 'Avoid weak public Wi-Fi, airport captive portals, or active VPNs during installation.',
      stepNumber: findMatchingStepNumber(steps, ['wi-fi', 'wifi', 'internet']),
    });
  }

  if (
    a.carrier_activation_status === 'pending' ||
    a.carrier_activation_status === 'not_sure' ||
    (a.carrier_activation_status === undefined &&
      (session.problem === 'qr_code_error' || session.problem === 'wont_activate'))
  ) {
    warnings.push({
      id: 'caution_activation_unconfirmed',
      severity: 'caution',
      title: 'Provider Activation Status Not Confirmed',
      message: `Your ${providerName} line activation has not been confirmed as active in your account or app.`,
      detail: `Check your ${providerName} account portal or app before assuming the eSIM profile or QR code is faulty.`,
      stepNumber: findMatchingStepNumber(steps, ['activation status', 'account', 'portal', 'app']),
    });
  }

  if (
    (brand === 'apple' || brand === 'samsung' || brand === 'other') &&
    (session.problem === 'cant_install' ||
      session.problem === 'qr_code_error' ||
      evaluation.category === 'Device compatibility problem') &&
    evaluation.id !== 'device_incompatible_esim' &&
    a.esim_installed !== 'yes'
  ) {
    warnings.push({
      id: 'caution_regional_variant',
      severity: 'caution',
      title: 'Regional Hardware Variant Not Verified',
      message: `SIM hardware configurations vary by sales region (for example, some Mainland China, Hong Kong, or carrier-specific ${deviceLabel} variants restrict eSIM).`,
      detail: 'Confirm a 32-digit EID appears when dialling *#06# and verify "Add eSIM" is present in settings.',
      stepNumber: findMatchingStepNumber(steps, ['eid', 'hardware', 'compatibility']),
    });
  }

  if (isInternational || isTravelEsim || evaluation.category === 'Roaming problem') {
    warnings.push({
      id: 'caution_roaming_charges',
      severity: 'caution',
      title: isTravelEsim
        ? 'Unexpected Roaming Charges Possible on Primary SIM'
        : 'International Roaming Charges & Pass Check',
      message: isTravelEsim
        ? `Only enable Data Roaming on your ${providerName} travel eSIM — keep Data Roaming OFF on your home primary SIM.`
        : `Enabling Data Roaming on your domestic ${providerName} SIM/eSIM abroad may incur international roaming fees unless an active roaming pass is included on your plan.`,
      detail:
        'Disabling primary SIM data roaming alone does not guarantee zero charges; voice calls, outgoing SMS, voicemail, or carrier daily roaming passes may still trigger home carrier fees.',
      stepNumber: findMatchingStepNumber(steps, ['roaming', 'primary sim', 'data line']),
    });
  }

  // ---------------- BLUE – INFORMATION WARNINGS ----------------

  const alreadyInstalledAndActive =
    a.esim_installed === 'yes' &&
    a.profile_matches_order === 'yes' &&
    a.carrier_activation_status === 'active';
  const isTravelActivationOrder =
    isTravelEsim || a.activation_order_type === 'travel_esim';

  if (
    session.problem === 'qr_code_error' ||
    session.problem === 'cant_install'
  ) {
    if (a.profile_matches_order !== 'yes') {
      warnings.push({
        id: 'info_manual_activation',
        severity: 'info',
        title: 'Alternative QR Scanning & Manual SM-DP+ Activation',
        message:
          brand === 'apple'
            ? `On ${deviceLabel}, you can scan inside Settings → Cellular → Add eSIM → Use QR Code, long-press a saved QR image in Photos to tap "Add eSIM", or choose "Enter Details Manually" if ${providerName} supplied an SM-DP+ address and activation code.`
            : `If the camera scanner struggles, display the QR code on a second bright screen or use "Enter activation code / Enter manually" inside SIM settings when SM-DP+ details are provided by ${providerName}.`,
        detail: `${providerName} supported setup methods: ${providerInfo.activationMethod}.`,
        stepNumber: findMatchingStepNumber(steps, ['manual', 'sm-dp', 'alternative', 'scan']),
      });
    } else if (!alreadyInstalledAndActive) {
      warnings.push({
        id: 'info_activation_timing',
        severity: 'info',
        title: 'Provider-Dependent Activation Timing',
        message: `${providerName} eSIM provisioning and SIM swap activation can take several minutes to complete after setup, depending on carrier security checks or backend queues.`,
        detail: `Check your ${providerName} app (${providerInfo.activationMethod}) to verify line readiness.`,
        stepNumber: findMatchingStepNumber(steps, ['activation status', 'portal', 'app', 'verify']),
      });
    }
  }

  if (
    a.apn_configured !== 'yes' &&
    a.esim_installed !== 'no' &&
    evaluation.id !== 'esim_not_installed_in_settings' &&
    evaluation.category !== 'Installation problem' &&
    (evaluation.category === 'APN/configuration problem' ||
      evaluation.category === 'Mobile data configuration problem' ||
      session.problem === 'signal_no_internet')
  ) {
    const hasVerifiedApn =
      providerInfo.apnStatus === 'verified' && Boolean(providerInfo.defaultApn);
    const hasPartiallyVerifiedApn =
      providerInfo.apnStatus === 'partially_verified' &&
      Boolean(providerInfo.defaultApn);
    warnings.push({
      id: 'info_optional_apn',
      severity: 'info',
      title: 'Optional APN Configuration & Device-Specific Settings',
      message: hasVerifiedApn
        ? `Manual APN editing is optional and only available when permitted by your device and carrier bundle. ${providerName}'s verified APN is "${providerInfo.defaultApn}".`
        : hasPartiallyVerifiedApn
        ? `Manual APN editing is optional and depends on your ${providerName} plan or device type (${providerInfo.apnNote || `commonly "${providerInfo.defaultApn}"`}). Verify in official ${providerName} docs before altering carrier defaults.`
        : `Manual APN editing is optional and only available when permitted by your device and carrier bundle. ${providerName}'s manual APN is unverified / carrier-managed — keep automatic carrier defaults unless official ${providerName} support specifies an APN.`,
      detail:
        a.signal_bars === 'yes'
          ? 'Signal bars alone show radio reception, not active data routing. If the APN menu is locked by your carrier profile, check SIM line selection, remaining balance, and support guidance first.'
          : 'If the APN menu is locked by your carrier profile, check master Mobile Data, SIM line selection, signal availability, remaining balance, and support guidance first.',
      stepNumber: findMatchingStepNumber(steps, ['apn', 'access point']),
    });
  }

  if (
    (session.problem === 'wont_activate' ||
      (evaluation.category === 'Activation problem' &&
        session.problem !== 'qr_code_error' &&
        session.problem !== 'cant_install')) &&
    !alreadyInstalledAndActive
  ) {
    warnings.push({
      id: 'info_activation_timing_general',
      severity: 'info',
      title: 'Provider-Dependent Activation Timing',
      message: isTravelActivationOrder
        ? `Activation timing depends on ${providerName}'s provisioning servers and travel eSIMs may not complete activation until the device connects to a supported network at the destination.`
        : `Activation timing depends on ${providerName}'s provisioning servers (${providerInfo.activationMethod}).`,
      stepNumber: findMatchingStepNumber(steps, ['wi-fi', 'portal', 'activation', 'restart']),
    });
  }

  if (evaluation.id === 'data_only_plan_voice_sms_not_supported') {
    warnings.push({
      id: 'info_data_only_apps',
      severity: 'info',
      title: 'Carrier SMS vs Internet Messaging & Dual-SIM Note',
      message:
        'Based on your answer, this plan may be data-only. Internet messaging apps (WhatsApp, FaceTime, iMessage over data, Signal, Telegram) work over mobile data but cannot send or receive carrier SMS or bank OTP codes. Check your purchase confirmation to verify package inclusions, and assign a separate voice/SMS SIM if needed.',
      stepNumber: findMatchingStepNumber(steps, ['internet', 'messaging', 'voice line', 'purchase confirmation']),
    });
  }

  if (evaluation.id === 'travel_esim_awaiting_destination') {
    warnings.push({
      id: 'caution_predeparture_do_not_delete',
      severity: 'caution',
      title: 'Pre-Departure Travel eSIM — Keep Profile Installed & Line OFF Until Arrival',
      message: `${SAFE_DEFAULT_DELETE_WARNING} Showing No Service at home does not by itself prove a travel eSIM is faulty.`,
      detail: 'Keep the travel eSIM line toggled OFF until you reach your destination, then turn the line ON and enable Data Roaming on the travel eSIM upon arrival.',
      stepNumber: findMatchingStepNumber(steps, ['keep the installed', 'do not delete', 'until arrival']),
    });
  }

  if (evaluation.id === 'signal_contradiction_clarification_needed') {
    warnings.push({
      id: 'caution_signal_contradiction',
      severity: 'caution',
      title: 'Conflicting Signal Answers — Verify Status Bar First',
      message: `Your answers reported both "Signal available but no internet" and "No Service / SOS". Confirm whether your ${providerName} eSIM shows signal bars or No Service before applying fixes.`,
      detail: SAFE_DEFAULT_DELETE_WARNING,
      stepNumber: findMatchingStepNumber(steps, ['status bar', 'signal indicator']),
    });
  }

  if (
    (session.problem === 'installed_no_signal' ||
      evaluation.category === 'Carrier/network registration problem' ||
      evaluation.category === 'Network coverage problem') &&
    evaluation.id !== 'travel_esim_awaiting_destination' &&
    evaluation.id !== 'signal_contradiction_clarification_needed' &&
    evaluation.id !== 'esim_not_installed_in_settings' &&
    evaluation.category !== 'Installation problem' &&
    a.esim_installed !== 'no' &&
    warnings.filter((w) => w.severity === 'info').length === 0
  ) {
    warnings.push({
      id: 'info_device_network_settings',
      severity: 'info',
      title: 'Device-Specific Manual Network Selection Note',
      message:
        a.signal_bars === 'yes'
          ? 'Manual network selection is an optional step available only when supported by your device and carrier eSIM bundle. Never delete an installed eSIM profile when troubleshooting weak, intermittent, or connectivity issues.'
          : 'Manual network selection is an optional step available only when supported by your device and carrier eSIM bundle. Never delete an installed eSIM profile when troubleshooting No Service.',
      stepNumber: findMatchingStepNumber(steps, ['available network', 'manual network']),
    });
  }

  return warnings;
}

/**
 * Generates the tailored visual troubleshooting diagram model for any of the 7 flows.
 */
export function buildDiagnosticDiagram(
  session: DiagnosticSession,
  evaluation: DiagnosticEvaluation
): DiagnosticDiagramModel {
  const flowType =
    evaluation.diagramType || resolveDiagnosticFlowType(session, evaluation);
  const a = session.answers || {};
  const providerName = getProviderName(session);
  const deviceLabel = getDeviceLabel(session);
  const symptomTitle = getSymptomTitle(session);
  const providerInfo = getProviderById(session.provider.providerId || 'other');
  const verifiedApnLabel =
    providerInfo.apnStatus === 'verified' && providerInfo.defaultApn
      ? providerInfo.defaultApn
      : '';
  const partialApnLabel =
    providerInfo.apnStatus === 'partially_verified' && providerInfo.defaultApn
      ? providerInfo.defaultApn
      : '';

  // =========================================================================
  // FLOW 1: QR CODE SCANNING FAILURE (6 exact stages, installed vs new split)
  // =========================================================================
  if (flowType === 'qr_scanning_failure') {
    const isInstalled = a.esim_installed === 'yes';
    const isNotInstalled = a.esim_installed === 'no';
    const matchesOrder = a.profile_matches_order === 'yes';
    const differentSim = a.profile_matches_order === 'no';
    const isCameraNoDetect = a.qr_error_symptom === 'no_detect';
    const isAlreadyUsed = a.qr_error_symptom === 'already_used';
    const isCarrierError = a.qr_error_symptom === 'carrier_error';

    const activeState: 'already_installed' | 'awaiting_installation' | 'unverified' =
      isInstalled ? 'already_installed' : isNotInstalled ? 'awaiting_installation' : 'unverified';

    const qrSymptomLabel = isCameraNoDetect
      ? 'Camera cannot detect QR code (optical scan issue)'
      : isAlreadyUsed
      ? '"Code no longer valid" / single-use token error'
      : isCarrierError
      ? '"Unable to activate eSIM" / carrier rejection'
      : a.qr_error_symptom === 'manual_needed'
      ? 'Manual SM-DP+ activation code requested'
      : 'QR code scanning / installation error reported';

    const branchBadge =
      isInstalled && matchesOrder
        ? 'Already-Installed Order Profile — Do Not Reinstall'
        : isInstalled
        ? 'Profile Listed in Settings — Identity Verification Required'
        : isNotInstalled
        ? 'New eSIM Awaiting Installation — Optical / Download Check'
        : 'Installation Status Unverified — Check SIM List First';

    const branchTone: DiagnosticDiagramModel['branchTone'] =
      isAlreadyUsed || isCarrierError
        ? 'critical'
        : isInstalled && matchesOrder
        ? 'info'
        : 'caution';

    const isAccountActive = a.carrier_activation_status === 'active';
    const branchExplanation =
      isInstalled && matchesOrder
        ? isAccountActive
          ? `Your ${deviceLabel} already lists the ${providerName} profile for this order and your account is Active. Rescanning the single-use QR code is unnecessary; verify the existing line is enabled and test cellular service.`
          : `Your ${deviceLabel} already lists the ${providerName} profile for this order. The flow bypasses QR re-scanning and checks provider activation status instead.`
        : isInstalled
        ? `An eSIM profile is listed on your ${deviceLabel}, so the flow first checks whether it matches your current ${providerName} order before using alternative QR or manual SM-DP+ methods.`
        : `No eSIM profile is listed yet on your ${deviceLabel}. The flow treats this as a new eSIM awaiting installation and separates camera scanning checks from profile download failures.`;

    return {
      flowType: 'qr_scanning_failure',
      flowTitle: 'QR Code Troubleshooting & Verification Flow',
      flowSubtitle: `Calibrated for ${deviceLabel} on ${providerName} — separates camera scan issues from profile download failures`,
      branchBadge,
      branchTone,
      branchExplanation,
      profileStateComparison: {
        activeState,
        alreadyInstalledLabel: isAccountActive
          ? 'Profile already listed in SIM settings and account Active: verify existing line toggle ON & test service — do NOT delete or rescan.'
          : 'Profile already listed in SIM settings: verify order match & provider activation status — do NOT reinstall if same order.',
        awaitingInstallationLabel:
          'New eSIM awaiting installation: resolve optical QR scan (second screen / Photos long-press) or use manual SM-DP+ details.',
      },
      nodes: [
        {
          id: 'qr-1-symptom',
          stageLabel: '1. Customer Symptom',
          title: symptomTitle,
          detail: qrSymptomLabel,
          status: isAlreadyUsed || isCarrierError ? 'critical' : 'attention',
          badge: isCameraNoDetect ? 'Camera Scan' : isAlreadyUsed ? 'Token Error' : 'QR Issue',
        },
        {
          id: 'qr-2-install-status',
          stageLabel: '2. Profile Installation Status',
          title: isInstalled
            ? 'Profile Listed in Settings'
            : isNotInstalled
            ? 'New eSIM Awaiting Installation'
            : 'Profile Listing Unverified',
          detail: isInstalled
            ? `An eSIM entry already appears on ${deviceLabel}. Wi-Fi: ${a.wifi_stable_during_install === 'yes' ? 'Stable' : a.wifi_stable_during_install === 'no' ? 'Unstable' : 'Not confirmed'}; Lock: ${a.carrier_locked === 'unlocked' ? 'Unlocked' : a.carrier_locked || 'Unchecked'}.`
            : isNotInstalled
            ? 'No eSIM profile is currently stored in device settings; first-time profile download is still required.'
            : 'Check Cellular / SIM Manager settings to confirm whether an eSIM profile was already saved.',
          status: isInstalled ? 'confirmed' : isNotInstalled ? 'attention' : 'attention',
          badge: isInstalled ? 'Already Listed' : isNotInstalled ? 'New Install' : 'Check Needed',
        },
        {
          id: 'qr-3-identity',
          stageLabel: '3. Profile Identity Verification',
          title: matchesOrder
            ? 'Confirmed Same Order Profile'
            : differentSim
            ? 'Different / Older SIM Listed'
            : isInstalled
            ? 'Verify Profile Matches Order'
            : 'Confirm New Order Ready',
          detail: matchesOrder
            ? `Confirmed this listed profile belongs to your current ${providerName} order. Skip QR re-scanning.`
            : differentSim
            ? `Listed SIM is older/unrelated. Your new ${providerName} eSIM still needs to be added.`
            : isInstalled
            ? `Compare carrier label and ICCID last digits in About/SIM settings against your ${providerName} order confirmation.`
            : `Confirm your ${providerName} order confirmation email/app has a valid QR code or manual SM-DP+ details.`,
          status: matchesOrder ? 'confirmed' : 'attention',
          badge: matchesOrder ? 'Same Order' : differentSim ? 'Older SIM' : 'Verify ICCID',
        },
        {
          id: 'qr-4-checks',
          stageLabel: '4. QR Scanning or Activation Checks',
          title:
            isInstalled && matchesOrder
              ? isAccountActive
                ? 'Existing Line & Service Check'
                : 'Provider Activation Status Check'
              : isCameraNoDetect
              ? 'Alternative QR Scan & Manual SM-DP+'
              : 'Token & Network Handshake Check',
          detail:
            isInstalled && matchesOrder
              ? isAccountActive
                ? 'Confirm the existing eSIM line toggle is ON and test whether cellular service works ("Already used" does not mean the installed profile failed).'
                : `Check ${providerName} app/portal to confirm line provisioning is Active before requesting any replacement QR.`
              : isCameraNoDetect
              ? `Separate optical scan failure from download failure: display QR on a second screen, use Settings > Add eSIM (or iOS Photos long-press), or enter SM-DP+ manually if supplied by ${providerName}.`
              : `Confirm stable Wi-Fi (no VPN), check whether the QR code was already redeemed, and inspect ${providerName} order status.`,
          status: (isAlreadyUsed && !(isInstalled && matchesOrder && isAccountActive)) || isCarrierError ? 'critical' : 'action',
          badge:
            isInstalled && matchesOrder
              ? isAccountActive
                ? 'Test Existing Line'
                : 'Check Activation'
              : isCameraNoDetect
              ? 'Alt Scan / Manual'
              : 'Verify Token',
        },
        {
          id: 'qr-5-solution',
          stageLabel: '5. Recommended Solution',
          title:
            isInstalled && matchesOrder
              ? isAccountActive
                ? 'Keep Profile & Test Cellular Service'
                : 'Keep Profile & Complete Activation'
              : isInstalled && !differentSim
              ? 'Match First, Then Alt Scan or Activate'
              : isAlreadyUsed
              ? 'Verify SIM List or Reissue Token'
              : 'Install via Alt QR or Manual SM-DP+',
          detail:
            isInstalled && matchesOrder
              ? isAccountActive
                ? 'Do not delete or reinstall the eSIM. Confirm the installed line toggle is ON and verify cellular service connects.'
                : `Do not delete or reinstall the eSIM. Confirm the line toggle is ON and verify activation with ${providerName}.`
              : isInstalled && !differentSim
              ? `If ICCID matches your order, do NOT reinstall—verify ${providerName} activation. If different SIM, use alternative QR scan or manual SM-DP+ entry.`
              : isAlreadyUsed
              ? `Avoid rescanning the consumed QR code. Confirm no profile exists in settings, then request a replacement QR from ${providerName}.`
              : `Use supported alternative QR scanning or ${providerName} in-app / manual SM-DP+ setup over stable Wi-Fi.`,
          status: 'action',
          badge: 'Primary Fix',
        },
        {
          id: 'qr-6-escalation',
          stageLabel: '6. Provider Escalation (If Necessary)',
          title: `Contact ${providerName} Support`,
          detail:
            isInstalled && matchesOrder && isAccountActive
              ? `Escalate to ${providerName} only if the installed line itself fails to provide service; ask support to verify your existing profile and network registration.`
              : `Only after checking activation status in the ${providerName} app/portal, ask support to confirm line provisioning or reissue a replacement QR code if required.`,
          status: 'escalation',
          badge: 'If Unresolved',
        },
      ],
    };
  }

  // =========================================================================
  // FLOW 2: DEVICE INCOMPATIBILITY / CARRIER LOCK
  // =========================================================================
  if (flowType === 'device_incompatibility') {
    const isLocked = evaluation.id === 'carrier_lock_confirmed' || a.carrier_locked === 'locked';
    return {
      flowType: 'device_incompatibility',
      flowTitle: 'Device & Carrier Compatibility Verification Flow',
      flowSubtitle: `Hardware eUICC, regional variant, and carrier-lock audit for ${deviceLabel}`,
      branchBadge: isLocked
        ? 'Carrier-Locked Device Confirmed'
        : 'Hardware eSIM Incompatibility Confirmed',
      branchTone: 'critical',
      branchExplanation: isLocked
        ? `${deviceLabel} is reported as locked to another carrier, which blocks third-party eSIM profiles such as ${providerName}.`
        : `${deviceLabel} lacks the embedded eUICC microchip needed to download or store digital eSIM profiles.`,
      nodes: [
        {
          id: 'inc-1',
          stageLabel: '1. Reported Symptom',
          title: symptomTitle,
          detail: `Device: ${deviceLabel} | Provider: ${providerName}.`,
          status: 'attention',
        },
        {
          id: 'inc-2',
          stageLabel: '2. Hardware & Regional Check',
          title: isLocked ? 'eSIM Hardware Present' : 'No eUICC Hardware Support',
          detail: isLocked
            ? 'Device model may support eSIM hardware, subject to regional variant & EID (*#06#) verification.'
            : `${deviceLabel} does not contain embedded eSIM hardware (software updates cannot add eSIM).`,
          status: isLocked ? 'confirmed' : 'critical',
          badge: isLocked ? 'Check EID' : 'Unsupported',
        },
        {
          id: 'inc-3',
          stageLabel: '3. Carrier Lock Check',
          title: isLocked ? 'Carrier Lock Active' : 'Lock Check Not Applicable',
          detail: isLocked
            ? 'Original carrier SIM restriction blocks activating third-party eSIMs.'
            : 'Physical SIM hardware limitation prevents eSIM installation regardless of lock status.',
          status: isLocked ? 'critical' : 'attention',
          badge: isLocked ? 'Locked' : 'Hardware Limit',
        },
        {
          id: 'inc-4',
          stageLabel: '4. Compatibility Verdict',
          title: isLocked ? 'Blocked Until Carrier Unlock' : 'eSIM Not Supported on Device',
          detail: isLocked
            ? `Cannot install ${providerName} eSIM until the original carrier removes SIM restrictions.`
            : 'Device cannot load any digital eSIM profile.',
          status: 'critical',
        },
        {
          id: 'inc-5',
          stageLabel: '5. Recommended Solution',
          title: isLocked ? 'Request Official Network Unlock' : `Switch to Physical SIM (${providerName})`,
          detail: isLocked
            ? 'Contact the original carrier to unlock the handset, or use an unlocked secondary device/hotspot.'
            : `Order a physical SIM card from ${providerName} or install the eSIM on an eSIM-compatible secondary device.`,
          status: 'action',
          badge: 'Next Action',
        },
        {
          id: 'inc-6',
          stageLabel: '6. Carrier / Provider Escalation',
          title: isLocked ? 'Original Carrier + Provider Support' : `${providerName} SIM Replacement`,
          detail: isLocked
            ? session.device.brand === 'apple'
              ? `Once unlocked ("No SIM restrictions"), contact ${providerName} if a fresh QR code is needed.`
              : `Once unlocked by the original carrier, contact ${providerName} if a fresh QR code is needed.`
            : `Contact ${providerName} to convert your eSIM order to a physical SIM or discuss refund/exchange options.`,
          status: 'escalation',
        },
      ],
    };
  }

  // =========================================================================
  // FLOW 3: eSIM INSTALLATION FAILURE
  // =========================================================================
  if (flowType === 'installation_failure') {
    const wifiBad = a.wifi_stable_during_install === 'no';
    const profileMissing = a.esim_installed === 'no';
    return {
      flowType: 'installation_failure',
      flowTitle: 'eSIM Profile Installation Troubleshooting Flow',
      flowSubtitle: `Download prerequisites, RSP handshake, and installation recovery for ${deviceLabel}`,
      branchBadge: wifiBad
        ? 'Unstable Wi-Fi Interrupted Download'
        : profileMissing
        ? 'Profile Missing From Device Settings'
        : 'Profile Installation Verification Required',
      branchTone: profileMissing ? 'critical' : 'caution',
      branchExplanation: wifiBad
        ? 'An unstable or interrupted internet connection broke the encrypted download from the GSMA provisioning server.'
        : 'No downloaded profile is confirmed installed; the flow verifies prerequisites, manual SM-DP+ installation, and provider token state.',
      nodes: [
        {
          id: 'inst-1',
          stageLabel: '1. Reported Symptom',
          title: symptomTitle,
          detail: `Target provider: ${providerName} (${providerInfo.activationMethod}).`,
          status: 'attention',
        },
        {
          id: 'inst-2',
          stageLabel: '2. Device & Network Prerequisites',
          title: wifiBad ? 'Wi-Fi Unstable During Setup' : 'Verify EID, Unlock & Wi-Fi',
          detail: wifiBad
            ? 'Unstable Wi-Fi or captive portal timed out the TLS download handshake.'
            : `Unlock status: ${a.carrier_locked === 'unlocked' ? 'Unlocked' : 'Verify'}; Wi-Fi: ${a.wifi_stable_during_install === 'yes' ? 'Stable' : 'Verify stable private Wi-Fi'}.`,
          status: wifiBad ? 'critical' : a.carrier_locked === 'unlocked' && a.wifi_stable_during_install === 'yes' ? 'confirmed' : 'attention',
        },
        {
          id: 'inst-3',
          stageLabel: '3. Profile & Token Status',
          title: profileMissing ? 'Profile Absent From SIM List' : 'Inspect SIM Manager & Token',
          detail: profileMissing
            ? 'Confirmed not listed in device SIM settings. Check whether the single-use QR token was partially consumed.'
            : 'Verify whether a partial or untitled eSIM profile was saved in SIM settings.',
          status: profileMissing ? 'critical' : 'attention',
        },
        {
          id: 'inst-4',
          stageLabel: '4. Alternative Install Path',
          title: 'Manual SM-DP+ or Direct App Install',
          detail: `Retry over stable Wi-Fi (VPN off) using manual SM-DP+ address + code or ${providerName}'s official app if available.`,
          status: 'action',
        },
        {
          id: 'inst-5',
          stageLabel: '5. Recommended Solution',
          title: wifiBad ? 'Switch to Reliable Wi-Fi & Retry' : 'Complete Download & Verify Line ON',
          detail: wifiBad
            ? 'Connect to private Wi-Fi, disable VPN/Private Relay, and retry installation inside device SIM settings.'
            : 'Once the profile appears in SIM settings, verify the line toggle is ON without deleting the profile.',
          status: 'action',
          badge: 'Primary Fix',
        },
        {
          id: 'inst-6',
          stageLabel: '6. Provider Escalation',
          title: `Verify RSP State with ${providerName}`,
          detail: `If installation still fails or returns an invalid token error, ask ${providerName} to check RSP reservation status or reissue a QR code.`,
          status: 'escalation',
        },
      ],
    };
  }

  // =========================================================================
  // FLOW 4: eSIM ACTIVATION FAILURE
  // =========================================================================
  if (flowType === 'activation_failure') {
    const isPending = a.carrier_activation_status === 'pending';
    const isMissingProfile = a.esim_installed === 'no';
    const isPreDeparture =
      evaluation.id === 'travel_esim_awaiting_destination' ||
      a.activation_device_status === 'travel_before_departure';
    const isDeviceError =
      evaluation.id === 'activation_error_device_rejected' ||
      a.activation_device_status === 'unable_to_activate';
    const isActiveSyncLag =
      evaluation.id === 'activation_account_active_device_incomplete' ||
      evaluation.id === 'activation_no_service_registration' ||
      evaluation.id === 'activation_signal_bars_not_provisioned';
    return {
      flowType: 'activation_failure',
      flowTitle: 'eSIM Activation & Provisioning Flow',
      flowSubtitle: `Isolates profile presence, provider order stage, and handset sync on ${deviceLabel} (${providerName})`,
      branchBadge: isMissingProfile
        ? 'Profile Not Yet Installed'
        : isPreDeparture
        ? 'Pre-Departure — Waiting for Destination Signal'
        : isDeviceError
        ? 'Explicit Device Error ("Unable to Activate eSIM")'
        : isActiveSyncLag
        ? 'Account Reported Active — Handset Sync Unconfirmed'
        : isPending
        ? 'Provider Order Pending / Incomplete'
        : 'Activation Status Requires Verification',
      branchTone: 'caution',
      branchExplanation: isMissingProfile
        ? `No ${providerName} eSIM profile was confirmed in device settings. Download the profile first before expecting carrier activation.`
        : isPreDeparture
        ? `Travel eSIMs often stay idle until landing at your destination. Avoid deleting the installed profile before travel.`
        : isDeviceError
        ? `Your device displayed an explicit activation rejection ("Unable to Activate eSIM"). Keep the profile installed and check provisioning/recovery rules with ${providerName} (${SAFE_DEFAULT_DELETE_WARNING}).`
        : isPending
        ? `Your ${providerName} account indicates the service is still pending or incomplete. Activation cannot finish until backend provisioning completes.`
        : `Account state and device registration need verification together (${SAFE_DEFAULT_DELETE_WARNING}).`,
      nodes: [
        {
          id: 'act-1',
          stageLabel: '1. Reported Symptom',
          title: symptomTitle,
          detail: `Device: ${deviceLabel} | Provider: ${providerName}.`,
          status: 'attention',
        },
        {
          id: 'act-2',
          stageLabel: '2. Profile Installation & Match',
          title: isMissingProfile
            ? 'Profile Missing in SIM Settings'
            : a.profile_matches_order === 'no'
            ? 'Listed SIM Is Different Order'
            : 'Profile Listed in Settings',
          detail: isMissingProfile
            ? `Open SIM settings and complete installation of the ${providerName} eSIM profile first.`
            : a.profile_matches_order === 'no'
            ? `Do not activate an old profile; add the new ${providerName} order first.`
            : `Profile is present on device and enabled: ${a.esim_enabled === 'yes' ? 'ON' : 'verify ON'}. ${SAFE_DEFAULT_DELETE_WARNING}`,
          status: isMissingProfile || a.profile_matches_order === 'no' ? 'critical' : 'confirmed',
        },
        {
          id: 'act-3',
          stageLabel: '3. Provider Provisioning Stage',
          title: isPending
            ? 'Order / Port / Swap Pending'
            : a.carrier_activation_status === 'active'
            ? 'Reported Active in Account'
            : 'Verify Account Status',
          detail: isPreDeparture
            ? `Your ${providerName} plan stays pre-staged until arrival (monthly/annual subscriptions may differ—check order confirmation).`
            : `Check ${providerName} app/portal for active status, KYC/ID verification, SIM swap, or number port completion.`,
          status: isPending ? 'critical' : a.carrier_activation_status === 'active' ? 'confirmed' : 'attention',
          badge: isPending ? 'Pending' : a.carrier_activation_status === 'active' ? 'Reported Active' : 'Check Portal',
        },
        {
          id: 'act-4',
          stageLabel: '4. Device Sync & Handshake',
          title: isPreDeparture
            ? 'Wait Until Destination Arrival'
            : a.restarted_device === 'yes'
            ? 'Verify Line Toggle & Wi-Fi Sync'
            : 'Ensure Line ON & Restart Device',
          detail: isPreDeparture
            ? 'Keep the profile saved until your phone reaches a covered destination partner tower.'
            : a.restarted_device === 'yes'
            ? 'Device was already restarted; confirm the eSIM line toggle is ON and keep Wi-Fi available for activation handshake.'
            : 'Ensure the eSIM line is switched ON and power-cycle the phone to re-initiate carrier registration.',
          status: 'action',
        },
        {
          id: 'act-5',
          stageLabel: '5. Recommended Next Step',
          title: isMissingProfile
            ? `Install ${providerName} eSIM Profile`
            : isPreDeparture
            ? 'Keep OFF Until Arrival, Enable at Destination'
            : 'Verify Registration / Coverage',
          detail: isMissingProfile
            ? `Complete profile download via ${providerName} app, QR code, or manual SM-DP+ code.`
            : isPreDeparture
            ? 'Keep the profile installed and toggled OFF before travel; switch the line ON and enable Data Roaming at the destination.'
            : `Confirm you are inside ${providerName}'s valid coverage/activation region and verify carrier registration.`,
          status: 'action',
          badge: 'Primary Fix',
        },
        {
          id: 'act-6',
          stageLabel: '6. Provider Escalation',
          title: `Contact ${providerName} Support`,
          detail: isPreDeparture
            ? `Wait until destination arrival unless your ${providerName} plan is a monthly/annual subscription expected to start immediately or shows an explicit setup error.`
            : `Ask ${providerName} to check RSP provisioning / EID binding and confirm their recovery policy before any removal.`,
          status: 'escalation',
        },
      ],
    };
  }

  // =========================================================================
  // FLOW 5: ROAMING CONFIGURATION FAILURE
  // =========================================================================
  if (flowType === 'roaming_configuration_failure') {
    const noSignal = a.signal_bars === 'no';
    const isTravel =
      providerInfo.regionCategory === 'travel' ||
      providerInfo.providerType === 'travel_esim';
    const isDomesticAbroad = !isTravel && evaluation.id === 'domestic_esim_roaming_abroad';
    return {
      flowType: 'roaming_configuration_failure',
      flowTitle: 'International Roaming & Travel Connectivity Flow',
      flowSubtitle: `Partner network registration and safe roaming setup for ${deviceLabel} with ${providerName}`,
      branchBadge: noSignal
        ? 'Dual Factor: No Partner Signal & Data Roaming OFF'
        : isDomesticAbroad
        ? `Domestic ${providerName} Abroad: Roaming Pass & Toggle Needed`
        : 'Data Roaming Disabled for Travel eSIM',
      branchTone: 'caution',
      branchExplanation: noSignal
        ? 'Both foreign tower registration (No Service/SOS) and Data Roaming configuration need to be resolved before mobile data can connect abroad.'
        : isDomesticAbroad
        ? `Signal bars are present abroad on your domestic ${providerName} eSIM, which requires both an active international roaming pack and Data Roaming turned ON.`
        : 'Signal bars are present, but Data Roaming is turned OFF on the travel eSIM, blocking data packet forwarding across foreign partner towers.',
      nodes: [
        {
          id: 'roam-1',
          stageLabel: '1. Reported Symptom',
          title: symptomTitle,
          detail: noSignal
            ? 'Traveling internationally with No Service / SOS and Data Roaming OFF.'
            : 'Traveling internationally with signal visible, but mobile data blocked by roaming settings.',
          status: 'attention',
        },
        {
          id: 'roam-2',
          stageLabel: '2. Travel & SIM Line Context',
          title: `${providerName} Abroad`,
          detail: `Active data line: ${a.esim_selected_for_data === 'yes' ? 'eSIM selected' : 'Verify eSIM selected for Mobile Data'}.`,
          status: a.esim_selected_for_data === 'yes' ? 'confirmed' : 'attention',
        },
        {
          id: 'roam-3',
          stageLabel: '3. Data Roaming & Cost Protection',
          title: isDomesticAbroad
            ? `Verify ${providerName} Roaming Pass & Toggle ON`
            : 'Enable Roaming on Travel eSIM ONLY',
          detail: isDomesticAbroad
            ? `Confirm an International Roaming Pack is active in the ${providerName} app before turning Data Roaming ON.`
            : `Turn Data Roaming ON for ${providerName}. Keep Data Roaming OFF on your home primary SIM to minimize unwanted charges.`,
          status: 'critical',
          badge: 'Roaming OFF',
        },
        {
          id: 'roam-4',
          stageLabel: '4. Partner Network Check',
          title: noSignal ? 'Airplane Mode & Manual Partner Search' : 'Verify Data Session & APN',
          detail: noSignal
            ? 'Toggle Airplane Mode 15s, then check Manual Network Selection if supported to attach to an authorized local partner.'
            : verifiedApnLabel
            ? `Verify APN ("${verifiedApnLabel}") and confirm 4G/5G indicator appears.`
            : partialApnLabel
            ? `Verify official ${providerName} APN note (varies by plan/device, often "${partialApnLabel}") and confirm 4G/5G indicator.`
            : 'Verify automatic carrier APN / official provider APN instructions and confirm 4G/5G indicator appears.',
          status: 'action',
        },
        {
          id: 'roam-5',
          stageLabel: '5. Recommended Solution',
          title: 'Refresh Roaming Data Connection',
          detail: isDomesticAbroad
            ? 'After confirming your roaming pack and enabling Data Roaming, toggle Airplane Mode for 15 seconds and load a test webpage.'
            : 'After enabling Data Roaming on the travel eSIM, toggle Airplane Mode for 15 seconds and load a test webpage.',
          status: 'action',
          badge: 'Primary Fix',
        },
        {
          id: 'roam-6',
          stageLabel: '6. Provider Escalation',
          title: `Contact ${providerName} Support`,
          detail: `Escalate if Data Roaming is ON, destination coverage is included in your plan, and partner network registration still fails.`,
          status: 'escalation',
        },
      ],
    };
  }

  // =========================================================================
  // FLOW 6: NO SERVICE / SOS
  // =========================================================================
  if (flowType === 'no_service_sos') {
    const isSignalContradiction =
      evaluation.id === 'signal_contradiction_clarification_needed';
    if (isSignalContradiction) {
      return {
        flowType: 'no_service_sos',
        flowTitle: 'Signal Status Clarification Flow',
        flowSubtitle: `Resolving conflicting signal answers (Signal available vs. No Service / SOS) for ${deviceLabel} on ${providerName}`,
        branchBadge: 'Conflicting Signal Answers — Verify Status Bar First',
        branchTone: 'caution',
        branchExplanation:
          'Your answers reported both "Signal available but no internet" and "No Service / SOS". Confirm your actual eSIM status bar indicator first to follow either the radio registration path or the mobile data path.',
        nodes: [
          {
            id: 'clarify-1',
            stageLabel: '1. Reported Symptom',
            title: symptomTitle,
            detail:
              'Reported "Signal available but no internet" together with "No Service / SOS" — actual status bar confirmation is required.',
            status: 'attention',
            badge: 'Clarification Needed',
          },
          {
            id: 'clarify-2',
            stageLabel: '2. Verify Status Bar Indicator',
            title: 'Inspect Active eSIM Signal Meter',
            detail:
              'Open Control Center / Quick Settings to confirm whether this specific eSIM displays signal bars/4G/5G or No Service / SOS.',
            status: 'action',
            badge: 'Check First',
          },
          {
            id: 'clarify-3',
            stageLabel: '3. If No Service / SOS (Zero Bars)',
            title: 'Follow Radio Registration Path',
            detail:
              'Toggle Airplane Mode 15s, test outdoors, check Manual Network Selection, and verify official carrier status.',
            status: 'attention',
          },
          {
            id: 'clarify-4',
            stageLabel: '4. If Signal Bars Are Visible',
            title: 'Follow Mobile Data Path',
            detail:
              'Check Master Mobile Data ON, active Data SIM selection, Data Roaming (if abroad/travel), APN, and remaining plan balance.',
            status: 'action',
          },
          {
            id: 'clarify-5',
            stageLabel: '5. Provider Escalation',
            title: `Escalate After Confirming Signal State (${providerName})`,
            detail: `Share whether the eSIM shows No Service/SOS or visible signal bars without data with ${providerName} support. Do not delete the eSIM profile.`,
            status: 'escalation',
          },
        ],
      };
    }

    const isSpecificSpot = a.location_scope === 'specific_spot';
    const lineOff = a.esim_enabled === 'no';
    const hasVisibleSignal = a.signal_bars === 'yes';
    return {
      flowType: 'no_service_sos',
      flowTitle: hasVisibleSignal
        ? isSpecificSpot
          ? 'Location-Specific Weak / Intermittent Reception Flow'
          : 'Signal Visible — Network Connectivity & Carrier Service Flow'
        : 'No Service / SOS Radio Registration Flow',
      flowSubtitle: hasVisibleSignal
        ? `Reception, line assignment, and carrier service isolation (signal bars visible) for ${deviceLabel}`
        : `Radio-layer isolation (line state, tower registration, coverage, and carrier refresh) for ${deviceLabel}`,
      branchBadge: lineOff
        ? 'eSIM Line Disabled in Settings'
        : isSpecificSpot
        ? hasVisibleSignal
          ? 'Likely Location-Specific Weak / Intermittent Reception (Test Outdoors)'
          : 'Likely Location-Specific Signal Drop (Test Outdoors)'
        : hasVisibleSignal
        ? 'Signal Bars Visible — Connectivity & Carrier Service Check'
        : 'Network Registration / Tower Availability Check',
      branchTone: lineOff ? 'critical' : 'caution',
      branchExplanation: lineOff
        ? 'The eSIM line toggle is switched OFF, so the modem is not attempting tower registration.'
        : isSpecificSpot
        ? hasVisibleSignal
          ? 'Signal bars are reported as visible and connectivity issues occur only in a specific indoor, basement, or remote area — pointing to likely location-specific weak or intermittent reception rather than confirmed No Service/SOS, pending an outdoor comparison test.'
          : 'No Service is reported only in a specific indoor, basement, or remote area — localized signal shielding is a likely explanation pending an outdoor comparison test (APN edits do not fix No Service).'
        : hasVisibleSignal
        ? `Your ${deviceLabel} reports visible signal bars on the enabled ${providerName} eSIM rather than confirmed No Service/SOS; confirm which SIM shows bars, check mobile data/line settings, and inspect carrier service provisioning.`
        : `Your ${deviceLabel} shows No Service/SOS${a.location_scope === 'everywhere' ? ' across locations' : ''} despite an enabled ${providerName} eSIM. APN edits do not fix No Service; radio registration and carrier status must be checked first.`,
      nodes: [
        {
          id: 'nosig-1',
          stageLabel: '1. Reported Symptom',
          title: symptomTitle,
          detail: hasVisibleSignal
            ? isSpecificSpot
              ? 'Signal bars are reported as visible (not confirmed No Service/SOS or zero signal), with weak or intermittent reception in a specific indoor, basement, or remote spot.'
              : 'Signal bars are reported as visible (not confirmed No Service/SOS or zero signal); network connectivity and carrier service registration need verification.'
            : 'Device displays No Service, SOS Only, or zero signal bars.',
          status: hasVisibleSignal ? 'attention' : 'critical',
          badge: hasVisibleSignal ? 'Signal Bars Visible' : 'No Signal',
        },
        {
          id: 'nosig-2',
          stageLabel: '2. eSIM Line & Device Status',
          title: lineOff
            ? 'eSIM Line Toggle is OFF'
            : a.carrier_locked === 'unlocked'
            ? 'eSIM Enabled & Unlocked'
            : a.carrier_locked === 'locked'
            ? 'Carrier-Locked Device Reported'
            : 'eSIM Enabled (Verify Carrier Lock)',
          detail: lineOff
            ? 'Turn ON the eSIM line switch immediately in Cellular / SIM Manager.'
            : `Profile listed: ${a.esim_installed === 'yes' ? 'Yes' : 'Check'}; Carrier lock: ${a.carrier_locked === 'unlocked' ? 'Unlocked' : a.carrier_locked === 'locked' ? 'Locked' : 'Not yet verified'}.`,
          status: lineOff || a.carrier_locked === 'locked' ? 'critical' : a.carrier_locked === 'unlocked' ? 'confirmed' : 'attention',
        },
        {
          id: 'nosig-3',
          stageLabel: '3. Radio Reconnect & Manual Network',
          title: 'Airplane Mode + Available Networks',
          detail: 'Toggle Airplane Mode ON for 15 seconds, then OFF. Check Manual Network Selection (if supported by device/carrier).',
          status: 'action',
        },
        {
          id: 'nosig-4',
          stageLabel: '4. Location & Coverage Check',
          title: isSpecificSpot ? 'Test Outdoors / Near Window' : 'Check Status (Outage Not Confirmed)',
          detail: isSpecificSpot
            ? hasVisibleSignal
              ? 'Move clear of basements, concrete walls, or subterranean parking to compare whether signal strength and stability improve outdoors.'
              : 'Move clear of basements, concrete walls, or subterranean parking to test outdoor tower reception.'
            : `Outage is not confirmed offline. Check ${providerName} / ${providerInfo.hostNetwork || 'host carrier'} official status page for any incident.`,
          status: isSpecificSpot ? 'attention' : 'action',
        },
        {
          id: 'nosig-5',
          stageLabel: '5. Recommended Solution',
          title: lineOff
            ? 'Enable eSIM Line & Wait 60s'
            : isSpecificSpot
            ? hasVisibleSignal
              ? 'Compare Outdoor Reception / Enable Wi-Fi Calling'
              : 'Verify Outdoor Signal / Enable Wi-Fi Calling'
            : hasVisibleSignal
            ? 'Verify Active SIM, Data Settings & Carrier Provisioning'
            : 'Reconnect & Verify Carrier Provisioning',
          detail: lineOff
            ? 'Switch the eSIM line ON and inspect status bar for carrier signal bars.'
            : isSpecificSpot
            ? hasVisibleSignal
              ? 'If signal strength and stability improve outdoors, the cause is localized indoor/remote attenuation; use Wi-Fi Calling indoors where supported.'
              : 'If signal returns outdoors, the cause is indoor shielding; use Wi-Fi Calling indoors where supported.'
            : hasVisibleSignal
            ? 'Do not delete the eSIM profile. Confirm which SIM shows bars, verify Mobile Data / network selection, and check carrier service status.'
            : 'Do not delete the eSIM profile. Complete manual network check and verify no active carrier outage.',
          status: 'action',
          badge: 'Primary Fix',
        },
        {
          id: 'nosig-6',
          stageLabel: '6. Provider Escalation',
          title: `Request Service Refresh (${providerName})`,
          detail: `Ask ${providerName} support to check line registration and perform a backend network/service refresh.`,
          status: 'escalation',
        },
      ],
    };
  }

  // =========================================================================
  // FLOW 7: MOBILE DATA / VOICE-SMS SERVICE (WHEN SIGNAL BARS PRESENT OR DATA BRANCH)
  // =========================================================================
  const isVoiceSmsWithoutSignalDrop =
    (session.problem === 'calls_dont_work' || session.problem === 'sms_doesnt_work') &&
    a.signal_bars !== 'no';

  if (isVoiceSmsWithoutSignalDrop) {
    const isDataOnlyPlan =
      evaluation.id === 'data_only_plan_voice_sms_not_supported';
    const isVolteOff = evaluation.id === 'volte_disabled_calls_failed';
    const isVoiceProvisioning =
      evaluation.id === 'voice_plan_routing_or_barring_issue';

    return {
      flowType: 'mobile_data_not_working',
      flowTitle: 'Voice / SMS Service & Carrier Provisioning Flow',
      flowSubtitle: `Voice, SMS, VoLTE, and carrier provisioning checks (signal bars ${a.signal_bars === 'yes' ? 'visible' : 'unconfirmed'}) for ${deviceLabel} on ${providerName}`,
      branchBadge: isDataOnlyPlan
        ? 'User-Reported Data-Only Plan (Voice / SMS Check)'
        : isVolteOff
        ? 'VoLTE Disabled on 4G/5G Network'
        : isVoiceProvisioning
        ? 'Signal Visible — Voice/SMS Routing & Carrier Provisioning Check'
        : 'Voice / SMS Plan & Line Assignment Check',
      branchTone: isVolteOff ? 'critical' : isDataOnlyPlan ? 'info' : 'caution',
      branchExplanation:
        a.signal_bars === 'yes'
          ? `Signal bars confirm radio tower reception on ${deviceLabel} (not No Service/SOS). This flow checks voice/SMS plan inclusions, VoLTE, Dual-SIM line assignment, and ${providerName} carrier provisioning.`
          : `Signal bar status is unconfirmed on ${deviceLabel}. This flow checks voice/SMS plan inclusions, VoLTE, Dual-SIM line assignment, and ${providerName} carrier provisioning.`,
      nodes: [
        {
          id: 'data-1',
          stageLabel: '1. Reported Symptom',
          title: symptomTitle,
          detail: `Signal status: ${a.signal_bars === 'yes' ? 'Signal bars visible (radio reception confirmed, not No Service/SOS)' : 'Not sure / unconfirmed'} | Provider: ${providerName}.`,
          status: a.signal_bars === 'yes' ? 'confirmed' : 'attention',
          badge: a.signal_bars === 'yes' ? 'Signal Bars Visible' : undefined,
        },
        {
          id: 'data-2',
          stageLabel: '2. Plan Voice & Carrier SMS Capability',
          title: isDataOnlyPlan
            ? 'Data-Only Plan Reported (Verify Receipt)'
            : isVoiceProvisioning
            ? 'Voice & SMS Reported Included'
            : 'Verify Plan Voice/SMS Inclusions',
          detail: isDataOnlyPlan
            ? `Verify in your ${providerName} purchase confirmation whether traditional voice minutes and carrier SMS are excluded.`
            : isVoiceProvisioning
            ? 'User reported voice/SMS included; package entitlements should still be verified against carrier records.'
            : `Check your ${providerName} receipt or portal to confirm whether this eSIM includes carrier voice/SMS or is data-only.`,
          status: isDataOnlyPlan ? 'attention' : isVoiceProvisioning ? 'confirmed' : 'attention',
        },
        {
          id: 'data-3',
          stageLabel: '3. VoLTE & Dual-SIM Line Assignment',
          title: isVolteOff
            ? 'Enable VoLTE / 4G Calling'
            : 'Verify Default Voice Line & Messages Number',
          detail: isVolteOff
            ? 'Switch VoLTE / 4G Calling ON in cellular settings (required for calls/SMS on 4G/5G networks).'
            : 'Confirm the intended voice/SMS SIM is selected for calls and inside Messages conversations.',
          status: isVolteOff ? 'critical' : 'action',
          badge: isVolteOff ? 'VoLTE OFF' : 'Check Line',
        },
        {
          id: 'data-4',
          stageLabel: '4. Voice Core Refresh',
          title: a.restarted_device === 'yes' ? 'Toggle Airplane Mode 15s' : 'Restart Device to Re-register Voice Core',
          detail:
            a.restarted_device === 'yes'
              ? 'Toggle Airplane Mode ON for 15 seconds and OFF to refresh VoLTE and carrier voice/SMS registration.'
              : 'Power off for 30–60 seconds and restart to refresh VoLTE and carrier voice/SMS registration.',
          status: 'action',
        },
        {
          id: 'data-5',
          stageLabel: '5. Recommended Solution',
          title: isDataOnlyPlan
            ? 'Use Internet Apps or Separate Voice SIM'
            : isVolteOff
            ? 'Enable VoLTE & Place Test Call'
            : 'Verify Line Assignment & Carrier Provisioning',
          detail: isDataOnlyPlan
            ? 'Use WhatsApp/Signal/FaceTime over mobile data, or assign a second voice-enabled SIM for carrier calls/SMS.'
            : isVolteOff
            ? 'After enabling VoLTE and restarting/reconnecting, place a test call or send a test SMS.'
            : 'Do not delete the eSIM profile. Confirm Dual-SIM voice/Messages assignment and verify no carrier call/SMS barring.',
          status: 'action',
          badge: 'Primary Fix',
        },
        {
          id: 'data-6',
          stageLabel: '6. Provider Escalation',
          title: `Contact ${providerName} Support`,
          detail: `Ask ${providerName} to check voice/SMS provisioning and call barring if your purchase confirmation includes voice/SMS.`,
          status: 'escalation',
        },
      ],
    };
  }

  const dataOff = a.mobile_data_turned_on === 'no';
  const wrongSim = a.esim_selected_for_data === 'no';
  const apnNeedsCheck = a.apn_configured === 'no' || a.apn_configured === 'not_sure';

  return {
    flowType: 'mobile_data_not_working',
    flowTitle: 'Mobile Data Routing & Configuration Flow',
    flowSubtitle: `Data-layer verification (master data toggle, SIM assignment, APN, and balance) for ${deviceLabel} on ${providerName}`,
    branchBadge: dataOff
      ? 'Master Mobile Data Switch OFF'
      : wrongSim
      ? 'Wrong SIM Assigned to Mobile Data'
      : apnNeedsCheck
      ? verifiedApnLabel
        ? `APN Verification Needed (${verifiedApnLabel})`
        : partialApnLabel
        ? `APN Check Needed (Varies by Plan/Device)`
        : 'APN Check Needed (Automatic / Official Docs)'
      : 'Data Session & Gateway Verification',
    branchTone: dataOff || wrongSim ? 'caution' : 'info',
    branchExplanation: dataOff
      ? a.signal_bars === 'yes'
        ? 'Signal is available, but the master Cellular/Mobile Data toggle is switched OFF.'
        : 'The master Cellular / Mobile Data toggle is switched OFF (signal bar visibility is unconfirmed / needs verification once Mobile Data is enabled).'
      : wrongSim
      ? a.signal_bars === 'yes'
        ? 'Signal is available, but another SIM line is currently assigned as the active Mobile Data SIM.'
        : 'Another SIM line is currently assigned as the active Mobile Data SIM.'
      : verifiedApnLabel
      ? `${a.signal_bars === 'yes' ? 'Signal bars confirm radio reception on ' + deviceLabel + ' (not active data routing); t' : 'T'}his flow checks data assignment, APN ("${verifiedApnLabel}"), and plan balance.`
      : partialApnLabel
      ? `${a.signal_bars === 'yes' ? 'Signal bars confirm radio reception on ' + deviceLabel + ' (not active data routing); t' : 'T'}his flow checks data assignment, plan-specific APN guidance, and balance.`
      : `${a.signal_bars === 'yes' ? 'Signal bars confirm radio reception on ' + deviceLabel + ' (not active data routing); t' : 'T'}his flow checks data assignment, automatic carrier APN, and plan balance.`,
    nodes: [
      {
        id: 'data-1',
        stageLabel: '1. Reported Symptom',
        title: symptomTitle,
        detail: `Signal status: ${a.signal_bars === 'yes' ? 'Signal bars visible (radio only)' : a.signal_bars === 'no' ? 'No Service / SOS' : 'Not sure / unconfirmed'} | Provider: ${providerName}.`,
        status: a.signal_bars === 'yes' ? 'confirmed' : a.signal_bars === 'no' ? 'critical' : 'attention',
        badge: a.signal_bars === 'yes' ? 'Signal Bars Visible' : a.signal_bars === 'no' ? 'No Signal' : undefined,
      },
      {
        id: 'data-2',
        stageLabel: '2. Master Data & SIM Assignment',
        title: dataOff
          ? 'Mobile Data Switch OFF'
          : wrongSim
          ? 'Incorrect Data SIM Selected'
          : a.esim_selected_for_data === 'yes'
          ? 'Data Switch & SIM Verified'
          : 'Mobile Data ON (Verify Data Line)',
        detail: dataOff
          ? 'Enable master Cellular / Mobile Data switch in device settings.'
          : wrongSim
          ? `Assign ${providerName} eSIM as the active Mobile Data line in SIM Manager.`
          : a.esim_selected_for_data === 'yes'
          ? 'Master Mobile Data is ON and eSIM is assigned for data.'
          : `Master Mobile Data is ON; verify ${providerName} eSIM is assigned as the active Mobile Data line.`,
        status: dataOff || wrongSim ? 'critical' : 'confirmed',
      },
      {
        id: 'data-3',
        stageLabel: '3. APN & Network Mode Check',
        title: apnNeedsCheck
          ? verifiedApnLabel
            ? `Verify APN: "${verifiedApnLabel}"`
            : partialApnLabel
            ? 'Verify Plan-Specific APN Guidance'
            : 'Verify Automatic / Official APN'
          : 'APN & 4G/5G Mode Check',
        detail: apnNeedsCheck
          ? verifiedApnLabel
            ? `Check Cellular Data Network / Access Point Names (if editable on your device) and verify "${verifiedApnLabel}".`
            : partialApnLabel
            ? `APN for ${providerName} varies by plan/device (often "${partialApnLabel}" — confirm in your official ${providerName} instructions before editing).`
            : `Keep automatic carrier APN defaults unless your official ${providerName} email or support page specifies an APN.`
          : 'Confirm APN matches provider specification and Network Mode is set to 5G Auto / LTE.',
        status: apnNeedsCheck ? 'attention' : 'confirmed',
        badge: apnNeedsCheck ? 'Verify APN' : 'Checked',
      },
      {
        id: 'data-4',
        stageLabel: '4. Data Session Refresh',
        title: a.restarted_device === 'yes' ? 'Airplane Mode PDP Refresh' : 'Restart Device for Clean IP Lease',
        detail:
          a.restarted_device === 'yes'
            ? 'Toggle Airplane Mode ON for 15 seconds and OFF to request a fresh data session.'
            : 'Power off for 30 seconds and restart to establish a fresh PDP data context.',
        status: 'action',
      },
      {
        id: 'data-5',
        stageLabel: '5. Recommended Solution',
        title: dataOff
          ? 'Turn ON Mobile Data & Test'
          : wrongSim
          ? 'Switch Data Line to eSIM & Test'
          : 'Verify Data Balance & Gateway Routing',
        detail: `Check remaining high-speed data allowance in your ${providerName} account/app and test loading a webpage with Wi-Fi temporarily off.`,
        status: 'action',
        badge: 'Primary Fix',
      },
      {
        id: 'data-6',
        stageLabel: '6. Provider Escalation',
        title: `Contact ${providerName} Support`,
        detail: `If data line, APN, and plan balance are confirmed valid but internet still fails, request a data gateway / provisioning check from ${providerName}.`,
        status: 'escalation',
      },
    ],
  };
}

/**
 * Convenience aggregator used by evaluateDiagnosis to enrich every DiagnosticEvaluation.
 */
export function buildEnrichedDiagnosticInsights(
  session: DiagnosticSession,
  evaluation: Pick<DiagnosticEvaluation, 'id' | 'category' | 'title'>,
  steps: TroubleshootingStep[]
): EnrichedDiagnosticInsights {
  const diagramType = resolveDiagnosticFlowType(session, evaluation);
  const severity = resolveDiagnosticSeverity(session, evaluation);
  const confirmedFacts = extractConfirmedFacts(session);
  const providerVerifiedFacts = extractProviderVerifiedFacts(session, evaluation);
  const possibleCauses = extractPossibleCauses(session, evaluation);
  const contextualWarnings = buildContextualWarnings(session, evaluation, steps);

  return {
    diagramType,
    severity,
    confirmedFacts,
    providerVerifiedFacts,
    possibleCauses,
    contextualWarnings,
  };
}
