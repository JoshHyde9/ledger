import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

async function main() {
	const url = process.env.DATABASE_URL ?? "postgres://ledger:ledger@localhost:5432/ledger";

	const sql = postgres(url, { max: 1 });

	try {
		console.log("Running database migrations...");

		await migrate(drizzle(sql), {
			migrationsFolder: "./drizzle",
		});

		console.log("Migrations applied successfully.");
	} catch (error) {
		console.error("Migration failed:", error);
		process.exitCode = 1;
	} finally {
		await sql.end();
	}
}

main();
