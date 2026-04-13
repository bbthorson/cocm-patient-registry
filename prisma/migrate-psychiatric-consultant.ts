/**
 * Migration: Rename PSYCH_CONSULTANT → PSYCHIATRIC_CONSULTANT
 *
 * Steps:
 * 1. Add PSYCHIATRIC_CONSULTANT to the Role enum
 * 2. Update all rows referencing PSYCH_CONSULTANT
 * 3. Remove old PSYCH_CONSULTANT value (handled by db push after)
 *
 * Run: npx tsx prisma/migrate-psychiatric-consultant.ts
 * Then: npx prisma db push --accept-data-loss
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";

const prisma = new PrismaClient();

async function main() {
  // Step 1: Add PSYCHIATRIC_CONSULTANT to the enum if not already present
  try {
    await prisma.$executeRawUnsafe(
      `ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'PSYCHIATRIC_CONSULTANT'`
    );
    console.log("Added PSYCHIATRIC_CONSULTANT to Role enum");
  } catch (e) {
    console.log("PSYCHIATRIC_CONSULTANT already exists in enum (ok)");
  }

  // Step 2: Update users
  const userCount = await prisma.$executeRawUnsafe(
    `UPDATE users SET role = 'PSYCHIATRIC_CONSULTANT' WHERE role = 'PSYCH_CONSULTANT'`
  );
  console.log(`Updated ${userCount} users`);

  // Step 3: Update care team members
  const ctCount = await prisma.$executeRawUnsafe(
    `UPDATE care_team_members SET role = 'PSYCHIATRIC_CONSULTANT' WHERE role = 'PSYCH_CONSULTANT'`
  );
  console.log(`Updated ${ctCount} care team members`);

  console.log("\nDone. Now run: npx prisma db push --accept-data-loss");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
