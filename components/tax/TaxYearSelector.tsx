"use client";

import type { FinancialYear } from "@/lib/tax/financial-year";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type TaxYearSelectorProps = {
	value: number;
	options: FinancialYear[];
};

export const TaxYearSelector = ({ value, options }: TaxYearSelectorProps) => {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [isPending, startTransition] = useTransition();

	const handleChange = (year: string) => {
		const params = new URLSearchParams(searchParams.toString());

		params.set("year", year);

		startTransition(() => {
			router.replace(`${pathname}?${params.toString()}`, {
				scroll: false,
			});
		});
	}

	return (
		<Select value={String(value)} onValueChange={handleChange} disabled={isPending}>
			<SelectTrigger className="w-40 bg-card">
				<SelectValue placeholder="Financial year" />
			</SelectTrigger>

			<SelectContent className="bg-card">
				{options.map((option) => (
					<SelectItem key={option.startYear} value={String(option.startYear)}>
						FY{option.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
};
