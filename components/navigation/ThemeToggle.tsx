"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

export const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();

	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	if (!mounted) {
		return (
			<Button variant="ghost" size="default" disabled>
				<Sun className="size-5" />
			</Button>
		);
	}

	const isDark = theme === "dark";

	return (
		<Button
			variant="ghost"
			size="default"
			onClick={() => setTheme(isDark ? "light" : "dark")}
			aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
			title={`Switch to ${isDark ? "light" : "dark"} mode`}
			className="text-white hover:bg-white/10 hover:text-white"
		>
			{isDark ? <Moon className="size-5" /> : <Sun className="size-5" />}
		</Button>
	);
};
