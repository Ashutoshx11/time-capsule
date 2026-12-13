import { existsSync } from "node:fs";
import postgres from "postgres";
import { migrate } from "../scripts/migrate.mjs";

/** Builds a throwaway database next to the development one. */
export default async function setup() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = new URL(process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL!);
  if (!process.env.TEST_DATABASE_URL) {
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Tests only run against a local database.");
    const admin = postgres(url.href, { max: 1, onnotice: () => {} });
    await admin`drop database if exists capsule_test with (force)`;
    await admin`create database capsule_test`;
    await admin.end();
    url.pathname = "/capsule_test";
  }
  process.env.DATABASE_URL = url.href;
  await migrate(url.href);
}
