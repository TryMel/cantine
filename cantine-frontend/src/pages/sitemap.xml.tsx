import type { GetServerSideProps } from "next";

const adresseSite = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const pagesPubliques = ["/", "/menu-public", "/faq"];

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const urls = pagesPubliques.map((chemin) => (
    `<url><loc>${new URL(chemin, adresseSite).toString()}</loc></url>`
  )).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  res.write(xml);
  res.end();
  return { props: {} };
};

export default function SitemapXml() {
  return null;
}
