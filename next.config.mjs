export default {
  distDir: process.env.NODE_ENV === "production" ? ".next-prod" : ".next",
  outputFileTracingRoot: process.cwd(),
  devIndicators: false,
  experimental: { cpus: 2 },
};
