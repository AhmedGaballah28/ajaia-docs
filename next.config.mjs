/** @type {import('next').NextConfig} */
const nextConfig = {
  // Produces .next/standalone so the Docker image only ships what it needs.
  output: "standalone",
  // better-sqlite3 is a native module: keep it out of the bundler and load it at runtime.
  serverExternalPackages: ["better-sqlite3"],
  outputFileTracingIncludes: {
    "/**": ["./node_modules/better-sqlite3/build/Release/*.node"],
  },
};

export default nextConfig;
