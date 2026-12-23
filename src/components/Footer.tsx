import React from 'react';
import { AppStep } from '../types';

interface FooterProps {
  currentStep: AppStep;
  onNavigate: (
    step: 'about' | 'privacy' | 'disclaimer' | 'terms' | 'contact' | 'help_centre'
  ) => void;
}

export const Footer: React.FC<FooterProps> = ({ currentStep, onNavigate }) => {
  const linkClass = (target: AppStep) =>
    `text-xs font-medium px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
      currentStep === target
        ? 'text-[#087E78] font-bold underline underline-offset-4'
        : 'text-[#536273] hover:text-[#182635] hover:bg-[#E4EBE7]'
    }`;

  return (
    <footer
      id="app-footer"
      className="w-full bg-[#EDF2EF] border-t border-[#DFE5E1] mt-auto no-print"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <p className="text-xs font-semibold text-[#182635]">
            eSIM Diagnostic Assistant — Client-Side Mobile Troubleshooting &amp; Travel Utility
          </p>
          <p className="text-[11px] text-[#788593] leading-relaxed">
            Independent informational guidance for mobile subscribers and international travellers. Always follow official instructions from your carrier or travel eSIM provider before modifying or deleting an installed eSIM profile.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-1 sm:gap-1.5"
        >
          <button
            id="footer-about-btn"
            type="button"
            onClick={() => onNavigate('about')}
            className={linkClass('about')}
          >
            About
          </button>
          <button
            id="footer-privacy-btn"
            type="button"
            onClick={() => onNavigate('privacy')}
            className={linkClass('privacy')}
          >
            Privacy Policy
          </button>
          <button
            id="footer-disclaimer-btn"
            type="button"
            onClick={() => onNavigate('disclaimer')}
            className={linkClass('disclaimer')}
          >
            Disclaimer
          </button>
          <button
            id="footer-terms-btn"
            type="button"
            onClick={() => onNavigate('terms')}
            className={linkClass('terms')}
          >
            Terms of Use
          </button>
          <button
            id="footer-contact-btn"
            type="button"
            onClick={() => onNavigate('contact')}
            className={linkClass('contact')}
          >
            Contact
          </button>
          <button
            id="footer-help-btn"
            type="button"
            onClick={() => onNavigate('help_centre')}
            className={linkClass('help_centre')}
          >
            Help Centre
          </button>
        </nav>
      </div>
    </footer>
  );
};
