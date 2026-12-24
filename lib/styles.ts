export const statusStyles = {
  pos: "text-emerald-600 dark:text-emerald-400",
  neg: "text-destructive",
  warn: "text-amber-600 dark:text-amber-400",
} as const;

export type StatusStyle = keyof typeof statusStyles;
