"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileNav } from "@/components/navigation/MobileNav";
import { isActive, navigation } from "@/components/navigation/nav-links";
import { ThemeToggle } from "@/components/navigation/ThemeToggle";
import { cn } from "@/lib/utils";

export const MainNav = ({ gstRegistered }: { gstRegistered: boolean }) => {
	const pathname = usePathname();

	return (
		<header className="w-full  bg-[#1c3556] text-white dark:bg-[#0b2038] border-b border-[#36516e]/40">
			<div className="mx-auto flex h-16 max-w-screen-2xl items-center justify-between px-4 sm:px-6 lg:px-8">
				<Link href="/" className="flex shrink-0 items-center gap-2">
					<b className="py-3.5 text-lg whitespace-nowrap">
						Ledger<span className="text-primary">.</span>
					</b>
				</Link>

				<nav className="hidden h-full items-center gap-1 lg:flex">
					{navigation
						.filter((item) => item.href !== "/bas" || gstRegistered)
						.map((item) => {
							const active = isActive(pathname, item.href);

							return (
								<Link
									key={item.name}
									href={item.href}
									aria-current={active ? "page" : undefined}
									className={cn(
										"relative flex h-full items-center px-3 text-sm font-medium transition-colors hover:text-white",
										active ? "text-white" : "text-white/65",
										"after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:transition-colors",
										active ? "after:bg-primary dark:after:bg-primary" : "after:bg-transparent gover:after:bg-white/30",
									)}
								>
									{item.name}
								</Link>
							);
						})}
				</nav>

				<div className="hidden lg:flex">
					<ThemeToggle />
				</div>

				<MobileNav gstRegistered={gstRegistered} />
			</div>
		</header>
	);
};
