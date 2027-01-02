"use client";

import type { ChecklistItem } from "@/lib/tax/types";

import { CheckCircle2, ChevronDown, Circle, StickyNote } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

import { updateTaxChecklistItem, updateTaxChecklistNotes } from "@/app/tax/actions";

type TaxPreparationChecklistProps = {
	items: ChecklistItem[];
};

export const TaxPreparationChecklist = ({ items }: TaxPreparationChecklistProps) => {
	const router = useRouter();
	const [isPending, startTransition] = useTransition();

	const [notes, setNotes] = useState<Record<number, string>>(() =>
		Object.fromEntries(items.map((item) => [item.id, item.notes ?? ""])),
	);

	const [expandedNotes, setExpandedNotes] = useState<Record<number, boolean>>({});
	const [savingNotes, setSavingNotes] = useState<number | null>(null);

	const completedCount = items.filter((item) => item.completed).length;
	const totalCount = items.length;
	const progress = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

	function handleToggle(id: number, checked: boolean) {
		startTransition(async () => {
			try {
				await updateTaxChecklistItem(id, checked);
				router.refresh();
			} catch (error) {
				console.error("Unable to update checklist item:", error);
			}
		});
	}

	const handleSaveNotes = async (id: number) => {
		setSavingNotes(id);

		try {
			await updateTaxChecklistNotes(id, notes[id] ?? "");
			router.refresh();
		} catch (error) {
			console.error("Unable to save checklist notes:", error);
		} finally {
			setSavingNotes(null);
		}
	};

	const toggleNotes = (id: number) => {
		setExpandedNotes((current) => ({
			...current,
			[id]: !current[id],
		}));
	};

	return (
		<section className="rounded-xl border bg-card p-5">
			{/* Header */}
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h2 className="text-lg font-semibold">Tax preparation checklist</h2>
					<p className="mt-1 text-sm text-muted-foreground">Track the work required to prepare your tax return.</p>
				</div>

				<div className="text-right">
					<p className="text-2xl font-semibold tabular-nums">
						{completedCount}/{totalCount}
					</p>
					<p className="text-xs text-muted-foreground">Tasks completed</p>
				</div>
			</div>

			{/* Progress */}
			<div className="mt-5">
				<div
					className="h-2 overflow-hidden rounded-full bg-muted"
					role="progressbar"
					aria-valuenow={progress}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-label="Tax preparation progress"
				>
					<div
						className="h-full rounded-full bg-primary transition-all duration-300"
						style={{ width: `${progress}%` }}
					/>
				</div>

				<p className="mt-2 text-xs text-muted-foreground">{progress}% complete</p>
			</div>

			{/* Checklist grid */}
			<div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
				{items.map((item) => {
					const hasNotes = Boolean(item.notes?.trim());
					const isExpanded = Boolean(expandedNotes[item.id]);
					const notesChanged = (notes[item.id] ?? "") !== (item.notes ?? "");

					return (
						<div
							key={item.id}
							className={`rounded-lg border p-4 transition-colors ${item.completed ? "bg-muted/30" : "bg-background"}`}
						>
							<div className="flex items-start gap-3">
								<Checkbox
									id={`tax-checklist-${item.id}`}
									checked={item.completed}
									disabled={isPending}
									onCheckedChange={(checked) => handleToggle(item.id, checked === true)}
									className="mt-0.5"
								/>

								<div className="min-w-0 flex-1">
									<label
										htmlFor={`tax-checklist-${item.id}`}
										className={`block cursor-pointer text-sm font-medium leading-snug ${
											item.completed ? "text-muted-foreground" : ""
										}`}
									>
										{item.title}
									</label>

									<p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>

									<div className="mt-3 flex flex-wrap items-center justify-between gap-2">
										<div className="flex items-center gap-1.5 text-xs">
											{item.completed ? (
												<>
													<CheckCircle2 className="size-3.5 text-green-600" />
													<span className="text-muted-foreground">
														{item.completedAt
															? `Completed ${new Intl.DateTimeFormat("en-AU", {
																	dateStyle: "medium",
																}).format(new Date(item.completedAt))}`
															: "Completed"}
													</span>
												</>
											) : (
												<>
													<Circle className="size-3.5 text-muted-foreground" />
													<span className="text-muted-foreground">Not completed</span>
												</>
											)}
										</div>

										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="h-7 gap-1.5 px-2 text-xs text-muted-foreground"
											onClick={() => toggleNotes(item.id)}
										>
											<StickyNote className="size-3.5" />
											{hasNotes || notesChanged ? "View notes" : "Add notes"}
											<ChevronDown className={`size-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
										</Button>
									</div>

									{/* Collapsible notes */}
									{isExpanded && (
										<div className="mt-3 space-y-2 border-t pt-3">
											<Textarea
												value={notes[item.id] ?? ""}
												onChange={(event) =>
													setNotes((current) => ({
														...current,
														[item.id]: event.target.value,
													}))
												}
												placeholder="Add notes or reminders..."
												rows={3}
												maxLength={5000}
												className="resize-y text-sm"
											/>

											<div className="flex justify-end">
												<Button
													type="button"
													size="sm"
													disabled={savingNotes === item.id || !notesChanged}
													onClick={() => handleSaveNotes(item.id)}
												>
													{savingNotes === item.id ? "Saving..." : "Save notes"}
												</Button>
											</div>
										</div>
									)}
								</div>
							</div>
						</div>
					);
				})}
			</div>
		</section>
	);
};
