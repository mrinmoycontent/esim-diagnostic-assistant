import {
  DeviceBrand,
  DiagnosticEvaluation,
  DiagnosticSession,
  EsimProviderId,
  IssueType,
  LocationStatus,
  TroubleshootingStep,
} from '../types';
import { getProviderById } from './providerData';
import { evaluateActivationDecision } from './activationDecisionEngine';

export interface TroubleshootingResult {
  troubleshootingPlan: TroubleshootingStep[];
  whenToEscalate: string;
  escalationMessage: string;
}

type DraftTroubleshootingStep = Omit<TroubleshootingStep, 'stepNumber'>;

function finalizeTroubleshootingSteps(
  draftSteps: DraftTroubleshootingStep[],
  providerName: string
): TroubleshootingStep[] {
  return draftSteps.map((step, index) => {
    const nextStepNumber = index + 2;
    const isLast = index === draftSteps.length - 1;
    const updatedIfNot = step.ifItDoesNotWork.replace(
      /(?:continue|proceed) to Step \d+/gi,
      isLast
        ? `escalate to ${providerName} support`
        : `continue to Step ${nextStepNumber}`
    );

    return {
      ...step,
      stepNumber: index + 1,
      ifItDoesNotWork: updatedIfNot,
    };
  });
}

function describeCarrierLockForEscalation(carrierLocked?: string): string {
  if (carrierLocked === 'unlocked') {
    return 'my device is unlocked';
  }
  if (carrierLocked === 'locked') {
    return 'my device appears carrier-locked';
  }
  return 'my device carrier-lock status has not yet been verified';
}

/**
 * Builds device-specific menu paths
 */
export function getDeviceSpecificPath(brand: DeviceBrand, target: 'network_selection' | 'mobile_data' | 'data_roaming' | 'apn' | 'sim_manager' | 'eid_check' | 'carrier_lock' | 'manual_qr' | 'volte' | 'airplane_mode' | 'network_mode'): string {
  switch (target) {
    case 'airplane_mode':
      switch (brand) {
        case 'apple':
          return 'Control Center (Swipe down from top right) or Settings → Airplane Mode';
        case 'samsung':
          return 'Quick Settings (Swipe down from top) or Settings → Connections → Flight mode';
        case 'google':
          return 'Quick Settings (Swipe down twice) or Settings → Network & internet → Airplane mode';
        default:
          return 'Quick Settings panel or Settings → Network & internet → Airplane mode';
      }

    case 'network_selection':
      switch (brand) {
        case 'apple':
          return 'Settings → Cellular (or Mobile Data) → Network Selection → Turn OFF "Automatic"';
        case 'samsung':
          return 'Settings → Connections → Mobile networks → Network operators → Turn OFF "Select automatically"';
        case 'google':
          return 'Settings → Network & internet → SIMs → [eSIM] → Turn OFF "Automatically select network"';
        default:
          return 'Settings → Mobile Network → Select eSIM → Network Operators → Manual search';
      }

    case 'mobile_data':
      switch (brand) {
        case 'apple':
          return 'Settings → Cellular → Cellular Data (Toggle ON) & Select eSIM as default';
        case 'samsung':
          return 'Settings → Connections → SIM manager → Preferred SIMs → Mobile data → Select eSIM';
        case 'google':
          return 'Settings → Network & internet → SIMs → [eSIM] → Mobile data (Toggle ON)';
        default:
          return 'Settings → Network & internet → Mobile network → Mobile Data (Toggle ON)';
      }

    case 'data_roaming':
      switch (brand) {
        case 'apple':
          return 'Settings → Cellular → [eSIM] → Turn ON "Data Roaming"';
        case 'samsung':
          return 'Settings → Connections → Mobile networks → Turn ON "Data roaming"';
        case 'google':
          return 'Settings → Network & internet → SIMs → [eSIM] → Turn ON "Roaming"';
        default:
          return 'Settings → Mobile Network → Select eSIM → Turn ON "Data Roaming"';
      }

    case 'apn':
      switch (brand) {
        case 'apple':
          return 'Settings → Cellular → [eSIM] → Cellular Data Network → APN';
        case 'samsung':
          return 'Settings → Connections → Mobile networks → Access Point Names → Add / Edit';
        case 'google':
          return 'Settings → Network & internet → SIMs → [eSIM] → Access Point Names';
        default:
          return 'Settings → Mobile Network → Select eSIM → Access Point Names';
      }

    case 'sim_manager':
      switch (brand) {
        case 'apple':
          return 'Settings → Cellular (or Mobile Data) → SIMs / eSIMs';
        case 'samsung':
          return 'Settings → Connections → SIM manager';
        case 'google':
          return 'Settings → Network & internet → SIMs';
        default:
          return 'Settings → Network & internet → Mobile Network / SIMs';
      }

    case 'eid_check':
      switch (brand) {
        case 'apple':
          return 'Phone Dial Pad (*#06#) OR Settings → General → About → EID';
        case 'samsung':
          return 'Phone Dial Pad (*#06#) OR Settings → About phone → Status information → EID';
        case 'google':
          return 'Phone Dial Pad (*#06#) OR Settings → About phone → SIM status → EID';
        default:
          return 'Phone Dial Pad (*#06#) OR Settings → About Phone → Status';
      }

    case 'carrier_lock':
      switch (brand) {
        case 'apple':
          return 'Settings → General → About → Carrier Lock (Should display "No SIM restrictions")';
        case 'samsung':
          return 'Settings → Connections → Mobile networks → Network operators (or test with another carrier SIM)';
        case 'google':
          return 'Settings → About phone → SIM status (or verify unlock with original network)';
        default:
          return 'Settings → About Phone → SIM status / Network Unlock';
      }

    case 'manual_qr':
      switch (brand) {
        case 'apple':
          return 'Settings → Cellular → Add eSIM → Use QR Code → Enter Details Manually (SM-DP+ Address & Code)';
        case 'samsung':
          return 'Settings → Connections → SIM manager → Add eSIM → Scan QR code → Enter activation code';
        case 'google':
          return 'Settings → Network & internet → SIMs → + (Add) → Download a SIM → Need help? → Enter manually';
        default:
          return 'Settings → Mobile Network → Add eSIM → Enter SM-DP+ and activation code manually';
      }

    case 'volte':
      switch (brand) {
        case 'apple':
          return 'Settings → Cellular → [eSIM] → Voice & Data → 4G/5G (VoLTE is automatically active)';
        case 'samsung':
          return 'Settings → Connections → Mobile networks → VoLTE calls (Toggle ON)';
        case 'google':
          return 'Settings → Network & internet → SIMs → [eSIM] → 4G Calling / VoLTE (Toggle ON)';
        default:
          return 'Settings → Mobile Network → [eSIM] → Enhanced 4G LTE Mode / VoLTE (Toggle ON)';
      }

    case 'network_mode':
      switch (brand) {
        case 'apple':
          return 'Settings → Cellular → [eSIM] → Voice & Data → Select "5G Auto" or "LTE"';
        case 'samsung':
          return 'Settings → Connections → Mobile networks → Network mode → Select "5G/LTE/3G/2G (auto connect)"';
        case 'google':
          return 'Settings → Network & internet → SIMs → [eSIM] → Preferred network type → Select "5G" or "LTE"';
        default:
          return 'Settings → Mobile Network → Preferred network type → Select "5G/4G"';
      }

    default:
      return 'Settings → Connections / Mobile Network';
  }
}

/**
 * Generates the practical 5-point troubleshooting sequence based on diagnosed issue and device
 */
export function generateTroubleshootingPlan(
  session: DiagnosticSession,
  evaluation: Partial<DiagnosticEvaluation>
): TroubleshootingResult {
  const brand: DeviceBrand = session.device.brand || 'apple';
  const model = session.device.model || '';
  const providerId: EsimProviderId = session.provider.providerId || 'other';
  const providerInfo = getProviderById(providerId);
  const providerName =
    session.provider.providerId === 'other' && session.provider.customName
      ? session.provider.customName
      : providerInfo.providerName || providerInfo.name || 'eSIM Provider';
  const hasVerifiedApn =
    providerInfo.apnStatus === 'verified' && Boolean(providerInfo.defaultApn);
  const hasPartiallyVerifiedApn =
    providerInfo.apnStatus === 'partially_verified' &&
    Boolean(providerInfo.defaultApn);
  const defaultApn = hasVerifiedApn ? providerInfo.defaultApn : '';
  const partialApnHint = hasPartiallyVerifiedApn
    ? providerInfo.defaultApn
    : '';
  const isTravelEsim =
    providerInfo.regionCategory === 'travel' ||
    providerInfo.providerType === 'travel_esim';
  const isDomestic =
    providerInfo.regionCategory === 'australia' ||
    providerInfo.regionCategory === 'domestic' ||
    providerInfo.providerType === 'domestic_mno' ||
    providerInfo.providerType === 'domestic_mvno' ||
    (session.location === 'home_country' && !isTravelEsim);
  const isAbroad =
    session.location === 'international' ||
    session.answers.is_traveling_abroad === 'international';
  const issue: IssueType = session.problem || 'signal_no_internet';
  const answers = session.answers || {};

  // --------------------------------------------------------------------------
  // FLOW 0A: Confirmed Hardware Incompatibility or Carrier Lock
  // --------------------------------------------------------------------------
  if (evaluation.id === 'device_incompatible_esim') {
    const steps: DraftTroubleshootingStep[] = [
      {
        title: 'Verify Device Hardware eSIM Support (EID Check)',
        whatToCheck: `Confirm whether ${model || 'your device'} has an embedded eUICC chip by dialing *#06# or checking device specifications.`,
        devicePath: getDeviceSpecificPath(brand, 'eid_check'),
        expectedResult: 'eSIM-compatible devices display a 32-digit EID number.',
        ifItWorks: 'If a 32-digit EID appears, verify regional model variant support with your carrier.',
        ifItDoesNotWork: `No EID confirms eSIM hardware is absent on ${model || 'this device'}; continue to Step 2.`,
      },
      {
        title: `Request a Physical SIM or Use an eSIM-Compatible Device (${providerName})`,
        whatToCheck: `Contact ${providerName} to switch to a physical SIM card, or install the eSIM on an eSIM-compatible phone/hotspot.`,
        expectedResult: 'Compatible SIM medium is selected for your device.',
        ifItWorks: 'Service can be activated on a physical SIM or compatible device.',
        ifItDoesNotWork: `Escalate to ${providerName} support for physical SIM replacement or order options.`,
      },
    ];

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Contact ${providerName} support to convert your eSIM order to a physical SIM card or review refund/exchange options.`,
      escalationMessage: `My device (${model || brand}) does not support eSIM hardware. Please assist with switching my order to a physical SIM card or advise on available options.`,
    };
  }

  if (evaluation.id === 'carrier_lock_confirmed') {
    const steps: DraftTroubleshootingStep[] = [
      {
        title: 'Verify Carrier Lock Status in Device Settings',
        whatToCheck: 'Check whether your phone is locked to your original carrier.',
        devicePath: getDeviceSpecificPath(brand, 'carrier_lock'),
        expectedResult:
          brand === 'apple'
            ? 'Unlocked iPhones display "No SIM restrictions" under Carrier Lock.'
            : 'Device confirms unlocked network status or accepts third-party carrier SIMs without a SIM-lock prompt.',
        ifItWorks: 'If unlocked, retry eSIM setup.',
        ifItDoesNotWork: 'If carrier-locked, continue to Step 2.',
      },
      {
        title: 'Request an Official Network Unlock From Your Original Carrier',
        whatToCheck: `Contact the carrier from whom the device was purchased to request a SIM unlock before attempting to install ${providerName} eSIM profiles.`,
        expectedResult: 'Original carrier removes the SIM lock restriction.',
        ifItWorks:
          brand === 'apple'
            ? `Once Carrier Lock shows "No SIM restrictions", proceed with ${providerName} eSIM setup.`
            : `Once carrier unlock is confirmed, proceed with ${providerName} eSIM setup.`,
        ifItDoesNotWork: 'Use an unlocked secondary device or portable hotspot until the unlock is completed.',
      },
    ];

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Contact your original mobile carrier to remove the SIM lock, and contact ${providerName} only if a replacement QR is needed afterward.`,
      escalationMessage: `My device is currently carrier-locked. Once my original carrier unlocks it, I may need to verify whether my ${providerName} eSIM QR code is still valid.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 0B: QR Code Scanning & Order-Match Flow
  // --------------------------------------------------------------------------
  if (issue === 'qr_code_error' || evaluation.id?.startsWith('qr_')) {
    const isInstalled = answers.esim_installed === 'yes';
    const matchesOrder = answers.profile_matches_order === 'yes';
    const differentProfile = answers.profile_matches_order === 'no';
    const isCameraNoDetect =
      answers.qr_error_symptom === 'no_detect' ||
      answers.qr_error_symptom === 'manual_needed';
    const isAlreadyUsed = answers.qr_error_symptom === 'already_used';

    // Case 1: Profile IS already installed and matches the current order
    if (isInstalled && matchesOrder) {
      const steps: DraftTroubleshootingStep[] = [];
      const isAccountActive = answers.carrier_activation_status === 'active';

      if (isAccountActive) {
        steps.push({
          title: `Verify Existing ${providerName} Line Is Enabled & Test Cellular Service (Do Not Delete)`,
          whatToCheck: `Your matching ${providerName} eSIM is already installed and your account is Active, so you do not need to scan the QR code again — ${
            isAlreadyUsed
              ? 'a "Code no longer valid / Already used" response simply reflects that the single-use QR token was already redeemed and does not by itself mean your installed eSIM has failed.'
              : 'rescanning the QR code is unnecessary and does not mean your installed eSIM has failed.'
          } Do NOT delete the installed eSIM profile. Open SIM settings, confirm the existing line toggle is ON (and selected for Mobile Data if applicable), and check whether cellular service actually works.`,
          devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
          expectedResult: 'Installed eSIM line is switched ON and cellular signal / data works normally.',
          ifItWorks: 'No further action needed — ignore the consumed QR code and do not delete this eSIM.',
          ifItDoesNotWork: 'Continue to Step 2 only if the installed line itself fails to provide service.',
        });

        if (answers.restarted_device !== 'yes') {
          steps.push({
            title: 'Restart Phone to Refresh the Installed eSIM',
            whatToCheck: 'Power off your phone completely for 30–60 seconds and turn it back on to refresh the installed profile state without deleting it.',
            expectedResult: 'Device re-initializes the installed eSIM profile and connects to the carrier.',
            ifItWorks: 'Service connects normally on the existing eSIM.',
            ifItDoesNotWork: 'If the installed line still fails to provide service after restart, continue to the next step.',
          });
        }

        const recoveryPolicyNote = providerInfo.activationPolicy?.reinstallPolicySummary
          ? ` (${providerInfo.activationPolicy.reinstallPolicySummary})`
          : '';

        steps.push({
          title: `Escalate to ${providerName} Only If the Installed Line Fails to Provide Service`,
          whatToCheck: `Escalate to ${providerName} only if the already-installed matching eSIM line fails to register or provide cellular service after verifying the line toggle is ON. Do NOT delete the eSIM blindly — ask ${providerName} to verify your existing installed profile and network registration${recoveryPolicyNote}.`,
          expectedResult: `${providerName} verifies the existing installed eSIM profile and network registration on your Active line.`,
          ifItWorks: 'Existing profile registers and provides cellular service.',
          ifItDoesNotWork: `Follow ${providerName}'s official transfer or restore process rather than deleting the profile unguided.`,
        });

        return {
          troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
          whenToEscalate: `Escalate to ${providerName} support only if the existing installed eSIM line is enabled and fails to provide cellular service. Do not delete the eSIM or keep rescanning the single-use QR code.`,
          escalationMessage: `My ${providerName} account is Active and the matching eSIM profile for this order is already installed on my device${
            isAlreadyUsed
              ? ' (rescanning the single-use QR code shows "Code no longer valid / Already used")'
              : ''
          }. However, the installed eSIM line itself is not providing cellular service as expected. Please verify my existing profile and network registration without deleting the profile first.`,
        };
      }

      if (answers.esim_enabled !== 'yes') {
        steps.push({
          title: 'Switch the Installed eSIM Line ON (Do Not Delete)',
          whatToCheck: `Your ${providerName} eSIM for this order is already installed. Open SIM settings and make sure the line toggle is switched ON without deleting the profile.`,
          devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
          expectedResult: 'Installed eSIM line is enabled in SIM settings.',
          ifItWorks: 'Line enabled and begins network registration.',
          ifItDoesNotWork: 'If the line is ON but still not active, continue to Step 2.',
        });
      }

      steps.push({
        title: `Check Activation Status in ${providerName} App / Portal`,
        whatToCheck: `Log in to your ${providerName} account or app (${providerInfo.activationMethod}) to verify whether backend provisioning is still pending or requires completion.`,
        expectedResult: 'Service status is confirmed Active in your provider account.',
        ifItWorks: 'Account is Active. Allow a few minutes or toggle Airplane Mode to register.',
        ifItDoesNotWork: 'If provisioning remains pending or incomplete, continue to Step 2.',
      });

      if (answers.restarted_device !== 'yes') {
        steps.push({
          title: 'Restart Phone to Refresh the Installed eSIM',
          whatToCheck: 'Power off your phone completely for 30–60 seconds and turn it back on to refresh the installed profile state without deleting it.',
          expectedResult: 'Device re-initializes the installed eSIM profile and connects to the carrier.',
          ifItWorks: 'Service activates and connects normally.',
          ifItDoesNotWork: 'If still unsuccessful after restart, continue to Step 2.',
        });
      }

      steps.push({
        title: `Verify ${providerName} Reinstallation Policy Before Any Removal`,
        whatToCheck: `Do NOT delete or attempt to reinstall the eSIM by rescanning the QR code. Contact ${providerName} support to refresh backend provisioning and check their reinstallation/reissue policy before removing any installed profile.`,
        expectedResult: `${providerName} refreshes line provisioning or advises on safe reinstallation rules.`,
        ifItWorks: 'Line provisioning refreshed and eSIM activates.',
        ifItDoesNotWork: `Escalate to ${providerName} support for replacement eSIM credentials if their policy requires it.`,
      });

      return {
        troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
        whenToEscalate: `Escalate to ${providerName} support if the matching eSIM profile is already installed and enabled, but activation remains pending or unsuccessful. Do not delete the eSIM before checking ${providerName}'s reinstallation policy.`,
        escalationMessage: `My ${providerName} eSIM profile for this order is already listed in my device settings, so rescanning the QR code is not working/unnecessary, and the service is not activating. Please check my line provisioning status and confirm your reinstallation policy before I remove anything.`,
      };
    }

    // Case 2: Profile is listed in settings, but order match is unconfirmed
    if (isInstalled && !differentProfile) {
      const steps: DraftTroubleshootingStep[] = [
        {
          title: 'Verify Whether the Listed eSIM Matches Your Current Order',
          whatToCheck: `Compare the carrier label and last ICCID digits of the listed eSIM in settings against your ${providerName} order confirmation email or app. Do NOT delete the profile yet.`,
          devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
          expectedResult: 'You confirm whether the listed eSIM is your current order or an older SIM.',
          ifItWorks: 'If it matches this order, verify the line is ON and check activation status — do NOT reinstall.',
          ifItDoesNotWork: 'If confirmed to be an older/different SIM, continue to Step 2 to install the new order.',
        },
      ];

      if (answers.carrier_activation_status !== 'active') {
        steps.push({
          title: `If Matching Order: Check Activation in ${providerName} App / Portal`,
          whatToCheck: `If the listed ICCID matches this order, check your ${providerName} account (${providerInfo.activationMethod}) to see whether backend activation is still pending.`,
          expectedResult: 'Provider portal confirms whether the order is Active or still provisioning.',
          ifItWorks: 'Activation completes without rescanning the QR code.',
          ifItDoesNotWork: 'If the listed SIM is confirmed to belong to an older order, continue to Step 3.',
        });
      }

      steps.push({
        title: 'Only If Different/Older SIM: Install New Order via Alt Scan or Manual SM-DP+',
        whatToCheck: `Only if you confirmed the listed eSIM is an older/different SIM, install the new ${providerName} order over stable Wi-Fi using a second screen, iOS Photos QR long-press, or manual SM-DP+ entry. Check ${providerName}'s reinstallation policy before deleting any existing eSIM.`,
        devicePath: getDeviceSpecificPath(brand, 'manual_qr'),
        expectedResult: 'New eSIM order is installed cleanly alongside or after verifying older SIMs.',
        ifItWorks: 'New eSIM profile appears in SIM settings.',
        ifItDoesNotWork: 'If installation fails or returns a token error, continue to Step 4.',
      });

      if (answers.restarted_device !== 'yes') {
        steps.push({
          title: 'Restart Phone After Confirming or Installing Profile',
          whatToCheck: 'Restart your device for 30–60 seconds so the confirmed or newly added eSIM registers cleanly.',
          expectedResult: 'Device initializes the eSIM profile.',
          ifItWorks: 'eSIM is active and ready.',
          ifItDoesNotWork: `Escalate to ${providerName} support if unresolved.`,
        });
      }

      return {
        troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
        whenToEscalate: `Escalate to ${providerName} support if you cannot confirm the ICCID match or if installing a confirmed new order returns a token/activation error.`,
        escalationMessage: `I see an eSIM profile in my device settings and am experiencing a QR/setup issue for my ${providerName} order. Please help verify the ICCID/order status and confirm your reinstallation policy before I remove any profile.`,
      };
    }

    // Case 3: Camera cannot detect/scan QR code (no confirmed installation failure)
    if (isCameraNoDetect) {
      const steps: DraftTroubleshootingStep[] = [];

      if (differentProfile) {
        steps.push({
          title: 'Keep Older Listed SIM Separate & Prepare New Order Setup',
          whatToCheck: `You confirmed the eSIM currently in settings belongs to an older/different SIM. Your new ${providerName} order still needs to be added (do not delete old profiles unless no longer needed and provider rules are checked).`,
          devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
          expectedResult: 'Clear separation between existing older SIM and new order installation.',
          ifItWorks: 'Proceed to scan or enter the new order details.',
          ifItDoesNotWork: 'Continue to Step 2.',
        });
      }

      steps.push({
        title: 'Use Alternative QR Scanning Methods (Optical Scan Fix)',
        whatToCheck:
          brand === 'apple'
            ? 'Display the QR code on a second bright screen with full white border visible, scan from Settings > Cellular > Add eSIM > Use QR Code (not the standard Camera app), OR save the QR image to Photos and long-press it to tap "Add eSIM".'
            : 'Display the QR code cleanly on a second bright screen with full white quiet-zone border, remove glare, and scan inside Settings > SIM manager / SIMs > Add eSIM (or import the QR image if supported).',
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Device detects the QR code and initiates the eSIM setup prompt.',
        ifItWorks: 'QR code recognized and eSIM installation proceeds.',
        ifItDoesNotWork: 'If the camera still cannot detect the QR code, continue to Step 2.',
      });

      steps.push({
        title: `Enter SM-DP+ Details Manually or Use ${providerName} App`,
        whatToCheck: `Bypass camera scanning by entering the SM-DP+ Address and Activation Code manually, or using ${providerName}'s direct app install (${providerInfo.activationMethod}).`,
        devicePath: getDeviceSpecificPath(brand, 'manual_qr'),
        expectedResult: 'Device downloads the eSIM profile without needing camera QR detection.',
        ifItWorks: 'Profile installed into SIM settings.',
        ifItDoesNotWork: 'If manual entry returns an error, continue to Step 3.',
      });

      if (answers.wifi_stable_during_install !== 'yes') {
        steps.push({
          title: 'Connect to Stable Private Wi-Fi (VPN Off) Before Download',
          whatToCheck: 'Ensure you are connected to reliable private Wi-Fi with any VPN or Private Relay disabled so the download completes cleanly once the code is read.',
          expectedResult: 'Stable connection ready for GSMA RSP profile download.',
          ifItWorks: 'Profile downloads without interruption.',
          ifItDoesNotWork: 'Continue to Step 4.',
        });
      }

      if (answers.carrier_activation_status !== 'active') {
        steps.push({
          title: `Confirm Order Readiness in ${providerName} App / Portal`,
          whatToCheck: `Check your ${providerName} account to verify the order is active/ready and retrieve manual SM-DP+ credentials if not in your email.`,
          expectedResult: 'Valid QR or manual SM-DP+ credentials confirmed in account.',
          ifItWorks: 'Setup completes using confirmed credentials.',
          ifItDoesNotWork: `Contact ${providerName} support for manual SM-DP+ details or in-app installation help.`,
        });
      }

      return {
        troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
        whenToEscalate: `Contact ${providerName} support only if alternative QR scanning and manual SM-DP+ entry are unavailable or return an actual download/token error.`,
        escalationMessage: `My device camera cannot detect the QR code for my ${providerName} eSIM order. Please provide the manual SM-DP+ address and activation code or assist with in-app installation.`,
      };
    }

    // Case 4: Genuine installation failure / rejection / order mismatch
    const steps: DraftTroubleshootingStep[] = [];

    if (answers.esim_installed !== 'yes') {
      steps.push({
        title: 'Check SIM Settings for Any Partial or Untitled Profile',
        whatToCheck: `Check your SIM list one more time to confirm an untitled ${providerName} profile was not already saved during an earlier attempt. Check ${providerName}'s reinstallation policy before deleting any eSIM.`,
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Confirmed whether the new order profile is absent or partially saved.',
        ifItWorks: 'If already saved and matching this order, enable the line without reinstalling.',
        ifItDoesNotWork: 'If missing (or if listed SIM belongs to a different order), continue to Step 2.',
      });
    }

    if (answers.carrier_locked !== 'unlocked') {
      steps.push({
        title: 'Verify Device Carrier / Network Lock Status',
        whatToCheck:
          brand === 'apple'
            ? 'Confirm your iPhone displays "No SIM restrictions" under Carrier Lock so it accepts third-party eSIM profiles.'
            : 'Confirm your device is carrier-unlocked and accepts third-party eSIM profiles.',
        devicePath: getDeviceSpecificPath(brand, 'carrier_lock'),
        expectedResult:
          brand === 'apple'
            ? 'Device displays "No SIM restrictions" under Carrier Lock.'
            : 'Device confirms carrier-unlocked status without a network lock restriction.',
        ifItWorks: 'Carrier lock is not blocking installation. Continue to Step 2.',
        ifItDoesNotWork: 'Contact your original carrier to unlock the device before retrying eSIM installation.',
      });
    }

    if (answers.wifi_stable_during_install !== 'yes') {
      steps.push({
        title: 'Connect to Stable Private Wi-Fi (Disable VPNs)',
        whatToCheck: 'Connect to fast, uninterrupted private Wi-Fi (avoid hotel captive portals and disable VPN/Private Relay) so the GSMA RSP download does not time out.',
        expectedResult: 'Device maintains an unrestricted TLS handshake with the carrier server.',
        ifItWorks: 'Connection ready for retry or replacement installation.',
        ifItDoesNotWork: 'Continue to Step 2.',
      });
    }

    if (!isAlreadyUsed) {
      steps.push({
        title: 'Try Manual SM-DP+ Entry or Direct App Installation',
        whatToCheck: `Attempt installation via manual SM-DP+ Address & Activation Code or ${providerName}'s official app (${providerInfo.activationMethod}).`,
        devicePath: getDeviceSpecificPath(brand, 'manual_qr'),
        expectedResult: 'Profile downloads cleanly into SIM settings.',
        ifItWorks: 'eSIM profile installed successfully.',
        ifItDoesNotWork: 'If manual entry returns "Code no longer valid" or carrier rejection, continue to Step 2.',
      });
    }

    if (answers.carrier_activation_status !== 'active') {
      steps.push({
        title: `Verify Order & Provisioning Status in ${providerName} Account`,
        whatToCheck: `Log in to ${providerName} (${providerInfo.supportWebsite || 'account portal/app'}) to confirm your order is processed, paid, and not pending ID verification or SIM swap completion.`,
        expectedResult: 'Order shows Active / Ready for Download.',
        ifItWorks: 'Once order is ready, complete setup over stable Wi-Fi.',
        ifItDoesNotWork: 'Continue to Step 2.',
      });
    }

    steps.push({
      title: `Contact ${providerName} Support (Check Reinstallation Policy / Reissue QR)`,
      whatToCheck: `Contact ${providerName} support to check the RSP reservation status for your order, confirm their reinstallation policy before deleting any profile, and request a replacement QR code or token if consumed.`,
      expectedResult: `${providerName} confirms provisioning state or issues valid replacement credentials.`,
      ifItWorks: 'Replacement eSIM installs and activates.',
      ifItDoesNotWork: `Provider support will escalate the RSP reservation error.`,
    });

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Escalate to ${providerName} support if ${answers.carrier_locked === 'unlocked' ? 'your device is unlocked and ' : ''}you are on stable Wi-Fi, but the QR code returns "Code no longer valid", "Unable to activate eSIM", or repeated download failure.`,
      escalationMessage: `${describeCarrierLockForEscalation(answers.carrier_locked).replace(/^my /, 'My ')}, and it is connected to stable Wi-Fi, but my ${providerName} eSIM QR setup failed (${answers.qr_error_symptom || 'installation error'}). Please check the RSP reservation / provisioning status and advise on your reinstallation or QR reissue policy.`,
    };
  }

  // --------------------------------------------------------------------------
  // MISSING PROFILE RECOVERY FLOW (`esim_installed === 'no'` on non-QR/wont_activate/cant_install)
  // Must execute BEFORE FLOW 1/2/5/6 so missing profiles never get Airplane Mode,
  // manual network selection, APN, roaming, or outage instructions.
  // --------------------------------------------------------------------------
  if (
    evaluation.id === 'esim_not_installed_in_settings' &&
    issue !== 'cant_install' &&
    issue !== 'wont_activate'
  ) {
    const policySummary =
      providerInfo.activationPolicy?.reinstallPolicySummary ||
      `${providerName} QR codes may only support single-use installation; verify policy before requesting a replacement.`;
    const steps: DraftTroubleshootingStep[] = [
      {
        title: `Verify Your ${providerName} Order Status`,
        whatToCheck: `Log in to your ${providerName} customer portal or order confirmation email to confirm that your eSIM order is confirmed and assigned to your line.`,
        expectedResult: `Order confirmation shows your ${providerName} eSIM service is issued and ready for installation.`,
        ifItWorks: 'Proceed to Step 2 to check QR/activation token status.',
        ifItDoesNotWork: `Contact ${providerName} support if no active eSIM order appears on your account.`,
      },
      {
        title: 'Verify QR Redemption & Activation Profile Status',
        whatToCheck: `Check in your ${providerName} account whether the original eSIM QR code or activation profile is still unused/valid or was already redeemed. ${policySummary}`,
        expectedResult: 'Confirmed whether your existing QR code/activation profile remains valid for installation or needs reissue.',
        ifItWorks: 'If still valid, proceed to Step 3 to follow installation instructions.',
        ifItDoesNotWork: 'If already redeemed or expired, proceed to Step 5 to request profile verification or reissue.',
      },
      {
        title: `Check ${providerName} Installation Instructions`,
        whatToCheck: `Review ${providerName}'s official eSIM installation steps (${providerInfo.activationMethod}${providerInfo.supportWebsite ? ` — ${providerInfo.supportWebsite}` : ''}) and ensure your ${model || 'device'} is carrier-unlocked and EID-compatible before starting.`,
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: `Setup steps and device prerequisites match ${providerName}'s instructions.`,
        ifItWorks: 'Proceed to Step 4 to install over stable Wi-Fi.',
        ifItDoesNotWork: `Use ${providerName}'s support resources or official app workflow before proceeding.`,
      },
      {
        title: 'Install Using Stable Wi-Fi (If Activation Profile Remains Valid)',
        whatToCheck: `If ${providerName} confirms your activation profile/QR code remains valid, connect to a stable private Wi-Fi network (VPN off) and add the eSIM in device SIM settings. Do not delete any other existing SIM/eSIM profiles on your device.`,
        devicePath: getDeviceSpecificPath(brand, 'manual_qr'),
        expectedResult: `Your ${providerName} eSIM profile downloads cleanly and appears in device SIM settings.`,
        ifItWorks: 'Profile appears in SIM settings and can be switched ON.',
        ifItDoesNotWork: 'If download fails or returns an invalid/used error, proceed to Step 5.',
      },
      {
        title: `Contact ${providerName} for Profile Verification or Reissue`,
        whatToCheck: `If the eSIM profile remains missing from SIM settings or the QR/activation token was already redeemed or expired, contact ${providerName} support to verify reservation status and reissue replacement installation credentials.`,
        expectedResult: `${providerName} verifies the eSIM reservation or issues a replacement QR code/profile.`,
        ifItWorks: 'Replacement eSIM installs cleanly over stable Wi-Fi.',
        ifItDoesNotWork: `Follow ${providerName} support's escalation guidance for provisioning verification.`,
      },
    ];

    const lockDescription = describeCarrierLockForEscalation(answers.carrier_locked);
    const activationSuffix =
      answers.carrier_activation_status === 'active'
        ? '; my account shows Active'
        : answers.carrier_activation_status === 'pending'
        ? '; my account activation status shows pending'
        : '';

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Escalate to ${providerName} support if no eSIM profile appears in your device SIM settings and your original QR code or activation profile is missing, already redeemed, expired, or fails to install over stable Wi-Fi.`,
      escalationMessage: `My ${providerName} eSIM profile is missing from SIM settings on my ${model || brand} (${lockDescription}${activationSuffix}). I cannot see an installed eSIM line on the phone. Please verify my order and QR/activation profile redemption status and reissue replacement installation credentials if required.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 1: "eSIM installed but no signal" (installed_no_signal / no_signal)
  // --------------------------------------------------------------------------
  const isVoiceSmsWithoutSignalDrop =
    (issue === 'calls_dont_work' || issue === 'sms_doesnt_work') &&
    answers.signal_bars !== 'no';
  const isPreDepartureTravelActivation =
    evaluation.id === 'travel_esim_awaiting_destination' ||
    evaluation.category === 'Activation problem';

  if (evaluation.id === 'signal_contradiction_clarification_needed') {
    const steps: DraftTroubleshootingStep[] = [
      {
        title: 'Verify Actual Signal Indicator for This eSIM Line',
        whatToCheck:
          brand === 'apple'
            ? 'Swipe down Control Center from the top-right corner and check whether this specific eSIM line displays signal bars/4G/5G or "No Service / SOS Only".'
            : brand === 'samsung'
            ? 'Swipe down Quick Settings twice and check whether this specific eSIM line displays signal bars/4G/5G or "No Service / Emergency calls only".'
            : 'Swipe down the notification shade twice and verify whether this specific eSIM line displays signal bars/LTE/5G or "No Service".',
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Confirmed whether cellular radio signal is absent or signal bars are visible on this eSIM line.',
        ifItWorks: 'Proceed to Step 2 if No Service/SOS, or Step 3 if signal bars are visible.',
        ifItDoesNotWork: 'Open SIM Manager to check which SIM line is active and enabled.',
      },
      {
        title: 'If Status Bar Shows No Service / SOS — Reconnect & Check Coverage',
        whatToCheck:
          'Toggle Airplane Mode ON for 10–15 seconds and OFF, test outdoors if indoors, and check Manual Network Selection.',
        devicePath: getDeviceSpecificPath(brand, 'network_selection'),
        expectedResult: 'Phone registers with an authorized local tower and displays signal bars.',
        ifItWorks: 'Signal restored; test mobile data.',
        ifItDoesNotWork: 'Check official provider network status or continue to Step 4.',
      },
      {
        title: 'If Status Bar Shows Signal Bars — Check Mobile Data, Data SIM & APN',
        whatToCheck:
          'Verify Master Mobile Data is ON, confirm this eSIM is selected as the active Mobile Data line, check Data Roaming if abroad or using a travel eSIM, and verify APN/plan balance.',
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Mobile data routes through the active eSIM line and loads webpages.',
        ifItWorks: 'Mobile data connectivity restored.',
        ifItDoesNotWork: 'Continue to Step 4 after verifying active data balance.',
      },
      {
        title: `Contact ${providerName} Support After Confirming Signal State`,
        whatToCheck: `Share whether your ${providerName} eSIM displays No Service/SOS or visible signal bars without mobile data so support can check radio provisioning or data routing. Do not delete the eSIM profile.`,
        expectedResult: 'Provider inspects line registration or data gateway provisioning.',
        ifItWorks: 'Service restored without deleting the eSIM profile.',
        ifItDoesNotWork: 'Follow provider-specific escalation instructions.',
      },
    ];

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Escalate to ${providerName} support after confirming whether your status bar shows No Service/SOS or visible signal bars without internet, and testing the matching steps above.`,
      escalationMessage: `My ${providerName} eSIM is installed and enabled, and I need help confirming whether my line has a network registration issue or a mobile data routing issue. Please check my line status and provisioning.`,
    };
  }

  if (
    (issue === 'installed_no_signal' && !isPreDepartureTravelActivation) ||
    (!isVoiceSmsWithoutSignalDrop &&
      !isPreDepartureTravelActivation &&
      (evaluation.category === 'Carrier/network registration problem' ||
        evaluation.category === 'Network coverage problem'))
  ) {
    const steps: DraftTroubleshootingStep[] = [];
    const hasVisibleSignal = answers.signal_bars === 'yes';

    if (answers.esim_enabled === 'no') {
      steps.push({
        title: 'Switch the eSIM Line Toggle ON',
        whatToCheck: 'Turn ON the eSIM line switch in your device SIM settings and wait 30–60 seconds for signal bars.',
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'eSIM modem powers on and registers with nearby towers.',
        ifItWorks: 'Signal bars return. No further troubleshooting required.',
        ifItDoesNotWork: 'If signal bars remain absent, continue to Step 2.',
      });
    }

    if (evaluation.id === 'signal_visible_connectivity_check') {
      steps.push({
        title: 'Confirm Which SIM Line Shows Signal Bars & Check Mobile Data Settings',
        whatToCheck:
          'Verify in Control Center / Quick Settings that the visible signal bars belong to this eSIM (not another SIM), and check that Master Mobile Data is ON and assigned to this eSIM.',
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Confirmed signal bars belong to this eSIM and active data/line assignments match.',
        ifItWorks: 'Connectivity restored once the intended SIM line and Mobile Data settings are selected.',
        ifItDoesNotWork: 'If connectivity remains unavailable despite visible signal bars, continue to Step 2.',
      });
    }

    if (answers.location_scope === 'specific_spot') {
      steps.push({
        title: 'Test Outdoors or Near an Exterior Window',
        whatToCheck: hasVisibleSignal
          ? 'Because signal bars are visible but the issue occurs in a basement, indoor building, or remote spot, move outdoors or near an exterior window away from physical shielding and check whether signal strength and connection stability improve.'
          : 'Because the issue occurs in a basement, indoor building, or remote spot, move outdoors or near an exterior window away from physical shielding and check whether signal bars return.',
        expectedResult: hasVisibleSignal
          ? 'Signal strength and connection stability improve outdoors or near a window, confirming localized indoor/terrain coverage attenuation rather than a line fault.'
          : 'Signal returns outdoors or near a window, confirming localized indoor/terrain coverage attenuation rather than a line fault.',
        ifItWorks: hasVisibleSignal
          ? 'Indicates likely location-specific weak or intermittent reception; consider Wi-Fi Calling indoors where supported.'
          : 'Indicates likely location-specific coverage limitation; consider Wi-Fi Calling indoors where supported.',
        ifItDoesNotWork: hasVisibleSignal
          ? 'If weak or intermittent reception persists outdoors in an open coverage area, continue to Step 2.'
          : 'If No Service persists outdoors in an open coverage area, continue to Step 2.',
      });
    }

    if (answers.restarted_device !== 'yes') {
      const onlyAirplaneModeDone = answers.restarted_device === 'not_sure';
      steps.push({
        title: onlyAirplaneModeDone
          ? 'Perform a Full Device Restart (Not Just Airplane Mode)'
          : 'Restart Your Phone Completely',
        whatToCheck: onlyAirplaneModeDone
          ? 'Because only Airplane Mode was toggled so far, power off your phone completely for 30–60 seconds and turn it back on to re-initialize the cellular modem.'
          : 'Power off your device completely, wait 30–60 seconds, and turn it back on to refresh the eSIM profile and trigger a fresh network search.',
        expectedResult: 'Device performs a fresh radio registration upon boot.',
        ifItWorks: hasVisibleSignal
          ? 'Reception stabilizes and service connects reliably.'
          : 'Signal bars appear and service connects.',
        ifItDoesNotWork: hasVisibleSignal
          ? 'If weak or intermittent reception persists, continue to the next step.'
          : 'If No Service persists, continue to the next step.',
      });
    } else {
      steps.push({
        title: 'Reconnect to mobile network / Airplane Mode',
        whatToCheck: hasVisibleSignal
          ? 'Turn Airplane Mode ON. Wait approximately 10 to 15 seconds to allow the phone\'s mobile network connection to reset. Turn Airplane Mode OFF and check whether reception and connection stability improve.'
          : 'Turn Airplane Mode ON. Wait approximately 10 to 15 seconds to allow the phone\'s mobile network connection to reset. Turn Airplane Mode OFF and check whether signal bars return.',
        devicePath: getDeviceSpecificPath(brand, 'airplane_mode'),
        expectedResult: 'Device scans for nearby mobile towers and establishes a mobile network connection.',
        ifItWorks: 'Connection restored. No further troubleshooting is required.',
        ifItDoesNotWork: 'If connection issues persist, continue to the next step.',
      });
    }

    if (
      (isTravelEsim || isAbroad) &&
      answers.roaming_enabled !== 'yes' &&
      answers.data_roaming_on !== 'yes'
    ) {
      steps.push({
        title:
          isDomestic && isAbroad
            ? `Confirm ${providerName} International Roaming Pack & Turn ON Data Roaming`
            : 'Turn ON Data Roaming for This Travel/International eSIM',
        whatToCheck:
          isDomestic && isAbroad
            ? `Confirm an international roaming add-on is active in your ${providerName} account, and turn ON Data Roaming on this eSIM line.`
            : 'Turn ON Data Roaming for this travel/international eSIM (while keeping Data Roaming OFF on your home primary SIM).',
        devicePath: getDeviceSpecificPath(brand, 'data_roaming'),
        expectedResult: 'Device is authorized to register with local roaming partner towers.',
        ifItWorks: 'Partner network signal bars appear and roaming service activates.',
        ifItDoesNotWork: hasVisibleSignal
          ? 'If weak or intermittent reception persists after enabling Data Roaming, continue to manual network check.'
          : 'If No Service persists after enabling Data Roaming, continue to manual network check.',
      });
    }

    steps.push({
      title: 'Check available network operators',
      whatToCheck: 'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
      devicePath: getDeviceSpecificPath(brand, 'network_selection'),
      expectedResult: 'A list of available local network operators appears on screen.',
      ifItWorks: 'Device attaches to the selected network and displays active signal. Connection restored.',
      ifItDoesNotWork: 'If no networks appear or connection cannot be established, continue to Step 3.',
      note: brand === 'apple' ? 'Note for iPhone: Network Selection menu appears only when the carrier/eSIM profile permits manual network selection.' : undefined,
    });

    if (answers.location_scope !== 'everywhere' && answers.location_scope !== 'specific_spot') {
      steps.push({
        title: 'Test in another location',
        whatToCheck: 'Check whether the problem is location-specific. Move outdoors or to an area with better coverage (away from underground parking, basements, heavily shielded concrete/metal buildings, or dense rural fringe zones).',
        expectedResult: 'Signal and connectivity improve once clear of physical obstacles.',
        ifItWorks: 'Likely location-specific coverage limitation or temporary building obstruction.',
        ifItDoesNotWork: 'If connection issues persist even outdoors in a populated area, continue to Step 4.',
      });
    }

    const statusUrlForProvider =
      providerInfo.supportDirectory?.networkStatusPage || providerInfo.supportWebsite;

    steps.push(
      {
        title: 'Check Official Provider Status (Outage Not Confirmed)',
        whatToCheck: statusUrlForProvider
          ? `An outage cannot be confirmed offline. Check ${statusUrlForProvider} or official announcements for ${providerName} / ${providerInfo.hostNetwork || 'host carrier'} to verify whether a network incident is active.`
          : `An outage cannot be confirmed offline. Check official service status or maintenance announcements for ${providerName} / ${providerInfo.hostNetwork || 'host carrier'} to verify whether a network incident is active.`,
        expectedResult: 'Confirm whether the local network has any reported incident or active maintenance.',
        ifItWorks: 'If an official outage is listed, normal service should resume once carrier engineers resolve the incident.',
        ifItDoesNotWork: 'If no outage is reported, continue to the escalation step.',
      },
      {
        title: 'Escalate to provider if necessary',
        whatToCheck: `Contact ${providerName} customer support. Ask the provider to check or refresh your mobile service.`,
        expectedResult: 'Provider reviews line status, account provisioning, and refreshes network routing.',
        ifItWorks: 'Service refreshed and connectivity restored.',
        ifItDoesNotWork: 'Provider support will provide advanced network assistance.',
      }
    );

    const lineSummary =
      answers.esim_enabled === 'no'
        ? 'My eSIM is installed (toggle was switched OFF)'
        : answers.esim_installed === 'no'
        ? 'My eSIM profile is missing'
        : 'My eSIM is installed and enabled';
    const activationSummary =
      answers.carrier_activation_status === 'active'
        ? 'my service shows Active'
        : answers.carrier_activation_status === 'pending'
        ? 'my service activation appears pending'
        : 'my account activation status needs verification';
    const lockSummary = describeCarrierLockForEscalation(answers.carrier_locked);

    const symptomEscalationPhrase =
      issue === 'sms_doesnt_work'
        ? 'No Service/SOS (blocking SMS)'
        : issue === 'calls_dont_work'
        ? 'No Service/SOS (blocking voice calls)'
        : hasVisibleSignal
        ? answers.location_scope === 'specific_spot'
          ? 'weak or intermittent reception in a specific indoor/remote location (signal bars are visible)'
          : 'connectivity issues even though signal bars are visible on the device'
        : 'No Service/connection issues';

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Escalate to ${providerName} support if outdoor testing, restarting/reconnecting, checking available network operators, and ruling out outages do not resolve the issue with an active, enabled eSIM line.`,
      escalationMessage: `${lineSummary}, ${activationSummary}, and ${lockSummary}, but I am experiencing ${symptomEscalationPhrase}. Please check or refresh my mobile service.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 2: "Signal available but no internet" (signal_no_internet)
  // --------------------------------------------------------------------------
  if (
    issue === 'signal_no_internet' ||
    evaluation.category === 'Mobile data configuration problem' ||
    evaluation.category === 'APN/configuration problem' ||
    evaluation.category === 'Roaming problem' ||
    evaluation.category === 'SIM selection problem'
  ) {
    const steps: DraftTroubleshootingStep[] = [];
    const roamingAlreadyOn =
      answers.roaming_enabled === 'yes' || answers.data_roaming_on === 'yes';
    const needsRoamingCheck = isTravelEsim || isAbroad;

    if (answers.mobile_data_turned_on !== 'yes') {
      steps.push({
        title: 'Confirm Mobile Data Master Switch is ON',
        whatToCheck: 'Open your device cellular settings and verify that the master Mobile Data / Cellular Data switch is toggled ON.',
        devicePath: getDeviceSpecificPath(brand, 'mobile_data'),
        expectedResult: 'Cellular data connectivity is enabled on the device.',
        ifItWorks: 'If Mobile Data was toggled off, enabling it will restore data flow immediately. Test by loading a webpage.',
        ifItDoesNotWork: 'If Mobile Data is already ON but internet still fails, continue to Step 2.',
      });
    }

    if (answers.esim_selected_for_data !== 'yes') {
      steps.push({
        title: 'Confirm the Correct eSIM is Selected for Mobile Data',
        whatToCheck: `On dual-SIM devices, ensure that ${providerName} eSIM is explicitly designated as the active line for Mobile Data, rather than a primary or expired SIM.`,
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Device routes all outgoing packet data through the selected eSIM line.',
        ifItWorks: 'Data traffic successfully flows through the eSIM. No further troubleshooting needed.',
        ifItDoesNotWork: 'If the eSIM is already designated as the primary data line, continue to Step 3.',
      });
    }

    if (!roamingAlreadyOn && needsRoamingCheck) {
      steps.push({
        title:
          isDomestic && isAbroad
            ? `Confirm ${providerName} International Roaming Pack & Turn ON Data Roaming`
            : isTravelEsim
            ? 'Verify Data Roaming is Switched ON (Travel eSIM Only)'
            : 'Verify Data Roaming Setting While Abroad',
        whatToCheck:
          isDomestic && isAbroad
            ? `Because you are using your domestic ${providerName} eSIM abroad, verify an International Roaming Pack is active in the ${providerName} app and toggle Data Roaming ON for this eSIM.`
            : 'Toggle "Data Roaming" ON for this travel/international eSIM profile (and keep Data Roaming OFF on your home primary SIM to prevent unwanted charges).',
        devicePath: getDeviceSpecificPath(brand, 'data_roaming'),
        expectedResult: 'The cellular modem allows data packet forwarding across partner carrier gateways.',
        ifItWorks: 'Data connection established. You should see 5G / 4G / LTE icons next to your signal bars.',
        ifItDoesNotWork: 'If Data Roaming is already ON (or not required) and internet is still down, continue to the next step.',
      });
    }

    if (answers.apn_configured !== 'yes') {
      if (hasVerifiedApn) {
        steps.push({
          title: `Verify APN (Access Point Name) Matches "${defaultApn}"`,
          whatToCheck: `Check the Access Point Name (APN) configuration for this eSIM line. Verify that the APN field matches "${defaultApn}" with no trailing spaces or typos (if editable on your device).`,
          devicePath: getDeviceSpecificPath(brand, 'apn'),
          expectedResult: `APN field displays "${defaultApn}".`,
          copyableValue: defaultApn,
          copyableLabel: 'APN Name',
          ifItWorks: 'Data gateway connected and IP routing established. Internet is active.',
          ifItDoesNotWork: 'If APN is confirmed correct and internet is still unreachable, continue to the next step.',
          note: 'Safety Rule: Only edit APN values if specified by your carrier instructions and permitted by your device.',
        });
      } else if (hasPartiallyVerifiedApn) {
        steps.push({
          title: `Check Official ${providerName} APN Instructions (Plan/Device Dependent)`,
          whatToCheck: `${providerInfo.apnNote || `APN for ${providerName} varies by device or plan (often "${partialApnHint}").`} Inspect APN settings only if editable, and match your ${providerName} welcome email or official support page.`,
          devicePath: getDeviceSpecificPath(brand, 'apn'),
          expectedResult: 'APN matches official carrier instructions or automatic carrier settings.',
          ifItWorks: 'Data gateway connected and internet is active.',
          ifItDoesNotWork: 'Keep automatic settings if locked or matching carrier profile, and continue to the next step.',
          note: 'Safety Rule: Verify whether a smartphone vs hotspot/travel-region APN applies before editing.',
        });
      } else {
        steps.push({
          title: `Keep Automatic Carrier APN / Verify in ${providerName} Portal`,
          whatToCheck: `Inspect Access Point Name (APN) settings if editable on your device. Because ${providerName}'s manual APN is unverified / automatically pushed via carrier bundle, keep automatic defaults unless your ${providerName} welcome email specifies an exact string.`,
          devicePath: getDeviceSpecificPath(brand, 'apn'),
          expectedResult: 'APN matches automatic carrier bundle or official provider documentation.',
          ifItWorks: 'Data gateway connected and internet is active.',
          ifItDoesNotWork: 'Keep automatic settings and continue to the next step.',
          note: 'Safety Rule: Never enter unverified APN strings from third-party websites.',
        });
      }
    }

    if (answers.restarted_device !== 'yes') {
      const onlyAirplaneModeDone = answers.restarted_device === 'not_sure';
      steps.push({
        title: onlyAirplaneModeDone
          ? 'Perform a Full Device Restart (Not Just Airplane Mode)'
          : 'Restart Device / Reconnect to Mobile Network',
        whatToCheck: onlyAirplaneModeDone
          ? 'Power off your device completely, wait 30–60 seconds, and turn it back on to clear the IP routing cache and establish a fresh PDP data context.'
          : 'Power off your device completely, wait 30 seconds, and turn it back on (or toggle Airplane Mode ON for 30s and OFF) to trigger a fresh data session and IP address lease.',
        devicePath: getDeviceSpecificPath(brand, 'airplane_mode'),
        expectedResult: 'Modem re-establishes a clean PDP data context with the carrier network.',
        ifItWorks: 'Internet restored and web browsing operational.',
        ifItDoesNotWork: 'If internet still fails after restart, continue to Step 6.',
      });
    }

    if (answers.location_scope === 'specific_spot') {
      steps.push({
        title: 'Test Data Outdoors or Near an Exterior Window',
        whatToCheck: 'Because the issue occurs in a specific indoor, basement, or remote spot, move outdoors or near a window to check if building shielding is degrading data throughput.',
        expectedResult: 'Data throughput resumes once clear of concrete or subterranean shielding.',
        ifItWorks: 'Localized signal attenuation confirmed; use Wi-Fi Calling / Wi-Fi indoors.',
        ifItDoesNotWork: 'If data fails outdoors as well, continue to Step 6.',
      });
    }

    if (answers.location_scope === 'everywhere' && (isAbroad || providerInfo.providerType === 'travel_esim')) {
      steps.push({
        title: 'Test an Alternate Local Network Partner',
        whatToCheck: 'Turn off automatic network selection and try an alternate authorized partner network listed for your travel eSIM.',
        devicePath: getDeviceSpecificPath(brand, 'network_selection'),
        expectedResult: 'Device attaches to an uncongested or active roaming partner gateway.',
        ifItWorks: 'Data traffic resumes immediately.',
        ifItDoesNotWork: 'Continue to Step 6.',
      });
    }

    const dataStatusUrl =
      providerInfo.supportDirectory?.networkStatusPage || providerInfo.supportWebsite;

    const hasConfirmedSignalBars = answers.signal_bars === 'yes';
    const signalPrefix = hasConfirmedSignalBars
      ? 'Signal bars only confirm tower reception — not active internet routing or plan allowance. '
      : '';

    steps.push(
      {
        title: 'Check Provider Data Balance & Status Page (Outage Not Confirmed)',
        whatToCheck:
          answers.carrier_activation_status === 'active'
            ? `${signalPrefix}Log in to your ${providerName} app or customer portal over Wi-Fi to confirm remaining high-speed balance and check ${dataStatusUrl ? `the official status page (${dataStatusUrl})` : 'the official status page'} (outages cannot be confirmed offline).`
            : `${signalPrefix}Log in to your ${providerName} app or customer portal over Wi-Fi to confirm active service status, remaining high-speed balance, and ${dataStatusUrl ? `official status notices (${dataStatusUrl})` : 'official status notices'}.`,
        expectedResult: 'Account shows active remaining data balance, valid plan dates, and no reported local outage.',
        ifItWorks: 'If data plan was exhausted, top up data to resume internet access.',
        ifItDoesNotWork: `Continue to Step ${steps.length + 2} to contact ${providerName} support.`,
      },
      {
        title: `Contact ${providerName} Support for Account & Data Gateway Check`,
        whatToCheck: `Share this diagnostic summary with ${providerName} customer support so an agent can verify line provisioning, data gateway routing, and partner/extended coverage entitlements.`,
        expectedResult: 'Provider resolves any backend provisioning block or data routing issue.',
        ifItWorks: 'Mobile data routing resumes cleanly.',
        ifItDoesNotWork: `Follow ${providerName} support’s escalation instructions for technical provisioning review.`,
      }
    );

    const isDataSetupVerified =
      hasConfirmedSignalBars &&
      answers.mobile_data_turned_on === 'yes' &&
      answers.esim_selected_for_data === 'yes';

    const apnConfirmedClause =
      answers.apn_configured === 'yes' && hasVerifiedApn
        ? `, and the APN is set to "${defaultApn}"`
        : answers.apn_configured === 'yes'
        ? ', and APN settings match official guidance'
        : '';

    const unconfirmedSignalsClause = hasConfirmedSignalBars
      ? 'signal bars are visible'
      : answers.signal_bars === 'no'
      ? 'No Service / SOS is reported'
      : 'signal bar visibility is unconfirmed';

    const dataStateClause =
      answers.mobile_data_turned_on === 'no'
        ? 'master Mobile Data is currently OFF'
        : answers.esim_selected_for_data === 'no'
        ? 'another SIM is currently selected for Mobile Data'
        : 'Mobile Data settings need verification';

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Escalate to ${providerName} support if Mobile Data is ON, the eSIM is assigned as the active Mobile Data line, Data Roaming (if required) and official APN settings are checked, signal is present, yet data fails or remains severely restricted.`,
      escalationMessage: isDataSetupVerified
        ? `My eSIM shows signal bars, Mobile Data and Roaming settings match my location${apnConfirmedClause}, but mobile internet is failing or severely throttled. Please verify my plan balance, service provisioning, and packet gateway routing.`
        : `I am troubleshooting ${providerName} mobile data (${unconfirmedSignalsClause}; ${dataStateClause}${apnConfirmedClause}). If turning Mobile Data ON, confirming the active data SIM, and checking official APN guidance do not restore normal speeds, please check my plan balance, line provisioning, and packet gateway routing.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 3: "Can't install eSIM" (cant_install)
  // --------------------------------------------------------------------------
  if (
    issue === 'cant_install' ||
    evaluation.category === 'Installation problem' ||
    evaluation.category === 'Device compatibility problem' ||
    evaluation.category === 'Hardware/Carrier Lock'
  ) {
    const steps: DraftTroubleshootingStep[] = [];

    if (answers.esim_installed !== 'yes') {
      steps.push({
        title: 'Verify Device eSIM Hardware Compatibility (EID Check)',
        whatToCheck: `Confirm your device model (${model || brand.toUpperCase()}) contains an embedded eSIM chip. Open phone dialer and enter *#06# or check settings to verify a 32-digit EID number exists.`,
        devicePath: getDeviceSpecificPath(brand, 'eid_check'),
        expectedResult: 'A 32-digit EID barcode and number is displayed on the screen.',
        ifItWorks: 'Device hardware is eSIM-compatible. Continue to Step 2.',
        ifItDoesNotWork: 'If no EID appears, this specific hardware variant does not support eSIM. You will need a physical SIM card.',
      });
    }

    if (answers.carrier_locked !== 'unlocked') {
      steps.push({
        title: 'Verify Device Carrier / Network Lock Status',
        whatToCheck: 'Confirm your phone is network-unlocked and not restricted by a contract with a previous telecom provider.',
        devicePath: getDeviceSpecificPath(brand, 'carrier_lock'),
        expectedResult:
          brand === 'apple'
            ? 'Device displays "No SIM restrictions" under Carrier Lock.'
            : 'Device confirms unlocked status or accepts third-party carrier SIMs without a network unlock code prompt.',
        ifItWorks: 'Device is fully carrier-unlocked. Continue to Step 3.',
        ifItDoesNotWork: 'If device is carrier-locked, contact your original network provider to request an official carrier unlock before installing an eSIM.',
      });
    }

    if (answers.wifi_stable_during_install !== 'yes') {
      steps.push({
        title: 'Connect to a Fast, Stable Wi-Fi Network',
        whatToCheck: 'Ensure you are connected to an uninterrupted, high-speed Wi-Fi connection during installation. Avoid restrictive hotel captive portals, public Wi-Fi with firewalls, or active VPNs that block GSMA Remote SIM Provisioning (RSP) servers.',
        expectedResult: 'Device maintains a stable TLS/HTTPS connection to the carrier download server.',
        ifItWorks: 'Reliable Wi-Fi connection established. Retry installation.',
        ifItDoesNotWork: 'If download fails or times out, continue to Step 4.',
      });
    }

    steps.push({
      title: 'Enter SM-DP+ Address & Activation Code Manually',
      whatToCheck: `If scanning fails or returns a scan error, use manual code entry or ${providerName}'s direct app install (${providerInfo.activationMethod}). Copy the SM-DP+ Address and Activation Code from your confirmation email.`,
      devicePath: getDeviceSpecificPath(brand, 'manual_qr'),
      expectedResult: 'Device prompts for SM-DP+ server address and code, then initiates direct profile download.',
      ifItWorks: 'Profile successfully downloaded and installed into SIM Manager. Installation complete!',
      ifItDoesNotWork: 'If manual entry returns an error like "Code no longer valid" or "Unable to complete cellular plan change", continue to Step 5.',
    });

    if (answers.esim_installed !== 'yes') {
      steps.push({
        title: 'Verify Whether Profile Was Partially Saved & Check Reinstallation Policy',
        whatToCheck: `Check if this eSIM profile was already downloaded or partially saved in SIM settings. Some eSIM activation codes or QR codes are single-use. Always check ${providerName}'s reinstallation policy before deleting any installed eSIM.`,
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Confirm if the eSIM profile is already visible in your SIMs list.',
        ifItWorks: 'If already visible in SIM list for this order, toggle the eSIM line switch ON without reinstalling.',
        ifItDoesNotWork: 'If the profile is missing from SIM list and the code is consumed/rejected, continue to Step 6.',
      });
    }

    if (answers.carrier_activation_status !== 'active') {
      steps.push({
        title: 'Verify Provider Account & Order Activation Status',
        whatToCheck: `Log in to ${providerName} to verify that your order has been processed, the line is activated in their backend, and the QR reservation has not timed out or been cancelled.`,
        expectedResult: 'Order status shows "Ready for Download" or "Active".',
        ifItWorks: 'If order was pending, wait for activation confirmation and retry.',
        ifItDoesNotWork: `If order is active but download consistently fails, escalate to ${providerName} support.`,
      });
    }

    steps.push({
      title: `Escalate to ${providerName} Support (Verify RSP Reservation)`,
      whatToCheck: `Contact ${providerName} support to check the GSMA RSP reservation state, verify their reinstallation policy, or reissue a replacement eSIM QR code.`,
      expectedResult: 'Provider verifies reservation or issues valid replacement credentials.',
      ifItWorks: 'Replacement eSIM installs cleanly.',
      ifItDoesNotWork: 'Provider support will investigate carrier-side provisioning blocks.',
    });

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Escalate to ${providerName} support if ${answers.carrier_locked === 'unlocked' ? 'your phone is unlocked, ' : ''}connected to high-speed Wi-Fi, and EID-verified, but the QR code returns "Code no longer valid", RSP server timeout, or invalid profile error.`,
      escalationMessage: `I am unable to download and install my eSIM profile (${describeCarrierLockForEscalation(answers.carrier_locked)}) over stable Wi-Fi. The installation returns an activation error. Please verify the SM-DP+ reservation state or reissue a replacement eSIM QR code/token.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 4: "Cannot activate / stuck on activating" (wont_activate)
  // Uses the shared activation decision engine so steps & escalation match rules 1:1.
  // --------------------------------------------------------------------------
  if (issue === 'wont_activate' || evaluation.category === 'Activation problem') {
    const decisionSession: DiagnosticSession =
      evaluation.id === 'travel_esim_awaiting_destination' &&
      !session.answers.activation_device_status
        ? {
            ...session,
            answers: {
              ...session.answers,
              activation_device_status: 'travel_before_departure',
            },
          }
        : session;
    const decision = evaluateActivationDecision(decisionSession, providerInfo, providerName);
    return {
      troubleshootingPlan: decision.troubleshootingPlan,
      whenToEscalate: decision.whenToEscalate,
      escalationMessage: decision.escalationMessage,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 5: "Calls / SMS not working" (calls_dont_work / sms_doesnt_work)
  // --------------------------------------------------------------------------
  if (issue === 'calls_dont_work' || issue === 'sms_doesnt_work') {
    const isDataOnly =
      answers.plan_voice_capability === 'data_only' ||
      evaluation.id === 'data_only_plan_voice_sms_not_supported';
    const isVoiceIncluded = answers.plan_voice_capability === 'voice_included';

    const dualSimPath =
      brand === 'apple'
        ? 'Settings → Cellular (or Mobile Service) → Default Voice Line / Cellular Data & Messages (tap number near top of thread)'
        : getDeviceSpecificPath(brand, 'sim_manager');

    const dualSimVoiceGuidance =
      brand === 'apple'
        ? `Keep your ${providerName} eSIM selected in Settings → Cellular (or Mobile Service) → Cellular Data. If you have another SIM/eSIM with voice and carrier SMS, set it under Settings → Cellular (or Mobile Service) → Default Voice Line for outgoing voice calls. For carrier SMS/MMS inside an existing Messages conversation: open the conversation in Messages, tap the current phone number displayed near the top, and select the other number (or select the number before sending for a new conversation). Separately, Settings → Apps → Messages → Send & Receive (or Settings → Messages → Send & Receive) controls iMessage send-and-receive identities (Apple ID / activated numbers), not general SMS/MMS line selection.`
        : `If you have a physical SIM or second eSIM that includes voice/SMS, assign that SIM for preferred calls and SMS while keeping ${providerName} selected for mobile data.`;

    if (isDataOnly) {
      const steps: DraftTroubleshootingStep[] = [
        {
          title: `Verify Package Inclusions in Your ${providerName} Purchase Confirmation`,
          whatToCheck: `Based on your answer, this ${providerName} eSIM appears to be a data-only package. Check your order receipt or account portal to verify whether traditional cellular voice minutes or carrier SMS are included. Mobile signal bars only confirm tower reception, not voice/SMS provisioning.`,
          expectedResult: 'Confirmed from purchase receipt whether package includes voice/SMS or mobile data only.',
          ifItWorks: 'Package inclusions verified. Continue to Step 2.',
          ifItDoesNotWork: 'Contact support only if your purchase receipt states voice/SMS should be included.',
        },
        {
          title: 'Separate Carrier SMS, iMessage & Internet Messaging Apps',
          whatToCheck: `Data-only eSIMs do not deliver carrier SMS (standard green-bubble texts or bank/service OTP codes). You can make calls and send messages over mobile data using WhatsApp, FaceTime, iMessage (over data/Apple ID), Signal, Telegram, Viber, or Zoom—note that iMessage phone-number activation still requires carrier SMS, and internet messaging apps do not restore carrier SMS or OTP delivery.`,
          expectedResult: 'Voice/video calls and app messages send normally over active mobile data.',
          ifItWorks: 'Internet voice and messaging working over mobile data.',
          ifItDoesNotWork: 'Ensure mobile data is active, or continue to Step 3 if using a second voice/SMS SIM.',
        },
        {
          title:
            brand === 'apple'
              ? 'Check iPhone Dual-SIM Lines & Switch Numbers in Messages (If Using a Second SIM)'
              : 'Configure Dual-SIM Voice/SMS & Data Lines (If Using a Second SIM)',
          whatToCheck: dualSimVoiceGuidance,
          devicePath: dualSimPath,
          expectedResult:
            brand === 'apple'
              ? 'Cellular Data stays on your eSIM, Default Voice Line uses your voice SIM, and Messages uses your selected number (via top number selector in existing/new threads) or iMessage identities.'
              : 'Calls and SMS route through your voice-enabled SIM while mobile data stays on your eSIM.',
          ifItWorks: 'Traditional calls and carrier SMS route through your separate voice/SMS SIM.',
          ifItDoesNotWork: 'Continue using internet messaging/calling apps over mobile data, or review Step 4.',
        },
        {
          title: `Contact ${providerName} Only If Voice/SMS Was Expected`,
          whatToCheck: `Contact ${providerName} customer support only if your purchase confirmation states that cellular voice minutes or carrier SMS were included in your package.`,
          expectedResult: 'Provider verifies package entitlements or assists with eligible voice/SMS plans.',
          ifItWorks: 'Plan details clarified or provisioning updated.',
          ifItDoesNotWork: 'Provider support advises plan options or add-ons.',
        },
      ];

      return {
        troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
        whenToEscalate: `Escalate to ${providerName} support only if your purchase confirmation shows cellular voice minutes or carrier SMS were included in your package. Wait to confirm package inclusions before escalating.`,
        escalationMessage: `I have checked my device settings, and based on my order details my ${providerName} eSIM appears not to support voice calls or carrier SMS. Could you please verify the voice and SMS inclusions for my package?`,
      };
    }

    if (isVoiceIncluded) {
      const steps: DraftTroubleshootingStep[] = [
        {
          title:
            brand === 'apple'
              ? 'Verify iPhone Default Voice Line & Messages Conversation Number'
              : 'Verify Dual-SIM Call & SMS Line Assignment',
          whatToCheck:
            brand === 'apple'
              ? 'Open Settings → Cellular (or Mobile Service) → Default Voice Line and verify your voice-enabled line is selected for outgoing voice calls. To switch carrier SMS/MMS numbers in an existing conversation, open the conversation in Messages, tap the current phone number displayed near the top, and select the other number (or choose the number before sending in a new conversation). Use Settings → Apps → Messages → Send & Receive (or Settings → Messages → Send & Receive) separately for iMessage send-and-receive identities.'
              : 'In SIM Manager / SIM settings, check which line is assigned for preferred Calls and SMS.',
          devicePath: dualSimPath,
          expectedResult: 'Voice calls and SMS messages are assigned to your intended phone line.',
          ifItWorks: 'Call and messaging routing restored.',
          ifItDoesNotWork: 'Continue to Step 2.',
        },
      ];

      if (answers.volte_status !== 'yes') {
        steps.push({
          title: 'Verify VoLTE (Voice over LTE) is Enabled',
          whatToCheck: 'Ensure VoLTE is turned ON. VoLTE is required for voice calling across modern 4G/5G mobile networks.',
          devicePath: getDeviceSpecificPath(brand, 'volte'),
          expectedResult: 'Voice calls route over the 4G/5G data channel with HD voice indicator.',
          ifItWorks: 'Voice calls connect clearly over 4G/5G VoLTE.',
          ifItDoesNotWork: 'Continue to Step 3.',
        });
      }

      if (answers.restarted_device !== 'yes') {
        steps.push({
          title: 'Restart Phone to Re-register Voice Core',
          whatToCheck: 'Power off your device completely for 30–60 seconds and turn it back on to refresh VoLTE voice core registration.',
          expectedResult: 'Device registers cleanly with the carrier voice core.',
          ifItWorks: 'Voice calls and SMS connect normally.',
          ifItDoesNotWork: 'Continue to Step 3.',
        });
      }

      steps.push({
        title: `Verify Voice Routing and Call Barring with ${providerName}`,
        whatToCheck: `If your purchase confirmation confirms voice and SMS are included, contact ${providerName} customer support or check your account portal to verify that outgoing call/SMS barring is not active and your line is provisioned for voice/SMS.`,
        expectedResult: 'Provider confirms voice/SMS routing and network provisioning are active.',
        ifItWorks: 'Voice calls and SMS connect properly.',
        ifItDoesNotWork: 'Provider support checks carrier-side voice and SMS provisioning.',
      });

      return {
        troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
        whenToEscalate: `Escalate to ${providerName} support if your purchase confirmation confirms voice/SMS are included, VoLTE is enabled, and Dual-SIM voice/Messages settings have been checked.`,
        escalationMessage:
          answers.signal_bars === 'yes'
            ? `My ${providerName} eSIM shows visible signal bars, my package includes voice/SMS, and VoLTE is enabled, but calls or SMS are failing. Please check voice/SMS provisioning and call barring on my account.`
            : `My ${providerName} eSIM package includes voice/SMS and VoLTE is enabled, but calls or SMS are failing. Please check voice/SMS provisioning and call barring on my account.`,
      };
    }

    // Unconfirmed / Not sure plan voice capability
    const steps: DraftTroubleshootingStep[] = [
      {
        title: `Check Plan Details in ${providerName} Purchase Confirmation / Portal`,
        whatToCheck: `Check your ${providerName} purchase confirmation or account portal to confirm whether your package includes cellular voice minutes and carrier SMS or is a data-only package. Signal bars only confirm radio reception, not voice/SMS provisioning.`,
        expectedResult: 'Plan inclusions and voice/SMS capability verified.',
        ifItWorks: 'If voice/SMS is included, proceed to Step 2. If data-only, use internet calling/messaging apps over data.',
        ifItDoesNotWork: 'Continue to Step 2.',
      },
      {
        title:
          answers.volte_status === 'yes'
            ? 'Check Dual-SIM Voice/Messages Line & Internet Messaging Differences'
            : 'Check Default Voice Line, VoLTE & Messages Number Selection',
        whatToCheck:
          brand === 'apple'
            ? `Check Settings → Cellular (or Mobile Service) → Default Voice Line for outgoing voice calls. For carrier SMS/MMS in an existing conversation, open the conversation in Messages, tap the current phone number near the top, and select the other number (or select the number before sending in a new conversation). Separately, Settings → Apps → Messages → Send & Receive (or Settings → Messages → Send & Receive) manages iMessage send-and-receive identities, not general SMS/MMS line selection. Note: WhatsApp, Signal, Telegram, FaceTime, and iMessage over data do not deliver carrier SMS or bank OTPs.`
            : answers.volte_status === 'yes'
            ? 'In SIM Manager settings, check preferred Calls and SMS SIM assignments. Note that WhatsApp, Signal, and Telegram run over mobile data and do not restore carrier SMS or OTP codes.'
            : 'In SIM Manager / Mobile network settings, check preferred Calls and SMS SIM assignments and ensure VoLTE is enabled.',
        devicePath:
          brand === 'apple' || answers.volte_status === 'yes'
            ? dualSimPath
            : getDeviceSpecificPath(brand, 'volte'),
        expectedResult: 'Voice, SMS, and messaging line settings verified.',
        ifItWorks: 'Calls or messaging route over your selected line.',
        ifItDoesNotWork: 'Continue to Step 3.',
      },
      {
        title: `Contact ${providerName} Support`,
        whatToCheck: `Ask ${providerName} support to confirm whether your purchased package includes cellular voice calls and carrier SMS.`,
        expectedResult: 'Provider confirms package specifications and line provisioning.',
        ifItWorks: 'Plan specifications clarified.',
        ifItDoesNotWork: 'Provider advises eligible voice/SMS options if needed.',
      },
    ];

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Contact ${providerName} support after checking your purchase confirmation if voice/SMS inclusions remain unclear or expected service is missing.`,
      escalationMessage: `My ${providerName} eSIM is active, but voice calls/SMS are not connecting. Please confirm whether my purchased package includes cellular voice and carrier SMS.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 6: "Slow speed / intermittent" (slow_internet)
  // --------------------------------------------------------------------------
  if (issue === 'slow_internet') {
    const steps: DraftTroubleshootingStep[] = [
      {
        title: 'Verify Network Mode is Set to 5G / LTE (Not 2G/3G)',
        whatToCheck: 'Ensure your network mode is set to "5G Auto" or "LTE / 4G", not restricted to 2G/3G legacy bands.',
        devicePath: getDeviceSpecificPath(brand, 'network_mode'),
        expectedResult: 'Device connects to high-capacity 5G / 4G LTE frequencies.',
        ifItWorks: 'High-speed broadband rates restored.',
        ifItDoesNotWork: 'If high-speed network mode is active but speeds remain slow, continue to Step 2.',
      },
      {
        title: 'Check High-Speed Quota & Fair Usage Policy (FUP) Status',
        whatToCheck: `Check your ${providerName} account balance to verify whether your daily or total high-speed bucket has been consumed, triggering fair usage throttling (e.g. slowed to 128kbps/384kbps).`,
        expectedResult: 'Account confirms unthrottled high-speed quota is available.',
        ifItWorks: 'If throttled under Fair Usage: Speeds will automatically reset at the start of the next cycle, or top up with high-speed data.',
        ifItDoesNotWork: 'If you have plenty of high-speed allowance and speeds are still sub-1Mbps, continue to Step 3.',
      },
      {
        title: 'Perform 30-Second Airplane Mode Refresh / Alternate Partner Search',
        whatToCheck: 'Toggle Airplane Mode for 30 seconds to release congested cell tower sectors. On travel eSIMs, switch Network Selection from automatic to manual and try an alternate carrier partner.',
        devicePath: getDeviceSpecificPath(brand, 'network_selection'),
        expectedResult: 'Device attaches to an uncongested cell tower or alternate roaming partner.',
        ifItWorks: 'Speed and latency restored.',
        ifItDoesNotWork: `If speeds remain severely degraded across multiple locations, escalate to ${providerName} support.`,
      },
    ];

    return {
      troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
      whenToEscalate: `Escalate to ${providerName} support if data quota is unexhausted and 5G/LTE is selected, but throughput remains severely throttled below 1Mbps across multiple physical locations.`,
      escalationMessage: `My eSIM data speeds are severely throttled despite unexhausted high-speed allowance. Please check if there is an active speed cap, throttling profile, or routing bottleneck on my line.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 7: Default / Standard Flow
  // --------------------------------------------------------------------------
  const steps: DraftTroubleshootingStep[] = [];

  if (answers.esim_enabled !== 'yes') {
    steps.push({
      title: 'Confirm eSIM Line Toggle is ON',
      whatToCheck: `Verify ${providerName} eSIM is turned ON in your device SIM settings.`,
      devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
      expectedResult: 'eSIM profile switch is enabled and active.',
      ifItWorks: 'Line is powered on. Continue to Step 2.',
      ifItDoesNotWork: 'Turn ON the line switch and verify signal returns.',
    });
  }

  if (answers.esim_selected_for_data !== 'yes') {
    steps.push({
      title: 'Set Primary Mobile Data to eSIM',
      whatToCheck: 'Confirm mobile data is assigned to this eSIM.',
      devicePath: getDeviceSpecificPath(brand, 'mobile_data'),
      expectedResult: 'Mobile data routes through the eSIM.',
      ifItWorks: 'Data routing active. Continue to Step 3.',
      ifItDoesNotWork: 'Assign mobile data to the eSIM.',
    });
  }

  if (answers.apn_configured !== 'yes') {
    if (hasVerifiedApn) {
      steps.push({
        title: `Verify APN is set to "${defaultApn}"`,
        whatToCheck: 'Check APN under Cellular Data Network / Access Point Names.',
        devicePath: getDeviceSpecificPath(brand, 'apn'),
        expectedResult: `APN matches "${defaultApn}".`,
        copyableValue: defaultApn,
        copyableLabel: 'APN',
        ifItWorks: 'APN configured properly.',
        ifItDoesNotWork: 'Update APN and continue to the next step.',
      });
    } else {
      steps.push({
        title: `Verify Official APN Settings with ${providerName}`,
        whatToCheck: `Check your ${providerName} welcome email or official support site for APN requirements before editing APN settings.`,
        devicePath: getDeviceSpecificPath(brand, 'apn'),
        expectedResult: 'APN matches official carrier instructions or automatic carrier defaults.',
        ifItWorks: 'APN verified and data active.',
        ifItDoesNotWork: 'Continue to the next step.',
      });
    }
  }

  if (answers.restarted_device !== 'yes') {
    steps.push({
      title: 'Perform Full Device Restart (60 Seconds)',
      whatToCheck: 'Turn off your phone completely, wait 60 seconds, and turn back on.',
      expectedResult: 'Device re-attaches to network with clean connection.',
      ifItWorks: 'Connectivity restored.',
      ifItDoesNotWork: `If issues persist, contact ${providerName} support.`,
    });
  }

  steps.push({
    title: `Verify Account Status & Escalate to ${providerName} if Needed`,
    whatToCheck: `Confirm your plan status and remaining allowance in your ${providerName} app/portal, and contact ${providerName} support for a line refresh if service still does not work.`,
    expectedResult: 'Provider verifies account status and refreshes network provisioning.',
    ifItWorks: 'Service restored.',
    ifItDoesNotWork: 'Provider support will assist with account-level diagnostics.',
  });

  return {
    troubleshootingPlan: finalizeTroubleshootingSteps(steps, providerName),
    whenToEscalate: `Escalate to ${providerName} support if standard device verification steps do not restore service.`,
    escalationMessage: `My eSIM profile is active and configured correctly on my device, but I am experiencing connection issues. Please check the network registration and provisioning status for my line.`,
  };
}
