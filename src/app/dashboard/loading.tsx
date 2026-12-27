import { getT } from "@/lib/i18n/server";

export default async function Loading() {
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6" role="status" aria-label={t("Loading")}>
      <div className="h-9 w-64 rounded bg-secondary" />
      <div className="h-40 rounded-lg bg-secondary" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-56 rounded-lg bg-secondary" />)}
      </div>
    </div>
  );
}
