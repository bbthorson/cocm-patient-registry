/**
 * Database seed script for CareFrame.
 *
 * Creates realistic test data for development:
 * - 4 users (one per role)
 * - 15 patients with varied demographics
 * - Episodes, assessments, medications, consultations, time entries
 * - Active consents and audit trail entries
 *
 * Usage: npx tsx prisma/seed.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { hashSync } from "bcryptjs";

const prisma = new PrismaClient();

/** Hash a password with bcrypt (10 rounds) */
function hashPassword(password: string): string {
  return hashSync(password, 10);
}

/** Generate a random date within a range */
function randomDate(start: Date, end: Date): Date {
  return new Date(
    start.getTime() + Math.random() * (end.getTime() - start.getTime())
  );
}

/** Get billing period string from a date */
function billingPeriod(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

async function main() {
  console.log("🌱 Seeding CareFrame database...\n");

  // Clean existing data (in reverse dependency order)
  await prisma.auditLog.deleteMany();
  await prisma.billingEvent.deleteMany();
  await prisma.timeEntry.deleteMany();
  await prisma.patientContact.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.clinicalNote.deleteMany();
  await prisma.medication.deleteMany();
  await prisma.assessmentResponse.deleteMany();
  await prisma.assessmentScore.deleteMany();
  await prisma.consent.deleteMany();
  await prisma.careTeamMember.deleteMany();
  await prisma.episode.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();

  console.log("  Cleared existing data");

  // =========================================================================
  // Users
  // =========================================================================
  const defaultPassword = hashPassword("careframe123");

  const bhcm = await prisma.user.create({
    data: {
      email: "sarah.bhcm@clinic.org",
      passwordHash: defaultPassword,
      name: "Sarah Martinez",
      role: "BHCM",
      npi: "1234567890",
    },
  });

  const consultant = await prisma.user.create({
    data: {
      email: "james.consultant@clinic.org",
      passwordHash: defaultPassword,
      name: "Dr. James Chen",
      role: "PSYCHIATRIC_CONSULTANT",
      npi: "0987654321",
    },
  });

  const pcp = await prisma.user.create({
    data: {
      email: "emily.pcp@clinic.org",
      passwordHash: defaultPassword,
      name: "Dr. Emily Roberts",
      role: "PCP",
      npi: "1122334455",
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: "admin@clinic.org",
      passwordHash: defaultPassword,
      name: "Alex Thompson",
      role: "ADMIN",
    },
  });

  console.log("  Created 4 users (password: careframe123)");

  // =========================================================================
  // Patients
  // =========================================================================
  const patientData = [
    { mrn: "MRN-001", firstName: "Maria", lastName: "Garcia", dob: "1985-03-15", gender: "female", phone: "555-0101" },
    { mrn: "MRN-002", firstName: "Robert", lastName: "Johnson", dob: "1972-07-22", gender: "male", phone: "555-0102" },
    { mrn: "MRN-003", firstName: "Jennifer", lastName: "Williams", dob: "1990-11-08", gender: "female", phone: "555-0103" },
    { mrn: "MRN-004", firstName: "Michael", lastName: "Brown", dob: "1968-01-30", gender: "male", phone: "555-0104" },
    { mrn: "MRN-005", firstName: "Lisa", lastName: "Davis", dob: "1995-06-12", gender: "female", phone: "555-0105" },
    { mrn: "MRN-006", firstName: "David", lastName: "Miller", dob: "1982-09-25", gender: "male", phone: "555-0106" },
    { mrn: "MRN-007", firstName: "Patricia", lastName: "Wilson", dob: "1975-04-18", gender: "female", phone: "555-0107" },
    { mrn: "MRN-008", firstName: "James", lastName: "Moore", dob: "1960-12-03", gender: "male", phone: "555-0108" },
    { mrn: "MRN-009", firstName: "Angela", lastName: "Taylor", dob: "1988-08-14", gender: "female", phone: "555-0109" },
    { mrn: "MRN-010", firstName: "Thomas", lastName: "Anderson", dob: "1993-02-28", gender: "male", phone: "555-0110" },
    { mrn: "MRN-011", firstName: "Karen", lastName: "Thomas", dob: "1977-05-09", gender: "female", phone: "555-0111" },
    { mrn: "MRN-012", firstName: "Daniel", lastName: "Jackson", dob: "1984-10-21", gender: "male", phone: "555-0112" },
    { mrn: "MRN-013", firstName: "Susan", lastName: "White", dob: "1999-01-17", gender: "female", phone: "555-0113" },
    { mrn: "MRN-014", firstName: "Christopher", lastName: "Harris", dob: "1970-07-06", gender: "male", phone: "555-0114" },
    { mrn: "MRN-015", firstName: "Amanda", lastName: "Martin", dob: "1992-11-30", gender: "female", phone: "555-0115" },
  ];

  const patients = [];
  for (const p of patientData) {
    const patient = await prisma.patient.create({
      data: {
        mrn: p.mrn,
        firstName: p.firstName,
        lastName: p.lastName,
        dateOfBirth: new Date(p.dob),
        gender: p.gender,
        phone: p.phone,
        email: `${p.firstName.toLowerCase()}.${p.lastName.toLowerCase()}@email.com`,
        pcpId: pcp.id,
        referralSource: ["PCP", "SELF", "SCREENING"][Math.floor(Math.random() * 3)],
        insurance: {
          payerId: "BCBS",
          memberId: `INS-${p.mrn}`,
          planName: "Blue Cross Blue Shield PPO",
        },
      },
    });
    patients.push(patient);
  }

  console.log(`  Created ${patients.length} patients`);

  // =========================================================================
  // Consents (10 active, 2 expired, 3 no consent yet)
  // =========================================================================
  for (let i = 0; i < 12; i++) {
    const patient = patients[i]!;
    await prisma.consent.create({
      data: {
        patientId: patient.id,
        status: i < 10 ? "ACTIVE" : "EXPIRED",
        consentDate: randomDate(new Date("2025-10-01"), new Date("2026-01-15")),
        revokedDate: i >= 10 ? new Date("2026-02-01") : undefined,
      },
    });
  }

  console.log("  Created 12 consents (10 active, 2 expired, 3 patients without)");

  // =========================================================================
  // Episodes (12 active, 3 patients without episodes)
  // =========================================================================
  const episodes = [];
  const diagnosisSets = [
    [{ code: "F32.1", display: "Major depressive disorder, single episode, moderate", isPrimary: true }],
    [{ code: "F33.1", display: "Major depressive disorder, recurrent, moderate", isPrimary: true }],
    [{ code: "F41.1", display: "Generalized anxiety disorder", isPrimary: true }],
    [
      { code: "F32.1", display: "Major depressive disorder, single episode, moderate", isPrimary: true },
      { code: "F41.1", display: "Generalized anxiety disorder", isPrimary: false },
    ],
    [{ code: "F33.0", display: "Major depressive disorder, recurrent, mild", isPrimary: true }],
  ];

  for (let i = 0; i < 12; i++) {
    const patient = patients[i]!;
    const startDate = randomDate(new Date("2025-11-01"), new Date("2026-02-01"));
    const episode = await prisma.episode.create({
      data: {
        patientId: patient.id,
        status: "ACTIVE",
        startDate,
        diagnoses: diagnosisSets[i % diagnosisSets.length]!,
      },
    });
    episodes.push(episode);

    // Assign care team
    await prisma.careTeamMember.createMany({
      data: [
        { episodeId: episode.id, userId: bhcm.id, role: "BHCM" },
        { episodeId: episode.id, userId: consultant.id, role: "PSYCHIATRIC_CONSULTANT" },
        { episodeId: episode.id, userId: pcp.id, role: "PCP" },
      ],
    });
  }

  console.log(`  Created ${episodes.length} episodes with care teams`);

  // =========================================================================
  // Assessment Scores (PHQ-9 and GAD-7 histories)
  // =========================================================================
  const phq9Trajectories = [
    [18, 16, 14, 11, 8, 5],   // Improving
    [12, 14, 16, 18, 20, 22], // Worsening
    [15, 14, 15, 13, 14, 13], // Stagnant
    [20, 18, 14, 10, 6, 3],   // Strong response
    [8, 7, 6, 5, 4, 3],       // Mild, improving
    [22, 20, 18, 16, 15, 14], // Slow response
  ];

  const gad7Trajectories = [
    [14, 12, 10, 8, 6, 4],    // Improving
    [10, 12, 14, 15, 16, 17], // Worsening
    [11, 10, 11, 12, 11, 10], // Stagnant
    [18, 15, 12, 8, 5, 3],    // Strong response
    [6, 5, 5, 4, 3, 3],       // Mild, improving
    [15, 14, 13, 13, 12, 12], // Slow response
  ];

  function phq9Severity(score: number): string {
    if (score <= 4) return "Minimal";
    if (score <= 9) return "Mild";
    if (score <= 14) return "Moderate";
    if (score <= 19) return "Moderately Severe";
    return "Severe";
  }

  function gad7Severity(score: number): string {
    if (score <= 4) return "Minimal";
    if (score <= 9) return "Mild";
    if (score <= 14) return "Moderate";
    return "Severe";
  }

  let assessmentCount = 0;
  for (let i = 0; i < episodes.length; i++) {
    const episode = episodes[i]!;
    const patient = patients[i]!;
    const phq9Scores = phq9Trajectories[i % phq9Trajectories.length]!;
    const gad7Scores = gad7Trajectories[i % gad7Trajectories.length]!;

    // Number of assessments varies per patient (3-6)
    const numAssessments = 3 + Math.floor(Math.random() * 4);

    for (let j = 0; j < numAssessments && j < phq9Scores.length; j++) {
      const assessDate = new Date(episode.startDate);
      assessDate.setDate(assessDate.getDate() + j * 14); // Every 2 weeks

      // PHQ-9
      const phq9Score = phq9Scores[j]!;
      const phq9 = await prisma.assessmentScore.create({
        data: {
          patientId: patient.id,
          episodeId: episode.id,
          instrumentType: "PHQ9",
          totalScore: phq9Score,
          severity: phq9Severity(phq9Score),
          loincCode: "44261-6",
          administeredAt: assessDate,
          performerId: bhcm.id,
        },
      });

      // Create item-level responses for the most recent assessment
      if (j === numAssessments - 1 || j === phq9Scores.length - 1) {
        const itemScores = distributeScore(phq9Score, 9);
        const phq9Questions = [
          "Little interest or pleasure in doing things",
          "Feeling down, depressed, or hopeless",
          "Trouble falling or staying asleep, or sleeping too much",
          "Feeling tired or having little energy",
          "Poor appetite or overeating",
          "Feeling bad about yourself",
          "Trouble concentrating",
          "Moving or speaking slowly, or being fidgety",
          "Thoughts of being better off dead or hurting yourself",
        ];

        for (let q = 0; q < 9; q++) {
          await prisma.assessmentResponse.create({
            data: {
              assessmentScoreId: phq9.id,
              patientId: patient.id,
              questionNumber: q + 1,
              questionText: phq9Questions[q]!,
              responseValue: itemScores[q]!,
              responseText: ["Not at all", "Several days", "More than half the days", "Nearly every day"][itemScores[q]!],
            },
          });
        }
      }

      // GAD-7
      const gad7Score = gad7Scores[j]!;
      await prisma.assessmentScore.create({
        data: {
          patientId: patient.id,
          episodeId: episode.id,
          instrumentType: "GAD7",
          totalScore: gad7Score,
          severity: gad7Severity(gad7Score),
          loincCode: "69737-5",
          administeredAt: assessDate,
          performerId: bhcm.id,
        },
      });

      assessmentCount += 2;
    }
  }

  console.log(`  Created ${assessmentCount} assessment scores with responses`);

  // =========================================================================
  // Medications
  // =========================================================================
  const medicationOptions = [
    { name: "Sertraline", rxnorm: "36437", dosage: "50mg", frequency: "once daily" },
    { name: "Sertraline", rxnorm: "36437", dosage: "100mg", frequency: "once daily" },
    { name: "Escitalopram", rxnorm: "352741", dosage: "10mg", frequency: "once daily" },
    { name: "Fluoxetine", rxnorm: "4493", dosage: "20mg", frequency: "once daily" },
    { name: "Bupropion XL", rxnorm: "42347", dosage: "150mg", frequency: "once daily" },
    { name: "Venlafaxine XR", rxnorm: "39786", dosage: "75mg", frequency: "once daily" },
    { name: "Buspirone", rxnorm: "42347", dosage: "10mg", frequency: "twice daily" },
    { name: "Mirtazapine", rxnorm: "30121", dosage: "15mg", frequency: "at bedtime" },
  ];

  let medCount = 0;
  for (let i = 0; i < 8; i++) {
    const episode = episodes[i]!;
    const patient = patients[i]!;
    const med = medicationOptions[i % medicationOptions.length]!;

    await prisma.medication.create({
      data: {
        patientId: patient.id,
        episodeId: episode.id,
        name: med.name,
        rxnormCode: med.rxnorm,
        dosage: med.dosage,
        frequency: med.frequency,
        status: "ACTIVE",
        prescriber: "Dr. Emily Roberts",
        startDate: episode.startDate,
      },
    });
    medCount++;
  }

  console.log(`  Created ${medCount} medications`);

  // =========================================================================
  // Consultations
  // =========================================================================
  let consultCount = 0;
  for (let i = 0; i < episodes.length; i++) {
    const episode = episodes[i]!;
    const patient = patients[i]!;
    const numConsults = 2 + Math.floor(Math.random() * 2);

    for (let j = 0; j < numConsults; j++) {
      const consultDate = new Date(episode.startDate);
      consultDate.setDate(consultDate.getDate() + 7 + j * 14);

      await prisma.consultation.create({
        data: {
          patientId: patient.id,
          episodeId: episode.id,
          consultantId: consultant.id,
          consultationDate: consultDate,
          recommendations: getConsultRecommendation(i, j),
          medicationChanges: j === 0 ? undefined : [{
            action: "increase",
            drug: medicationOptions[i % medicationOptions.length]!.name,
            dose: "increased",
            rationale: "Partial response, titrating to therapeutic dose",
          }],
          followUpPlan: "Continue current treatment, reassess in 2 weeks",
          implementationStatus: j < numConsults - 1 ? "IMPLEMENTED" : "PENDING",
        },
      });
      consultCount++;
    }
  }

  console.log(`  Created ${consultCount} consultations`);

  // =========================================================================
  // Time Entries
  // =========================================================================
  const now = new Date();
  const currentPeriod = billingPeriod(now);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastPeriod = billingPeriod(lastMonth);

  let timeCount = 0;
  for (let i = 0; i < episodes.length; i++) {
    const episode = episodes[i]!;
    const patient = patients[i]!;

    // Last month: 3-5 entries totaling 45-90 minutes
    const lastMonthEntries = 3 + Math.floor(Math.random() * 3);
    for (let j = 0; j < lastMonthEntries; j++) {
      const duration = 10 + Math.floor(Math.random() * 20);
      const startTime = randomDate(
        new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1),
        new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0)
      );
      const endTime = new Date(startTime.getTime() + duration * 60000);

      await prisma.timeEntry.create({
        data: {
          patientId: patient.id,
          episodeId: episode.id,
          practitionerId: bhcm.id,
          activityType: ["PATIENT_CONTACT", "CARE_COORDINATION", "CHART_REVIEW", "SCR_PARTICIPATION", "DOCUMENTATION"][j % 5] as "PATIENT_CONTACT" | "CARE_COORDINATION" | "CHART_REVIEW" | "SCR_PARTICIPATION" | "DOCUMENTATION",
          description: getActivityDescription(j),
          startTime,
          endTime,
          durationMinutes: duration,
          billingPeriod: lastPeriod,
        },
      });
      timeCount++;
    }

    // Current month: 1-3 entries so far
    const currentMonthEntries = 1 + Math.floor(Math.random() * 3);
    for (let j = 0; j < currentMonthEntries; j++) {
      const duration = 10 + Math.floor(Math.random() * 25);
      const startTime = randomDate(
        new Date(now.getFullYear(), now.getMonth(), 1),
        now
      );
      const endTime = new Date(startTime.getTime() + duration * 60000);

      await prisma.timeEntry.create({
        data: {
          patientId: patient.id,
          episodeId: episode.id,
          practitionerId: bhcm.id,
          activityType: ["PATIENT_CONTACT", "CARE_COORDINATION", "CHART_REVIEW"][j % 3] as "PATIENT_CONTACT" | "CARE_COORDINATION" | "CHART_REVIEW",
          description: getActivityDescription(j),
          startTime,
          endTime,
          durationMinutes: duration,
          billingPeriod: currentPeriod,
        },
      });
      timeCount++;
    }
  }

  console.log(`  Created ${timeCount} time entries`);

  // =========================================================================
  // Patient Contacts
  // =========================================================================
  let contactCount = 0;
  for (let i = 0; i < episodes.length; i++) {
    const patient = patients[i]!;
    const numContacts = 3 + Math.floor(Math.random() * 4);

    for (let j = 0; j < numContacts; j++) {
      const contactDate = new Date(now);
      contactDate.setDate(contactDate.getDate() - (numContacts - j) * 7);

      await prisma.patientContact.create({
        data: {
          patientId: patient.id,
          type: ["PHONE", "VIDEO", "IN_PERSON", "PORTAL_MESSAGE"][j % 4] as "PHONE" | "VIDEO" | "IN_PERSON" | "PORTAL_MESSAGE",
          date: contactDate,
          duration: 15 + Math.floor(Math.random() * 30),
          successful: Math.random() > 0.15, // 85% success rate
          notes: `Follow-up contact #${j + 1}`,
          nextContactDate: j === numContacts - 1
            ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
            : undefined,
        },
      });
      contactCount++;
    }
  }

  console.log(`  Created ${contactCount} patient contacts`);

  // =========================================================================
  // Audit log entries for seed operations
  // =========================================================================
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "CREATE",
      entityType: "System",
      entityId: "seed",
      context: { source: "seed-script", timestamp: new Date().toISOString() },
      reason: "Initial database seed",
    },
  });

  console.log("  Created audit log entry for seed");

  console.log("\n✅ Seed complete!\n");
  console.log("Login credentials:");
  console.log("  BHCM:       sarah.bhcm@clinic.org / careframe123");
  console.log("  Consultant: james.consultant@clinic.org / careframe123");
  console.log("  PCP:        emily.pcp@clinic.org / careframe123");
  console.log("  Admin:      admin@clinic.org / careframe123");
}

// =========================================================================
// Helper Functions
// =========================================================================

/** Distribute a total score across N questions (roughly evenly with some variance) */
function distributeScore(total: number, questions: number): number[] {
  const scores: number[] = new Array(questions).fill(0);
  let remaining = total;

  for (let i = 0; i < questions - 1; i++) {
    const maxForThis = Math.min(3, remaining);
    const score = Math.min(maxForThis, Math.floor(Math.random() * (maxForThis + 1)));
    scores[i] = score;
    remaining -= score;
  }
  scores[questions - 1] = Math.min(3, remaining);
  return scores;
}

function getConsultRecommendation(patientIndex: number, consultIndex: number): string {
  const recommendations = [
    "Continue current SSRI. Monitor for side effects. Reassess PHQ-9 in 2 weeks. Consider adding psychotherapy referral if no improvement by next assessment.",
    "Increase SSRI to therapeutic dose. Patient showing partial response. Continue behavioral activation. Schedule follow-up in 2 weeks.",
    "Consider medication switch — current regimen showing inadequate response after 6 weeks. Recommend trial of SNRI. Maintain weekly BHCM contact.",
    "Scores improving — continue current treatment plan. Begin discussing discharge criteria with patient. Target PHQ-9 < 5 for 2 consecutive assessments.",
    "Add anxiolytic PRN for acute anxiety symptoms. Continue SSRI at current dose. Increase BHCM contact frequency to weekly.",
    "Significant improvement noted. Begin tapering BHCM contact to biweekly. Develop relapse prevention plan. Consider step-down to primary care management.",
  ];
  return recommendations[(patientIndex + consultIndex) % recommendations.length]!;
}

function getActivityDescription(index: number): string {
  const descriptions = [
    "Phone follow-up — reviewed PHQ-9 scores and medication adherence",
    "Care coordination call with PCP regarding medication adjustment",
    "Chart review and care plan update",
    "SCR case presentation and documentation",
    "Patient portal message response and scheduling",
  ];
  return descriptions[index % descriptions.length]!;
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
