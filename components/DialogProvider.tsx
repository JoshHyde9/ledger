"use client";

import type { ReactNode, } from "react";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type DialogOptions = {
	title: string;
	description: string;
	confirmLabel: string;
	destructive?: boolean;
};

type Dialog = (options: DialogOptions) => Promise<boolean>;

const DialogContext = createContext<Dialog | null>(null);

export const DialogProvider = ({ children }: { children: ReactNode }) => {
	// Options are kept after closing so the text stays put during the exit animation
	const [options, setOptions] = useState<DialogOptions | null>(null);
	const [isOpen, setIsOpen] = useState(false);

	const resolver = useRef<((confirmed: boolean) => void) | null>(null);
	const returnFocus = useRef<HTMLElement | null>(null);

	const pathname = usePathname();

	const settle = useCallback((confirmed: boolean) => {
		resolver.current?.(confirmed);
		resolver.current = null;
		setIsOpen(false);
	}, []);

	const dialog = useCallback<Dialog>((next) => {
		resolver.current?.(false);

		// A menu item is gone by the time the dialog closes, so return to the menu's trigger instead
		const active = document.activeElement as HTMLElement | null;

		const triggerId = active?.closest(`[role="menu"]`)?.getAttribute("aria-labelledby");
		returnFocus.current = triggerId ? document.getElementById(triggerId) : active;

		setOptions(next);
		setIsOpen(true);

		return new Promise((resolve) => {
			resolver.current = resolve;
		});
	}, []);

	// Cancel if the page changes underneath the dialog
	// biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger
	useEffect(() => settle(false), [pathname, settle]);

	return (
		<DialogContext.Provider value={dialog}>
			{children}

			<AlertDialog open={isOpen} onOpenChange={(open) => !open && settle(false)}>
				{options && (
					<AlertDialogContent
						onCloseAutoFocus={(e) => {
							// There's no AlertDialogTrigger, so hand focus back to the button that asked
							e.preventDefault();
							returnFocus.current?.focus();
						}}
					>
						<AlertDialogHeader>
							<AlertDialogTitle>{options.title}</AlertDialogTitle>
							<AlertDialogDescription>{options.description}</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Cancel</AlertDialogCancel>
							<AlertDialogAction variant={options.destructive ? "destructive" : "default"} onClick={() => settle(true)}>
								{options.confirmLabel}
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				)}
			</AlertDialog>
		</DialogContext.Provider>
	);
};

export const useDialog = () => {
	const dialog = useContext(DialogContext);

	if (!dialog) throw new Error("useDialog must be used inside ConfirmProvider");

	return dialog;
};
