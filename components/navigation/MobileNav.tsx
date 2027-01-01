import { Menu, Moon, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { cn } from "@/lib/utils";

import { isActive, navigation } from "./nav-links";

export const MobileNav = ({ gstRegistered }: { gstRegistered: boolean }) => {
	const pathname = usePathname();
	const { resolvedTheme, setTheme } = useTheme();
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	const isDark = mounted && resolvedTheme === "dark";

	return (
		<Sheet>
			{/* Menu trigger */}
			<SheetTrigger asChild>
				<Button
					variant="ghost"
					size="default"
					aria-label="Open navigation menu"
					className="text-white hover:bg-white/10 hover:text-white lg:hidden"
				>
					<Menu className="size-5" />
				</Button>
			</SheetTrigger>

			{/* Navigation sheet */}
			<SheetContent
				side="right"
				showCloseButton={false}
				className="flex w-75 flex-col border-border bg-background p-0 text-foreground sm:w-85"
			>
				{/* Header */}
				<div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
					<SheetTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
						<b className="py-3.5 text-lg whitespace-nowrap">
							Ledger<span className="text-primary">.</span>
						</b>
					</SheetTitle>

					<SheetClose asChild>
						<Button variant="ghost" size="default" aria-label="Close navigation menu" className="text-muted-foreground">
							<X className="size-5" />
						</Button>
					</SheetClose>
				</div>

				{/* Navigation links */}
				<nav className="flex-1 space-y-1 overflow-y-auto p-3">
					{navigation
						.filter((item) => item.href !== "/bas" || gstRegistered)
						.map((item) => {
							const active = isActive(pathname, item.href);
							const Icon = item.icon;

							return (
								<SheetClose asChild key={item.name}>
									<Link
										href={item.href}
										aria-current={active ? "page" : undefined}
										className={cn(
											"flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors",
											active
												? "bg-primary/10 text-primary"
												: "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
										)}
									>
										<Icon className="size-4.5" />
										{item.name}
									</Link>
								</SheetClose>
							);
						})}
				</nav>

				{/* Bottom appearance section */}
				<div className="shrink-0 border-t border-border p-4">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-3">
							{isDark ? (
								<Moon className="size-5 text-muted-foreground" />
							) : (
								<Sun className="size-5 text-muted-foreground" />
							)}

							<div className="space-y-0.5">
								<p className="text-sm font-medium text-foreground">Appearance</p>
								<p className="text-xs text-muted-foreground">
									{mounted ? (isDark ? "Dark mode" : "Light mode") : "Loading theme..."}
								</p>
							</div>
						</div>

						<Button variant="outline" size="sm" disabled={!mounted} onClick={() => setTheme(isDark ? "light" : "dark")}>
							{isDark ? (
								<>
									<Sun className="mr-2 size-4" />
									Light
								</>
							) : (
								<>
									<Moon className="mr-2 size-4" />
									Dark
								</>
							)}
						</Button>
					</div>
				</div>
			</SheetContent>
		</Sheet>
	);
};
