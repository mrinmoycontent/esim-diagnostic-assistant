import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  Circle,
  Smartphone,
  Globe,
  Cpu,
  Lock,
  ShieldCheck,
  Wifi,
  FileText,
  Download,
  Settings,
  Clock,
  PlaneTakeoff,
  PlaneLanding,
  Sliders,
  Radio,
  CheckCheck,
} from 'lucide-react';
import {
  ReadinessStatus,
  TravelReadinessState,
  TravelTripDetails,
  TravelTroubleshootingId,
} from '../../types';
import {
  PURCHASE_REGION_OPTIONS,
  READINESS_STATUS_LABELS,
  ReadinessEvaluationResult,
} from '../../data/travelReadinessData';
import {
  getDisplayModelName,
  getOsMenuPaths,
  getTravelProviderInfo,
} from '../../data/travelModeData';
import { getCountryName } from '../../data/countriesData';
import { TravelWarningBanner } from './TravelWarningBanner';

export type DiagramTabId = 'compatibility' | 'installation' | 'connection';

interface DiagramNode {
  id: string;
  stepNumber: string;
  title: string;
  subtitle: string;
  status: ReadinessStatus | 'active_step';
  icon: React.ReactNode;
  detailTitle: string;
  detailBody: string;
  devicePath?: string;
  caution?: string;
}

interface TravelReadinessDiagramsProps {
  trip: TravelTripDetails;
  readiness: TravelReadinessState;
  evaluation: ReadinessEvaluationResult;
  activeDiagram: DiagramTabId;
  onChangeDiagram: (diagram: DiagramTabId) => void;
  onJumpToCheck?: (checkId: 'A' | 'B' | 'C' | 'D') => void;
  onOpenTroubleshooting?: (issueId: TravelTroubleshootingId) => void;
}

function getNodeStatusStyles(status: ReadinessStatus | 'active_step'): {
  border: string;
  bg: string;
  statusText: string;
  statusColor: string;
  icon: React.ReactNode;
} {
  switch (status) {
    case 'verified':
      return {
        border: 'border-emerald-300',
        bg: 'bg-emerald-50/50',
        statusText: READINESS_STATUS_LABELS.verified,
        statusColor: 'text-emerald-700',
        icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
      };
    case 'incompatible':
      return {
        border: 'border-red-300',
        bg: 'bg-red-50/60',
        statusText: READINESS_STATUS_LABELS.incompatible,
        statusColor: 'text-red-700',
        icon: <OctagonAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />,
      };
    case 'needs_verification':
      return {
        border: 'border-amber-300',
        bg: 'bg-amber-50/50',
        statusText: READINESS_STATUS_LABELS.needs_verification,
        statusColor: 'text-amber-800',
        icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
      };
    case 'active_step':
      return {
        border: 'border-[#C9DED8]',
        bg: 'bg-[#E8F2EF]',
        statusText: 'Travel Stage',
        statusColor: 'text-[#087E78]',
        icon: <Circle className="w-3.5 h-3.5 text-[#087E78] shrink-0" />,
      };
    default:
      return {
        border: 'border-[#DFE5E1]',
        bg: 'bg-white',
        statusText: READINESS_STATUS_LABELS.not_checked,
        statusColor: 'text-[#788593]',
        icon: <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />,
      };
  }
}

export const TravelReadinessDiagrams: React.FC<TravelReadinessDiagramsProps> = ({
  trip,
  readiness,
  evaluation,
  activeDiagram,
  onChangeDiagram,
  onJumpToCheck,
  onOpenTroubleshooting,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('');

  const modelName = getDisplayModelName(trip);
  const osLabel = trip.os === 'ios' ? 'iOS' : 'Android';
  const homeName = getCountryName(trip.homeCountryCode) || 'Home Country';
  const destName = getCountryName(trip.destinationCountryCode) || 'Destination';
  const providerInfo = getTravelProviderInfo(trip);
  const providerRef = providerInfo.isNamed
    ? providerInfo.displayName
    : 'your travel eSIM provider';
  const paths = getOsMenuPaths(trip.os, trip.deviceBrand);
  const regionLabel =
    PURCHASE_REGION_OPTIONS.find((r) => r.id === readiness.purchaseRegion)
      ?.label || 'Region not selected';

  // =========================================================================
  // DIAGRAM 1: DEVICE COMPATIBILITY DECISION FLOW
  // =========================================================================
  const eidAndAddStatus: ReadinessStatus =
    readiness.eidCheck === 'not_visible' || readiness.addEsimCheck === 'missing'
      ? 'incompatible'
      : readiness.eidCheck === 'visible' && readiness.addEsimCheck === 'available'
      ? 'verified'
      : readiness.eidCheck !== 'not_checked' ||
        readiness.addEsimCheck !== 'not_checked'
      ? 'needs_verification'
      : 'not_checked';

  const carrierStatus: ReadinessStatus =
    readiness.carrierLockCheck === 'locked'
      ? 'incompatible'
      : readiness.carrierLockCheck === 'unlocked'
      ? 'verified'
      : readiness.carrierLockCheck === 'unsure'
      ? 'needs_verification'
      : 'not_checked';

  const regionStatus: ReadinessStatus = !readiness.purchaseRegion
    ? 'not_checked'
    : readiness.purchaseRegion === 'CN' || readiness.purchaseRegion === 'HK_MO'
    ? evaluation.checkAStatus === 'incompatible'
      ? 'incompatible'
      : readiness.eidCheck === 'visible' && readiness.addEsimCheck === 'available'
      ? 'verified'
      : 'needs_verification'
    : 'verified';

  const compatibilityNodes: DiagramNode[] = [
    {
      id: 'compat-1',
      stepNumber: '01',
      title: 'Model & OS',
      subtitle: `${modelName} (${osLabel})`,
      status: trip.deviceModel ? 'verified' : 'not_checked',
      icon: <Smartphone className="w-4 h-4" />,
      detailTitle: `Exact Device Model: ${modelName} (${osLabel})`,
      detailBody:
        'Start with the exact model number rather than only the marketing name. Hardware configurations differ across generations and regional sub-models.',
      devicePath: paths.modelCheck,
    },
    {
      id: 'compat-2',
      stepNumber: '02',
      title: 'Purchase Region',
      subtitle: readiness.regionalVariant || regionLabel,
      status: regionStatus,
      icon: <Globe className="w-4 h-4" />,
      detailTitle: `Purchase Region: ${regionLabel}`,
      detailBody:
        trip.os === 'ios'
          ? 'iPhone SIM hardware varies by country of sale (e.g., US eSIM-only vs international physical SIM + eSIM vs Mainland China dual physical SIM models without eSIM).'
          : 'Android eSIM support depends on regional sub-model hardware, carrier-branded firmware, and OS version.',
      caution:
        'Do not rely solely on brand or country—always confirm with the physical EID and Add eSIM checks.',
    },
    {
      id: 'compat-3',
      stepNumber: '03',
      title: 'EID & Add eSIM',
      subtitle:
        readiness.eidCheck === 'visible' && readiness.addEsimCheck === 'available'
          ? 'EID & menu confirmed'
          : readiness.eidCheck === 'not_visible' || readiness.addEsimCheck === 'missing'
          ? 'Hardware/menu missing'
          : 'Check *#06# & Settings',
      status: eidAndAddStatus,
      icon: <Cpu className="w-4 h-4" />,
      detailTitle: 'Manual EID (*#06#) & Add eSIM Verification',
      detailBody:
        'Dial *#06# to check for a 32-digit EID number, and open cellular/SIM settings to confirm the "Add eSIM" option appears on your phone.',
      devicePath: `Dial *#06# · ${paths.addEsim}`,
    },
    {
      id: 'compat-4',
      stepNumber: '04',
      title: 'Carrier-Lock Check',
      subtitle:
        readiness.carrierLockCheck === 'unlocked'
          ? 'Unlocked'
          : readiness.carrierLockCheck === 'locked'
          ? 'SIM Locked'
          : 'Confirm unlocked',
      status: carrierStatus,
      icon: <Lock className="w-4 h-4" />,
      detailTitle: 'Carrier / Network Unlock Verification',
      detailBody:
        trip.os === 'ios'
          ? 'Check Settings > General > About > Carrier Lock and confirm it reads "No SIM restrictions". A locked iPhone cannot activate a third-party travel eSIM.'
          : 'Confirm with your original carrier or SIM status screen that the device is network-unlocked before buying a travel eSIM.',
      devicePath: paths.carrierLockCheck,
    },
    {
      id: 'compat-5',
      stepNumber: '05',
      title: 'Final Decision',
      subtitle: READINESS_STATUS_LABELS[evaluation.checkAStatus],
      status: evaluation.checkAStatus,
      icon: <ShieldCheck className="w-4 h-4" />,
      detailTitle: `Compatibility Decision: ${READINESS_STATUS_LABELS[evaluation.checkAStatus]}`,
      detailBody:
        evaluation.checkAStatus === 'incompatible'
          ? 'Your manual checks indicate this device cannot use a separate travel eSIM right now. Resolve a carrier lock or consider a physical local SIM / home carrier roaming.'
          : evaluation.checkAStatus === 'verified'
          ? 'All four manual device compatibility checks are marked verified by you. Cross-check with your provider’s supported-device list before purchase.'
          : 'Complete the remaining manual checks in Section A above—browsers cannot directly inspect smartphone hardware.',
    },
  ];

  // =========================================================================
  // DIAGRAM 2: eSIM INSTALLATION PROCESS
  // =========================================================================
  const installMethodLabel =
    readiness.installMethod === 'qr_code'
      ? 'QR Code Scan'
      : readiness.installMethod === 'direct_app'
      ? 'Direct App Install'
      : readiness.installMethod === 'manual_smdp'
      ? 'Manual SM-DP+ Code'
      : 'Choose method';

  const installationNodes: DiagramNode[] = [
    {
      id: 'inst-1',
      stepNumber: '01',
      title: 'Stable Internet',
      subtitle:
        readiness.internetStatus === 'stable_wifi'
          ? 'Stable Wi-Fi ready'
          : readiness.internetStatus === 'airport_or_weak'
          ? 'Unstable Wi-Fi risk'
          : readiness.internetStatus === 'no_internet'
          ? 'Offline (blocked)'
          : 'Reliable Wi-Fi needed',
      status: evaluation.checkBStatus,
      icon: <Wifi className="w-4 h-4" />,
      detailTitle: 'Why Stable Internet Is Required',
      detailBody:
        'Installing an eSIM downloads an encrypted carrier profile from an SM-DP+ server. Avoid waiting for airport Wi-Fi or attempting installation offline.',
    },
    {
      id: 'inst-2',
      stepNumber: '02',
      title: 'Provider Guide',
      subtitle: providerRef,
      status:
        readiness.reviewedProviderGuide === 'yes'
          ? 'verified'
          : readiness.reviewedProviderGuide === 'no'
          ? 'needs_verification'
          : 'not_checked',
      icon: <FileText className="w-4 h-4" />,
      detailTitle: `Review ${providerInfo.possessiveName} Official Instructions`,
      detailBody:
        'Confirm whether your provider recommends installing before departure or after landing, and whether your plan’s validity starts immediately upon installation or upon network connection.',
    },
    {
      id: 'inst-3',
      stepNumber: '03',
      title: 'Download eSIM',
      subtitle: installMethodLabel,
      status:
        readiness.installMethod !== 'not_selected' ? 'verified' : 'not_checked',
      icon: <Download className="w-4 h-4" />,
      detailTitle: `Install via QR, App, or Manual Code (${installMethodLabel})`,
      detailBody:
        'Follow the provider’s supported install method on your device over stable Wi-Fi. Keep VPNs disabled during download and stay on the screen until confirmation finishes.',
      devicePath: paths.addEsim,
    },
    {
      id: 'inst-4',
      stepNumber: '04',
      title: 'Verify Profile',
      subtitle:
        readiness.profileInSettings === 'appears'
          ? 'Visible in Settings'
          : readiness.profileInSettings === 'missing' ||
            readiness.profileInSettings === 'error'
          ? 'Missing / Error'
          : 'Check SIM list',
      status:
        readiness.profileInSettings === 'appears'
          ? 'verified'
          : readiness.profileInSettings === 'missing' ||
            readiness.profileInSettings === 'error'
          ? 'incompatible'
          : 'not_checked',
      icon: <Settings className="w-4 h-4" />,
      detailTitle: 'Confirm Profile Appears in Device Settings',
      detailBody:
        'Open your device SIM list and confirm the travel eSIM profile is listed. Label it clearly (e.g., "Travel – Destination").',
      devicePath: paths.esimMenu,
      caution:
        'Never delete an installed eSIM profile to troubleshoot, and never assume a QR code can be scanned twice.',
    },
    {
      id: 'inst-5',
      stepNumber: '05',
      title: 'Activation Timing',
      subtitle: READINESS_STATUS_LABELS[evaluation.checkDStatus],
      status: evaluation.checkDStatus,
      icon: <Clock className="w-4 h-4" />,
      detailTitle: 'Installation vs. Activation Timing',
      detailBody:
        'Installing downloads the profile; activation starts live service/validity. Wait until landing in your destination before enabling data unless your provider explicitly instructs otherwise.',
    },
  ];

  // =========================================================================
  // DIAGRAM 3: INTERNATIONAL TRAVEL CONNECTION FLOW
  // =========================================================================
  const connectionNodes: DiagramNode[] = [
    {
      id: 'conn-1',
      stepNumber: '01',
      title: 'Before Departure',
      subtitle: `In ${homeName}`,
      status:
        evaluation.overallStatus === 'incompatible'
          ? 'incompatible'
          : evaluation.verifiedCount === 4
          ? 'verified'
          : 'active_step',
      icon: <PlaneTakeoff className="w-4 h-4" />,
      detailTitle: `Prepare in ${homeName} Over Stable Wi-Fi`,
      detailBody: `Complete Compatibility, Internet, Installation, and Activation checks before flying. Install the profile over home Wi-Fi only if ${providerRef} supports pre-departure installation.`,
    },
    {
      id: 'conn-2',
      stepNumber: '02',
      title: 'Arrive Abroad',
      subtitle: `Land in ${destName}`,
      status: 'active_step',
      icon: <PlaneLanding className="w-4 h-4" />,
      detailTitle: `After Landing in ${destName}`,
      detailBody: `Turn Airplane Mode OFF, ensure the Travel eSIM line is enabled in ${paths.esimMenu}, and allow 2–5 minutes for local network registration.`,
      devicePath: paths.esimMenu,
    },
    {
      id: 'conn-3',
      stepNumber: '03',
      title: 'Select Data SIM',
      subtitle: trip.os === 'ios' ? 'Cellular Data line' : 'Mobile Data line',
      status: 'active_step',
      icon: <Sliders className="w-4 h-4" />,
      detailTitle: `Assign ${trip.os === 'ios' ? 'Cellular Data' : 'Mobile Data'} to Travel eSIM`,
      detailBody: `Select your Travel eSIM as the active data line and turn OFF "${paths.dataSwitchingToggleName}" so traffic does not silently switch back to your ${homeName} SIM.`,
      devicePath: paths.selectDataLine,
      caution:
        'Selecting the wrong SIM for mobile data is one of the most common reasons travel eSIMs appear not to work or trigger home-carrier charges.',
    },
    {
      id: 'conn-4',
      stepNumber: '04',
      title: 'Configure Roaming',
      subtitle: 'Per provider rules',
      status: 'active_step',
      icon: <Radio className="w-4 h-4" />,
      detailTitle: 'Verify Data Roaming on Each Line Separately',
      detailBody: `Follow ${providerInfo.possessiveName} Data Roaming instruction for the Travel eSIM while keeping Data Roaming OFF on your Primary (${homeName}) SIM.`,
      devicePath: paths.dataRoamingLine,
      caution:
        'Disabling primary Data Roaming does not prevent all charges—calls, SMS, voicemail, or daily carrier passes may still incur fees.',
    },
    {
      id: 'conn-5',
      stepNumber: '05',
      title: 'Test Connectivity',
      subtitle: 'Verify live data',
      status: 'active_step',
      icon: <CheckCheck className="w-4 h-4" />,
      detailTitle: 'Confirm Live Mobile Internet Connection',
      detailBody:
        'Turn Wi-Fi OFF briefly and load a webpage or map. Only use optional manual network selection or APN edits if supported by your device/carrier and instructed by your provider.',
      devicePath: 'Turn Wi-Fi OFF temporarily & load a webpage',
    },
  ];

  const diagrams: {
    id: DiagramTabId;
    title: string;
    shortTitle: string;
    description: string;
    nodes: DiagramNode[];
  }[] = [
    {
      id: 'compatibility',
      title: 'Diagram 1: Device Compatibility Decision Flow',
      shortTitle: '1. Compatibility Flow',
      description:
        'Traces model, purchase region, manual EID / Add eSIM verification, carrier lock, and final compatibility decision.',
      nodes: compatibilityNodes,
    },
    {
      id: 'installation',
      title: 'Diagram 2: eSIM Installation Process',
      shortTitle: '2. Installation Process',
      description:
        'Shows how stable internet, provider rules, profile download, settings verification, and activation timing fit together.',
      nodes: installationNodes,
    },
    {
      id: 'connection',
      title: 'Diagram 3: International Travel Connection Flow',
      shortTitle: '3. Travel Connection Flow',
      description: `Maps your end-to-end journey from ${homeName} to ${destName}: preparation, arrival, SIM selection, roaming, and testing.`,
      nodes: connectionNodes,
    },
  ];

  const currentDiagram =
    diagrams.find((d) => d.id === activeDiagram) || diagrams[0];
  const activeNode =
    currentDiagram.nodes.find((n) => n.id === selectedNodeId) ||
    currentDiagram.nodes[0];

  return (
    <div
      id="travel-readiness-diagrams"
      className="border border-[#DFE5E1] rounded-2xl bg-white p-5 sm:p-6 space-y-5"
    >
      {/* Header & Diagram Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DFE5E1] pb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#182635]">
            Interactive Visual Flow Diagrams
          </h3>
          <p className="text-xs sm:text-sm text-[#536273] mt-0.5">
            Select any diagram and click a stage to inspect live status, device paths, and guidance.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Travel readiness flow diagrams"
          className="flex items-center gap-1 p-1 bg-[#EDF2EF] rounded-xl border border-[#DFE5E1]/80 overflow-x-auto"
        >
          {diagrams.map((diag) => {
            const isActive = diag.id === currentDiagram.id;
            return (
              <button
                key={diag.id}
                id={`diagram-tab-${diag.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  onChangeDiagram(diag.id);
                  setSelectedNodeId(diag.nodes[0].id);
                }}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#182635] shadow-2xs border border-[#DFE5E1]/80'
                    : 'text-[#536273] hover:text-[#182635]'
                }`}
              >
                {diag.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Diagram Title & Subtitle */}
      <div>
        <h4 className="text-sm sm:text-base font-bold text-[#182635]">
          {currentDiagram.title}
        </h4>
        <p className="text-xs sm:text-sm text-[#536273] mt-0.5">
          {currentDiagram.description}
        </p>
      </div>

      {/* Responsive Interactive Node Flow (Horizontal on lg+, Vertical on mobile) */}
      <div
        role="group"
        aria-label={currentDiagram.title}
        className="flex flex-col lg:flex-row lg:items-stretch gap-2"
      >
        {currentDiagram.nodes.map((node, index) => {
          const styles = getNodeStatusStyles(node.status);
          const isSelected = activeNode.id === node.id;

          return (
            <React.Fragment key={node.id}>
              <button
                id={`diagram-node-${node.id}`}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedNodeId(node.id)}
                className={`flex-1 text-left p-3.5 rounded-xl border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#087E78] flex flex-col justify-between gap-2 min-w-0 ${
                  styles.bg
                } ${
                  isSelected
                    ? 'border-[#087E78] ring-2 ring-[#087E78]/20'
                    : `${styles.border} hover:border-slate-400`
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#788593] tabular-nums">
                      {node.stepNumber}
                    </span>
                    <span className="text-[#536273]" aria-hidden="true">
                      {node.icon}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#182635] leading-snug">
                    {node.title}
                  </div>
                  <div className="text-xs text-[#536273] leading-snug break-words">
                    {node.subtitle}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-[#DFE5E1]/70">
                  {styles.icon}
                  <span className={`text-[11px] font-semibold truncate ${styles.statusColor}`}>
                    {styles.statusText}
                  </span>
                </div>
              </button>

              {/* Accessible SVG Flow Connector */}
              {index < currentDiagram.nodes.length - 1 && (
                <div
                  aria-hidden="true"
                  className="flex items-center justify-center shrink-0 text-slate-300 py-0.5 lg:py-0"
                >
                  {/* Desktop Horizontal Arrow */}
                  <svg
                    className="hidden lg:block w-5 h-5"
                    viewBox="0 0 20 20"
                    fill="none"
                  >
                    <path
                      d="M3 10H16M16 10L11.5 5.5M16 10L11.5 14.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {/* Mobile Vertical Arrow */}
                  <svg
                    className="lg:hidden w-5 h-5"
                    viewBox="0 0 20 20"
                    fill="none"
                  >
                    <path
                      d="M10 3V16M10 16L5.5 11.5M10 16L14.5 11.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Selected Node Inspection Panel */}
      <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-sm font-bold text-[#182635]">
            Stage {activeNode.stepNumber}: {activeNode.detailTitle}
          </div>
          <div className="flex items-center gap-2">
            {activeDiagram === 'compatibility' && onJumpToCheck && (
              <button
                type="button"
                onClick={() => onJumpToCheck('A')}
                className="text-xs font-semibold text-[#087E78] hover:text-[#05524C] underline underline-offset-2 cursor-pointer"
              >
                Update Check A
              </button>
            )}
            {activeDiagram === 'connection' &&
              activeNode.id === 'conn-3' &&
              onOpenTroubleshooting && (
                <button
                  type="button"
                  onClick={() => onOpenTroubleshooting('mobile_data_not_working')}
                  className="text-xs font-semibold text-[#087E78] hover:text-[#05524C] underline underline-offset-2 cursor-pointer"
                >
                  Open Mobile Data Troubleshooting
                </button>
              )}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
          {activeNode.detailBody}
        </p>

        {activeNode.devicePath && (
          <div className="text-xs text-[#536273] bg-white border border-[#DFE5E1] rounded-lg px-3 py-2">
            <span className="font-semibold text-[#788593] mr-2">
              {osLabel} Path:
            </span>
            <code className="font-mono text-[#182635] break-words">
              {activeNode.devicePath}
            </code>
          </div>
        )}

        {activeNode.caution && (
          <TravelWarningBanner
            severity="caution"
            title="Stage Caution"
            message={activeNode.caution}
          />
        )}
      </div>
    </div>
  );
};
