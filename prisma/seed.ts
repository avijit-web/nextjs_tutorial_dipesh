import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "../generated/prisma/client";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

async function main() {
  console.log("Seeding teams...");

  // Create or update teams
  const teamData = [
    {
      name: "Engineering",
      description: "Software development team",
      code: "ENG-2024",
    },
    {
      name: "Marketing",
      description: "Marketing and sales team",
      code: "MKT-2024",
    },
    {
      name: "Human Resources",
      description: "Employee management and recruitment",
      code: "HR-2024",
    },
    {
      name: "Finance",
      description: "Financial planning and accounting team",
      code: "FIN-2024",
    },
    {
      name: "Customer Support",
      description: "Customer service and technical support team",
      code: "SUP-2024",
    },
  ];

  const teams = await Promise.all(
    teamData.map((team) =>
      prisma.team.upsert({
        where: { code: team.code },
        update: {
          name: team.name,
          description: team.description,
        },
        create: team,
      }),
    ),
  );

  console.log(`Created/updated ${teams.length} teams`);

  // Sample users
  const sampleUsers = [
    {
      name: "John Developer",
      email: "john@company.com",
      team: teams[0],
      role: Role.MANAGER,
    },
    {
      name: "Jane Designer",
      email: "jane@company.com",
      team: teams[0],
      role: Role.USER,
    },
    {
      name: "Mike Marketing",
      email: "mike@company.com",
      team: teams[1],
      role: Role.MANAGER,
    },
    {
      name: "Sarah HR",
      email: "sarah@company.com",
      team: teams[2],
      role: Role.MANAGER,
    },
    {
      name: "David Finance",
      email: "david@company.com",
      team: teams[3],
      role: Role.USER,
    },
    {
      name: "Alex Support",
      email: "alex@company.com",
      team: teams[4],
      role: Role.USER,
    },
  ];

  console.log("Seeding users...");

  const hashedPassword = await hashPassword("123456");

  for (const userData of sampleUsers) {
    const { team, ...user } = userData;

    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        teamId: team.id,
      },
      create: {
        ...user,
        password: hashedPassword,
        teamId: team.id,
      },
    });
  }

  console.log(`Created/updated ${sampleUsers.length} users`);
  console.log("Database seeded successfully!");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
