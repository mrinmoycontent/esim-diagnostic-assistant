import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  BookOpen,
  Search,
  X,
  ArrowLeft,
  ArrowRight,
  Printer,
  Download,
  Loader2,
  ShieldAlert,
  AlertTriangle,
  Info,
  Activity,
  Plane,
  ShieldCheck,
} from 'lucide-react';
import {
  HELP_CENTRE_CATEGORIES,
  HELP_CENTRE_FAQS,
  HELP_CENTRE_SAFETY_WARNINGS,
  HelpCentreCategoryId,
  searchHelpCentreFaqs,
} from '../data/helpCentreData';
import { FaqAccordion } from './FaqAccordion';
import { generateHelpGuidePdf, downloadOrOpenPdfBlob } from '../utils/pdfExport';

interface HelpCentreScreenProps {
  onBackToHome: () => void;
  onStartDiagnosis: () => void;
  onOpenConnectivityTest: () => void;
  onOpenTravelMode: () => void;
}

export const HelpCentreScreen: React.FC<HelpCentreScreenProps> = ({
  onBackToHome,
  onStartDiagnosis,
  onOpenConnectivityTest,
  onOpenTravelMode,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<HelpCentreCategoryId | 'all'>('all');
  const [expandedIds, setExpandedIds] = useState<string[]>([HELP_CENTRE_FAQS[0].id]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const generatingPdfRef = useRef(false);

  // Clear temporary Help Centre interaction state on page leave/refresh
  useEffect(() => {
    const clearTransient = () => {
      setSearchQuery('');
      setSelectedCategory('all');
      setExpandedIds([]);
      setPdfError(null);
      setIsGeneratingPdf(false);
      generatingPdfRef.current = false;
    };
    window.addEventListener('beforeunload', clearTransient);
    window.addEventListener('pagehide', clearTransient);
    return () => {
      window.removeEventListener('beforeunload', clearTransient);
      window.removeEventListener('pagehide', clearTransient);
    };
  }, []);

  const filteredFaqs = useMemo(
    () => searchHelpCentreFaqs(searchQuery, selectedCategory),
    [searchQuery, selectedCategory]
  );

  const toggleFaq = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExpandAll = () => {
    setExpandedIds(filteredFaqs.map((item) => item.id));
  };

  const handleCollapseAll = () => {
    setExpandedIds([]);
  };

  const handlePrintHelpGuide = () => {
    window.print();
  };

  const handleDownloadHelpGuidePdf = () => {
    if (generatingPdfRef.current) return;
    generatingPdfRef.current = true;
    setIsGeneratingPdf(true);
    setPdfError(null);
    try {
      const { blob, filename } = generateHelpGuidePdf();
      downloadOrOpenPdfBlob(blob, filename);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to generate PDF in this browser.';
      setPdfError(
        `${msg} You can still use the Print button to print or save via your browser print dialog.`
      );
    } finally {
      window.setTimeout(() => {
        generatingPdfRef.current = false;
        setIsGeneratingPdf(false);
      }, 250);
    }
  };

  const getWarningStyles = (severity: 'critical' | 'caution' | 'info') => {
    switch (severity) {
      case 'critical':
        return {
          box: 'bg-rose-50 border-rose-200 text-rose-950',
          badge: 'CRITICAL SAFETY RULE',
          Icon: ShieldAlert,
          iconColor: 'text-rose-600',
        };
      case 'caution':
        return {
          box: 'bg-amber-50 border-amber-200 text-amber-950',
          badge: 'ROAMING CAUTION',
          Icon: AlertTriangle,
          iconColor: 'text-amber-600',
        };
      case 'info':
      default:
        return {
          box: 'bg-[#E8F2EF] border-[#C9DED8] text-[#182635]',
          badge: 'IMPORTANT GUIDANCE',
          Icon: Info,
          iconColor: 'text-[#087E78]',
        };
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 sm:py-8 print-report-wrapper">
      {/* Interactive Help Centre UI (hidden when printing PDF) */}
      <div className="no-print space-y-6">
        {/* Top Action & Title Card */}
        <div className="bg-white rounded-xl border border-[#DFE5E1] p-5 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 mb-6 border-b border-[#DFE5E1]">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-[#E8F2EF] text-[#087E78] border border-[#C9DED8] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#087E78] block mb-0.5">
                  Customer Knowledge Base
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#182635] tracking-tight">
                  eSIM Help Centre &amp; FAQs
                </h1>
                <p className="text-xs sm:text-sm text-[#536273] mt-1 max-w-2xl">
                  Plain-language answers on eSIM setup, QR codes, No Service, APN settings, Data Roaming, and contacting supported carriers. Runs in temporary memory.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                id="download-help-guide-btn"
                type="button"
                disabled={isGeneratingPdf}
                onClick={handleDownloadHelpGuidePdf}
                aria-busy={isGeneratingPdf}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#182635] hover:bg-slate-800 disabled:opacity-60 disabled:cursor-wait text-white text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                {isGeneratingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-[#C9DED8]" />
                    <span>Download PDF</span>
                  </>
                )}
              </button>

              <button
                id="print-help-guide-btn"
                type="button"
                onClick={handlePrintHelpGuide}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-white hover:bg-[#EDF2EF] border border-slate-300 text-[#182635] text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#087E78]" />
                <span>Print</span>
              </button>

              <button
                id="help-centre-start-diagnosis-btn"
                type="button"
                onClick={onStartDiagnosis}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] bg-[#087E78] hover:bg-[#06665F] text-white text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                <span>Start eSIM Diagnosis</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {pdfError && (
            <div
              id="help-pdf-error"
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start justify-between gap-3"
            >
              <span>{pdfError}</span>
              <button
                type="button"
                onClick={() => setPdfError(null)}
                aria-label="Dismiss PDF error"
                className="p-0.5 rounded hover:bg-rose-100 text-rose-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Search Input */}
          <div className="mb-5">
            <label htmlFor="help-centre-search-input" className="sr-only">
              Search eSIM help questions and topics
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#788593] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="help-centre-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search help topics (e.g. No Service, QR code, Data Roaming, APN, delete)..."
                className="w-full pl-11 pr-10 py-3 bg-[#F5F6F3] border border-slate-300 rounded-lg text-sm text-[#182635] placeholder:text-[#788593] focus:outline-none focus:ring-2 focus:ring-[#087E78] focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  id="help-centre-clear-search-btn"
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear help search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#788593] hover:text-[#536273] hover:bg-slate-200/70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 6 Help Categories Filter Bar */}
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#788593] block mb-2">
              Browse by Category
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                id="help-cat-all"
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#182635] text-white border-[#182635]'
                    : 'bg-[#F5F6F3] text-[#536273] border-[#DFE5E1] hover:border-slate-300 hover:bg-[#EDF2EF]'
                }`}
              >
                All Topics ({HELP_CENTRE_FAQS.length})
              </button>

              {HELP_CENTRE_CATEGORIES.map((cat) => {
                const count = HELP_CENTRE_FAQS.filter((q) => q.categoryId === cat.id).length;
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    id={`help-cat-${cat.id}`}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#087E78] text-white border-[#087E78]'
                        : 'bg-[#F5F6F3] text-[#536273] border-[#DFE5E1] hover:border-slate-300 hover:bg-[#EDF2EF]'
                    }`}
                  >
                    {cat.title} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Core Safety Warnings Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {HELP_CENTRE_SAFETY_WARNINGS.map((warning) => {
            const style = getWarningStyles(warning.severity);
            const WarnIcon = style.Icon;
            return (
              <div
                key={warning.id}
                className={`p-4 rounded-2xl border ${style.box} flex items-start gap-3`}
              >
                <WarnIcon className={`w-5 h-5 ${style.iconColor} shrink-0 mt-0.5`} />
                <div className="text-xs leading-relaxed">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 block mb-0.5">
                    {style.badge}
                  </span>
                  <strong className="font-bold block mb-1">{warning.title}</strong>
                  <p className="opacity-90">{warning.message}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Matching FAQs Header & Expand/Collapse Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p id="help-centre-result-count" className="text-xs font-semibold text-[#536273]">
            Showing {filteredFaqs.length} of {HELP_CENTRE_FAQS.length} help topic(s)
            {selectedCategory !== 'all' &&
              ` in ${
                HELP_CENTRE_CATEGORIES.find((c) => c.id === selectedCategory)?.title || ''
              }`}
            {searchQuery.trim() && ` matching "${searchQuery.trim()}"`}
          </p>

          {filteredFaqs.length > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <button
                id="help-centre-expand-all-btn"
                type="button"
                onClick={handleExpandAll}
                className="font-semibold text-[#087E78] hover:text-[#06665F] cursor-pointer"
              >
                Expand all
              </button>
              <span className="text-slate-300">|</span>
              <button
                id="help-centre-collapse-all-btn"
                type="button"
                onClick={handleCollapseAll}
                className="font-semibold text-[#536273] hover:text-[#182635] cursor-pointer"
              >
                Collapse all
              </button>
            </div>
          )}
        </div>

        {/* Interactive FAQ List */}
        {filteredFaqs.length > 0 ? (
          <FaqAccordion
            items={filteredFaqs}
            categories={HELP_CENTRE_CATEGORIES}
            expandedIds={expandedIds}
            onToggle={toggleFaq}
            idPrefix="help-faq"
          />
        ) : (
          <div className="bg-white rounded-xl border border-[#DFE5E1] p-8 text-center">
            <p className="text-sm font-bold text-[#182635] mb-1">
              No matching Help Centre topics found
            </p>
            <p className="text-xs text-[#536273] mb-4">
              Try a broader search term or reset your filters to view all eSIM help topics.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-4 py-2 bg-[#087E78] text-white text-xs font-semibold rounded-lg cursor-pointer hover:bg-[#06665F]"
            >
              Show All Help Topics
            </button>
          </div>
        )}

        {/* Quick Diagnostic & Tools Footer Card */}
        <div className="bg-white rounded-xl border border-[#DFE5E1] p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#087E78] mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>In-Memory Search • Need Step-by-Step Help?</span>
            </div>
            <p className="text-xs sm:text-sm text-[#536273]">
              Still experiencing an issue? Start the guided diagnosis, check internet reachability, or prepare with Travel eSIM Mode.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button
              id="help-footer-back-home-btn"
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-[#EDF2EF] border border-slate-300 text-[#182635] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>

            <button
              id="help-footer-connectivity-btn"
              type="button"
              onClick={onOpenConnectivityTest}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#E8F2EF] hover:bg-[#C9DED8]/60 border border-[#C9DED8] text-[#087E78] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5 text-[#087E78]" />
              <span>Test Internet Connectivity</span>
            </button>

            <button
              id="help-footer-travel-btn"
              type="button"
              onClick={onOpenTravelMode}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#EDF2EF] hover:bg-[#E4EBE7] border border-[#DFE5E1] text-[#182635] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Plane className="w-3.5 h-3.5 text-[#087E78]" />
              <span>Travel Mode</span>
            </button>
          </div>
        </div>
      </div>

      {/* Printable Full A4 Help Guide (hidden on screen via .print-only, always shown in print/PDF regardless of filters) */}
      <div
        id="help-guide-print-document"
        className="print-only print-container bg-white text-[#182635]"
      >
        <div className="border-b border-slate-300 pb-4 mb-5 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-[#182635]">
              eSIM Diagnostic Assistant — Customer Help Guide &amp; FAQs
            </h1>
            <p className="text-xs text-[#536273] mt-0.5">
              Offline Reference Guide • Safe eSIM Troubleshooting &amp; Roaming Practices
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#788593] shrink-0">
            {HELP_CENTRE_FAQS.length} Topics • {HELP_CENTRE_CATEGORIES.length} Categories
          </span>
        </div>

        {/* Printable Safety Warnings */}
        <div className="mb-6">
          <h2 className="print-heading-avoid-orphan text-xs font-bold uppercase tracking-wider text-[#182635] mb-2.5">
            Key eSIM Safety &amp; Accuracy Rules
          </h2>
          <div className="space-y-2">
            {HELP_CENTRE_SAFETY_WARNINGS.map((warning) => (
              <div
                key={warning.id}
                className="print-avoid-break p-3 rounded-lg border border-slate-300 text-xs"
              >
                <strong className="font-bold text-[#182635] block mb-0.5">
                  [{warning.severity.toUpperCase()}] {warning.title}
                </strong>
                <p className="text-[#536273] leading-relaxed">{warning.message}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Printable All Categories & Questions/Answers */}
        <div className="space-y-5">
          {HELP_CENTRE_CATEGORIES.map((category) => {
            const catItems = HELP_CENTRE_FAQS.filter((q) => q.categoryId === category.id);
            if (catItems.length === 0) return null;
            const [firstItem, ...restItems] = catItems;

            return (
              <div key={category.id} className="space-y-2.5">
                {/* Keep category heading coupled with at least its first Q&A so headings never orphan across A4 page breaks */}
                <div className="print-avoid-break space-y-2.5">
                  <div className="print-heading-avoid-orphan border-b border-slate-300 pb-1">
                    <h2 className="text-sm font-bold text-[#182635]">{category.title}</h2>
                    <p className="text-[11px] text-[#536273]">{category.description}</p>
                  </div>

                  {firstItem && (
                    <div className="print-avoid-break p-3 rounded-lg border border-[#DFE5E1] text-xs">
                      <h3 className="font-bold text-[#182635] mb-1">{firstItem.question}</h3>
                      <p className="text-[#536273] leading-relaxed">{firstItem.answer}</p>
                      {firstItem.safetyNote && (
                        <p className="text-rose-900 font-semibold mt-1.5">
                          Safety Note: {firstItem.safetyNote}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {restItems.map((item) => (
                  <div
                    key={item.id}
                    className="print-avoid-break p-3 rounded-lg border border-[#DFE5E1] text-xs"
                  >
                    <h3 className="font-bold text-[#182635] mb-1">{item.question}</h3>
                    <p className="text-[#536273] leading-relaxed">{item.answer}</p>
                    {item.safetyNote && (
                      <p className="text-rose-900 font-semibold mt-1.5">
                        Safety Note: {item.safetyNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-3 border-t border-[#DFE5E1] text-[10px] text-[#788593] flex justify-between">
          <span>eSIM Diagnostic Assistant • Local Browser Reference</span>
          <span>Follow official provider instructions for plan-specific details</span>
        </div>
      </div>
    </div>
  );
};
