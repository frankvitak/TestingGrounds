/**
 * DocumentsSection — Lists all documents received during the negotiation.
 * OTDs, car lists, warranty info, benefits, etc. Each has view/download actions.
 */
"use client";

import {
  FileText,
  Download,
  Eye,
  FileSpreadsheet,
  Shield,
  Gift,
  File,
} from "lucide-react";
import { DealerDocument } from "@/lib/otd/detail-db";

interface DocumentsSectionProps {
  documents: DealerDocument[];
}

const typeConfig: Record<
  DealerDocument["type"],
  { icon: typeof FileText; label: string }
> = {
  otd: { icon: FileText, label: "OTD" },
  car_list: { icon: FileSpreadsheet, label: "Inventory" },
  benefits: { icon: Gift, label: "Benefits" },
  warranty: { icon: Shield, label: "Warranty" },
  other: { icon: File, label: "Document" },
};

export default function DocumentsSection({ documents }: DocumentsSectionProps) {
  if (documents.length === 0) return null;

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-[var(--foreground)] mb-4">
        Documents
      </h3>

      <div className="space-y-2">
        {[...documents].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((doc) => {
          const config = typeConfig[doc.type];
          const Icon = config.icon;

          return (
            <div
              key={doc.id}
              className="flex items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-3 hover:bg-[var(--muted)]/50 transition-colors"
            >
              {/* Icon */}
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  doc.type === "otd"
                    ? "bg-green-100 text-green-700"
                    : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>

              {/* Name + date */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--foreground)] truncate">
                  {doc.name}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {new Date(doc.date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-[var(--muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
                    {config.label}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => alert(`Viewing: ${doc.name}`)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                  title="View document"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => alert(`Downloading: ${doc.name}`)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                  title="Download document"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
