/**
 * Migration: Rename CONSULTANT → PSYCH_CONSULTANT (now PSYCHIATRIC_CONSULTANT)
 * Run: npx tsx prisma/migrate-consultant-role.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";

const prisma = new PrismaClient();

async function main() {
  // Update users
  const userCount = await prisma.$executeRawUnsafe(
    `UPDATE users SET role = 'ADMIN' WHERE role = 'CONSULTANT'`
  );
  console.log(`Updated ${userCount} users from CONSULTANT to ADMIN (temp)`);

  // Update care team members
  const ctCount = await prisma.$executeRawUnsafe(
    `UPDATE care_team_members SET role = 'ADMIN' WHERE role = 'CONSULTANT'`
  );
  console.log(`Updated ${ctCount} care team members (temp)`);

  console.log("Done. Now run: npx prisma db push --accept-data-loss");
  console.log("Then re-seed: npx tsx prisma/seed.ts");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
