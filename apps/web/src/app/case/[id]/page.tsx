import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Radar } from "lucide-react";
import { getCaseFile } from "@subtext/db";
import DossierView from "@/components/DossierView";

export const dynamic = "force-dynamic";

export default async function SharedCasePage({
  params
}: {
  params: { id: string };
}) {
  const record = await getCaseFile(params.id);
  if (!record) {
    notFound();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center">
            <Radar className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <div className="text-base font-bold font-mono text-white">
              S.U.B.T.E.X.T. // ARCHIVED INTERCEPT DOSSIER
            </div>
            <div className="text-xs text-slate-400 font-mono">
              STORAGE: {record.storageBackend.toUpperCase()}
            </div>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-400 text-xs font-mono text-slate-200 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Open Diagnostic Console
        </Link>
      </header>

      <DossierView dossier={record.dossier} initialVotes={record.votes} />
    </div>
  );
}
