import Head from "next/head";
import AtelierHome, { ATELIER_PAGE_DETAILS, type AtelierView } from "./AtelierHome";
import { getBrandCopy, type BrandVariant } from "@/src/lib/schema";

export default function AtelierPage({ variant, view }: {
  variant: BrandVariant;
  view: Exclude<AtelierView, "home">;
}) {
  const copy = getBrandCopy(variant);
  const details = ATELIER_PAGE_DETAILS[view];

  return <>
    <Head>
      <title>{details.title} | {copy.siteName}</title>
      <meta name="description" content={details.summary} />
      <link rel="canonical" href={`${copy.canonical}/${view}`} />
      <meta property="og:title" content={`${details.title} | ${copy.siteName}`} />
      <meta property="og:description" content={details.summary} />
    </Head>
    <AtelierHome variant={variant} view={view} />
  </>;
}
