import nodemailer from "nodemailer";

export type Mail = {
	to: string;
	bcc?: string;
	replyTo?: string;
	fromName?: string;
	subject: string;
	text: string;
	// attachments: { fileName: string; content: Buffer; contentType: string }[];
};

export const sendMail = async (m: Mail) => {
	const host = process.env.SMTP_HOST,
		from = process.env.MAIL_FROM;
	if (!host || !from)
		throw new Error("Email isn’t set up yet. Add SMTP_HOST and MAIL_FROM to .env and restart Ledger.");
	const port = Number(process.env.SMTP_PORT || 587),
		secure = port === 465;
	const local = ["localhost", "127.0.0.1", "mailpit"].includes(host); // a local test catcher has no TLS
	const transport = nodemailer.createTransport({
		host,
		port,
		secure,
		requireTLS: !secure && !local, // never fall back to sending unencrypted to a real provider
		auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" } : undefined,
		connectionTimeout: 10_000,
		greetingTimeout: 10_000,
		socketTimeout: 30_000,
  });

	const name = m.fromName?.replace(/[\r\n"<>]+/g, " ").trim();

  return transport.sendMail({
		from: name ? { name, address: from } : from,
		to: m.to,
		bcc: m.bcc,
		replyTo: m.replyTo,
		subject: m.subject,
		text: m.text,
		// attachments: m.attachments,
	});
};
