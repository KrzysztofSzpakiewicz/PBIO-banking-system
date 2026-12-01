import { PageHeader } from "@/components/ui/PageHeader";

export default function StatusLoading() {
  return (
    <>
      <PageHeader title="Status połączenia" description="Sprawdzanie dostępności API i bazy danych." />
      <p role="status" className="text-sm text-muted">Trwa sprawdzanie połączenia…</p>
    </>
  );
}
