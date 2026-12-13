import type { NextConfig } from "next";

const config: NextConfig = {
	reactStrictMode: true,
	output: "standalone",
	serverExternalPackages: ["postgres"],
	experimental: {
		serverActions: {
			bodySizeLimit: "12mb",
		},
	},
};

export default config;
