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
    <div className="relative min-h-[100dvh] overflow-x-clip">
      <div className="grain" aria-hidden="true" />
      <header className="sticky top-0 z-20 border-b border-line bg-lab/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 md:px-8">
          <Link href="/" className="font-mono text-sm font-medium tracking-[0.2em]">
            S.U.B.T.E.X.T.
          </Link>
          <Link
            href="/"
            className="inline-flex h-9 items-center rounded-full bg-signal px-4 text-sm font-medium text-lab transition-colors hover:bg-signal-hover"
          >
            Read your own
          </Link>
        </div>
      </header>
      <main>
        <DossierView dossier={record.dossier} initialVotes={record.votes} />
      </main>
    </div>
  );
}
