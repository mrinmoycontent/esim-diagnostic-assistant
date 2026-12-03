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

export const EMPTY_TRAVEL_TRIP_DETAILS: TravelTripDetails = {
  homeCountryCode: '',
  destinationCountryCode: '',
  deviceBrand: '',
  deviceModel: '',
  customModel: '',
  os: '',
  duration: '',
  customDurationDays: '',
  hasTravelEsim: '',
  travelProviderId: '',
  customProviderName: '',
  connectionMethod: '',
};

export function getDurationLabel(
  duration: TravelDurationOption | '',
  customDays?: string
): string {
  if (!duration) {
    return 'Optional / Not set';
  }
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
  if (trip.deviceModel) return trip.deviceModel;
  if (trip.os === 'ios') return 'iPhone';
  if (trip.os === 'android') return 'Android smartphone';
  return 'Phone not selected';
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

export function getOsMenuPaths(
  os: TravelOS | '',
  brand: DeviceBrand | ''
): OsMenuPaths {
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

export const DO_NOT_DELETE_ESIM_WARNING = {
  title: 'IMPORTANT: DO NOT DELETE YOUR INSTALLED eSIM',
  message:
    'If your travel eSIM has no service or mobile data is not working, do not delete the installed eSIM profile. Check your line settings, mobile data selection, roaming settings, network coverage and provider activation first. Contact your provider before removing the profile. QR-code reuse and reinstallation policies vary by provider; some activation codes are single-use.',
} as const;

export const PHASE_B_NO_WIFI_NOTE =
  'The travel eSIM should normally connect without Wi-Fi if it was successfully installed and configured before departure. Follow any additional activation or network instructions from your provider.';

export const PHASE_B_WIFI_EXCEPTION_NOTE =
  'Exception: If your provider specifically requires Wi-Fi to trigger an in-app activation step, verify a digital ID, or refresh a pending order upon arrival, connect briefly to Wi-Fi to complete that provider-specific step.';

export const ANDROID_MENU_VARIABILITY_NOTE =
  'Android menu names and setting locations vary by manufacturer (such as Samsung, Google Pixel, Xiaomi, or Oppo) and Android version.';

export interface PreDepartureChecklistItem {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  iosPath?: string;
  androidPath?: string;
}

export function getPreDepartureChecklistItems(
  trip: TravelTripDetails
): PreDepartureChecklistItem[] {
  const homeCountry = getCountryName(trip.homeCountryCode) || 'your home country';
  const destination = getCountryName(trip.destinationCountryCode) || 'your destination';
  const modelName = getDisplayModelName(trip);
  const provider = getTravelProviderInfo(trip);
  const providerRef = provider.isNamed ? provider.displayName : 'your travel eSIM provider';
  const iosPaths = getOsMenuPaths('ios', 'apple');
  const androidPaths = getOsMenuPaths(
    'android',
    trip.deviceBrand === 'apple' ? 'other' : trip.deviceBrand
  );

  if (trip.connectionMethod === 'carrier_roaming') {
    return [
      {
        id: 'phase_a_roam_compat',
        stepNumber: 1,
        title: `Verify device roaming & VoLTE support for ${destination}`,
        description: `Confirm your exact ${modelName} model variant supports 4G/5G and VoLTE roaming bands used in ${destination} (especially where 3G networks are shut down).`,
        iosPath: iosPaths.modelCheck,
        androidPath: androidPaths.modelCheck,
      },
      {
        id: 'phase_a_roam_eligibility',
        stepNumber: 2,
        title: `Check ${homeCountry} carrier roaming eligibility, coverage & charges`,
        description: `Verify with your ${homeCountry} carrier whether ${destination} is covered, what daily roaming pass or pay-as-you-go charges apply, and when billing periods start and reset.`,
      },
      {
        id: 'phase_a_roam_no_unlock_needed',
        stepNumber: 3,
        title: 'Carrier unlock not required for your existing home carrier',
        description: `Because you are using your existing ${homeCountry} carrier’s international roaming on your current SIM, third-party carrier unlocking is not required (unlocking is only needed when adding a different network provider’s eSIM).`,
        iosPath: iosPaths.carrierLockCheck,
        androidPath: androidPaths.carrierLockCheck,
      },
      {
        id: 'phase_a_roam_wifi_setup',
        stepNumber: 4,
        title: 'Use home Wi-Fi to activate or confirm any roaming pass',
        description: `While on stable home Wi-Fi, open your ${homeCountry} carrier app or account portal to opt in to your international roaming pack or verify roaming is enabled on your account.`,
      },
      {
        id: 'phase_a_roam_sim_active',
        stepNumber: 5,
        title: 'Confirm your Home SIM / eSIM profile is active and labeled',
        description: `Check your SIM settings to make sure your ${homeCountry} line is switched ON and clearly labeled as Home.`,
        iosPath: iosPaths.esimMenu,
        androidPath: androidPaths.esimMenu,
      },
      {
        id: 'phase_a_roam_save_support',
        stepNumber: 6,
        title: 'Save your carrier’s international support & roaming rules',
        description: `Keep an offline note of your ${homeCountry} carrier’s overseas support number, roaming pass terms, and whether Data Roaming must be ON after landing in ${destination}.`,
      },
    ];
  }

  return [
    {
      id: 'phase_a_compat',
      stepNumber: 1,
      title: 'Verify device compatibility, including exact regional model variant',
      description: `Confirm your exact ${modelName} model number supports eSIM (dial *#06# for a 32-digit EID and check Add eSIM in Settings). Hardware differs by purchase region even under the same marketing name.`,
      iosPath: `${iosPaths.modelCheck} · Dial *#06#`,
      androidPath: `${androidPaths.modelCheck} · Dial *#06#`,
    },
    {
      id: 'phase_a_coverage_timing',
      stepNumber: 2,
      title: 'Check destination coverage and plan validity/activation timing',
      description: `Confirm ${destination} is included in ${provider.possessiveName} plan coverage and check whether plan validity starts immediately on installation or upon connecting in ${destination}.`,
    },
    {
      id: 'phase_a_unlock',
      stepNumber: 3,
      title: 'Check carrier-unlock status (for using a different network provider)',
      description: `Because a separate travel eSIM uses another provider, verify your ${modelName} is carrier-unlocked. (Unlocking is not unnecessarily required if you only use your existing ${homeCountry} carrier’s roaming.)`,
      iosPath: iosPaths.carrierLockCheck,
      androidPath: androidPaths.carrierLockCheck,
    },
    {
      id: 'phase_a_home_wifi',
      stepNumber: 4,
      title: 'Connect to stable home Wi-Fi',
      description: `Use reliable, unrestricted home Wi-Fi (avoid airport captive portals and pause any VPN) so the encrypted eSIM download completes cleanly.`,
    },
    {
      id: 'phase_a_install_esim',
      stepNumber: 5,
      title: `Scan and install the travel eSIM per ${provider.possessiveName} instructions`,
      description: `Install via QR code, ${providerRef} app, or manual SM-DP+ code only if ${providerRef} supports pre-departure installation.`,
      iosPath: iosPaths.addEsim,
      androidPath: androidPaths.addEsim,
    },
    {
      id: 'phase_a_confirm_settings',
      stepNumber: 6,
      title: 'Confirm the profile appears in your device’s SIM settings',
      description: `Verify the newly installed travel eSIM profile appears in your cellular/SIM list before closing Settings.`,
      iosPath: iosPaths.esimMenu,
      androidPath: androidPaths.esimMenu,
    },
    {
      id: 'phase_a_label_lines',
      stepNumber: 7,
      title: 'Label the lines clearly as Home and Travel',
      description: `Rename your primary ${homeCountry} line to "Home" and your new eSIM to "Travel – ${destination}" so you never toggle the wrong SIM abroad.`,
      iosPath: iosPaths.esimMenu,
      androidPath: androidPaths.esimMenu,
    },
    {
      id: 'phase_a_save_details',
      stepNumber: 8,
      title: 'Save activation details and provider support instructions',
      description: `Store an offline copy of your ${providerRef} order reference, SM-DP+ details, APN notes (if any), and support link in case you need help without Wi-Fi.`,
    },
    {
      id: 'phase_a_validity_rule',
      stepNumber: 9,
      title: 'Confirm when the plan’s validity period begins',
      description: `Note that installing the eSIM before departure does not necessarily mean the data plan becomes active immediately—follow ${provider.possessiveName} validity instructions and keep mobile data on Home until landing unless instructed otherwise.`,
    },
  ];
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
  const androidNote = isIos ? '' : ` ${ANDROID_MENU_VARIABILITY_NOTE}`;

  if (trip.connectionMethod === 'carrier_roaming') {
    return [
      {
        id: 'step-compatibility',
        stepNumber: 1,
        phase: 'Before Departure',
        title: `Verify ${modelName} roaming & band compatibility for ${destination}`,
        summary: `Confirm your exact ${modelName} variant supports 4G/5G and VoLTE roaming on partner networks in ${destination}.`,
        devicePath: paths.modelCheck,
        actionItems: [
          `Check your exact model identifier at ${paths.modelCheck}.${androidNote}`,
          `Confirm with your ${homeCountry} carrier that your phone supports VoLTE international roaming in ${destination}.`,
          `No separate travel eSIM hardware check is needed if your existing physical SIM or home eSIM already works domestically.`,
        ],
      },
      {
        id: 'step-carrier-unlock',
        stepNumber: 2,
        phase: 'Before Departure',
        title: 'Carrier unlock not required for your existing home carrier',
        summary: `You do not need to unlock your ${modelName} when roaming strictly on your existing ${homeCountry} carrier SIM.`,
        devicePath: paths.carrierLockCheck,
        actionItems: [
          `If you are staying on your existing ${homeCountry} carrier’s international roaming plan, carrier unlocking is not required.`,
          `Only verify carrier-unlock status if you later decide to add a separate travel eSIM from a different provider.`,
        ],
      },
      {
        id: 'step-install-before-departure',
        stepNumber: 3,
        phase: 'Before Departure',
        title: `Confirm roaming eligibility, coverage & charges with your ${homeCountry} carrier`,
        summary: `Verify destination coverage, daily pass vs. pay-per-use rates, and activation rules before leaving ${homeCountry}.`,
        actionItems: [
          `Confirm ${destination} is included in your ${homeCountry} carrier’s international roaming zone.`,
          `Check exact daily pass fees, included data/voice/SMS allowances, and excess usage charges.`,
          `Use stable home Wi-Fi to opt in or activate any required international roaming add-on in your carrier app before departure.`,
        ],
        importantNote: `Home-carrier roaming settings, eligibility, and charges depend entirely on your ${homeCountry} carrier plan. Confirm them directly with your carrier before departing.`,
      },
      {
        id: 'step-select-data-line',
        stepNumber: 4,
        phase: 'Device Configuration',
        title: `Keep your Home (${homeCountry}) SIM selected for Mobile Data`,
        summary: `Continue using your existing Home SIM line in ${destination}—do not switch to a separate travel eSIM.`,
        devicePath: paths.selectDataLine,
        actionItems: [
          `Confirm your primary ${homeCountry} SIM remains turned ON in ${paths.esimMenu}.${androidNote}`,
          `Keep ${isIos ? 'Cellular Data' : 'Mobile Data'} assigned to your Home SIM.`,
          `Label your Home line clearly if you have any older unused eSIMs stored on the phone.`,
        ],
      },
      {
        id: 'step-configure-roaming',
        stepNumber: 5,
        phase: 'Device Configuration',
        title: 'Configure Data Roaming per your home carrier’s plan instructions',
        summary: `Do not automatically turn Data Roaming OFF on your Home SIM—follow your ${homeCountry} carrier’s exact instructions for your roaming plan.`,
        devicePath: paths.dataRoamingLine,
        actionItems: [
          `If your roaming pack includes international data in ${destination}, your ${homeCountry} carrier typically requires Data Roaming switched ON on your Home SIM to use that data abroad.`,
          `If you only want voice/SMS roaming and want to block cellular data on your Home SIM, keep Data Roaming OFF per your carrier’s guidance.`,
          `Check your carrier app to confirm whether data roaming toggles affect daily pass triggers.`,
        ],
        importantNote: `Home-carrier roaming settings depend on your specific roaming plan. Do not turn Home SIM Data Roaming off blindly if you intend to use your carrier’s roaming data pass.`,
      },
      {
        id: 'step-keep-primary-calls-sms',
        stepNumber: 6,
        phase: 'Device Configuration',
        title: 'Verify voice, SMS, and 2FA access on your Home SIM',
        summary: `Check how calls, incoming/outgoing SMS, and voicemail are billed under your ${homeCountry} carrier roaming plan.`,
        devicePath: paths.voiceLineSetting,
        actionItems: [
          `Confirm whether standard voice calls and texts in ${destination} are included in your daily pass or billed per minute/message.`,
          `Use Wi-Fi Calling when on trusted Wi-Fi only after verifying how your carrier bills international Wi-Fi calls.`,
        ],
      },
      {
        id: 'step-avoid-roaming-charges',
        stepNumber: 7,
        phase: 'Cost Protection',
        title: 'Monitor usage alerts and roaming pass boundaries',
        summary: `Track data caps and daily pass renewal times so you do not exceed your ${homeCountry} roaming allowance.`,
        actionItems: [
          `Watch for welcome SMS alerts from your ${homeCountry} carrier upon landing in ${destination}.`,
          `Turn on Low Data Mode / Data Saver if your carrier roaming pass has a small daily high-speed cap.`,
          `Verify which time zone governs 24-hour roaming pass billing windows.`,
        ],
      },
      {
        id: 'step-troubleshoot-arrival',
        stepNumber: 8,
        phase: 'After Landing',
        title: `Connect and verify roaming service after landing in ${destination}`,
        summary: `Allow your phone to register on a local partner tower without needing Wi-Fi.`,
        devicePath: paths.networkSelection,
        actionItems: [
          `Toggle Airplane Mode ON for approximately 20 seconds, then OFF, and wait 2–5 minutes for partner network registration.`,
          `Confirm Data Roaming on your Home SIM matches your ${homeCountry} carrier’s roaming plan instructions.`,
          `Turn Wi-Fi OFF briefly and test loading a webpage; contact your ${homeCountry} carrier if roaming registration fails.`,
        ],
        importantNote: `If your Home SIM is an eSIM, do not delete it while troubleshooting overseas—contact your ${homeCountry} carrier first.`,
      },
    ];
  }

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
  os: TravelOS | '',
  brand: DeviceBrand | '',
  trip?: TravelTripDetails
): ArrivalChecklistItem[] {
  const paths = getOsMenuPaths(os, brand);
  const isIos = os === 'ios';
  const homeCountry = trip ? getCountryName(trip.homeCountryCode) || 'your home country' : 'your home country';
  const destination = trip ? getCountryName(trip.destinationCountryCode) || 'your destination' : 'your destination';
  const providerPossessive = trip
    ? getTravelProviderInfo(trip).possessiveName
    : 'your travel eSIM provider’s';
  const androidNote = isIos ? '' : ` (${ANDROID_MENU_VARIABILITY_NOTE})`;

  if (trip?.connectionMethod === 'carrier_roaming') {
    return [
      {
        id: 'travel_esim_installed',
        title: 'Confirm home-carrier roaming eligibility & plan',
        description: `Verify your ${homeCountry} carrier roaming pass or plan covers ${destination} and review applicable charges before using cellular data.`,
        devicePath: 'Check home carrier app / roaming confirmation SMS',
        relatedTroubleshootingId: 'roaming_not_working',
      },
      {
        id: 'travel_esim_enabled',
        title: 'Confirm your Home SIM line is ON',
        description: `Verify your existing ${homeCountry} SIM/eSIM line is enabled in SIM settings (no separate travel eSIM switch needed).${androidNote}`,
        devicePath: paths.esimMenu,
        relatedTroubleshootingId: 'no_network_after_arrival',
      },
      {
        id: 'correct_data_line_selected',
        title: `Keep Home SIM selected for ${isIos ? 'Cellular Data' : 'Mobile Data'}`,
        description: `Confirm your Home SIM remains selected as the active data line for your carrier roaming plan.`,
        devicePath: paths.selectDataLine,
        relatedTroubleshootingId: 'mobile_data_not_working',
      },
      {
        id: 'roaming_settings_checked',
        title: 'Set Home SIM Data Roaming per your carrier’s plan',
        description: `Home-carrier roaming settings depend on your plan: enable Data Roaming on your Home SIM if required by your ${homeCountry} carrier’s roaming pass, or follow your carrier’s specific instructions.`,
        devicePath: paths.dataRoamingLine,
        relatedTroubleshootingId: 'roaming_not_working',
      },
      {
        id: 'network_selection_checked',
        title: 'Airplane Mode (~20s) & partner network registration',
        description: `Turn Airplane Mode ON for ~20 seconds, then OFF, and wait 2–5 minutes for your phone to register on an authorized partner network in ${destination}.`,
        devicePath: `${paths.networkSelection} (toggle Airplane Mode 20s first)`,
        relatedTroubleshootingId: 'no_network_after_arrival',
      },
      {
        id: 'internet_connectivity_tested',
        title: 'Test mobile data & watch carrier alerts',
        description: 'Turn Wi-Fi OFF temporarily, open a webpage to verify roaming data works, and confirm any welcome SMS from your home carrier.',
        devicePath: 'Turn Wi-Fi OFF temporarily & load a webpage',
        relatedTroubleshootingId: 'mobile_data_not_working',
      },
    ];
  }

  return [
    {
      id: 'travel_esim_installed',
      title: 'Confirm Travel eSIM is installed (do not delete)',
      description: `Verify your Travel eSIM profile appears in your SIM list (keep it intact—do not delete the installed eSIM if it does not connect right away).${androidNote}`,
      devicePath: paths.esimMenu,
      relatedTroubleshootingId: 'unable_to_activate',
    },
    {
      id: 'travel_esim_enabled',
      title: 'Turn on the Travel eSIM line',
      description: `After landing in ${destination}, switch the Travel eSIM line toggle ON in line with ${providerPossessive} activation instructions.`,
      devicePath: paths.esimMenu,
      relatedTroubleshootingId: 'travel_esim_no_service',
    },
    {
      id: 'correct_data_line_selected',
      title: 'Select Travel eSIM for mobile data & disable auto switching',
      description: `Set ${isIos ? 'Cellular Data' : 'Mobile Data'} to your Travel eSIM and, where available, turn OFF "${paths.dataSwitchingToggleName}" to prevent automatic fallback to your Home SIM unless you understand possible home-carrier charges.`,
      devicePath: `${paths.selectDataLine} · ${paths.dataSwitchingToggle}`,
      relatedTroubleshootingId: 'mobile_data_not_working',
    },
    {
      id: 'roaming_settings_checked',
      title: 'Enable Travel eSIM Data Roaming (if required) & keep Home SIM roaming OFF',
      description: `Enable Data Roaming on your Travel eSIM when required by ${providerPossessive} instructions, and keep Data Roaming OFF on your primary ${homeCountry} Home SIM to help avoid unintended home-carrier data roaming charges.`,
      devicePath: paths.dataRoamingLine,
      relatedTroubleshootingId: 'roaming_not_working',
    },
    {
      id: 'network_selection_checked',
      title: 'Toggle Airplane Mode ON (~20s) then OFF & wait for registration',
      description: `Turn Airplane Mode ON for approximately 20 seconds, then turn it OFF and wait 2–5 minutes for network registration in ${destination}. (Manual network selection is optional only if automatic registration fails and your device/provider supports it.)`,
      devicePath: `Airplane Mode (20s ON → OFF) · ${paths.networkSelection}`,
      relatedTroubleshootingId: 'no_network_after_arrival',
    },
    {
      id: 'internet_connectivity_tested',
      title: 'Wait for network registration & test mobile data',
      description: 'Confirm signal bars appear, turn Wi-Fi OFF temporarily, and open a webpage or maps app to verify live cellular data works.',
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

  if (trip.connectionMethod === 'carrier_roaming') {
    return [
      {
        id: 'return_switch_data',
        stepNumber: 1,
        title: `Confirm your Primary (${homeCountry}) SIM is active for domestic service`,
        description: `Once you land back in ${homeCountry}, confirm your existing Home SIM remains selected for ${isIos ? 'Cellular Data' : 'Mobile Data'}, Voice, and SMS.`,
        devicePath: paths.selectDataLine,
        bulletPoints: [
          `Verify your ${homeCountry} line is turned ON in ${paths.esimMenu}.`,
          `Confirm ${isIos ? 'Cellular Data' : 'Mobile Data'} and ${paths.voiceLineSetting} are set to your Home SIM.`,
        ],
      },
      {
        id: 'return_review_roaming',
        stepNumber: 2,
        title: 'Review Data Roaming & network selection settings',
        description: `Review temporary international settings after returning from ${destination}.`,
        devicePath: paths.dataRoamingLine,
        bulletPoints: [
          `Review Data Roaming on your Home SIM and adjust it according to your ${homeCountry} carrier’s domestic guidance.`,
          `If you used optional manual network selection in ${destination}, switch Network Selection back to Automatic.`,
        ],
      },
      {
        id: 'return_manage_travel_esim',
        stepNumber: 3,
        title: 'Check carrier roaming pass status & itemized usage',
        description: `Confirm any temporary roaming add-on or daily pass stops triggering once you are back in ${homeCountry}.`,
        bulletPoints: [
          `Check your ${homeCountry} carrier app to ensure no unintended recurring international add-on remains active if you only wanted a trip pass.`,
          `Review your carrier usage summary for your trip to ${destination}.`,
        ],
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
          `Place a quick test call or send a text to confirm voice, SMS, and voicemail are working normally.`,
        ],
      },
    ];
  }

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
  const androidNote = isIos ? '' : ` ${ANDROID_MENU_VARIABILITY_NOTE}`;

  if (trip.connectionMethod === 'carrier_roaming') {
    return [
      {
        id: 'no_network_after_arrival',
        title: 'No network after arrival (Home-Carrier Roaming)',
        shortDescription: `Your ${homeCountry} SIM has not registered with a local partner network after landing in ${destination}.`,
        severity: 'High',
        likelyCauses: [
          'Initial international partner registration can take 2–5 minutes after turning Airplane Mode OFF.',
          `International roaming may not be enabled on your ${homeCountry} carrier account or ${destination} may not be in your roaming zone.`,
          'Home SIM line toggle or network selection needs a refresh.',
        ],
        steps: [
          {
            title: 'Toggle Airplane Mode (~20 seconds)',
            detail: `Turn Airplane Mode ON for ~20 seconds, then OFF, and wait 2–5 minutes for partner network registration in ${destination}.`,
          },
          {
            title: 'Verify your Home SIM line is switched ON',
            detail: `Confirm your ${homeCountry} SIM/eSIM is enabled (do not switch to a separate travel eSIM).${androidNote}`,
            devicePath: paths.esimMenu,
          },
          {
            title: 'Confirm roaming eligibility & destination coverage with your carrier',
            detail: `Contact your ${homeCountry} carrier or check your carrier app over Wi-Fi to confirm international roaming is active for ${destination}.`,
          },
        ],
        providerCheckNote: `Home-carrier roaming availability and partner networks in ${destination} depend on your ${homeCountry} carrier plan.`,
      },
      {
        id: 'travel_esim_no_service',
        title: 'Home SIM showing No Service abroad',
        shortDescription: `Status bar shows No Service or SOS Only on your ${homeCountry} line while in ${destination}.`,
        severity: 'High',
        likelyCauses: [
          `${destination} may not be covered by your ${homeCountry} carrier’s international roaming plan.`,
          'Account-level international roaming bar may be active on your carrier account.',
          'Device needs a restart or optional manual partner selection (if supported).',
        ],
        steps: [
          {
            title: `Check roaming eligibility & coverage with your ${homeCountry} carrier`,
            detail: `Verify over Wi-Fi in your carrier app or support chat that ${destination} is included and international roaming is provisioned.`,
          },
          {
            title: 'Restart your device & toggle Airplane Mode',
            detail: `Power cycle your ${modelName} or toggle Airplane Mode ON for 20 seconds then OFF to re-register.`,
          },
          {
            title: 'Optional: Check manual network selection (if supported)',
            detail: `Only if advised by your ${homeCountry} carrier and supported on ${modelName}, test selecting an authorized local partner network.`,
            devicePath: paths.networkSelection,
          },
        ],
        providerCheckNote: `If your Home SIM is an eSIM, do not delete it—contact your ${homeCountry} carrier first.`,
      },
      {
        id: 'mobile_data_not_working',
        title: 'Mobile data not working on Home-Carrier Roaming',
        shortDescription: `Signal bars are visible in ${destination}, but websites and apps do not load.`,
        severity: 'High',
        likelyCauses: [
          `Data Roaming on your ${homeCountry} SIM does not match your carrier’s roaming pass instructions.`,
          'Daily roaming pass allowance may be exhausted or require opt-in.',
          'Active VPN or custom DNS is blocking roaming data.',
        ],
        steps: [
          {
            title: `Confirm ${isIos ? 'Cellular Data' : 'Mobile Data'} is assigned to your Home SIM`,
            detail: `Ensure your primary ${homeCountry} SIM is selected for Mobile Data.${androidNote}`,
            devicePath: paths.selectDataLine,
          },
          {
            title: 'Check Data Roaming per your home carrier’s plan',
            detail: `Home-carrier roaming settings depend on your plan: if your roaming pass includes data in ${destination}, ensure Data Roaming is ON as instructed by your ${homeCountry} carrier.`,
            devicePath: paths.dataRoamingLine,
          },
          {
            title: 'Verify roaming pack allowance & charges',
            detail: `Check your ${homeCountry} carrier app over Wi-Fi to confirm your roaming pass is active and has remaining data.`,
          },
        ],
        providerCheckNote: `Verify roaming data charges, pass activation, and daily caps directly with your ${homeCountry} carrier.`,
      },
      {
        id: 'unable_to_activate',
        title: 'Home-carrier roaming pass not activating',
        shortDescription: `Roaming add-on or daily pass has not activated in ${destination}.`,
        severity: 'High',
        likelyCauses: [
          `Roaming pack opt-in was not completed with your ${homeCountry} carrier before departure.`,
          'Account spending cap or roaming block is preventing activation.',
        ],
        steps: [
          {
            title: 'Check your carrier app / SMS alerts over Wi-Fi',
            detail: `Open your ${homeCountry} carrier app to confirm whether your roaming pass requires manual opt-in or SMS confirmation.`,
          },
          {
            title: `Contact ${homeCountry} carrier support`,
            detail: `Ask your carrier to verify roaming eligibility, destination coverage for ${destination}, and any account-level roaming bars.`,
          },
        ],
        providerCheckNote: `Roaming pass rules and eligibility depend on your ${homeCountry} carrier.`,
      },
      {
        id: 'roaming_not_working',
        title: 'Roaming settings check (Home-Carrier Plan)',
        shortDescription: `Connected to a partner tower in ${destination}, or roaming data fails to initialize.`,
        severity: 'Medium',
        likelyCauses: [
          'Data Roaming toggle on Home SIM needs to match carrier plan rules.',
          'Modem needs a 20-second Airplane Mode refresh.',
        ],
        steps: [
          {
            title: 'Check Data Roaming per carrier instructions',
            detail: `Do not automatically disable Data Roaming if your ${homeCountry} carrier’s roaming plan requires it ON for overseas data.`,
            devicePath: paths.dataRoamingLine,
          },
          {
            title: 'Refresh cellular registration (Airplane Mode ~20s)',
            detail: 'Turn Airplane Mode ON for ~20 seconds, then OFF, and test loading a webpage with Wi-Fi OFF.',
          },
        ],
        providerCheckNote: `Contact your ${homeCountry} carrier to confirm partner coverage and billing terms in ${destination}.`,
      },
      {
        id: 'unexpected_roaming_charges',
        title: 'Unexpected roaming charges',
        shortDescription: `Received a higher-than-expected roaming bill or alert from your ${homeCountry} carrier.`,
        severity: 'Medium',
        likelyCauses: [
          `Pay-as-you-go rates applied instead of a daily pass, or ${destination} fell outside your carrier’s included roaming zone.`,
          'Calls, SMS, voicemail, or excess data triggered additional carrier charges.',
        ],
        steps: [
          {
            title: `Check itemized roaming terms with your ${homeCountry} carrier`,
            detail: `Review whether ${destination} is covered under a flat daily pass or billed per MB/minute/SMS.`,
          },
          {
            title: 'Adjust Data Roaming or Low Data Mode if needed',
            detail: `If you want to stop cellular data usage while keeping Wi-Fi, turn Data Roaming OFF on your Home SIM per your carrier’s guidance.`,
            devicePath: paths.dataRoamingLine,
          },
        ],
        providerCheckNote: `Contact your ${homeCountry} carrier directly to review roaming pass eligibility, destination zones, and itemized charges.`,
      },
    ];
  }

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
      providerCheckNote: `Do not delete your installed travel eSIM unless ${providerRef} explicitly instructs you to—QR-code reuse and reinstallation policies vary by provider, and some activation codes are single-use.`,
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
