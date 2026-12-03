import React from 'react';
import { ChevronDown, ShieldAlert } from 'lucide-react';
import { HelpCentreCategory, HelpCentreFaqItem } from '../data/helpCentreData';

interface FaqAccordionProps {
  items: HelpCentreFaqItem[];
  categories: HelpCentreCategory[];
  expandedIds: string[];
  onToggle: (id: string) => void;
  showCategoryBadge?: boolean;
  idPrefix?: string;
}

export const FaqAccordion: React.FC<FaqAccordionProps> = ({
  items,
  categories,
  expandedIds,
  onToggle,
  showCategoryBadge = true,
  idPrefix = 'faq',
}) => {
  const getCategoryTitle = (categoryId: HelpCentreFaqItem['categoryId']) =>
    categories.find((c) => c.id === categoryId)?.title || '';

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isExpanded = expandedIds.includes(item.id);
        const categoryTitle = getCategoryTitle(item.categoryId);

        return (
          <div
            key={item.id}
            className={`rounded-2xl border transition-colors bg-white ${
              isExpanded
                ? 'border-blue-300 shadow-xs'
                : 'border-slate-200/90 hover:border-slate-300'
            }`}
          >
            <button
              id={`${idPrefix}-toggle-${item.id}`}
              type="button"
              aria-expanded={isExpanded}
              onClick={() => onToggle(item.id)}
              className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-2xl"
            >
              <div className="min-w-0">
                {showCategoryBadge && categoryTitle && (
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/70 px-2 py-0.5 rounded-full mb-1.5">
                    {categoryTitle}
                  </span>
                )}
                <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                  {item.question}
                </h3>
              </div>

              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-transform duration-200 ${
                  isExpanded
                    ? 'bg-blue-50 text-blue-600 rotate-180'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <ChevronDown className="w-4 h-4" />
              </span>
            </button>

            {isExpanded && (
              <div
                id={`${idPrefix}-panel-${item.id}`}
                className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0 border-t border-slate-100 mt-1 space-y-2.5"
              >
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-3">
                  {item.answer}
                </p>

                {item.safetyNote && (
                  <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{item.safetyNote}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
