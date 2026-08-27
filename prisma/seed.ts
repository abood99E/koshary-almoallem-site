import { PrismaClient, ProductCategory } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import productsData from "./seed-data/products.json";

const prisma = new PrismaClient();

interface SeedProduct {
  code: string;
  category: ProductCategory;
  diameterMm: number | null;
  lengthMm: number | null;
  screwLengthMm: number | null;
  nameAr: string;
  nameEn: string;
}

function generatePassword(): string {
  // 12 random bytes -> readable base32-ish alphabet, guaranteed letters+digits
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(14);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

async function main() {
  console.log("🌱 Seeding database…");

  // 1) Company settings (singleton row)
  await prisma.companySettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      nameAr: "مكتب أمة لطب الأسنان",
      nameEn: "Umma Dental Bureau",
      productBrandAr: "مونو إمبلانت العراق",
      productBrandEn: "Mono Implant Iraq",
      currentExchangeRate: 1310,
      invoiceFooterAr: "شكراً لتعاملكم معنا — جميع الزرعات أصلية وموثقة المصدر.",
      invoiceFooterEn: "Thank you for your business — all implants are genuine and fully traceable.",
    },
  });

  const existingRate = await prisma.exchangeRate.findFirst();
  if (!existingRate) {
    await prisma.exchangeRate.create({ data: { rate: 1310 } });
  }

  // 2) First OWNER account
  const ownerUsername = "admin";
  let owner = await prisma.user.findUnique({ where: { username: ownerUsername } });
  let generatedPassword: string | null = null;

  if (!owner) {
    generatedPassword = generatePassword();
    const passwordHash = await bcrypt.hash(generatedPassword, 12);
    owner = await prisma.user.create({
      data: {
        name: "مدير النظام",
        username: ownerUsername,
        passwordHash,
        role: "OWNER",
        mustChangePassword: true,
      },
    });
  }

  // 3) Product catalogue
  const products = productsData as SeedProduct[];
  let created = 0;
  let updated = 0;

  for (const p of products) {
    const result = await prisma.product.upsert({
      where: { code: p.code },
      update: {
        category: p.category,
        nameAr: p.nameAr,
        nameEn: p.nameEn,
        diameterMm: p.diameterMm ?? undefined,
        lengthMm: p.lengthMm ?? undefined,
        screwLengthMm: p.screwLengthMm ?? undefined,
      },
      create: {
        code: p.code,
        category: p.category,
        nameAr: p.nameAr,
        nameEn: p.nameEn,
        diameterMm: p.diameterMm ?? undefined,
        lengthMm: p.lengthMm ?? undefined,
        screwLengthMm: p.screwLengthMm ?? undefined,
        defaultPriceUSD: 0,
      },
    });
    // crude created/updated distinction: rely on createdAt === updatedAt on first insert
    if (result.createdAt.getTime() === result.updatedAt.getTime()) created++;
    else updated++;
  }

  console.log(`✅ Products: ${created} created, ${updated} already present/updated.`);

  if (generatedPassword) {
    console.log("\n============================================================");
    console.log("🔐 تم إنشاء حساب المدير الأول / First admin account created:");
    console.log(`   username: ${ownerUsername}`);
    console.log(`   password: ${generatedPassword}`);
    console.log("   (سيُطلب تغييرها فور تسجيل الدخول — save this now, it will not be shown again)");
    console.log("============================================================\n");
  } else {
    console.log(`ℹ️  Admin user "${ownerUsername}" already exists — left untouched.`);
  }

  console.log("🌱 Seeding complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
