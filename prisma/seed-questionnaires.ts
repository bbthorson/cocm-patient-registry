/**
 * Seed FHIR Questionnaire resources into the database.
 *
 * Run: npx tsx prisma/seed-questionnaires.ts
 * Or: called automatically by the main seed script.
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { ALL_QUESTIONNAIRES } from "../src/lib/assessments/fhir-questionnaires.js";

const prisma = new PrismaClient();

export async function seedQuestionnaires() {
  console.log("  Seeding FHIR Questionnaires...");

  for (const [instrumentType, { fhirResource, scoringConfig }] of Object.entries(ALL_QUESTIONNAIRES)) {
    await prisma.questionnaire.upsert({
      where: { instrumentType: instrumentType as "PHQ9" | "GAD7" | "PHQ2" | "GAD2" | "CSSRS" },
      update: {
        name: fhirResource.title,
        fhirResource: fhirResource as object,
        scoringConfig: scoringConfig as object,
      },
      create: {
        instrumentType: instrumentType as "PHQ9" | "GAD7" | "PHQ2" | "GAD2" | "CSSRS",
        name: fhirResource.title,
        fhirResource: fhirResource as object,
        scoringConfig: scoringConfig as object,
      },
    });
    console.log(`    ✓ ${instrumentType}: ${fhirResource.title}`);
  }

  console.log(`  Seeded ${Object.keys(ALL_QUESTIONNAIRES).length} questionnaires`);
}

// Run standalone if called directly
const isMain = process.argv[1]?.endsWith("seed-questionnaires.ts");
if (isMain) {
  seedQuestionnaires()
    .then(() => console.log("Done!"))
    .catch(console.error)
    .finally(() => prisma.$disconnect());
}
