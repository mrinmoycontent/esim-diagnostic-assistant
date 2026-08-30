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

export type ProviderRegionCategory = 'australia' | 'travel' | 'other';

export type ProviderType =
  | 'domestic_mno'
  | 'domestic_mvno'
  | 'travel_esim'
  | 'unknown'
  | 'other';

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
  | 'airalo'
  | 'holafly'
  | 'saily'
  | 'nomad'
  | 'ubigi'
  | 'other'
  | 'unknown'
  | string;

export interface EsimProviderOption {
  id: EsimProviderId;
  providerName: string;
  name?: string; // backwards compatibility alias for providerName
  countryOrRegion: string;
  countryRegion?: string; // alias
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
  requiresDataRoaming: boolean;
  volteRequired?: boolean;
  tagline: string;
  notes?: string;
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
  };
  problem: IssueType | null;
  location: LocationStatus;
  answers: DiagnosticAnswers;
}

export interface DiagnosticEvaluation {
  id: string;
  title: string;
  evidenceStrength: 'High' | 'Medium' | 'Low';
  confidence?: 'High' | 'Medium' | 'Low';
  category: DiagnosticCategory;
  summaryReason: string;
  whyIdentified: string[];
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
  | 'report';

