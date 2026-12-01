/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: [
    "http://100.64.78.128:3001",
    "https://100.64.78.128:3001",
    "http://100.91.6.89:3001",
    "https://100.91.6.89:3001"
  ],
  serverExternalPackages: ["pdfkit"],
  async redirects() {
    return [
      // 2026-12-02: the old blog post duplicated the help guide and described an
      // outdated WING path; consolidate on the maintained guide.
      {
        source: "/blog/coupang-review-csv-export",
        destination: "/help/coupang-review-csv-export",
        permanent: true
      }
    ];
  },
  // Ensure AFM data and project fonts are available in production tracing outputs.
  outputFileTracingIncludes: {
    "/*": ["./node_modules/pdfkit/js/data/**/*", "./assets/fonts/**/*"]
  }
};

module.exports = nextConfig;
