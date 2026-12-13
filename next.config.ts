import type { NextConfig } from "next";

const config: NextConfig = {
	reactStrictMode: true,
	output: process.env.STANDALONE === "1" ? "standalone" : undefined,
	serverExternalPackages: ["postgres"],
	experimental: { serverActions: { bodySizeLimit: "12mb" } }, // receipts are uploaded through server actions
};
export default config;
