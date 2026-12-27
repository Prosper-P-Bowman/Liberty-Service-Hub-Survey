import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 12);

  const creator = await prisma.user.upsert({
    where: { email: "creator@example.com" },
    update: {},
    create: { name: "Casey Creator", email: "creator@example.com", passwordHash, role: "CREATOR" },
  });
  await prisma.user.upsert({
    where: { email: "respondent@example.com" },
    update: {},
    create: { name: "Riley Respondent", email: "respondent@example.com", passwordHash, role: "RESPONDENT" },
  });

  const existing = await prisma.survey.findFirst({ where: { creatorId: creator.id, title: "Customer Feedback" } });
  if (existing) return;

  await prisma.survey.create({
    data: {
      creatorId: creator.id,
      title: "Customer Feedback",
      description: "Tell us about your experience.",
      status: "ACTIVE",
      questions: {
        create: [
          { order: 0, type: "RADIO", text: "How do you describe yourself?", options: ["Man", "Woman", "Non-binary", "Prefer not to answer"] },
          { order: 1, type: "MULTIPLE_CHOICE", text: "Which services have you used?", options: ["Tutoring", "Consulting", "Research support"] },
          { order: 2, type: "LINEAR_SCALE", text: "How likely are you to recommend us?", options: { min: 1, max: 10, minLabel: "Unlikely", maxLabel: "Very likely" } },
          { order: 3, type: "TEXT", text: "Anything else you'd like to share?", required: false },
        ],
      },
    },
  });
}

main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
