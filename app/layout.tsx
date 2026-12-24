import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Shell from "@/components/Shell";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = { title: "Ledger – Simple Accounting" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Follow the system light/dark setting (shadcn/ui themes via a `.dark` class)
const theme = "document.documentElement.classList.toggle('dark',matchMedia('(prefers-color-scheme: dark)').matches)";

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<script dangerouslySetInnerHTML={{ __html: theme }} />
			</head>
			<body>
				<ThemeProvider>
					<Shell>{children}</Shell>
				</ThemeProvider>
			</body>
		</html>
	);
}
