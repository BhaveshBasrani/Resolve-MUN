export default function robots() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://resolvemun.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/scan"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
