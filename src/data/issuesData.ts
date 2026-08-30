import { IssueOption } from '../types';

export const ESIM_ISSUES: IssueOption[] = [
  {
    id: 'cant_install',
    title: "Can't install eSIM",
    description: 'Device errors out during installation, says unsupported, or profile fails to download.',
    iconName: 'DownloadCloud',
    badge: 'Setup Stage',
  },
  {
    id: 'qr_code_error',
    title: "QR code isn't working",
    description: 'Scanning says "Code no longer valid", "Already in use", or camera fails to detect code.',
    iconName: 'QrCode',
    badge: 'Scan Error',
  },
  {
    id: 'wont_activate',
    title: "eSIM won't activate",
    description: 'Stuck on "Activating...", "Connecting...", or fails carrier registration handshake.',
    iconName: 'Loader',
    badge: 'Activation',
  },
  {
    id: 'installed_no_signal',
    title: 'eSIM installed but no signal',
    description: 'Shows "No Service", "Searching...", empty signal bars, or SOS Only on status bar.',
    iconName: 'SignalZero',
    badge: 'No Signal',
  },
  {
    id: 'signal_no_internet',
    title: 'Signal available but no internet',
    description: 'Shows 4G/5G bars or signal icon, but browsers & apps cannot load any web page.',
    iconName: 'WifiOff',
    badge: 'Most Common',
  },
  {
    id: 'slow_internet',
    title: 'Internet is slow / 3G fallback',
    description: 'Data connection works but feels sluggish, stuck on 3G/EDGE, or speeds drop severely.',
    iconName: 'Gauge',
    badge: 'Performance',
  },
  {
    id: 'calls_dont_work',
    title: "Calls don't work",
    description: 'Cannot make or receive standard voice calls using the newly installed travel eSIM.',
    iconName: 'PhoneOff',
    badge: 'Voice Line',
  },
  {
    id: 'sms_doesnt_work',
    title: "SMS doesn't work",
    description: 'Unable to send or receive 2FA verification codes, OTPs, or standard text messages.',
    iconName: 'MessageSquareOff',
    badge: 'Messaging',
  },
  {
    id: 'other_issue',
    title: 'Other issue / General checkup',
    description: 'Battery drain, unexpected roaming charges, multiple eSIM conflict, or unlisted error.',
    iconName: 'HelpCircle',
    badge: 'Diagnostic',
  },
];
