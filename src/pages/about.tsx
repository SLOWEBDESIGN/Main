import type { GetServerSideProps, InferGetServerSidePropsType } from "next";
import AtelierPage from "@/src/components/atelier/AtelierPage";
import { getRequestBrandVariant, type BrandVariant } from "@/src/lib/schema";

export const getServerSideProps: GetServerSideProps<{ variant: BrandVariant }> = async ({ req }) => {
  return { props: { variant: getRequestBrandVariant(req.headers) } };
};

export default function AboutPage({ variant }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <AtelierPage variant={variant} view="about" />;
}
