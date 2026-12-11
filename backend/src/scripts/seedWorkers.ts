
import fs from "node:fs";
import path from "node:path";
import csv from "csv-parser";

import { supabaseAdmin } from "../config/supabase";

const csvPath = path.resolve(
  process.cwd(),
  "../dataset/data/workers.csv"
);

function parseBoolean(value: string): boolean {
  return value.trim().toLowerCase() === "true";
}

async function readWorkers(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const workers: any[] = [];

    fs.createReadStream(csvPath)
      .pipe(csv())
      .on("data", (row) => {
        workers.push({
          external_id: row.worker_id,
          full_name: row.name,
          service_id: row.service_id,
          locality: row.locality,
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
          rating: Number(row.rating),
          experience_years: Number(row.experience_years),
          completed_jobs: Number(row.completed_jobs),
          completion_rate: Number(row.completion_rate),
          cancellation_rate: Number(row.cancellation_rate),
          response_time_minutes: Number(
            row.response_time_minutes
          ),
          hourly_rate: Number(row.hourly_rate),
          available: parseBoolean(row.available),
          verified: parseBoolean(row.verified),
          is_demo: true
        });
      })
      .on("end", () => resolve(workers))
      .on("error", reject);
  });
}

async function main() {
  console.log("HELPLY - Worker Dataset Import");
  console.log("Reading:", csvPath);

  const workers = await readWorkers();

  console.log(`Found ${workers.length} workers`);

  const batchSize = 100;

  for (let i = 0; i < workers.length; i += batchSize) {
    const batch = workers.slice(i, i + batchSize);

    const { error } = await supabaseAdmin
      .from("worker_profiles")
      .upsert(batch, {
        onConflict: "external_id"
      });

    if (error) {
      throw new Error(error.message);
    }

    console.log(
      `Imported ${Math.min(
        i + batchSize,
        workers.length
      )}/${workers.length} workers`
    );
  }

  const { count, error } = await supabaseAdmin
    .from("worker_profiles")
    .select("*", {
      count: "exact",
      head: true
    })
    .eq("is_demo", true);

  if (error) {
    throw new Error(error.message);
  }

  console.log("\nImport completed successfully!");
  console.log("Total demo workers in database:", count);
}

main().catch((error) => {
  console.error("Import failed:", error.message);
  process.exitCode = 1;
});
