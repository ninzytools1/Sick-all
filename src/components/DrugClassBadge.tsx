import type { DrugClass } from '../types/medical';
import { getDrugClassMeta } from '../utils/medicalLogic';

interface DrugClassBadgeProps {
  drugClass: DrugClass;
  showDescription?: boolean;
}

export function DrugClassBadge({ drugClass, showDescription = false }: DrugClassBadgeProps) {
  const meta = getDrugClassMeta(drugClass);
  return (
    <div className="inline-flex flex-col gap-1">
      <span
        className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-semibold w-fit ${meta.badgeClasses}`}
      >
        <span
          aria-hidden="true"
          className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${meta.circleMarker}`}
        >
          {meta.shortBadge}
        </span>
        <span>{meta.label}</span>
      </span>
      {showDescription && (
        <span className="text-xs text-slate-600 dark:text-slate-400">{meta.description}</span>
      )}
    </div>
  );
}
