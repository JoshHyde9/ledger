"use client";

import { format, parse } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { cn } from "@/lib/utils";

interface FormDatePickerProps {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
}

export function FormDatePicker({ value, onChange, placeholder = "Select date" }: FormDatePickerProps) {

  const selected = value ? parse(value, "yyyy-MM-dd", new Date()) : undefined;

	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					type="button"
					variant="outline"
					className={cn("w-full justify-start text-left font-normal", !selected && "text-muted-foreground")}
				>
					<CalendarIcon className="mr-2 size-4" />
					{selected && !Number.isNaN(selected.getTime()) ? format(selected, "dd MMM yyyy") : placeholder}
				</Button>
			</PopoverTrigger>

			<PopoverContent className="w-auto p-0 border-border bg-card text-card-foreground" align="start">
				<Calendar
					mode="single"
					selected={selected}
					onSelect={(date) => onChange(date ? format(date, "yyyy-MM-dd") : "")}
				/>
			</PopoverContent>
		</Popover>
	);
}
