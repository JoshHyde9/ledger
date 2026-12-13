import { NextResponse } from "next/server";
import { sendMail } from "@/lib/mail";

export async function GET() {
	try {
		const mail = await sendMail({ to: "<test-email>", subject: "Hello", text: "World" });

		return NextResponse.json({
			success: true,
			messageId: mail.messageId,
		});
	} catch (error) {
		console.error("Error sending email: ", error);
		return NextResponse.json({ success: false, error: "Failed to send test email" }, { status: 500 });
	}
}
