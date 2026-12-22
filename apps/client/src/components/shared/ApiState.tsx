"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { useI18n } from "@/components/shared/LanguageProvider";

export function LoadingState({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
      <LoaderCircle className="h-4 w-4 animate-spin" />
      {label ?? t("Loading...")}
    </div>
  );
}

/** Shows an error; API and fallback messages are translated here. */
export function ErrorState({ message }: { message: string }) {
  const { message: translate } = useI18n();
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{translate(message)}</span>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}
