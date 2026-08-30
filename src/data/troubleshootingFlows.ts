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

export interface TroubleshootingResult {
  troubleshootingPlan: TroubleshootingStep[];
  whenToEscalate: string;
  escalationMessage: string;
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
  const defaultApn = providerInfo.defaultApn || 'globaldata';
  const isDomestic = session.location === 'home_country' || providerInfo.regionCategory === 'australia';
  const isAbroad = session.location === 'international' || session.answers.is_traveling_abroad === 'international';
  const issue: IssueType = session.problem || 'signal_no_internet';

  // --------------------------------------------------------------------------
  // FLOW 1: "eSIM installed but no signal" (installed_no_signal / no_signal)
  // --------------------------------------------------------------------------
  if (issue === 'installed_no_signal' || evaluation.category === 'Carrier/network registration problem' || evaluation.category === 'Network coverage problem') {
    const steps: TroubleshootingStep[] = [
      {
        stepNumber: 1,
        title: 'Reconnect to mobile network / Airplane Mode',
        whatToCheck: 'Turn Airplane Mode ON. Wait approximately 10 to 15 seconds to allow the phone\'s mobile network connection to reset. Turn Airplane Mode OFF and check whether signal bars return.',
        devicePath: getDeviceSpecificPath(brand, 'airplane_mode'),
        expectedResult: 'Device scans for nearby mobile towers and establishes a mobile network connection.',
        ifItWorks: 'Connection restored. No further troubleshooting is required.',
        ifItDoesNotWork: 'If connection issues persist, continue to Step 2.',
      },
      {
        stepNumber: 2,
        title: 'Check available network operators',
        whatToCheck: 'Turn off automatic network selection and check the available networks. If your provider recommends a specific network, select that network.',
        devicePath: getDeviceSpecificPath(brand, 'network_selection'),
        expectedResult: 'A list of available local network operators appears on screen.',
        ifItWorks: `Device attaches to the selected network and displays active signal. Connection restored.`,
        ifItDoesNotWork: 'If no networks appear or connection cannot be established, continue to Step 3.',
        note: brand === 'apple' ? 'Note for iPhone: Network Selection menu appears only when the carrier/eSIM profile permits manual network selection.' : undefined,
      },
      {
        stepNumber: 3,
        title: 'Test in another location',
        whatToCheck: 'Check whether the problem is location-specific. Move outdoors or to an area with better coverage (away from underground parking, basements, heavily shielded concrete/metal buildings, or dense rural fringe zones).',
        expectedResult: 'Signal and connectivity improve once clear of physical obstacles.',
        ifItWorks: 'Likely location-specific coverage limitation or temporary building obstruction.',
        ifItDoesNotWork: 'If connection issues persist even outdoors in a populated area, continue to Step 4.',
      },
      {
        stepNumber: 4,
        title: 'Check provider/network status',
        whatToCheck: `Check official service status or maintenance announcements for ${providerName} / ${providerInfo.hostNetwork || 'host carrier'} to verify if a regional network outage or tower maintenance is underway.`,
        expectedResult: 'Confirm whether the local network is experiencing an unplanned outage or active maintenance.',
        ifItWorks: 'Provider/network outage may be responsible. Normal service will resume automatically once carrier engineers resolve the incident.',
        ifItDoesNotWork: `If there is no known outage, continue to Step 5.`,
      },
      {
        stepNumber: 5,
        title: 'Escalate to provider if necessary',
        whatToCheck: `Contact ${providerName} customer support. Ask the provider to check or refresh your mobile service.`,
        expectedResult: 'Provider reviews line status, account provisioning, and refreshes network routing.',
        ifItWorks: 'Service refreshed and connectivity restored.',
        ifItDoesNotWork: 'Provider support will provide advanced network assistance.',
      },
    ];

    return {
      troubleshootingPlan: steps,
      whenToEscalate: `Escalate to ${providerName} support if reconnecting to the mobile network, checking available network operators, and testing outdoors do not resolve the issue with an active, enabled eSIM line.`,
      escalationMessage: `My eSIM is installed and enabled, my service is active, and my device is unlocked, but I am experiencing connection issues. Please check or refresh my mobile service.`,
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
    const steps: TroubleshootingStep[] = [
      {
        stepNumber: 1,
        title: 'Confirm Mobile Data Master Switch is ON',
        whatToCheck: 'Open your device cellular settings and verify that the master Mobile Data / Cellular Data switch is toggled ON.',
        devicePath: getDeviceSpecificPath(brand, 'mobile_data'),
        expectedResult: 'Cellular data connectivity is enabled on the device.',
        ifItWorks: 'If Mobile Data was toggled off, enabling it will restore data flow immediately. Test by loading a webpage.',
        ifItDoesNotWork: 'If Mobile Data is already ON but internet still fails, continue to Step 2.',
      },
      {
        stepNumber: 2,
        title: 'Confirm the Correct eSIM is Selected for Mobile Data',
        whatToCheck: `On dual-SIM devices, ensure that ${providerName} eSIM is explicitly designated as the active line for Mobile Data, rather than a primary or expired SIM.`,
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Device routes all outgoing packet data through the selected eSIM line.',
        ifItWorks: 'Data traffic successfully flows through the eSIM. No further troubleshooting needed.',
        ifItDoesNotWork: 'If the eSIM is already designated as the primary data line, continue to Step 3.',
      },
      {
        stepNumber: 3,
        title: isAbroad ? 'Verify Data Roaming is Switched ON (Abroad)' : 'Check Data Roaming Setting for International/Travel eSIM',
        whatToCheck: `If traveling abroad or using a roaming/travel eSIM, verify that "Data Roaming" is toggled ON for this specific eSIM profile. (Domestic SIMs operating in their home country typically do not require roaming).`,
        devicePath: getDeviceSpecificPath(brand, 'data_roaming'),
        expectedResult: 'The cellular modem allows data packet forwarding across partner carrier gateways.',
        ifItWorks: 'Data connection established. You should see 5G / 4G / LTE icons next to your signal bars.',
        ifItDoesNotWork: 'If Data Roaming is already ON (or not required) and internet is still down, continue to Step 4.',
      },
      {
        stepNumber: 4,
        title: `Verify APN (Access Point Name) Matches "${defaultApn}"`,
        whatToCheck: `Check the Access Point Name (APN) configuration for this eSIM line. Verify that the APN field is entered exactly as "${defaultApn}" with no trailing spaces, uppercase errors, or typos.`,
        devicePath: getDeviceSpecificPath(brand, 'apn'),
        expectedResult: `APN field displays "${defaultApn}".`,
        copyableValue: defaultApn,
        copyableLabel: 'APN Name',
        ifItWorks: 'Data gateway connected and IP routing established. Internet is active.',
        ifItDoesNotWork: 'If APN is confirmed correct and internet is still unreachable, continue to Step 5.',
        note: 'Safety Rule: Only edit APN values if specified by your carrier instructions.',
      },
      {
        stepNumber: 5,
        title: 'Restart Device / Reconnect to Mobile Network',
        whatToCheck: 'Power off your device completely, wait 30 seconds, and turn it back on (or toggle Airplane Mode ON for 30s and OFF) to trigger a fresh data session and IP address lease.',
        devicePath: getDeviceSpecificPath(brand, 'airplane_mode'),
        expectedResult: 'Modem re-establishes a clean PDP data context with the carrier network.',
        ifItWorks: 'Internet restored and web browsing operational.',
        ifItDoesNotWork: 'If internet still fails after restart, continue to Step 6.',
      },
      {
        stepNumber: 6,
        title: 'Check Provider Data Balance & Network Availability',
        whatToCheck: `Log in to your ${providerName} app or customer portal to confirm your data package has active high-speed balance and has not expired or exhausted its quota.`,
        expectedResult: 'Account shows active remaining data balance and valid plan dates.',
        ifItWorks: 'If data plan was exhausted, top up data to resume internet access.',
        ifItDoesNotWork: `If plan is active with unused balance, continue to Step 7 (Escalate to ${providerName}).`,
      },
    ];

    return {
      troubleshootingPlan: steps,
      whenToEscalate: `Escalate to ${providerName} support if Mobile Data, Active Data Line, Data Roaming, and APN settings are verified correct, signal bars are strong, but data packets fail to route.`,
      escalationMessage: `My eSIM is active with strong signal bars, Mobile Data and Roaming are turned ON, and the APN is configured to "${defaultApn}", but no data/internet traffic is passing through. Please check the data balance and packet gateway routing on my line.`,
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
    const steps: TroubleshootingStep[] = [
      {
        stepNumber: 1,
        title: 'Verify Device eSIM Hardware Compatibility (EID Check)',
        whatToCheck: `Confirm your device model (${model || brand.toUpperCase()}) contains an embedded eSIM chip. Open phone dialer and enter *#06# or check settings to verify a 32-digit EID number exists.`,
        devicePath: getDeviceSpecificPath(brand, 'eid_check'),
        expectedResult: 'A 32-digit EID barcode and number is displayed on the screen.',
        ifItWorks: 'Device hardware is eSIM-compatible. Continue to Step 2.',
        ifItDoesNotWork: 'If no EID appears, this specific hardware variant does not support eSIM. You will need a physical SIM card.',
      },
      {
        stepNumber: 2,
        title: 'Verify Device Carrier / Network Lock Status',
        whatToCheck: 'Confirm your phone is network-unlocked and not restricted by a contract with a previous telecom provider.',
        devicePath: getDeviceSpecificPath(brand, 'carrier_lock'),
        expectedResult: 'Device displays "No SIM restrictions" (iPhone) or accepts third-party carrier SIMs without a network unlock code prompt.',
        ifItWorks: 'Device is fully carrier-unlocked. Continue to Step 3.',
        ifItDoesNotWork: 'If device is carrier-locked, contact your original network provider to request an official carrier unlock before installing an eSIM.',
      },
      {
        stepNumber: 3,
        title: 'Connect to a Fast, Stable Wi-Fi Network',
        whatToCheck: 'Ensure you are connected to an uninterrupted, high-speed Wi-Fi connection during installation. Avoid restrictive hotel captive portals, public Wi-Fi with firewalls, or active VPNs that block GSMA Remote SIM Provisioning (RSP) servers.',
        expectedResult: 'Device maintains a stable TLS/HTTPS connection to the carrier download server.',
        ifItWorks: 'Reliable Wi-Fi connection established. Retry scanning the QR code.',
        ifItDoesNotWork: 'If profile download succeeds, installation is complete. If download fails or times out, continue to Step 4.',
      },
      {
        stepNumber: 4,
        title: 'Enter SM-DP+ Address & Activation Code Manually',
        whatToCheck: 'If the camera scanner fails to read the QR code or produces a scan error, use manual code entry. Copy the SM-DP+ Address and 32-digit Activation Code from your confirmation email.',
        devicePath: getDeviceSpecificPath(brand, 'manual_qr'),
        expectedResult: 'Device prompts for SM-DP+ server address and code, then initiates direct profile download.',
        ifItWorks: 'Profile successfully downloaded and installed into SIM Manager. Installation complete!',
        ifItDoesNotWork: 'If manual entry returns an error like "Code no longer valid" or "Unable to complete cellular plan change", continue to Step 5.',
      },
      {
        stepNumber: 5,
        title: 'Verify Whether QR Code Was Already Used or Profile Installed',
        whatToCheck: 'Check if this eSIM profile was already downloaded or scanned on this phone or an old device. Some eSIM activation codes or QR codes may be single-use or may become invalid after activation attempts. Follow the provider\'s instructions before deleting an installed eSIM.',
        devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
        expectedResult: 'Confirm if the eSIM profile is already visible in your SIMs list.',
        ifItWorks: `If already visible in SIM list, simply toggle the eSIM line switch ON. No re-installation is required.`,
        ifItDoesNotWork: 'If the profile is missing from SIM list and the QR code is consumed/rejected, continue to Step 6.',
      },
      {
        stepNumber: 6,
        title: 'Verify Provider Account & Order Activation Status',
        whatToCheck: `Log in to ${providerName} to verify that your order has been processed, the line is activated in their backend, and the QR reservation has not timed out or been cancelled.`,
        expectedResult: 'Order status shows "Ready for Download" or "Active".',
        ifItWorks: `If order was pending, wait for activation email and retry.`,
        ifItDoesNotWork: `If order is active but download consistently fails, proceed to Step 7 (Escalate to ${providerName} Support).`,
      },
    ];

    return {
      troubleshootingPlan: steps,
      whenToEscalate: `Escalate to ${providerName} support if your phone is unlocked, connected to high-speed Wi-Fi, and EID-verified, but the QR code returns "Code no longer valid", RSP server timeout, or invalid profile error.`,
      escalationMessage: `I am unable to download and install my eSIM profile on my unlocked device over stable Wi-Fi. The installation returns an activation error. Please verify the SM-DP+ reservation state or reissue a replacement eSIM QR code/token.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 4: "Cannot activate / stuck on activating" (wont_activate)
  // --------------------------------------------------------------------------
  if (issue === 'wont_activate' || evaluation.category === 'Activation problem') {
    const steps: TroubleshootingStep[] = [
      {
        stepNumber: 1,
        title: 'Maintain Connection Over Stable Wi-Fi',
        whatToCheck: 'Keep your phone connected to reliable Wi-Fi. An "Activating" status indicates your device is completing profile initialization or awaiting network authorization.',
        expectedResult: 'Status transitions from activating to active service with carrier signal indicators.',
        ifItWorks: 'Activation completed and service is active.',
        ifItDoesNotWork: 'If line remains in an activating or inactive state, continue to Step 2.',
      },
      {
        stepNumber: 2,
        title: 'Restart Phone to Refresh SIM Profile',
        whatToCheck: 'Power off your phone completely, wait 30–60 seconds, and turn it back on to refresh the SIM profile state and initiate a new network registration attempt.',
        expectedResult: 'Phone re-initializes all SIM profiles upon boot.',
        ifItWorks: 'eSIM line initialized and active.',
        ifItDoesNotWork: 'If line is still in an activating or inactive state, continue to Step 3.',
      },
      {
        stepNumber: 3,
        title: 'Verify Account & Line Activation in Provider Portal',
        whatToCheck: `Check your ${providerName} account portal or mobile app to confirm your service status is active and no additional registration steps are pending.`,
        expectedResult: 'Provider portal confirms service is active and ready.',
        ifItWorks: 'Service verified active in portal. Restart phone to finalize connection.',
        ifItDoesNotWork: `If line remains inactive or unresolved, continue to Step 4 (Escalate).`,
      },
    ];

    return {
      troubleshootingPlan: steps,
      whenToEscalate: `Escalate to ${providerName} support if the eSIM profile is installed, the device has been restarted, and the line has not activated.`,
      escalationMessage: `My eSIM profile is installed on my device, but activation has not completed. Please check the line status and verify that network provisioning is active on my account.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 5: "Calls / SMS not working" (calls_dont_work / sms_doesnt_work)
  // --------------------------------------------------------------------------
  if (issue === 'calls_dont_work' || issue === 'sms_doesnt_work') {
    const isDataOnly =
      session.answers.plan_voice_capability === 'data_only' ||
      evaluation.id === 'data_only_plan_voice_sms_not_supported' ||
      evaluation.category === 'Plan Limitation';
    const isVoiceIncluded = session.answers.plan_voice_capability === 'voice_included';

    if (isDataOnly) {
      const steps: TroubleshootingStep[] = [
        {
          stepNumber: 1,
          title: 'Confirm Plan Type (Data-Only Profile)',
          whatToCheck: `The selected ${providerName} plan is data-only. Normal carrier voice calls and carrier SMS are not included in that plan.`,
          expectedResult: 'Confirmed plan provides cellular data only.',
          ifItWorks: 'Use internet-based calling and messaging.',
          ifItDoesNotWork: 'Check with provider if a voice-enabled plan was intended.',
        },
        {
          stepNumber: 2,
          title: 'Use Internet-Based Calling / Messaging (VoIP / App Calls)',
          whatToCheck: 'Make voice calls and send messages over your high-speed cellular data connection using internet apps such as WhatsApp, FaceTime, iMessage, Skype, Viber, Telegram, or Zoom.',
          expectedResult: 'Voice calls and messaging function normally over mobile data.',
          ifItWorks: 'Internet voice/messaging connected.',
          ifItDoesNotWork: 'Ensure mobile data is connected and active.',
        },
        {
          stepNumber: 3,
          title: 'Assign Default Voice Line to a Voice-Enabled SIM (If Dual SIM)',
          whatToCheck: `If you have a physical SIM or second eSIM that includes voice/SMS, assign that line as your Default Voice & SMS Line in SIM Manager while keeping the ${providerName} eSIM for mobile data.`,
          devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
          expectedResult: 'Default Voice Line assigned to your voice-enabled SIM.',
          ifItWorks: 'Traditional voice calls route through your secondary voice SIM.',
          ifItDoesNotWork: 'Continue using internet calling apps over eSIM data.',
        },
        {
          stepNumber: 4,
          title: `Contact ${providerName} Only if Voice Was Expected`,
          whatToCheck: `Contact ${providerName} customer support only if the purchased product was specifically expected to include cellular voice minutes and SMS.`,
          expectedResult: 'Provider confirms plan inclusions or assists with plan options.',
          ifItWorks: 'Plan details confirmed or updated.',
          ifItDoesNotWork: 'Provider support will advise available voice add-ons or plan options.',
        },
      ];

      return {
        troubleshootingPlan: steps,
        whenToEscalate: `Contact ${providerName} support only if your purchase confirmation indicates the plan was expected to include cellular voice minutes and SMS.`,
        escalationMessage: `My eSIM is active, but my current plan is listed as data-only. Please confirm whether this plan supports cellular voice calls and SMS.`,
      };
    }

    if (isVoiceIncluded) {
      const steps: TroubleshootingStep[] = [
        {
          stepNumber: 1,
          title: 'Verify Default Voice & SMS Line Assignment',
          whatToCheck: 'In Cellular / SIM Manager settings, check which line is assigned for Default Voice Line and SMS.',
          devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
          expectedResult: 'Voice calls and SMS messages are assigned to your intended phone line.',
          ifItWorks: 'Call and messaging routing restored.',
          ifItDoesNotWork: 'If line is properly assigned but calls still drop or fail, continue to Step 2.',
        },
        {
          stepNumber: 2,
          title: 'Verify VoLTE (Voice over LTE) is Enabled',
          whatToCheck: 'Ensure VoLTE is turned ON. VoLTE is required for voice calling across modern 4G/5G mobile networks.',
          devicePath: getDeviceSpecificPath(brand, 'volte'),
          expectedResult: 'Voice calls route over the 4G/5G data channel with HD voice indicator.',
          ifItWorks: 'Voice calls connect clearly over 4G/5G VoLTE.',
          ifItDoesNotWork: 'If VoLTE is enabled and calls still fail, continue to Step 3.',
        },
        {
          stepNumber: 3,
          title: `Verify Voice Routing and Call Barring with ${providerName}`,
          whatToCheck: `Contact ${providerName} customer support or check your account portal to verify that outgoing call barring is not active and your line is provisioned for voice/SMS.`,
          expectedResult: 'Provider confirms voice routing and network provisioning are active.',
          ifItWorks: 'Voice calls and SMS connect properly.',
          ifItDoesNotWork: 'Continue to Step 4 (Escalate).',
        },
      ];

      return {
        troubleshootingPlan: steps,
        whenToEscalate: `Escalate to ${providerName} support if your plan includes voice/SMS minutes, VoLTE is enabled, and incoming/outgoing calls fail with carrier network announcement.`,
        escalationMessage: `My eSIM voice plan is active and VoLTE is enabled, but voice calls and SMS are failing. Please check the voice routing and call barring status on my account.`,
      };
    }

    // Unconfirmed / Not sure plan voice capability
    const steps: TroubleshootingStep[] = [
      {
        stepNumber: 1,
        title: `Check Plan Details in ${providerName} Account / Portal`,
        whatToCheck: `Check your ${providerName} purchase confirmation or account portal to confirm whether your plan includes cellular voice minutes and SMS or is a data-only package.`,
        expectedResult: 'Plan inclusions and voice capability confirmed.',
        ifItWorks: 'If voice-enabled, proceed to Step 2. If data-only, use internet calling apps.',
        ifItDoesNotWork: 'If plan capability remains unconfirmed, continue to Step 2.',
      },
      {
        stepNumber: 2,
        title: 'Verify Default Voice Line & VoLTE Settings',
        whatToCheck: 'In Cellular / SIM Manager settings, check that Default Voice Line is assigned and VoLTE is enabled.',
        devicePath: getDeviceSpecificPath(brand, 'volte'),
        expectedResult: 'Voice line and VoLTE settings are properly enabled.',
        ifItWorks: 'Voice calls connect.',
        ifItDoesNotWork: 'If calls fail, continue to Step 3.',
      },
      {
        stepNumber: 3,
        title: `Contact ${providerName} Support`,
        whatToCheck: `Ask ${providerName} support to confirm whether your package includes cellular voice calls and SMS.`,
        expectedResult: 'Provider confirms package specifications and line status.',
        ifItWorks: 'Plan specifications clarified.',
        ifItDoesNotWork: 'Provider will advise available options.',
      },
    ];

    return {
      troubleshootingPlan: steps,
      whenToEscalate: `Contact ${providerName} support or check your account portal to verify if your plan includes cellular voice minutes and SMS.`,
      escalationMessage: `My eSIM is active, but voice calls/SMS are not connecting. Please confirm whether my plan includes cellular voice and SMS service.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 6: "Slow speed / intermittent" (slow_internet)
  // --------------------------------------------------------------------------
  if (issue === 'slow_internet') {
    const steps: TroubleshootingStep[] = [
      {
        stepNumber: 1,
        title: 'Verify Network Mode is Set to 5G / LTE (Not 2G/3G)',
        whatToCheck: 'Ensure your network mode is set to "5G Auto" or "LTE / 4G", not restricted to 2G/3G legacy bands.',
        devicePath: getDeviceSpecificPath(brand, 'network_mode'),
        expectedResult: 'Device connects to high-capacity 5G / 4G LTE frequencies.',
        ifItWorks: 'High-speed broadband rates restored.',
        ifItDoesNotWork: 'If high-speed network mode is active but speeds remain slow, continue to Step 2.',
      },
      {
        stepNumber: 2,
        title: 'Check High-Speed Quota & Fair Usage Policy (FUP) Status',
        whatToCheck: `Check your ${providerName} account balance to verify whether your daily or total high-speed bucket has been consumed, triggering fair usage throttling (e.g. slowed to 128kbps/384kbps).`,
        expectedResult: 'Account confirms unthrottled high-speed quota is available.',
        ifItWorks: 'If throttled under Fair Usage: Speeds will automatically reset at the start of the next cycle, or top up with high-speed data.',
        ifItDoesNotWork: 'If you have plenty of high-speed allowance and speeds are still sub-1Mbps, continue to Step 3.',
      },
      {
        stepNumber: 3,
        title: 'Perform 30-Second Airplane Mode Refresh / Alternate Partner Search',
        whatToCheck: 'Toggle Airplane Mode for 30 seconds to release congested cell tower sectors. On travel eSIMs, switch Network Selection from automatic to manual and try an alternate carrier partner.',
        devicePath: getDeviceSpecificPath(brand, 'network_selection'),
        expectedResult: 'Device attaches to an uncongested cell tower or alternate roaming partner.',
        ifItWorks: 'Speed and latency restored.',
        ifItDoesNotWork: `If speeds remain severely degraded across multiple locations, escalate to ${providerName} support.`,
      },
    ];

    return {
      troubleshootingPlan: steps,
      whenToEscalate: `Escalate to ${providerName} support if data quota is unexhausted and 5G/LTE is selected, but throughput remains severely throttled below 1Mbps across multiple physical locations.`,
      escalationMessage: `My eSIM data speeds are severely throttled despite unexhausted high-speed allowance. Please check if there is an active speed cap, throttling profile, or routing bottleneck on my line.`,
    };
  }

  // --------------------------------------------------------------------------
  // FLOW 7: Default / Standard Flow
  // --------------------------------------------------------------------------
  const steps: TroubleshootingStep[] = [
    {
      stepNumber: 1,
      title: 'Confirm eSIM Line Toggle is ON',
      whatToCheck: `Verify ${providerName} eSIM is turned ON in your device SIM settings.`,
      devicePath: getDeviceSpecificPath(brand, 'sim_manager'),
      expectedResult: 'eSIM profile switch is enabled and active.',
      ifItWorks: 'Line is powered on. Continue to Step 2.',
      ifItDoesNotWork: 'Turn ON the line switch and verify signal returns.',
    },
    {
      stepNumber: 2,
      title: 'Set Primary Mobile Data to eSIM',
      whatToCheck: 'Confirm mobile data is assigned to this eSIM.',
      devicePath: getDeviceSpecificPath(brand, 'mobile_data'),
      expectedResult: 'Mobile data routes through the eSIM.',
      ifItWorks: 'Data routing active. Continue to Step 3.',
      ifItDoesNotWork: 'Assign mobile data to the eSIM.',
    },
    {
      stepNumber: 3,
      title: `Verify APN is set to "${defaultApn}"`,
      whatToCheck: `Check APN under Cellular Data Network.`,
      devicePath: getDeviceSpecificPath(brand, 'apn'),
      expectedResult: `APN matches "${defaultApn}".`,
      copyableValue: defaultApn,
      copyableLabel: 'APN',
      ifItWorks: 'APN configured properly.',
      ifItDoesNotWork: 'Update APN and restart device.',
    },
    {
      stepNumber: 4,
      title: 'Perform Full Device Restart (60 Seconds)',
      whatToCheck: 'Turn off your phone completely, wait 60 seconds, and turn back on.',
      expectedResult: 'Device re-attaches to network with clean connection.',
      ifItWorks: 'Connectivity restored.',
      ifItDoesNotWork: `If issues persist, contact ${providerName} support.`,
    },
  ];

  return {
    troubleshootingPlan: steps,
    whenToEscalate: `Escalate to ${providerName} support if standard device verification steps do not restore service.`,
    escalationMessage: `My eSIM profile is active and configured correctly on my device, but I am experiencing connection issues. Please check the network registration and provisioning status for my line.`,
  };
}
