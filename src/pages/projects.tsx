import type { GetServerSideProps } from 'next';

// Keep the old bookmarked address on the reviewed Fun Projects page.
export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: '/fun-projects/', permanent: false },
});

export default function ProjectsRedirect() { return null; }
