import Link from "next/link";
import { notFound } from "next/navigation";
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
    <div className="min-h-screen bg-paper text-ink relative">
      <div className="editorial-grain" />
      <header className="relative z-20 px-6 sm:px-12 h-[76px] hairline-b flex items-center justify-between">
        <div className="flex items-baseline gap-4">
          <Link
            href="/"
            className="font-display font-extrabold text-base sm:text-lg tracking-[0.22em] uppercase"
          >
            S.U.B.T.E.X.T.
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
            ARCHIVED MONOGRAPH // {record.storageBackend.toUpperCase()}
          </span>
        </div>

        <Link
          href="/"
          className="font-mono text-[10px] uppercase tracking-[0.18em] py-1.5 px-3 hairline-box hover:bg-ink hover:text-paper transition-colors"
        >
          ← NEW SPECIMEN INTERCEPT
        </Link>
      </header>

      <div className="relative z-10">
        <DossierView dossier={record.dossier} initialVotes={record.votes} />
      </div>
    </div>
  );
}
