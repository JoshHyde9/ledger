"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { taxYearChecklist } from "@/db/schema";

import { db } from "@/db";

export const updateTaxChecklistItem = async (id: number, completed: boolean) => {
	if (!Number.isInteger(id) || id <= 0 || typeof completed !== "boolean") {
		throw new Error("Invalid checklist update.");
	}

	const [item] = await db
		.update(taxYearChecklist)
		.set({
			completed,
			completedAt: completed ? new Date() : null,
			updatedAt: new Date(),
		})
		.where(eq(taxYearChecklist.id, id))
		.returning({ id: taxYearChecklist.id });

	if (!item) {
		throw new Error("Checklist item not found.");
	}

	revalidatePath("/tax");
};

export const updateTaxChecklistNotes = async (id: number, notes: string) => {
	if (!Number.isInteger(id) || id <= 0 || typeof notes !== "string") {
		throw new Error("Invalid checklist notes.");
	}

	if (notes.length > 5000) {
		throw new Error("Checklist notes cannot exceed 5,000 characters.");
	}

	const [item] = await db
		.update(taxYearChecklist)
		.set({
			notes,
			updatedAt: new Date(),
		})
		.where(eq(taxYearChecklist.id, id))
		.returning({ id: taxYearChecklist.id });

	if (!item) {
		throw new Error("Checklist item not found.");
	}

	revalidatePath("/tax");
}
