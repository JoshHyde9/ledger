import type { NextConfig } from "next";

const config: NextConfig = {
	reactStrictMode: true,
	output: "standalone",
	serverExternalPackages: ["postgres", "nodemailer", "@react-pdf/renderer"],
	outputFileTracingIncludes: { "/**": ["./node_modules/pdfkit/js/standard-fonts/**/*"] },
	experimental: {
		serverActions: {
			bodySizeLimit: "12mb",
		},
	},
};

export default config;
