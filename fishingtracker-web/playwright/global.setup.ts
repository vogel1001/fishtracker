import { mkdirSync } from "node:fs";
import path from "node:path";

export default async function globalSetup(): Promise<void> {
  const tempDirectory = path.resolve(process.cwd(), ".tmp");
  mkdirSync(tempDirectory, { recursive: true });
}
