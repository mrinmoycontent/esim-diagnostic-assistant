import {
  ArrivalChecklistItem,
  DeviceBrand,
  ReturnHomeStep,
  TravelDurationOption,
  TravelGuideStep,
  TravelOS,
  TravelTripDetails,
  TravelTroubleshootingScenario,
} from '../types';
import { getCountryName } from './countriesData';
import { ESIM_PROVIDERS } from './providerData';

export interface TravelProviderSelectOption {
  id: string;
  label: string;
}

const KNOWN_TRAVEL_PROVIDERS: TravelProviderSelectOption[] = ESIM_PROVIDERS.filter(
  (p) => p.regionCategory === 'travel'
).map((p) => ({
  id: p.id,
  label: p.providerName,
}));

export const TRAVEL_PROVIDER_OPTIONS: TravelProviderSelectOption[] = [
  ...KNOWN_TRAVEL_PROVIDERS,
  { id: 'other', label: 'Other Provider' },
  { id: 'not_decided', label: 'Not Decided Yet' },
];

export function getTravelProviderInfo(trip: TravelTripDetails): {
  displayName: string;
  possessiveName: string;
  isNamed: boolean;
} {
  const providerId = trip.travelProviderId || 'not_decided';
  if (providerId === 'not_decided') {
    return {
      displayName: 'Not Decided Yet',
      possessiveName: 'your travel eSIM provider’s',
      isNamed: false,
    };
  }
  if (providerId === 'other') {
    const custom = trip.customProviderName?.trim();
    if (custom) {
      return {
        displayName: custom,
        possessiveName: `${custom}’s`,
        isNamed: true,
      };
    }
    return {
      displayName: 'Other Provider',
      possessiveName: 'your travel eSIM provider’s',
      isNamed: false,
    };
  }
  const matched = KNOWN_TRAVEL_PROVIDERS.find((p) => p.id === providerId);
  if (matched) {
    return {
      displayName: matched.label,
      possessiveName: `${matched.label}’s`,
      isNamed: true,
    };
  }
  return {
    displayName: 'Not Decided Yet',
    possessiveName: 'your travel eSIM provider’s',
    isNamed: false,
  };
}

export const TRAVEL_DURATION_OPTIONS: {
  id: TravelDurationOption;
  label: string;
  hint: string;
}[] = [
  { id: '1-3_days', label: '1–3 days', hint: 'Short trip or weekend' },
  { id: '4-7_days', label: '4–7 days', hint: 'One week stay' },
  { id: '1-2_weeks', label: '1–2 weeks', hint: 'Standard holiday or work trip' },
  { id: '2-4_weeks', label: '2–4 weeks', hint: 'Extended stay' },
  { id: '1_plus_month', label: '1+ month', hint: 'Long-term travel or remote work' },
  { id: 'custom', label: 'Custom duration', hint: 'Enter exact number of days' },
];

export function getDurationLabel(
  duration: TravelDurationOption,
  customDays?: string
): string {
  if (duration === 'custom') {
    const num = Number(customDays);
    if (customDays && !Number.isNaN(num) && num > 0) {
      return `${num} ${num === 1 ? 'day' : 'days'}`;
    }
    return 'Custom duration';
  }
  return TRAVEL_DURATION_OPTIONS.find((o) => o.id === duration)?.label || 'Trip';
}

export function getDisplayModelName(trip: TravelTripDetails): string {
  if (
    trip.customModel &&
    trip.customModel.trim().length > 0 &&
    (trip.deviceModel.toLowerCase().includes('other') ||
      trip.deviceModel.toLowerCase().includes('custom') ||
      !trip.deviceModel)
  ) {
    return trip.customModel.trim();
  }
  return trip.deviceModel || (trip.os === 'ios' ? 'iPhone' : 'Android smartphone');
}

interface OsMenuPaths {
  esimMenu: string;
  modelCheck: string;
  carrierLockCheck: string;
  addEsim: string;
  selectDataLine: string;
  dataSwitchingToggleName: string;
  dataSwitchingToggle: string;
  dataRoamingLine: string;
  voiceLineSetting: string;
  networkSelection: string;
  apnSettings: string;
  removeActionLabel: string;
  removeOrToggleEsim: string;
}

export function getOsMenuPaths(os: TravelOS, brand: DeviceBrand): OsMenuPaths {
  if (os === 'ios' || brand === 'apple') {
    return {
      esimMenu: 'Settings > Cellular (or Mobile Service)',
      modelCheck: 'Settings > General > About > Model Number',
      carrierLockCheck: 'Settings > General > About > Carrier Lock',
      addEsim: 'Settings > Cellular > Add eSIM (QR code or Manual Details)',
      selectDataLine: 'Settings > Cellular > Cellular Data',
      dataSwitchingToggleName: 'Allow Cellular Data Switching',
      dataSwitchingToggle: 'Settings > Cellular > Cellular Data > Allow Cellular Data Switching (OFF)',
      dataRoamingLine: 'Settings > Cellular > [Travel eSIM] > Data Roaming',
      voiceLineSetting: 'Settings > Cellular > Default Voice Line',
      networkSelection: 'Settings > Cellular > [Travel eSIM] > Network Selection',
      apnSettings: 'Settings > Cellular > [Travel eSIM] > Cellular Data Network',
      removeActionLabel: 'Delete eSIM',
      removeOrToggleEsim: 'Settings > Cellular > [Travel eSIM] > Turn On This Line / Delete eSIM',
    };
  }

  if (brand === 'samsung') {
    return {
      esimMenu: 'Settings > Connections > SIM manager',
      modelCheck: 'Settings > About phone > Model name / Model number',
      carrierLockCheck: 'Settings > Connections > More connection settings (or confirm with your home carrier)',
      addEsim: 'Settings > Connections > SIM manager > Add eSIM',
      selectDataLine: 'Settings > Connections > SIM manager > Mobile data',
      dataSwitchingToggleName: 'Data switching',
      dataSwitchingToggle: 'Settings > Connections > SIM manager > Data switching (OFF)',
      dataRoamingLine: 'Settings > Connections > Mobile networks > Data roaming',
      voiceLineSetting: 'Settings > Connections > SIM manager > Calls & Messages',
      networkSelection: 'Settings > Connections > Mobile networks > Network operators',
      apnSettings: 'Settings > Connections > Mobile networks > Access Point Names',
      removeActionLabel: 'Remove',
      removeOrToggleEsim: 'Settings > Connections > SIM manager > [Travel eSIM] > Toggle OFF or Remove',
    };
  }

  if (brand === 'google') {
    return {
      esimMenu: 'Settings > Network & internet > SIMs',
      modelCheck: 'Settings > About phone > Model',
      carrierLockCheck: 'Settings > About phone > SIM status (or confirm unlock status with your home carrier)',
      addEsim: 'Settings > Network & internet > SIMs > Add SIM > Set up an eSIM',
      selectDataLine: 'Settings > Network & internet > SIMs > [Travel eSIM] > Mobile data',
      dataSwitchingToggleName: 'Automatically switch data',
      dataSwitchingToggle: 'Settings > Network & internet > SIMs > Automatically switch data (OFF)',
      dataRoamingLine: 'Settings > Network & internet > SIMs > [Travel eSIM] > Roaming',
      voiceLineSetting: 'Settings > Network & internet > SIMs > Calls preference & SMS preference',
      networkSelection: 'Settings > Network & internet > SIMs > [Travel eSIM] > Automatically select network',
      apnSettings: 'Settings > Network & internet > SIMs > [Travel eSIM] > Access Point Names',
      removeActionLabel: 'Erase SIM',
      removeOrToggleEsim: 'Settings > Network & internet > SIMs > [Travel eSIM] > Use SIM (OFF) or Erase SIM',
    };
  }

  return {
    esimMenu: 'Settings > Network & internet (or SIM cards & mobile networks)',
    modelCheck: 'Settings > About phone > Model',
    carrierLockCheck: 'Settings > About phone > SIM status (or confirm with your original carrier)',
    addEsim: 'Settings > Network & internet > SIMs > Add eSIM / Download a SIM',
    selectDataLine: 'Settings > Network & internet > SIMs > Mobile data (select Travel eSIM)',
    dataSwitchingToggleName: 'Auto data switching',
    dataSwitchingToggle: 'Settings > Network & internet > SIMs > Auto data switching (OFF)',
    dataRoamingLine: 'Settings > Network & internet > SIMs > [Travel eSIM] > Roaming',
    voiceLineSetting: 'Settings > Network & internet > SIMs > Preferred SIM for Calls & SMS',
    networkSelection: 'Settings > Network & internet > SIMs > [Travel eSIM] > Network operators',
    apnSettings: 'Settings > Network & internet > SIMs > [Travel eSIM] > Access Point Names (APN)',
    removeActionLabel: 'Erase eSIM',
    removeOrToggleEsim: 'Settings > Network & internet > SIMs > [Travel eSIM] > Disable or Erase eSIM',
  };
}

export function generatePersonalizedSetupGuide(trip: TravelTripDetails): TravelGuideStep[] {
  const homeCountry = getCountryName(trip.homeCountryCode) || 'your home country';
  const destination = getCountryName(trip.destinationCountryCode) || 'your destination';
  const modelName = getDisplayModelName(trip);
  const paths = getOsMenuPaths(trip.os, trip.deviceBrand);
  const durationLabel = getDurationLabel(trip.duration, trip.customDurationDays);
  const isIos = trip.os === 'ios';
  const provider = getTravelProviderInfo(trip);
  const providerRef = provider.isNamed ? provider.displayName : 'your travel eSIM provider';
  const providerPossessive = provider.possessiveName;

  const durationNote =
    trip.duration === '1_plus_month' || trip.duration === '2-4_weeks'
      ? `For a ${durationLabel} trip to ${destination}, confirm ${providerPossessive} plan validity window and whether top-ups are supported without reinstalling. Remember that installing the profile before departure is separate from activating the plan or starting its validity period—always follow ${providerPossessive} specific activation timing instructions.`
      : `For a ${durationLabel} stay in ${destination}, note that installing a travel eSIM before departure and activating it (or starting plan validity) are different things. Check ${providerPossessive} instructions to see when validity begins before you install or switch lines.`;

  const installItems: string[] = [];
  if (trip.hasTravelEsim === 'yes') {
    installItems.push(
      `Locate the QR code, in-app setup option, or manual activation details supplied by ${providerRef}.`,
      `Install the travel eSIM on your ${modelName} over stable Wi-Fi before leaving ${homeCountry} only if ${providerPossessive} setup instructions support pre-departure installation.`,
      `Label the new profile clearly (for example, "Travel – ${destination}") so you can easily distinguish it from your primary ${homeCountry} SIM.`,
      `Do not activate the plan or switch your mobile data line to the travel eSIM before landing in ${destination} unless ${providerPossessive} instructions specifically advise doing so.`
    );
  } else if (trip.hasTravelEsim === 'no') {
    installItems.push(
      `Review ${providerPossessive} plans covering ${destination} for ${durationLabel}, and check whether the plan is data-only or includes voice/SMS.`,
      `After purchasing, install the eSIM profile over stable Wi-Fi in ${homeCountry} before departure only when ${providerPossessive} instructions support pre-trip installation.`,
      `Keep an offline copy of your activation details, and do not activate or switch mobile data to the travel eSIM before landing in ${destination} unless ${providerPossessive} instructions explicitly allow it.`
    );
  } else {
    installItems.push(
      `Check ${paths.esimMenu} on your ${modelName} to see whether a travel eSIM is already installed before purchasing a new plan from ${providerRef}.`,
      `When ready to install before leaving ${homeCountry}, use stable Wi-Fi and follow ${providerPossessive} exact pre-departure installation instructions.`,
      `Label the profile "Travel – ${destination}", and avoid activating or switching to the travel eSIM before arriving in ${destination} unless ${providerPossessive} instructions permit it.`
    );
  }

  const compatibilityItems = isIos
    ? [
        `Open the Phone dialer on your ${modelName} and dial *#06#. If a 32-digit EID number is displayed, the hardware supports eSIM.`,
        `Open ${paths.esimMenu} and confirm that "Add eSIM" is available.`,
        `Check your exact iPhone model identifier at ${paths.modelCheck} and verify it against Apple’s official eSIM documentation and ${providerPossessive} supported-device list.`,
        `Regional hardware warning: iPhone SIM hardware configurations vary by sales region and exact model variant—some regional models are eSIM-only, some include one physical SIM tray plus eSIM, and certain variants sold in regions such as Mainland China (and some Hong Kong or Macau models) use dual physical SIM trays without eSIM support.`,
      ]
    : [
        `Open the Phone dialer on your ${modelName} and dial *#06#. If a 32-digit EID number is shown, the device hardware supports eSIM.`,
        `Check ${paths.addEsim} to verify the eSIM setup menu is present on your device.`,
        `Check your exact model variant at ${paths.modelCheck} and confirm compatibility against your manufacturer’s official documentation and ${providerPossessive} compatibility list.`,
        `Regional & software warning: Android eSIM availability varies by country of purchase, carrier-branded hardware, and OS software build—even devices sharing the same model name may differ in eSIM support.`,
      ];

  const dataLineItems = isIos
    ? [
        `Wait until you have landed in ${destination} before selecting your travel eSIM for Cellular Data, unless ${providerPossessive} official instructions explicitly allow switching earlier.`,
        `Note that installing the eSIM before departure and activating it (or starting plan validity) are separate actions—follow ${providerPossessive} specific activation steps.`,
        `After arrival in ${destination}, open ${paths.selectDataLine} and choose your Travel eSIM ("Travel – ${destination}") as the active Cellular Data line.`,
        `Switch OFF "${paths.dataSwitchingToggleName}" at ${paths.dataSwitchingToggle} so iOS does not fall back to your primary ${homeCountry} SIM for cellular data.`,
      ]
    : [
        `Wait until you have landed in ${destination} before switching Mobile Data to your travel eSIM, unless ${providerPossessive} official instructions explicitly allow switching earlier.`,
        `Remember that installing the eSIM before departure and activating it (or starting plan validity) are separate steps—follow ${providerPossessive} specific activation timing instructions.`,
        `After arrival in ${destination}, open ${paths.selectDataLine} and select your Travel eSIM ("Travel – ${destination}") as the active Mobile Data line.`,
        `Switch OFF "${paths.dataSwitchingToggleName}" at ${paths.dataSwitchingToggle} (if present on your ${modelName}) so Android does not automatically fall back to your primary ${homeCountry} SIM.`,
      ];

  const roamingItems = isIos
    ? [
        `Before changing any roaming toggle, confirm you have opened the settings for your Travel eSIM line (not your primary ${homeCountry} SIM) and check ${providerPossessive} setup instructions.`,
        `Configure Data Roaming on your Travel eSIM exactly as instructed by ${providerRef} for ${destination}.`,
        `Keep Data Roaming switched OFF on your primary ${homeCountry} SIM while in ${destination}.`,
        `Important billing limit: Disabling Data Roaming on your primary SIM does not guarantee zero international roaming charges—voice calls, incoming calls, SMS, voicemail, or carrier-specific daily roaming passes may still incur charges. Check your ${homeCountry} carrier’s international roaming policy.`,
      ]
    : [
        `Before changing any roaming setting, verify which SIM line you are editing on your ${modelName} and check ${providerPossessive} official instructions for ${destination}.`,
        `Configure Roaming / Data roaming on your Travel eSIM according to ${providerPossessive} instructions (some Android phones display roaming per SIM while others show a shared mobile network roaming setting—confirm your primary SIM is not using roaming data).`,
        `Keep Data Roaming switched OFF on your primary ${homeCountry} SIM wherever your device provides per-SIM controls.`,
        `Important billing limit: Turning off Data Roaming on your primary SIM does not guarantee zero international roaming charges—calls, incoming calls, SMS, voicemail, or carrier-specific daily roaming passes may still apply. Check your ${homeCountry} carrier’s roaming policy.`,
      ];

  const primaryLineItems = isIos
    ? [
        `Keep your primary ${homeCountry} SIM line turned ON only if you need to receive SMS (such as banking verification codes) or calls and understand your home carrier’s international voice, SMS, and daily pass charges.`,
        `Set ${paths.voiceLineSetting} to your Primary SIM if your travel eSIM plan from ${providerRef} is data-only.`,
        `Use internet-based calling and messaging apps (such as WhatsApp, FaceTime Audio, or Signal) over your travel eSIM data instead of standard cellular voice calls.`,
        `Warning before disabling your primary SIM: Turning off your primary line in ${paths.esimMenu} will prevent regular phone calls, SMS, banking verification (2FA) codes, and voicemail on your ${homeCountry} number, and may affect iMessage and FaceTime registration for that phone number depending on carrier and device configuration.`,
      ]
    : [
        `Keep your primary ${homeCountry} SIM turned ON only if you need to receive SMS (such as banking verification codes) or calls and have confirmed your home carrier’s international voice, SMS, and daily pass rates.`,
        `Set ${paths.voiceLineSetting} to your Primary SIM if your travel eSIM plan from ${providerRef} is data-only.`,
        `Use internet-based calling and messaging apps (such as WhatsApp, Google Meet, or Signal) over your travel eSIM data to avoid international cellular voice charges.`,
        `Warning before disabling your primary SIM: Turning off your primary SIM in ${paths.esimMenu} will stop regular calls, SMS, banking verification (2FA) codes, and carrier voicemail on your ${homeCountry} number until you turn it back on.`,
      ];

  const costProtectionItems = isIos
    ? [
        `Understand the scope first: Turning Data Roaming OFF on your Primary (${homeCountry}) SIM blocks roaming mobile data, but it does NOT guarantee zero international roaming charges. Outgoing or incoming calls, SMS/MMS, voicemail checks, and carrier-specific daily roaming passes may still incur fees—check your ${homeCountry} carrier’s roaming policy before departure.`,
        `Turn Data Roaming OFF on your Primary (${homeCountry}) SIM and keep Cellular Data set exclusively to your Travel eSIM.`,
        `Turn OFF "${paths.dataSwitchingToggleName}" at ${paths.dataSwitchingToggle}.`,
        `Optionally turn OFF Wi-Fi Assist (Settings > Cellular > Wi-Fi Assist) if you want stricter control over when your iPhone uses cellular data on weak Wi-Fi.`,
        `Before changing roaming settings or disabling your primary SIM line: If your ${homeCountry} carrier triggers a daily roaming pass on any network activity and you consider turning your primary SIM OFF in ${destination}, note that disabling it will block calls, SMS, banking verification codes, and voicemail on that line, and can affect iMessage and FaceTime availability for your phone number depending on carrier and device configuration.`,
      ]
    : [
        `Understand the scope first: Turning Data Roaming OFF on your Primary (${homeCountry}) SIM blocks roaming mobile data, but it does NOT guarantee zero international roaming charges. Outgoing or incoming calls, SMS/MMS, voicemail, and carrier-specific daily roaming passes may still incur charges—review your ${homeCountry} carrier’s policy before traveling.`,
        `Keep Data Roaming OFF on your Primary (${homeCountry}) SIM and confirm Mobile Data is set exclusively to your Travel eSIM.`,
        `Turn OFF "${paths.dataSwitchingToggleName}" at ${paths.dataSwitchingToggle} (when available on your ${modelName}).`,
        trip.deviceBrand === 'google'
          ? `Optional Android setting: Review Adaptive Connectivity (Settings > Network & internet > Adaptive connectivity) if you want manual control over network switching.`
          : `Optional Android setting: Check Wi-Fi settings (such as "Switch to mobile data" if shown on your ${modelName}) if you want stricter control over mobile data usage.`,
        `Before changing roaming settings or disabling your primary SIM: If your ${homeCountry} carrier charges daily passes on any primary-line activity and you consider turning off your primary SIM in ${destination}, remember that disabling it stops regular calls, SMS, banking verification codes, and carrier voicemail on your ${homeCountry} number.`,
      ];

  const arrivalTroubleshootingItems = [
    `After landing in ${destination}, turn OFF Airplane Mode and wait 2–5 minutes for your ${modelName} to register on a local network.`,
    `If you still have no connection, toggle Airplane Mode ON for 30 seconds and back OFF, or restart your ${modelName}.`,
    `Verify that your Travel eSIM line is turned ON, selected for ${isIos ? 'Cellular Data' : 'Mobile Data'}, and configured for Data Roaming according to ${providerPossessive} instructions.`,
    `Optional (only when supported by your device and carrier): If automatic registration does not work and ${providerPossessive} instructions recommend it, open ${paths.networkSelection} to check whether manual network selection is available. Do not change this setting unnecessarily.`,
    `Optional (only when supported by your device and carrier): If signal bars appear without internet access, check ${paths.apnSettings} only if ${providerPossessive} instructions specify an APN and your device allows editing it. Avoid altering APN fields unless instructed by ${providerRef}.`,
  ];

  return [
    {
      id: 'step-compatibility',
      stepNumber: 1,
      phase: 'Before Departure',
      title: `Check ${modelName} eSIM compatibility`,
      summary: `Verify that your exact ${modelName} hardware variant supports eSIM before buying or installing a plan from ${providerRef}.`,
      devicePath: isIos
        ? 'Dial *#06# (check EID) · Settings > Cellular > Add eSIM'
        : `Dial *#06# (check EID) · ${paths.addEsim}`,
      actionItems: compatibilityItems,
      importantNote: isIos
        ? `Never assume compatibility from the marketing model name alone—iPhone SIM hardware differs by sales region. Verify your exact model number against Apple’s official documentation and ${providerPossessive} compatibility list.`
        : `Hardware and carrier firmware vary by region and software version. Confirm your exact ${modelName} variant against the manufacturer’s official specs and ${providerPossessive} compatibility list.`,
    },
    {
      id: 'step-carrier-unlock',
      stepNumber: 2,
      phase: 'Before Departure',
      title: 'Confirm your phone is carrier-unlocked',
      summary: `A carrier-locked ${modelName} from ${homeCountry} cannot use a travel eSIM from ${providerRef}.`,
      devicePath: paths.carrierLockCheck,
      actionItems: isIos
        ? [
            `Open ${paths.carrierLockCheck}.`,
            `Confirm it reads "No SIM restrictions". If it says "SIM locked", contact your home carrier in ${homeCountry} to request an unlock before travel.`,
            `Ensure iOS is up to date so carrier settings and eSIM setup prompts work reliably.`,
          ]
        : [
            `Check ${paths.carrierLockCheck} or review your carrier account/purchase documentation to confirm the device is network-unlocked.`,
            `If you bought your ${modelName} on a carrier installment plan in ${homeCountry}, confirm directly with your carrier that no SIM lock is active.`,
            `Do not purchase a non-refundable travel eSIM until you are certain the phone is unlocked.`,
          ],
    },
    {
      id: 'step-install-before-departure',
      stepNumber: 3,
      phase: 'Before Departure',
      title: 'Install the travel eSIM before departure (when supported)',
      summary: `Installing over stable Wi-Fi in ${homeCountry} can be convenient when ${providerRef} supports pre-departure installation—without activating the plan early.`,
      devicePath: paths.addEsim,
      actionItems: installItems,
      importantNote: durationNote,
    },
    {
      id: 'step-select-data-line',
      stepNumber: 4,
      phase: 'Device Configuration',
      title: 'Select the travel eSIM for mobile data (after arrival)',
      summary: `Once you arrive in ${destination}, route mobile data through your travel eSIM from ${providerRef} according to its activation instructions.`,
      devicePath: paths.selectDataLine,
      actionItems: dataLineItems,
      importantNote: `Do not activate or switch mobile data to your travel eSIM before landing in ${destination} unless ${providerPossessive} official instructions specifically allow pre-arrival activation.`,
    },
    {
      id: 'step-configure-roaming',
      stepNumber: 5,
      phase: 'Device Configuration',
      title: `Configure data roaming per ${providerPossessive} instructions`,
      summary: `Set Data Roaming on each SIM line carefully based on ${providerPossessive} guidance and your ${homeCountry} carrier’s rules.`,
      devicePath: paths.dataRoamingLine,
      actionItems: roamingItems,
      importantNote: `Warning before changing roaming settings: Double-check which SIM line you are editing before toggling Data Roaming. Disabling Data Roaming on your primary SIM does not prevent charges from calls, SMS, voicemail, or carrier roaming passes—check your ${homeCountry} carrier’s policy.`,
    },
    {
      id: 'step-keep-primary-calls-sms',
      stepNumber: 6,
      phase: 'Device Configuration',
      title: 'Keep your primary SIM available for calls & SMS (where appropriate)',
      summary: `Dual-SIM standby can let you keep your ${homeCountry} number reachable while using travel eSIM data, provided you understand potential home-carrier charges.`,
      devicePath: paths.voiceLineSetting,
      actionItems: primaryLineItems,
      importantNote: `Check your ${homeCountry} carrier’s policy before traveling: keeping your primary SIM active can still result in charges for incoming or outgoing calls, SMS, voicemail, or automatic daily roaming passes even when primary Data Roaming is OFF.`,
    },
    {
      id: 'step-avoid-roaming-charges',
      stepNumber: 7,
      phase: 'Cost Protection',
      title: 'How to avoid unexpected roaming charges',
      summary: `Review these ${isIos ? 'iOS' : 'Android'} safeguards and carrier-policy caveats to reduce the risk of surprise bills from your ${homeCountry} carrier in ${destination}.`,
      devicePath: paths.dataSwitchingToggle,
      actionItems: costProtectionItems,
      importantNote: isIos
        ? `Warning before disabling your primary SIM or changing roaming settings: Turning off your primary SIM stops calls, SMS, banking verification codes, and voicemail, and may affect iMessage and FaceTime availability for your number depending on carrier and device configuration. Always check your ${homeCountry} carrier’s roaming policy.`
        : `Warning before disabling your primary SIM or changing roaming settings: Turning off your primary SIM stops calls, SMS, banking verification codes, and carrier voicemail on your ${homeCountry} number. Always check your ${homeCountry} carrier’s international roaming policy.`,
    },
    {
      id: 'step-troubleshoot-arrival',
      stepNumber: 8,
      phase: 'After Landing',
      title: `Troubleshoot connectivity after arriving in ${destination}`,
      summary: `Follow these ordered checks if your ${modelName} does not connect smoothly after landing in ${destination}.`,
      devicePath: paths.networkSelection,
      actionItems: arrivalTroubleshootingItems,
      importantNote: `Manual network selection and APN editing are optional steps available only when supported by your device and carrier. Follow ${providerPossessive} instructions and avoid changing these settings unnecessarily.`,
    },
  ];
}

export function getArrivalChecklistItems(
  os: TravelOS,
  brand: DeviceBrand,
  trip?: TravelTripDetails
): ArrivalChecklistItem[] {
  const paths = getOsMenuPaths(os, brand);
  const isIos = os === 'ios';
  const providerPossessive = trip
    ? getTravelProviderInfo(trip).possessiveName
    : 'your travel eSIM provider’s';

  return [
    {
      id: 'travel_esim_installed',
      title: 'Travel eSIM installed',
      description: 'Confirm your travel eSIM profile appears in your device SIM list (not stuck on an installation error).',
      devicePath: paths.esimMenu,
      relatedTroubleshootingId: 'unable_to_activate',
    },
    {
      id: 'travel_esim_enabled',
      title: 'Travel eSIM enabled',
      description: `After landing, confirm the travel eSIM line toggle is switched ON in line with ${providerPossessive} activation instructions.`,
      devicePath: paths.esimMenu,
      relatedTroubleshootingId: 'travel_esim_no_service',
    },
    {
      id: 'correct_data_line_selected',
      title: 'Correct mobile data line selected',
      description: `Set ${isIos ? 'Cellular Data' : 'Mobile Data'} to your Travel eSIM and turn OFF "${paths.dataSwitchingToggleName}" (if shown).`,
      devicePath: paths.selectDataLine,
      relatedTroubleshootingId: 'mobile_data_not_working',
    },
    {
      id: 'roaming_settings_checked',
      title: 'Roaming settings checked',
      description: `Verify Data Roaming matches ${providerPossessive} instructions on the Travel eSIM and is OFF on your Primary SIM (note: calls, SMS, voicemail, or carrier passes may still incur charges).`,
      devicePath: paths.dataRoamingLine,
      relatedTroubleshootingId: 'roaming_not_working',
    },
    {
      id: 'network_selection_checked',
      title: 'Network selection checked',
      description: 'Confirm your travel eSIM has connected to a local carrier. Manual network selection is optional and only needed if automatic registration fails and your device/carrier supports it.',
      devicePath: paths.networkSelection,
      relatedTroubleshootingId: 'no_network_after_arrival',
    },
    {
      id: 'internet_connectivity_tested',
      title: 'Internet connectivity tested',
      description: 'Turn Wi-Fi OFF temporarily and open a webpage or maps app to verify live cellular data works.',
      devicePath: 'Turn Wi-Fi OFF temporarily & load a webpage',
      relatedTroubleshootingId: 'mobile_data_not_working',
    },
  ];
}

export function generateReturningHomeGuide(trip: TravelTripDetails): ReturnHomeStep[] {
  const homeCountry = getCountryName(trip.homeCountryCode) || 'your home country';
  const destination = getCountryName(trip.destinationCountryCode) || 'your destination';
  const paths = getOsMenuPaths(trip.os, trip.deviceBrand);
  const modelName = getDisplayModelName(trip);
  const isIos = trip.os === 'ios';
  const provider = getTravelProviderInfo(trip);
  const providerRef = provider.isNamed ? provider.displayName : 'your travel eSIM provider';

  return [
    {
      id: 'return_switch_data',
      stepNumber: 1,
      title: `Switch mobile data back to your Primary (${homeCountry}) SIM`,
      description: `Once you land back in ${homeCountry}, restore your primary carrier as the active ${isIos ? 'Cellular Data' : 'Mobile Data'} line.`,
      devicePath: paths.selectDataLine,
      bulletPoints: [
        `If you turned your Primary SIM OFF during your trip to ${destination}, turn it back ON first in ${paths.esimMenu}.`,
        `Open ${paths.selectDataLine} and select your Primary SIM.`,
        `Verify ${paths.voiceLineSetting} is set back to your Primary SIM for calls and text messages.`,
        ...(isIos
          ? [
              `If your Primary SIM was disabled abroad, check Settings > Messages and Settings > FaceTime to confirm your ${homeCountry} phone number is active again.`,
            ]
          : []),
      ],
    },
    {
      id: 'return_review_roaming',
      stepNumber: 2,
      title: 'Review Data Roaming & network settings',
      description: 'Review temporary travel settings before normal domestic use in your home country.',
      devicePath: paths.dataRoamingLine,
      bulletPoints: [
        `Confirm which SIM line you are editing before changing any roaming toggle, and turn Data Roaming OFF on your Travel eSIM.`,
        `Review Data Roaming on your Primary SIM according to your ${homeCountry} carrier’s guidance.`,
        `If you used optional manual network selection while in ${destination} (where supported), switch Network Selection back to Automatic on your active line.`,
      ],
    },
    {
      id: 'return_manage_travel_esim',
      stepNumber: 3,
      title: 'Safely disable or remove the travel eSIM',
      description: `Decide whether to turn off the travel eSIM or remove it permanently based on ${provider.possessiveName} plan rules.`,
      devicePath: paths.removeOrToggleEsim,
      bulletPoints: [
        `Safest default option: Turn the Travel eSIM line OFF without deleting it if ${providerRef} supports reusing or topping up the same eSIM for future trips.`,
        `Only choose "${paths.removeActionLabel}" if the plan is single-use, fully expired, and you are sure you will not need it again.`,
        `Keep your stored eSIM profiles organized on your ${modelName} if you travel often.`,
      ],
      caution:
        'Do not delete a travel eSIM if you still have remaining validity or plan to top it up—many travel eSIM profiles cannot be re-scanned or reinstalled once removed.',
    },
    {
      id: 'return_verify_service',
      stepNumber: 4,
      title: 'Verify domestic calls, SMS, and mobile data',
      description: `Confirm your ${modelName} has cleanly re-registered on your home network in ${homeCountry}.`,
      devicePath: 'Toggle Airplane Mode ON for 15 seconds, then OFF',
      bulletPoints: [
        `Toggle Airplane Mode ON for 15 seconds and back OFF to refresh registration with your home carrier.`,
        `Temporarily disable Wi-Fi and load a webpage to confirm primary mobile data works.`,
        `Place a quick test call or send a text to confirm voice, SMS, and voicemail service are operating normally.`,
      ],
    },
  ];
}

export function getTravelTroubleshootingScenarios(
  trip: TravelTripDetails
): TravelTroubleshootingScenario[] {
  const destination = getCountryName(trip.destinationCountryCode) || 'your destination';
  const homeCountry = getCountryName(trip.homeCountryCode) || 'your home country';
  const paths = getOsMenuPaths(trip.os, trip.deviceBrand);
  const modelName = getDisplayModelName(trip);
  const isIos = trip.os === 'ios';
  const provider = getTravelProviderInfo(trip);
  const providerRef = provider.isNamed ? provider.displayName : 'your travel eSIM provider';
  const providerPossessive = provider.possessiveName;

  return [
    {
      id: 'no_network_after_arrival',
      title: 'No network after arrival',
      shortDescription: `Phone has not connected to a local carrier after landing in ${destination}.`,
      severity: 'High',
      likelyCauses: [
        'Initial international network registration can take 2–5 minutes after disabling Airplane Mode.',
        'Travel eSIM line is installed but still switched OFF.',
        'Automatic network selection has not yet attached to a supported local network.',
        'Indoor airport structures or underground arrival areas are attenuating cellular signal.',
      ],
      steps: [
        {
          title: 'Reset cellular radio',
          detail: `Turn Airplane Mode ON for 30 seconds, then OFF. Wait 2–3 minutes outdoors or near a terminal window in ${destination}.`,
        },
        {
          title: 'Confirm the Travel eSIM line is enabled',
          detail: `Verify the travel eSIM line toggle is switched ON after landing in ${destination}.`,
          devicePath: paths.esimMenu,
        },
        {
          title: 'Optional: Check manual network selection (only if supported)',
          detail: `Manual network selection is optional and available only when supported by your ${modelName} and ${providerRef}. Follow ${providerPossessive} instructions before disabling Automatic network selection, and do not change it unnecessarily.`,
          devicePath: paths.networkSelection,
        },
        {
          title: 'Restart the smartphone',
          detail: `Fully power off and restart your ${modelName} to clear stale radio registration cache.`,
        },
      ],
      providerCheckNote: `Check ${providerPossessive} app or confirmation email for current setup steps and supported networks in ${destination}, as network availability depends on the provider and local agreements.`,
    },
    {
      id: 'travel_esim_no_service',
      title: 'Travel eSIM showing No Service',
      shortDescription: 'Status bar shows No Service, SOS Only, or zero signal bars on the travel eSIM line.',
      severity: 'High',
      likelyCauses: [
        `The eSIM plan may not include coverage for ${destination}.`,
        'The plan validity window has not started yet or has already expired.',
        'Data Roaming is not set according to your travel eSIM provider’s instructions.',
        'Device is carrier-locked or needs a network mode check (when supported).',
      ],
      steps: [
        {
          title: 'Confirm country coverage and plan status',
          detail: `Log into ${providerPossessive} app or portal over Wi-Fi to confirm ${destination} is covered and that your plan is active.`,
        },
        {
          title: 'Review Data Roaming for the Travel eSIM (verify line first)',
          detail: `Before changing roaming settings, confirm you are editing the Travel eSIM line (not your primary ${homeCountry} SIM), then match ${providerPossessive} Data Roaming instructions.`,
          devicePath: paths.dataRoamingLine,
        },
        {
          title: 'Optional: Test 4G / LTE network mode (if available)',
          detail: 'If your device offers a preferred network mode setting, temporarily testing 4G/LTE can help where 5G roaming is unavailable.',
          devicePath: paths.esimMenu,
        },
        {
          title: 'Optional: Manual network selection (if supported)',
          detail: `Only if instructed by ${providerRef} and supported by your device/carrier, disable Automatic selection to pick a listed partner network. Do not change this setting unnecessarily.`,
          devicePath: paths.networkSelection,
        },
      ],
      providerCheckNote: `Do not delete your travel eSIM to "reinstall" it unless ${providerRef} explicitly instructs you to—many eSIM profiles can only be installed once.`,
    },
    {
      id: 'mobile_data_not_working',
      title: 'Mobile data not working',
      shortDescription: 'Signal bars are visible on the travel eSIM, but websites, maps, and apps will not load.',
      severity: 'High',
      likelyCauses: [
        `${isIos ? 'Cellular Data' : 'Mobile Data'} is still assigned to your Primary SIM instead of the Travel eSIM.`,
        'Data Roaming does not match your travel eSIM provider’s requirement.',
        'APN configuration requires verification (on devices and carriers that expose APN settings).',
        'VPN, custom DNS, or an exhausted data allowance is blocking internet traffic.',
      ],
      steps: [
        {
          title: `Verify ${isIos ? 'Cellular Data' : 'Mobile Data'} is set to the Travel eSIM`,
          detail: `Confirm your Travel eSIM is selected as the active data line and turn OFF "${paths.dataSwitchingToggleName}" (if shown).`,
          devicePath: paths.selectDataLine,
        },
        {
          title: 'Check Data Roaming on the Travel eSIM',
          detail: `Confirm you are viewing your Travel eSIM settings (not your Primary SIM) and match ${providerPossessive} Data Roaming instructions.`,
          devicePath: paths.dataRoamingLine,
        },
        {
          title: 'Optional: Check APN settings (only when supported & instructed)',
          detail: `APN editing is optional and only available when supported by your device and carrier. Check ${paths.apnSettings} against ${providerPossessive} official setup instructions and do not modify APN fields unnecessarily.`,
          devicePath: paths.apnSettings,
        },
        {
          title: 'Temporarily pause VPN or custom DNS',
          detail: 'Turn off any active VPN or custom DNS briefly, disable Wi-Fi, and test loading a webpage.',
        },
      ],
      providerCheckNote: `Verify your remaining data allowance in ${providerPossessive} app over Wi-Fi—plans may stop passing data immediately once the data limit is reached.`,
    },
    {
      id: 'unable_to_activate',
      title: 'Unable to activate travel eSIM',
      shortDescription: 'QR code fails to scan, installation errors appear, or status stays stuck on "Activating".',
      severity: 'High',
      likelyCauses: [
        'Unstable Wi-Fi connection during the eSIM profile download step.',
        `Phone is carrier-locked by your home carrier in ${homeCountry}.`,
        'Activation code or QR code has already been used.',
        `Pre-arrival timing: many travel eSIMs cannot finish activating in ${homeCountry} and only complete activation after arriving in ${destination}.`,
      ],
      steps: [
        {
          title: 'Check Wi-Fi stability and VPN status',
          detail: 'Connect to a reliable, unrestricted Wi-Fi network and temporarily disable any VPN during profile download.',
        },
        {
          title: 'Confirm carrier-unlock status',
          detail: `Verify your ${modelName} is not SIM-locked to a carrier in ${homeCountry}.`,
          devicePath: paths.carrierLockCheck,
        },
        {
          title: 'Try manual activation details instead of QR scan',
          detail: `If camera scanning fails, use the manual entry option and copy-paste the SM-DP+ address and activation code from ${providerRef}.`,
          devicePath: paths.addEsim,
        },
        {
          title: 'Check activation timing rules',
          detail: `Remember that installing before departure and activating are separate steps. If you are still in ${homeCountry}, do not try to force activation early unless ${providerPossessive} instructions say it activates before arrival in ${destination}.`,
          devicePath: paths.esimMenu,
        },
      ],
      providerCheckNote: `If you see an installation error or "Code No Longer Valid", contact ${providerRef} with your order reference before deleting the eSIM profile.`,
    },
    {
      id: 'roaming_not_working',
      title: 'Roaming not working',
      shortDescription: 'Data Roaming has been checked, but the travel eSIM still will not connect while roaming.',
      severity: 'Medium',
      likelyCauses: [
        'Roaming was toggled on the Primary SIM instead of the Travel eSIM line.',
        'Device needs an Airplane Mode reset or restart after changing roaming settings.',
        'Network registration requires waiting a few minutes or checking optional manual network selection (where supported).',
        'Local roaming coverage is temporarily disrupted or unavailable in your current area.',
      ],
      steps: [
        {
          title: 'Confirm you edited the Travel eSIM line (not Primary SIM)',
          detail: `Before changing roaming settings, confirm you are inside your Travel eSIM settings and match ${providerPossessive} instructions. Keep Data Roaming OFF on your Primary (${homeCountry}) SIM.`,
          devicePath: paths.dataRoamingLine,
        },
        {
          title: 'Refresh the cellular connection',
          detail: 'Turn Airplane Mode ON for 20–30 seconds and then OFF, or restart your phone so it re-negotiates network registration.',
        },
        {
          title: 'Optional: Manual network selection (only if supported)',
          detail: `Manual network selection is optional and depends on device and carrier support. Only disable Automatic network selection if ${providerPossessive} instructions advise selecting a specific partner network.`,
          devicePath: paths.networkSelection,
        },
        {
          title: 'Confirm regional coverage with your provider',
          detail: `Verify with ${providerRef} that your plan covers your exact area of ${destination}.`,
        },
      ],
      providerCheckNote: `Roaming availability and supported settings depend on your device, ${providerRef}, and local network partners—this guide cannot guarantee roaming in every location.`,
    },
    {
      id: 'unexpected_roaming_charges',
      title: 'Unexpected roaming charges',
      shortDescription: `Received a roaming alert or unexpected charge from your ${homeCountry} carrier while traveling.`,
      severity: 'Medium',
      likelyCauses: [
        'Disabling Primary SIM Data Roaming does not block all roaming charges: outgoing or incoming calls, SMS/MMS, or voicemail checks on your Primary SIM can still trigger charges.',
        'Home carrier activated an automatic daily roaming pass when the Primary SIM registered or handled a call/text.',
        'Data Roaming was still enabled on the Primary SIM.',
        `"${paths.dataSwitchingToggleName}" routed background data through your Primary SIM.`,
      ],
      steps: [
        {
          title: 'Verify Data Roaming is OFF on your Primary SIM',
          detail: `Before toggling any setting, confirm you have opened your Primary (${homeCountry}) SIM settings and switch Data Roaming OFF.`,
          devicePath: paths.esimMenu,
        },
        {
          title: `Turn OFF "${paths.dataSwitchingToggleName}"`,
          detail: `Prevent your ${modelName} from automatically falling back to your Primary SIM when travel eSIM signal drops.`,
          devicePath: paths.dataSwitchingToggle,
        },
        {
          title: `Confirm ${isIos ? 'Cellular Data' : 'Mobile Data'} is set exclusively to your Travel eSIM`,
          detail: 'Check that your Travel eSIM is selected as the sole active data line.',
          devicePath: paths.selectDataLine,
        },
        {
          title: 'Review your Primary SIM line (read warning before disabling)',
          detail: isIos
            ? `If your ${homeCountry} carrier charges daily roaming passes for calls, SMS, or voicemail and you consider turning OFF your Primary SIM in ${paths.esimMenu}, note that disabling it will block calls, SMS, banking verification (2FA) codes, and voicemail on that number, and may affect iMessage and FaceTime availability depending on carrier and device configuration.`
            : `If your ${homeCountry} carrier charges daily roaming passes for calls, SMS, or voicemail and you consider turning OFF your Primary SIM in ${paths.esimMenu}, note that disabling it will stop regular calls, SMS, banking verification (2FA) codes, and carrier voicemail on your ${homeCountry} number until re-enabled.`,
          devicePath: paths.esimMenu,
        },
      ],
      providerCheckNote: `Contact your ${homeCountry} home carrier directly to review their international roaming policy, inspect itemized usage, or ask about account-level roaming blocks.`,
    },
  ];
}
