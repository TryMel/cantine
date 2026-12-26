/** @type {import('next').NextConfig} */
const configuration = {
  env: {
    NEXT_PUBLIC_SITE_URL: process.env.FRONTEND_PUBLIC_URL ?? "http://localhost:3000"
  },
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" }
        ]
      }
    ];
  }
};

export default configuration;
