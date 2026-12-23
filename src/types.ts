export type DeviceBrand = 'apple' | 'samsung' | 'google' | 'other';

export interface DeviceBrandOption {
  id: DeviceBrand;
  name: string;
  subname: string;
  iconName: string;
  osName: string;
}

export interface DeviceModelOption {
  id: string;
  brand: DeviceBrand;
  name: string;
  popular?: boolean;
}

export type ProviderCountryCode =
  | 'IN'
  | 'AU'
  | 'US'
  | 'GB'
  | 'CA'
  | 'SG'
  | 'NZ'
  | 'AE'
  | 'DE'
  | 'FR'
  | 'JP'
  | 'KR'
  | 'GLOBAL'
  | 'OTHER';

export type ProviderRegionCategory = 'domestic' | 'australia' | 'travel' | 'other';

export type ProviderType =
  | 'domestic_mno'
  | 'domestic_mvno'
  | 'travel_esim'
  | 'unknown'
  | 'other';

export type VerificationStatus =
  | 'verified'
  | 'partially_verified'
  | 'unverified'
  | 'not_available';

export interface VerifiedDataItem<T = string> {
  country: string;
  countryCode: ProviderCountryCode;
  providerId: string;
  serviceType: string;
  value: T;
  sourceUrl?: string;
  status: VerificationStatus;
  lastVerifiedDate: string;
  restrictions?: string;
  callingConditions?: string;
}

export type TollFreeScope = 'universal' | 'conditional' | 'none';

export interface ProviderPhoneContact {
  number: string;
  label?: string;
  /** True ONLY when status === 'verified' AND toll-free treatment is officially verified as universal for this stated calling situation */
  isTollFree?: boolean;
  /** Explicitly separates universal toll-free from conditional subscriber/roaming/network benefits */
  tollFreeScope?: TollFreeScope;
  tollFreeNote?: string;
  serviceType?: string;
  sourceUrl?: string;
  status?: VerificationStatus;
  lastVerifiedDate?: string;
  restrictions?: string;
  callingConditions?: string;
}

export interface ProviderSupportDirectoryRecord {
  providerId: string;
  providerName: string;
  countryOrRegion: string;
  countryCode: ProviderCountryCode;
  customerCarePhone?: ProviderPhoneContact[];
  internationalRoamingSupport?: ProviderPhoneContact[];
  complaintsEscalation?: string;
  complaintsEscalationItem?: VerifiedDataItem;
  officialSupportWebsite?: string;
  officialSupportWebsiteItem?: VerifiedDataItem;
  officialSupportEmail?: string;
  officialSupportEmailItem?: VerifiedDataItem;
  officialWhatsApp?: string;
  officialWhatsAppItem?: VerifiedDataItem;
  officialMobileApp?: string;
  officialMobileAppItem?: VerifiedDataItem;
  networkStatusPage?: string;
  networkStatusPageItem?: VerifiedDataItem;
  sourceUrl: string;
  lastVerifiedDate: string;
  verificationNote?: string;
}

export type EsimProviderId =
  | 'telstra'
  | 'optus'
  | 'vodafone_au'
  | 'boost_mobile'
  | 'aldi_mobile'
  | 'belong'
  | 'amaysim'
  | 'felix'
  | 'tpg'
  | 'iinet'
  | 'jio_in'
  | 'airtel_in'
  | 'vi_in'
  | 'att_us'
  | 'tmobile_us'
  | 'verizon_us'
  | 'ee_uk'
  | 'o2_uk'
  | 'vodafone_uk'
  | 'three_uk'
  | 'rogers_ca'
  | 'bell_ca'
  | 'telus_ca'
  | 'singtel_sg'
  | 'starhub_sg'
  | 'm1_sg'
  | 'spark_nz'
  | 'one_nz'
  | 'twodegrees_nz'
  | 'eand_ae'
  | 'du_ae'
  | 'telekom_de'
  | 'vodafone_de'
  | 'o2_de'
  | 'orange_fr'
  | 'sfr_fr'
  | 'bouygues_fr'
  | 'free_fr'
  | 'docomo_jp'
  | 'au_jp'
  | 'softbank_jp'
  | 'rakuten_jp'
  | 'skt_kr'
  | 'kt_kr'
  | 'lguplus_kr'
  | 'airalo'
  | 'holafly'
  | 'saily'
  | 'nomad'
  | 'ubigi'
  | 'other'
  | 'unknown'
  | string;

export type ActivationProcessType =
  | 'new_service'
  | 'number_port'
  | 'sim_swap'
  | 'travel_esim'
  | 'unknown';

export type ProfileRecoveryModel =
  | 'app_restore'
  | 'replacement_required'
  | 'redownload_or_app'
  | 'store_or_support'
  | 'unknown';

export interface ActivationTimingRule {
  timeframeLabel: string;
  thresholdMinutes?: number;
  status: VerificationStatus;
  sourceUrl?: string;
}

export interface ProviderActivationPolicy {
  providerId: string;
  countryCode: ProviderCountryCode;
  serviceType: string;
  activationMethod: string;
  downloadRequirements: string;
  newServiceTiming: ActivationTimingRule;
  portingTiming: ActivationTimingRule;
  simSwapTiming: ActivationTimingRule;
  travelActivationTrigger?: string;
  requiresDestinationArrival?: boolean | 'varies_by_plan';
  profileRecoveryModel: ProfileRecoveryModel;
  reinstallPolicySummary: string;
  lockoutOrFeeNote?: string;
  sourceUrl?: string;
  status: VerificationStatus;
  lastVerifiedDate: string;
}

export type DomesticRoamingPolicy =
  | 'off_at_home'
  | 'conditional_domestic_extended'
  | 'required_travel_roaming'
  | 'unverified_or_custom';

export interface EsimProviderOption {
  id: EsimProviderId;
  providerName: string;
  name?: string; // backwards compatibility alias for providerName
  countryOrRegion: string;
  countryRegion?: string; // alias
  countryCode?: ProviderCountryCode;
  regionCategory: ProviderRegionCategory;
  providerType: ProviderType;
  hostNetwork?: string;
  supportedDevices: string;
  eSIMAvailable: boolean | string;
  activationMethod: string;
  commonIssues: string[];
  troubleshootingSteps: string[];
  supportWebsite: string;
  supportContact?: string;
  defaultApn: string;
  apnStatus?: VerificationStatus | 'automatic';
  apnNote?: string;
  apnRecord?: VerifiedDataItem<string>;
  activationPolicy?: ProviderActivationPolicy;
  esimSupportStatus?: VerificationStatus | 'partial';
  requiresDataRoaming: boolean;
  roamingProfile?: {
    domesticPolicy: DomesticRoamingPolicy;
    domesticRequiresDataRoaming: boolean;
    domesticSummary: string;
    nationalRoamingNote?: string;
    officialRoamingUrl?: string;
    internationalRoamingSummary: string;
    isTravelPartnerRoaming: boolean;
  };
  volteRequired?: boolean;
  tagline: string;
  notes?: string;
  supportDirectory?: ProviderSupportDirectoryRecord;
}

export type IssueType =
  | 'cant_install'
  | 'installed_no_signal'
  | 'signal_no_internet'
  | 'slow_internet'
  | 'calls_dont_work'
  | 'sms_doesnt_work'
  | 'wont_activate'
  | 'qr_code_error'
  | 'other_issue';

export interface IssueOption {
  id: IssueType;
  title: string;
  description: string;
  iconName: string;
  badge?: string;
}

export interface QuestionOption {
  id: string;
  label: string;
  sublabel?: string;
  indicator?: 'positive' | 'negative' | 'neutral';
}

export interface DiagnosticQuestion {
  id: string;
  text: string;
  subtitle?: string;
  options: QuestionOption[];
  applicableIssues?: IssueType[];
  applicableProviders?: ProviderType[];
  brandTips?: Partial<Record<DeviceBrand, string>>;
}

export type DiagnosticAnswers = Record<string, string>;

export interface TroubleshootingStep {
  stepNumber: number;
  title: string;
  whatToCheck: string;
  devicePath?: string;
  expectedResult: string;
  ifItWorks: string;
  ifItDoesNotWork: string;
  copyableValue?: string;
  copyableLabel?: string;
  note?: string;
}

export interface SolutionStep {
  stepNumber: number;
  title: string;
  instruction: string;
  pathBadge?: string;
  copyableValue?: string;
  copyableLabel?: string;
  note?: string;
}

export type DiagnosticCategory =
  | 'Installation problem'
  | 'Activation problem'
  | 'Device compatibility problem'
  | 'Network coverage problem'
  | 'Roaming problem'
  | 'Mobile data configuration problem'
  | 'APN/configuration problem'
  | 'Carrier/network registration problem'
  | 'SIM selection problem'
  | 'Possible provider outage'
  | 'Unknown issue'
  | 'Plan Limitation'
  | 'Hardware/Carrier Lock'
  | 'Configuration'
  | 'Network/Carrier';

export type LocationStatus = 'home_country' | 'international' | 'unknown';

export interface DiagnosticSession {
  device: {
    brand: DeviceBrand | null;
    model: string | null;
  };
  provider: {
    providerId: EsimProviderId | null;
    customName?: string;
    countryCode?: ProviderCountryCode;
    countryName?: string;
  };
  problem: IssueType | null;
  location: LocationStatus;
  answers: DiagnosticAnswers;
}

export type DiagnosticFlowType =
  | 'qr_scanning_failure'
  | 'installation_failure'
  | 'activation_failure'
  | 'device_incompatibility'
  | 'no_service_sos'
  | 'mobile_data_not_working'
  | 'roaming_configuration_failure';

export type SignalContradictionType =
  | 'data_symptom_with_no_signal'
  | 'no_signal_symptom_with_visible_bars';

export interface DiagnosticWarningItem {
  id: string;
  severity: WarningSeverity;
  title: string;
  message: string;
  detail?: string;
  /** Optional 1-based troubleshooting step number to anchor this warning contextually */
  stepNumber?: number;
}

export interface DiagnosticEvaluation {
  id: string;
  title: string;
  evidenceStrength: 'High' | 'Medium' | 'Low';
  confidence?: 'High' | 'Medium' | 'Low';
  severity?: WarningSeverity;
  category: DiagnosticCategory;
  summaryReason: string;
  whyIdentified: string[];
  confirmedFacts?: string[];
  providerVerifiedFacts?: string[];
  possibleCauses?: string[];
  contextualWarnings?: DiagnosticWarningItem[];
  diagramType?: DiagnosticFlowType;
  solutionSteps: SolutionStep[];
  troubleshootingPlan?: TroubleshootingStep[];
  whenToEscalate?: string;
  escalationMessage?: string;
  providerSpecificNote?: string;
  preventionAdvice?: string;
}

export type AppStep =
  | 'home'
  | 'brand'
  | 'model'
  | 'provider'
  | 'issue'
  | 'questions'
  | 'result'
  | 'report'
  | 'travel'
  | 'connectivity_test'
  | 'help_centre'
  | 'plan_comparison'
  | 'about'
  | 'privacy'
  | 'disclaimer'
  | 'terms'
  | 'contact';

export type ConnectivityMode = 'mobile_data' | 'wifi';

export type ConnectivityProbeStatus =
  | 'success'
  | 'timeout'
  | 'network_error'
  | 'server_error'
  | 'cancelled';

export interface ConnectivityProbeResult {
  attempt: number;
  status: ConnectivityProbeStatus;
  latencyMs: number | null;
  httpStatus?: number;
  errorDetail?: string;
}

export type ConnectivityOutcomeLabel =
  | 'Internet reachable'
  | 'Connection unstable'
  | 'No response'
  | 'Test incomplete';

export interface ConnectivityTestSummary {
  mode: ConnectivityMode;
  endpointLabel: string;
  outcome: ConnectivityOutcomeLabel;
  reachabilityLabel: 'Reachable' | 'Partially reachable' | 'Not reachable' | 'Incomplete';
  successCount: number;
  failedCount: number;
  completedCount: number;
  totalPlanned: number;
  averageLatencyMs: number | null;
  minLatencyMs: number | null;
  maxLatencyMs: number | null;
  probes: ConnectivityProbeResult[];
  explanation: string;
  testedOfflineInterface: boolean;
}

// =========================================================================
// TRAVEL eSIM MODE TYPES
// =========================================================================

export type TravelOS = 'ios' | 'android';

export type TravelDurationOption =
  | '1-3_days'
  | '4-7_days'
  | '1-2_weeks'
  | '2-4_weeks'
  | '1_plus_month'
  | 'custom';

export type TravelEsimStatus = 'yes' | 'no' | 'unsure';

export type TravelSectionTab =
  | 'details'
  | 'before_travel'
  | 'readiness'
  | 'setup'
  | 'arrival'
  | 'return_home'
  | 'troubleshooting';

export type TravelConnectionMethod = 'travel_esim' | 'carrier_roaming';

export interface CountryOption {
  code: string;
  name: string;
  region: string;
  aliases?: string[];
}

export interface TravelTripDetails {
  homeCountryCode: string;
  destinationCountryCode: string;
  deviceBrand: DeviceBrand | '';
  deviceModel: string;
  customModel?: string;
  os: TravelOS | '';
  duration: TravelDurationOption | '';
  customDurationDays?: string;
  hasTravelEsim: TravelEsimStatus | '';
  travelProviderId?: string;
  customProviderName?: string;
  connectionMethod?: TravelConnectionMethod | '';
}

export type ReadinessStatus =
  | 'verified'
  | 'not_checked'
  | 'needs_verification'
  | 'incompatible';

export type WarningSeverity = 'critical' | 'caution' | 'info';

export interface ReadinessWarning {
  id: string;
  severity: WarningSeverity;
  title: string;
  message: string;
  detail?: string;
}

export type PurchaseRegionId =
  | ''
  | 'AU'
  | 'US'
  | 'GB_EU'
  | 'JP'
  | 'CA'
  | 'CN'
  | 'HK_MO'
  | 'OTHER';

export interface TravelReadinessState {
  // Check A: Device Compatibility
  purchaseRegion: PurchaseRegionId;
  regionalVariant: string;
  eidCheck: 'not_checked' | 'visible' | 'not_visible';
  addEsimCheck: 'not_checked' | 'available' | 'missing';
  carrierLockCheck: 'not_checked' | 'unlocked' | 'locked' | 'unsure';
  // Check B: Internet Readiness
  internetStatus: 'not_checked' | 'stable_wifi' | 'reliable_other' | 'airport_or_weak' | 'no_internet';
  understandsInternetNeed: boolean;
  // Check C: Installation Readiness
  installMethod: 'not_selected' | 'qr_code' | 'direct_app' | 'manual_smdp';
  profileInSettings: 'not_checked' | 'appears' | 'missing' | 'error';
  acknowledgedProfileWarning: boolean;
  // Check D: Activation Readiness
  reviewedProviderGuide: 'not_checked' | 'yes' | 'no';
  understandsInstallVsActivation: boolean;
  confirmedValidityTiming: 'not_checked' | 'yes' | 'unsure';
  confirmedDestinationCoverage: 'not_checked' | 'yes' | 'unsure' | 'not_covered';
}

export interface TravelReadinessScenario {
  id: string;
  title: string;
  summary: string;
  category: 'Compatibility' | 'Internet' | 'Installation' | 'Activation' | 'Connection';
  tripPatch: Partial<TravelTripDetails>;
  readinessPatch: Partial<TravelReadinessState>;
  focusCheck: 'A' | 'B' | 'C' | 'D';
  focusDiagram: 'compatibility' | 'installation' | 'connection';
  takeaway: string;
  recommendedTroubleshootingId?: TravelTroubleshootingId;
  regionalWarning?: {
    severity: WarningSeverity;
    label: string;
    detail: string;
  };
}

export interface TravelGuideStep {
  id: string;
  stepNumber: number;
  phase: 'Before Departure' | 'Device Configuration' | 'Cost Protection' | 'After Landing';
  title: string;
  summary: string;
  devicePath?: string;
  actionItems: string[];
  importantNote?: string;
}

export interface ArrivalChecklistItem {
  id: string;
  title: string;
  description: string;
  devicePath: string;
  relatedTroubleshootingId: TravelTroubleshootingId;
}

export interface ReturnHomeStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  devicePath?: string;
  bulletPoints: string[];
  caution?: string;
}

export type TravelTroubleshootingId =
  | 'no_network_after_arrival'
  | 'travel_esim_no_service'
  | 'mobile_data_not_working'
  | 'unable_to_activate'
  | 'roaming_not_working'
  | 'unexpected_roaming_charges';

export interface TravelTroubleshootingScenario {
  id: TravelTroubleshootingId;
  title: string;
  shortDescription: string;
  severity: 'High' | 'Medium';
  likelyCauses: string[];
  steps: {
    title: string;
    detail: string;
    devicePath?: string;
  }[];
  providerCheckNote: string;
}


