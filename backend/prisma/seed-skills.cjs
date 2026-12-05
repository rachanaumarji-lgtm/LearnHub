
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const skillNames = [
    "Python",
    "Java",
    "Object-Oriented Programming",
    "HTML",
    "CSS",
    "JavaScript",
    "Problem Solving",
    "Web Development",
    "SQL",
    "Data Analysis",
  ];

  const skills = {};

  for (const name of skillNames) {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const skill = await prisma.skill.upsert({
      where: { slug },
      update: {},
      create: {
        name,
        slug,
      },
    });

    skills[name] = skill.id;
  }

  const courseMappings = {
    "Python Programming for Beginners": [
      "Python",
      "Problem Solving",
    ],

    "Object Oriented Programming with Java": [
      "Java",
      "Object-Oriented Programming",
      "Problem Solving",
    ],

    "Frontend Web Development": [
      "HTML",
      "CSS",
      "JavaScript",
      "Web Development",
    ],
  };

  for (const [title, names] of Object.entries(
    courseMappings,
  )) {
    const course = await prisma.course.findFirst({
      where: { title },
    });

    if (!course) {
      console.log("Course not found:", title);
      continue;
    }

    for (const name of names) {
      const skillId = skills[name];

      await prisma.courseSkill.upsert({
        where: {
          courseId_skillId: {
            courseId: course.id,
            skillId,
          },
        },
        update: { weight: 1 },
        create: {
          courseId: course.id,
          skillId,
          weight: 1,
        },
      });
    }

    console.log("Skills assigned:", title);
  }

  console.log("Skill seeding completed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
