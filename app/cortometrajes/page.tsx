import FormatCatalogPage, { formatMetadata, formatBySlug } from "@/components/format-catalog-page";

const DEF = formatBySlug("cortometrajes")!;

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  return formatMetadata(DEF, params.page);
}

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <FormatCatalogPage def={DEF} searchParams={searchParams} />;
}
