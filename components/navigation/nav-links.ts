import {
	ArrowLeftRight,
	Calculator,
	ChartNoAxesCombined,
	FileCheck,
	Landmark,
	LayoutDashboard,
	ReceiptText,
	Settings,
	ShoppingCart,
} from "lucide-react";

export const navigation = [
	{
		name: "Dashboard",
		href: "/dashboard",
		icon: LayoutDashboard,
	},
	{
		name: "Sales",
		href: "/sales",
		icon: ReceiptText,
	},
	{
		name: "Purchases",
		href: "/purchases",
		icon: ShoppingCart,
	},
	{
		name: "Bank",
		href: "/bank",
		icon: Landmark,
	},
	{
		name: "Reports",
		href: "/reports",
		icon: ChartNoAxesCombined,
	},
	{
		name: "Tax Time",
		href: "/tax",
		icon: FileCheck,
	},
	{
		name: "Transfers",
		href: "/transfers",
		icon: ArrowLeftRight,
	},
	{
		name: "BAS",
		href: "/bas",
		icon: Calculator,
	},
	{
		name: "Settings",
		href: "/settings",
		icon: Settings,
	},
];

export const isActive = (pathname: string, href: string) => {
	return pathname === href || pathname.startsWith(`${href}/`);
};
