import {
  DeviceBrand,
  DiagnosticAnswers,
  DiagnosticEvaluation,
  DiagnosticSession,
  EsimProviderOption,
  TroubleshootingStep,
} from '../types';
import {
  getActivationPolicyByProviderId,
  getTimingRuleForProcess,
  SAFE_DEFAULT_DELETE_WARNING,
} from './activationPolicies';

export interface ActivationDecisionBundle {
  evaluation: Omit<
    DiagnosticEvaluation,
    'diagramType' | 'severity' | 'confirmedFacts' | 'providerVerifiedFacts' | 'possibleCauses' | 'contextualWarnings'
  >;
  troubleshootingPlan: TroubleshootingStep[];
  whenToEscalate: string;
  escalationMessage: string;
}

type DraftStep = Omit<TroubleshootingStep, 'stepNumber'>;

function toSequentialSolutionSteps(steps: DraftStep[]) {
  return steps.map((s, idx) => ({
    stepNumber: idx + 1,
    title: s.title,
    instruction: s.whatToCheck,
    pathBadge: s.devicePath,
    note: s.note,
  }));
}

function finalizeActivationPlan(
  steps: DraftStep[],
  providerName: string
): TroubleshootingStep[] {
  return steps.map((step, idx) => {
    const nextNum = idx + 2;
    const isLast = idx === steps.length - 1;
    return {
      ...step,
      stepNumber: idx + 1,
      ifItDoesNotWork: step.ifItDoesNotWork.replace(
        /(?:continue|proceed) to Step \d+/gi,
        isLast ? `contact ${providerName} support` : `continue to Step ${nextNum}`
      ),
    };
  });
}

function getElapsedMeta(elapsed?: string): {
  minMins?: number;
  maxMins?: number;
  label: string;
} {
  switch (elapsed) {
    case 'under_30_mins':
      return { minMins: 0, maxMins: 30, label: 'less than 30 minutes ago' };
    case '30_to_120_mins':
      return { minMins: 30, maxMins: 120, label: '30 minutes to 2 hours ago' };
    case '2_to_4_hours':
      return { minMins: 120, maxMins: 240, label: '2 to 4 hours ago' };
    case '4_to_24_hours':
      return { minMins: 240, maxMins: 1440, label: '4 to 24 hours ago' };
    case 'over_24_hours':
      return { minMins: 1440, label: 'more than 24 hours ago' };
    default:
      return { label: 'start time unconfirmed' };
  }
}

function getPlatformSimPath(brand: DeviceBrand): string {
  switch (brand) {
    case 'apple':
      return 'Settings -> Cellular (or Mobile Service)';
    case 'samsung':
      return 'Settings -> Connections -> SIM manager';
    case 'google':
      return 'Settings -> Network & internet -> SIMs';
    default:
      return 'Settings -> Mobile Network / SIM Settings';
  }
}

function getPlatformInstallPath(brand: DeviceBrand): string {
  switch (brand) {
    case 'apple':
      return 'Settings -> Cellular -> Add eSIM';
    case 'samsung':
      return 'Settings -> Connections -> SIM manager -> Add eSIM';
    case 'google':
      return 'Settings -> Network & internet -> SIMs -> Add eSIM';
    default:
      return 'Settings -> Mobile Network -> Add eSIM';
  }
}

function getProcessDisplayLabel(processType?: string): string {
  switch (processType) {
    case 'number_port':
      return 'Number transfer / port';
    case 'sim_swap':
      return 'SIM-to-eSIM conversion / swap';
    case 'travel_esim':
      return 'Travel eSIM activation';
    case 'new_service':
      return 'New service activation';
    default:
      return 'Unconfirmed activation type';
  }
}

function formatTimingSummary(
  providerName: string,
  processLabel: string,
  rule: { timeframeLabel: string; status: string; sourceUrl?: string }
): string {
  if (rule.status === 'not_available' || rule.status === 'unverified') {
    return `${providerName} has no published SLA timeframe for ${processLabel.toLowerCase()} in our verified records (${rule.timeframeLabel}).`;
  }
  const sourceNote = rule.sourceUrl ? ` (Source: ${rule.sourceUrl})` : '';
  return `${providerName} (${processLabel.toLowerCase()}, ${rule.status.replace('_', ' ')}): ${rule.timeframeLabel}${sourceNote}`;
}

/**
 * Evaluates all `wont_activate` scenarios through one provider-aware, evidence-honest
 * decision tree covering Cases A through G without conflating activation with data/APN/voice.
 */
export function evaluateActivationDecision(
  session: DiagnosticSession,
  providerInfo: EsimProviderOption,
  providerName: string
): ActivationDecisionBundle {
  const brand: DeviceBrand = session.device.brand || 'apple';
  const model = session.device.model || '';
  const answers: DiagnosticAnswers = session.answers || {};
  const policy =
    providerInfo.activationPolicy || getActivationPolicyByProviderId(providerInfo.id);

  const isTravelProvider =
    providerInfo.providerType === 'travel_esim' ||
    providerInfo.regionCategory === 'travel';
  const isTravelContext =
    isTravelProvider || answers.activation_order_type === 'travel_esim';
  const location = session.location || 'unknown';
  const deviceStatus = answers.activation_device_status;
  const elapsedMeta = getElapsedMeta(answers.activation_elapsed_time);

  const effectiveProcess =
    answers.activation_order_type && answers.activation_order_type !== 'not_sure'
      ? answers.activation_order_type
      : isTravelProvider
      ? 'travel_esim'
      : 'unknown';

  const processLabel = getProcessDisplayLabel(
    answers.activation_order_type || (isTravelProvider ? 'travel_esim' : undefined)
  );
  const { rule: processTimingRule } = getTimingRuleForProcess(
    policy,
    effectiveProcess === 'unknown' ? 'new_service' : effectiveProcess
  );

  const hasPublishedThreshold =
    (processTimingRule.status === 'verified' ||
      processTimingRule.status === 'partially_verified') &&
    typeof processTimingRule.thresholdMinutes === 'number';

  const thresholdExceeded =
    hasPublishedThreshold &&
    elapsedMeta.minMins !== undefined &&
    elapsedMeta.minMins >= (processTimingRule.thresholdMinutes as number);

  const withinKnownWindow =
    hasPublishedThreshold &&
    elapsedMeta.maxMins !== undefined &&
    elapsedMeta.maxMins <= (processTimingRule.thresholdMinutes as number);

  const timingFactLine = formatTimingSummary(
    providerName,
    processLabel,
    processTimingRule
  );

  const recoveryAdvice = `${SAFE_DEFAULT_DELETE_WARNING} Provider recovery policy (${policy.status.replace('_', ' ')}): ${policy.reinstallPolicySummary}`;

  // Reusable step helpers respecting restarted_device state
  const refreshStep: DraftStep =
    answers.restarted_device === 'yes'
      ? {
          title: 'Toggle Airplane Mode to Refresh Network Registration',
          whatToCheck:
            'Because you have already restarted the device, keep Wi-Fi connected, turn Airplane Mode ON for 15–20 seconds, then turn it OFF to prompt a fresh registration handshake.',
          devicePath:
            brand === 'apple'
              ? 'Control Center or Settings -> Airplane Mode'
              : 'Quick Settings -> Airplane mode',
          expectedResult: 'Modem performs a clean carrier registration check.',
          ifItWorks: 'eSIM activation completes.',
          ifItDoesNotWork: 'Continue to the next step.',
        }
      : {
          title: 'Keep Wi-Fi Connected and Restart Device',
          whatToCheck:
            'Stay connected to stable Wi-Fi, then power off your device completely for 30 seconds and turn it back on to refresh the eSIM initialization state.',
          expectedResult: 'Device re-initializes the SIM profile upon reboot.',
          ifItWorks: 'eSIM activation completes.',
          ifItDoesNotWork: 'Continue to the next step.',
        };

  const simPath = getPlatformSimPath(brand);
  const installPath = getPlatformInstallPath(brand);

  // =========================================================================
  // CASE A: Profile Not Installed (`esim_installed === 'no'`)
  // =========================================================================
  if (answers.esim_installed === 'no') {
    const steps: DraftStep[] = [
      {
        title: `Install Your ${providerName} eSIM Profile First`,
        whatToCheck: `Because no eSIM profile is listed in device settings, the eSIM cannot activate yet. Follow ${providerName}'s documented installation method: ${policy.activationMethod}. ${policy.downloadRequirements}`,
        devicePath: installPath,
        expectedResult: `The ${providerName} eSIM profile downloads and appears in your SIM list.`,
        ifItWorks: 'Profile installed; continue to Step 2.',
        ifItDoesNotWork: `Do not repeatedly scan a possibly single-use QR code if an error occurs; contact ${providerName} support.`,
      },
      ...(answers.carrier_activation_status !== 'active'
        ? [
            {
              title: `Confirm Order Readiness & Processing Window (${providerName})`,
              whatToCheck: `Check your ${providerName} account or confirmation email to ensure the order is Ready for Download / Active. ${timingFactLine}`,
              expectedResult: 'Order status shows Active or Ready for Download.',
              ifItWorks: 'Profile downloads cleanly once order processing finishes.',
              ifItDoesNotWork: `Contact ${providerName} support to check order provisioning.`,
            },
          ]
        : []),
      {
        title: 'Switch the Installed eSIM Line ON & Allow Handshake',
        whatToCheck: `Once the profile appears in SIM settings, switch the line toggle ON and keep Wi-Fi active.${isTravelContext && policy.travelActivationTrigger ? ` Note on travel eSIM trigger: ${policy.travelActivationTrigger}` : ''}`,
        devicePath: simPath,
        expectedResult: 'Profile is enabled and completes initialization.',
        ifItWorks: 'Activation completes.',
        ifItDoesNotWork: `Contact ${providerName} support if installation or activation fails.`,
      },
    ];

    const plan = finalizeActivationPlan(steps, providerName);
    return {
      evaluation: {
        id: 'esim_not_installed_in_settings',
        title: `eSIM Profile Not Yet Installed on Device (${providerName})`,
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Installation problem',
        summaryReason: `Based on your answers, the ${providerName} eSIM profile is not yet installed on your ${model || 'device'}. Activation cannot finish until the profile is downloaded via ${providerName}'s setup method.`,
        whyIdentified: [
          'User-reported: You indicated the eSIM profile does not appear in your SIM settings.',
          `Provider setup requirement (${policy.status.replace('_', ' ')}): ${policy.activationMethod}.`,
          timingFactLine,
        ],
        solutionSteps: toSequentialSolutionSteps(steps),
        providerSpecificNote: `${recoveryAdvice}${policy.lockoutOrFeeNote ? ` ${policy.lockoutOrFeeNote}` : ''}`,
        preventionAdvice:
          'Install the eSIM over stable Wi-Fi before troubleshooting network activation.',
      },
      troubleshootingPlan: plan,
      whenToEscalate: `Contact ${providerName} support if installing over stable Wi-Fi returns a rejection or token error on an unlocked device.`,
      escalationMessage: `My ${model || brand} is unlocked and on stable Wi-Fi, but the ${providerName} eSIM profile is not installed and needs setup assistance (${processLabel}).`,
    };
  }

  // =========================================================================
  // CASE B: Wrong or Older Profile Installed (`profile_matches_order === 'no'`)
  // =========================================================================
  if (answers.esim_installed === 'yes' && answers.profile_matches_order === 'no') {
    const steps: DraftStep[] = [
      {
        title: `Install the New ${providerName} Order Profile (Keep Older Profiles Untouched)`,
        whatToCheck: `The profile currently shown in settings belongs to an older or different order. Install your current ${providerName} order via ${policy.activationMethod}. ${SAFE_DEFAULT_DELETE_WARNING}`,
        devicePath: installPath,
        expectedResult: 'The new order eSIM profile downloads and lists separately in SIM settings.',
        ifItWorks: 'New eSIM profile appears and can be enabled.',
        ifItDoesNotWork: 'Continue to Step 2.',
      },
      ...(answers.carrier_activation_status !== 'active'
        ? [
            {
              title: `Verify New Order Status & Timing (${providerName})`,
              whatToCheck: `Confirm your new ${providerName} order is Active / Ready for Download in your account or email. ${timingFactLine}`,
              expectedResult: 'Order status is confirmed ready.',
              ifItWorks: 'Proceed with profile download.',
              ifItDoesNotWork: `Contact ${providerName} support to verify order readiness.`,
            },
          ]
        : []),
      {
        title: `Review ${providerName} Recovery Rules Before Removing Any Old Profile`,
        whatToCheck: `Only remove an older SIM profile if you are sure you no longer need that line. ${policy.reinstallPolicySummary}`,
        devicePath: simPath,
        expectedResult: 'Older profile is preserved safely or removed only after confirming policy.',
        ifItWorks: 'Current order profile activates cleanly.',
        ifItDoesNotWork: `Contact ${providerName} support with your current order number and device EID.`,
      },
    ];

    const plan = finalizeActivationPlan(steps, providerName);
    return {
      evaluation: {
        id: 'qr_different_profile_order_mismatch',
        title: `Installed eSIM Does Not Match Current Order (${providerName})`,
        evidenceStrength: 'High',
        confidence: 'High',
        category: 'Installation problem',
        summaryReason: `Based on your answer, the eSIM profile listed on your ${model || 'device'} belongs to an older or different SIM rather than your current ${providerName} order. Your new order's profile must be installed before it can activate.`,
        whyIdentified: [
          `User-reported: The installed profile does not match this ${providerName} order.`,
          'Your current order’s eSIM cannot activate until its specific profile is downloaded.',
          SAFE_DEFAULT_DELETE_WARNING,
        ],
        solutionSteps: toSequentialSolutionSteps(steps),
        providerSpecificNote: recoveryAdvice,
        preventionAdvice:
          'Verify the ICCID or carrier label against your order confirmation before deleting any eSIM.',
      },
      troubleshootingPlan: plan,
      whenToEscalate: `Contact ${providerName} support if the current order's installation details are missing or fail to download.`,
      escalationMessage: `The eSIM currently on my device belongs to an older order. Please resend or confirm setup access for my new ${providerName} order.`,
    };
  }

  // =========================================================================
  // CASE F: Travel eSIM Installed Before Departure (Home Country)
  // =========================================================================
  if (
    isTravelContext &&
    (deviceStatus === 'travel_before_departure' ||
      (location === 'home_country' &&
        answers.carrier_activation_status !== 'pending' &&
        deviceStatus !== 'unable_to_activate'))
  ) {
    const triggerNote =
      policy.travelActivationTrigger ||
      'Standard daily travel eSIM plans activate when connecting to a supported network at the destination, whereas monthly or annual subscriptions may differ and follow their billing cycle. Check your order confirmation for exact validity-start rules.';
    const steps: DraftStep[] = [
      {
        title: 'Keep the Installed Travel eSIM Profile in Settings (Do Not Delete)',
        whatToCheck: `Installing your ${providerName} travel eSIM over Wi-Fi at home and activating cellular service at your destination are separate steps. Showing No Service in your home country does NOT by itself prove the eSIM is faulty. Keep the profile installed and ${SAFE_DEFAULT_DELETE_WARNING.charAt(0).toLowerCase() + SAFE_DEFAULT_DELETE_WARNING.slice(1)}`,
        devicePath: simPath,
        expectedResult: 'Travel eSIM remains safely installed in device SIM settings before departure.',
        ifItWorks: 'Profile stays preserved for arrival at your destination.',
        ifItDoesNotWork: 'Continue to Step 2.',
      },
      {
        title: `Verify Activation Trigger & Plan-Type Validity Start (${providerName})`,
        whatToCheck: `Exact activation trigger and validity start depend on your plan type — standard daily travel plans typically activate at destination arrival, while monthly or annual subscriptions may differ (${policy.status.replace('_', ' ')}: ${triggerNote}).`,
        expectedResult: 'Confirmed whether validity starts only upon destination arrival or follows a subscription billing cycle.',
        ifItWorks: 'Clear expectations for when cellular service starts.',
        ifItDoesNotWork: 'Continue to Step 3.',
      },
      {
        title: 'Keep Travel eSIM Line OFF Until Arrival, Then Enable Line & Data Roaming at Destination',
        whatToCheck: `Keep this ${providerName} travel eSIM line toggled OFF while still in your home country (without deleting it). Once you arrive at your destination, switch the travel eSIM line ON and enable Data Roaming on this travel eSIM (while keeping Data Roaming OFF on your home primary SIM).`,
        devicePath: simPath,
        expectedResult: 'Travel eSIM avoids home-country connection attempts now and connects upon enabling line + Data Roaming at the destination.',
        ifItWorks: 'Travel eSIM registers and connects after landing at your destination.',
        ifItDoesNotWork: `Contact ${providerName} support only if arrival at the destination with the line ON and Data Roaming ON does not establish service.`,
      },
    ];

    const plan = finalizeActivationPlan(steps, providerName);
    return {
      evaluation: {
        id: 'travel_esim_awaiting_destination',
        title: `Travel eSIM Installed Before Departure (${providerName})`,
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Activation problem',
        summaryReason: `Installation and destination activation are different stages for this ${providerName} travel eSIM. Showing No Service in your home country does not by itself prove the eSIM is faulty—most travel plans stay inactive until your phone reaches a supported network at your destination (exact trigger and validity start depend on plan type; monthly/annual subscriptions may differ). Keep the profile installed and do not delete it.`,
        whyIdentified: [
          `User-reported context: Home-country / pre-departure status reported for a travel eSIM (${providerName}).`,
          'Installation vs. destination activation: Profile installation over Wi-Fi can succeed before travel even though cellular service does not register at home.',
          'Showing "No Service", zero signal bars, or "Activating..." in your home country does not by itself prove the eSIM is faulty before reaching your destination.',
          `Plan-type trigger policy (${policy.status.replace('_', ' ')}): ${triggerNote} Monthly or annual subscriptions may differ from standard daily travel plans.`,
        ],
        solutionSteps: toSequentialSolutionSteps(steps),
        providerSpecificNote: `${recoveryAdvice}`,
        preventionAdvice:
          'Install travel eSIMs before departure, keep the profile installed with the line OFF until arrival, and enable the line plus Data Roaming only at your destination.',
      },
      troubleshootingPlan: plan,
      whenToEscalate: `Wait until you arrive at your destination country and turn ON the travel eSIM line and Data Roaming—escalate to ${providerName} before departure only if your plan is an active monthly/annual subscription intended to start immediately or shows an explicit setup error.`,
      escalationMessage: `I installed my ${providerName} travel eSIM in my home country before traveling and it currently shows No Service. Could you confirm my plan type (daily travel trigger vs. monthly/annual subscription) and whether cellular service is expected to start only upon destination arrival?`,
    };
  }

  // =========================================================================
  // CASE E: Specific Activation Error ("Unable to Activate eSIM" / Rejection)
  // =========================================================================
  if (
    deviceStatus === 'unable_to_activate' ||
    answers.qr_error_symptom === 'carrier_error'
  ) {
    const steps: DraftStep[] = [
      {
        title: 'Do Not Repeatedly Rescan QR Code or Delete Profile Unchecked',
        whatToCheck: `An explicit "Unable to Activate eSIM" / carrier error indicates the network or provisioning server rejected the activation handshake. Do not repeatedly rescan a potentially single-use QR code. ${recoveryAdvice}`,
        expectedResult: 'Existing reservation state and recovery eligibility remain protected.',
        ifItWorks: 'Ready for carrier reservation verification.',
        ifItDoesNotWork: 'Continue to Step 2.',
      },
      ...(answers.carrier_locked !== 'unlocked'
        ? [
            {
              title: 'Confirm Device Is Unlocked ("No SIM restrictions")',
              whatToCheck:
                brand === 'apple'
                  ? 'Verify Settings -> General -> About -> Carrier Lock displays "No SIM restrictions". Carrier-locked phones reject other carriers.'
                  : 'Confirm in phone settings or with your original carrier that the device is factory unlocked.',
              devicePath:
                brand === 'apple'
                  ? 'Settings -> General -> About -> Carrier Lock'
                  : 'Settings -> About phone -> SIM / Network lock',
              expectedResult: 'Device confirms unlocked status.',
              ifItWorks: 'Continue to Step 3.',
              ifItDoesNotWork: 'Unlock the device with your original carrier first.',
            },
          ]
        : []),
      refreshStep,
      {
        title: `Contact ${providerName} Support With Exact Error Message`,
        whatToCheck: `Share the exact error shown ("Unable to Activate eSIM" / rejection alert) and check order status (${timingFactLine}). Ask ${providerName} to check backend provisioning before deleting or replacing the eSIM.${policy.lockoutOrFeeNote ? ` Note: ${policy.lockoutOrFeeNote}` : ''}`,
        expectedResult: `${providerName} verifies server reservation, clears blocks, or issues a valid replacement if required.`,
        ifItWorks: 'Activation succeeds cleanly.',
        ifItDoesNotWork: 'Follow provider-specific replacement or store verification instructions.',
      },
    ];

    const plan = finalizeActivationPlan(steps, providerName);
    return {
      evaluation: {
        id: 'activation_error_device_rejected',
        title: `Device Displayed Explicit eSIM Activation Error (${providerName})`,
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Activation problem',
        summaryReason: `Device-reported error: Your ${model || 'device'} reported "Unable to Activate eSIM" or a carrier rejection alert. This requires checking order provisioning, device unlock status, and ${providerName}'s documented recovery steps before attempting reinstallation.`,
        whyIdentified: [
          'Device-reported symptom: Explicit activation failure / rejection alert displayed on the phone.',
          `Order & timing context: ${processLabel}; elapsed ${elapsedMeta.label}. ${timingFactLine}`,
          SAFE_DEFAULT_DELETE_WARNING,
        ],
        solutionSteps: toSequentialSolutionSteps(steps),
        providerSpecificNote: recoveryAdvice,
        preventionAdvice:
          'Never delete an errored eSIM repeatedly without checking lockout limits or replacement policies.',
      },
      troubleshootingPlan: plan,
      whenToEscalate: `Contact ${providerName} support promptly with the exact error text so they can check provisioning and advise under their recovery policy.`,
      escalationMessage: `My ${model || brand} displays an eSIM activation error ("Unable to Activate eSIM") for my ${providerName} ${processLabel.toLowerCase()}. Please verify my provisioning status and recovery options before I remove the profile.`,
    };
  }

  // =========================================================================
  // CASE C: Account / Order Pending (`carrier_activation_status === 'pending' | 'not_sure'`)
  // =========================================================================
  if (
    answers.carrier_activation_status === 'pending' ||
    answers.carrier_activation_status === 'not_sure'
  ) {
    const isUnconfirmedStatus = answers.carrier_activation_status === 'not_sure';
    const steps: DraftStep[] = [
      {
        title: `Verify Order Status & Specific Process (${processLabel})`,
        whatToCheck: isUnconfirmedStatus
          ? `Log into the ${providerName} app or web portal to check whether your ${processLabel.toLowerCase()} is Active, still Pending KYC/port approval, or Incomplete. ${timingFactLine}`
          : `Your ${providerName} account/order is reported as Pending. Verify whether ID verification, payment, or carrier port-out approval is still awaited. ${timingFactLine}`,
        expectedResult: 'Order status and any pending action requirements are confirmed.',
        ifItWorks: 'Pending requirement completed or status confirmed Active.',
        ifItDoesNotWork: 'Continue to Step 2.',
      },
      ...(withinKnownWindow
        ? [
            {
              title: `Allow Published Processing Window (${processTimingRule.timeframeLabel})`,
              whatToCheck: `Because you started ${elapsedMeta.label} and ${providerName} documents "${processTimingRule.timeframeLabel}" for ${processLabel.toLowerCase()}, allow this processing window to complete before requesting changes. ${SAFE_DEFAULT_DELETE_WARNING}${policy.lockoutOrFeeNote ? ` (${policy.lockoutOrFeeNote})` : ''}`,
              expectedResult: 'Backend provisioning finishes within the documented timeframe.',
              ifItWorks: 'Line transitions to active service automatically or after reboot.',
              ifItDoesNotWork: 'Continue to Step 3.',
            },
          ]
        : []),
      refreshStep,
      {
        title: thresholdExceeded
          ? `Escalate to ${providerName} (Published Timing Threshold Exceeded)`
          : `Contact ${providerName} Support If Pending Status Persists`,
        whatToCheck: thresholdExceeded
          ? `Your activation started ${elapsedMeta.label}, which exceeds ${providerName}'s documented timeframe (${processTimingRule.timeframeLabel}). Contact ${providerName} support to inspect the stuck ${processLabel.toLowerCase()} order—do NOT delete the eSIM.`
          : `If your order remains Pending in the ${providerName} portal, contact ${providerName} support for an order status check. ${recoveryAdvice}`,
        expectedResult: 'Provider resolves any pending KYC, port-in, or provisioning queue block.',
        ifItWorks: 'Service becomes Active and connects.',
        ifItDoesNotWork: 'Support manually escalates the provisioning order.',
      },
    ];

    const plan = finalizeActivationPlan(steps, providerName);
    return {
      evaluation: {
        id: 'carrier_activation_pending',
        title: thresholdExceeded
          ? `${processLabel} Exceeded Published Timing (${providerName})`
          : isUnconfirmedStatus
          ? `Account Status Unconfirmed & Device Activation Incomplete (${providerName})`
          : `${processLabel} Pending in Provider Account (${providerName})`,
        evidenceStrength: 'Medium',
        confidence: 'Medium',
        category: 'Activation problem',
        summaryReason: thresholdExceeded
          ? `Your ${providerName} ${processLabel.toLowerCase()} started ${elapsedMeta.label}, exceeding the provider's documented window (${processTimingRule.timeframeLabel}). Keep the eSIM installed and contact ${providerName} to check backend provisioning.`
          : hasPublishedThreshold
          ? `Your ${providerName} account status for this ${processLabel.toLowerCase()} is ${isUnconfirmedStatus ? 'unconfirmed' : 'reported as pending'}. Provider documentation notes: ${processTimingRule.timeframeLabel}.`
          : `Your ${providerName} account status for this ${processLabel.toLowerCase()} is ${isUnconfirmedStatus ? 'unconfirmed' : 'reported as pending'}. ${providerName} has not published a guaranteed SLA timeframe in our verified records—verify order readiness in your confirmation email or account portal.`,
        whyIdentified: [
          `User-reported account status: ${isUnconfirmedStatus ? 'not yet verified' : 'Pending / Incomplete'}.`,
          `User-reported process & elapsed time: ${processLabel}; started ${elapsedMeta.label}.`,
          timingFactLine,
          'An offline tool cannot verify live carrier account queues or confirm an outage.',
        ],
        solutionSteps: toSequentialSolutionSteps(steps),
        providerSpecificNote: `${recoveryAdvice}${policy.lockoutOrFeeNote ? ` ${policy.lockoutOrFeeNote}` : ''}`,
        preventionAdvice:
          'Wait for account confirmation before resetting or deleting an installed eSIM profile.',
      },
      troubleshootingPlan: plan,
      whenToEscalate: thresholdExceeded
        ? `Escalate to ${providerName} now: elapsed time (${elapsedMeta.label}) exceeds their documented processing window (${processTimingRule.timeframeLabel}).`
        : `Contact ${providerName} support if account checks show no required user action yet the order remains pending.`,
      escalationMessage: `My ${providerName} ${processLabel.toLowerCase()} was started ${elapsedMeta.label} and still shows pending / not activated on my device. Please check provisioning status without deleting my profile.`,
    };
  }

  // =========================================================================
  // CASE D & CASE G: Account Reported Active, Yet Device Not Activated
  // (Always Medium confidence by default: user saying Active does NOT prove network provisioning!)
  // =========================================================================
  const isNoServiceDevice =
    deviceStatus === 'no_service_sos' || answers.signal_bars === 'no';
  const isSignalBarsInactive = deviceStatus === 'signal_bars_inactive';

  const statusExplanation = isNoServiceDevice
    ? 'Device-reported status: "No Service", "SOS Only", or zero signal bars—even though you reported your account shows Active. Separate profile installation, radio tower registration/coverage, and carrier-side network provisioning.'
    : isSignalBarsInactive
    ? 'Device-reported status: Signal bars are visible, yet the line/service still fails to work. Signal bars show tower radio reception only—they do NOT prove activation completion or active voice/SMS/data entitlements.'
    : 'User-reported account status shows Active, yet device initialization ("Activating..." / "Waiting for Activation") has not completed on the network.';

  const steps: DraftStep[] = [
    refreshStep,
    ...(isNoServiceDevice
      ? [
          {
            title: 'Distinguish Coverage vs Network Registration (Test Location & Networks)',
            whatToCheck:
              'If indoors or in a basement, step outdoors briefly to rule out physical signal blocking. In SIM settings, inspect available networks / automatic network selection—do not confuse unconfirmed local coverage with a confirmed carrier outage.',
            devicePath:
              brand === 'apple'
                ? 'Settings -> Cellular -> Network Selection'
                : brand === 'samsung'
                ? 'Settings -> Connections -> Mobile networks -> Network operators'
                : 'Settings -> Network & internet -> SIMs',
            expectedResult: 'Device attaches to an authorized network tower.',
            ifItWorks: 'Signal bars and service registration complete.',
            ifItDoesNotWork: 'Continue to Step 3.',
          },
        ]
      : []),
    ...(answers.carrier_locked !== 'unlocked'
      ? [
          {
            title: 'Verify Device Carrier Unlock Status',
            whatToCheck:
              brand === 'apple'
                ? 'Check Settings -> General -> About -> Carrier Lock reads "No SIM restrictions".'
                : 'Verify your device is unlocked and able to register on this carrier network.',
            devicePath:
              brand === 'apple'
                ? 'Settings -> General -> About -> Carrier Lock'
                : 'Settings -> About phone -> SIM status',
            expectedResult: 'Device is confirmed unlocked.',
            ifItWorks: 'Continue to the next step.',
            ifItDoesNotWork: 'Request an unlock from your original carrier.',
          },
        ]
      : []),
    {
      title: `Confirm Timing & Check ${providerName} Provisioning (Keep Profile Installed)`,
      whatToCheck: `An account showing "Active" does not guarantee SIM provisioning has synced to the radio network. ${timingFactLine} ${thresholdExceeded ? `Because you started ${elapsedMeta.label}, ask ${providerName} support to trigger a provisioning/SIM refresh.` : `Wait out any remaining carrier window if recently submitted, and check ${providerName}'s official status page over Wi-Fi if service fails outdoors (outages cannot be confirmed offline).`} ${SAFE_DEFAULT_DELETE_WARNING}`,
      expectedResult: 'Carrier refreshes SIM network provisioning without profile loss.',
      ifItWorks: 'eSIM activation and service registration finish cleanly.',
      ifItDoesNotWork: `${providerName} support checks EID/ICCID provisioning or advises replacement under: ${policy.reinstallPolicySummary}`,
    },
  ];

  const plan = finalizeActivationPlan(steps, providerName);

  return {
    evaluation: {
      id: isNoServiceDevice
        ? 'activation_no_service_registration'
        : isSignalBarsInactive
        ? 'activation_signal_bars_not_provisioned'
        : 'activation_account_active_device_incomplete',
      title: isNoServiceDevice
        ? `Account Reported Active, Device Shows No Service / SOS (${providerName})`
        : isSignalBarsInactive
        ? `Signal Bars Visible, Service Provisioning Unconfirmed (${providerName})`
        : `Account Reported Active, Device Activation Incomplete (${providerName})`,
      evidenceStrength: 'Medium',
      confidence: 'Medium',
      category: 'Activation problem',
      summaryReason: `Your ${providerName} account was reported as Active, and the eSIM profile is listed on your ${model || 'device'}, but network activation on the device has not been verified complete. A billing account showing Active does not independently prove that carrier network provisioning has finished. ${isSignalBarsInactive ? 'Note that visible signal bars confirm radio tower reception only, not completed eSIM activation or plan entitlements.' : ''}`,
      whyIdentified: [
        `User-reported account status: Marked Active in ${providerName} account (not independently verified on the network core).`,
        statusExplanation,
        `Process & elapsed context: ${processLabel}; started ${elapsedMeta.label}.`,
        timingFactLine,
      ],
      solutionSteps: toSequentialSolutionSteps(steps),
      providerSpecificNote: `${recoveryAdvice}${policy.lockoutOrFeeNote ? ` ${policy.lockoutOrFeeNote}` : ''}`,
      preventionAdvice:
        'Do not delete an installed eSIM while troubleshooting network registration; check account/EID provisioning first.',
    },
    troubleshootingPlan: plan,
    whenToEscalate: thresholdExceeded
      ? `Escalate to ${providerName} support now: activation started ${elapsedMeta.label}, which exceeds the provider's documented window (${processTimingRule.timeframeLabel}), and the device still has not registered.`
      : `Escalate to ${providerName} support if device restart / Airplane Mode refresh does not complete registration and official status pages show no local incident.`,
    escalationMessage: `My ${providerName} account shows Active for my ${processLabel.toLowerCase()} (started ${elapsedMeta.label}), and the eSIM is installed and enabled on my ${model || brand}, but device activation has not completed. Please check my SIM/EID provisioning and refresh network registration.`,
  };
}
