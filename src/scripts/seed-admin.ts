import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import argon2 from "argon2";
import mongoose, { Schema } from "mongoose";

function loadLocalEnvFiles() {
  const candidates = [".env"];
  for (const filename of candidates) {
    const fullPath = path.resolve(process.cwd(), "../../", filename);
    if (existsSync(fullPath) && typeof process.loadEnvFile === "function") {
      process.loadEnvFile(fullPath);
    }
  }
}

async function seedAdmin() {
  loadLocalEnvFiles();

  const mongoUri = process.env.MONGODB_URI?.trim();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!mongoUri) {
    console.error("Seed aborted: MONGODB_URI environment variable is missing.");
    process.exit(1);
  }

  if (!adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    console.error("Seed aborted: ADMIN_EMAIL must be a valid email address.");
    process.exit(1);
  }

  if (!adminPassword || adminPassword.length < 8) {
    console.error(
      "Seed aborted: ADMIN_PASSWORD must be at least 8 characters long."
    );
    process.exit(1);
  }

  const adminSchema = new Schema(
    {
      publicId: { type: String, required: true, unique: true, trim: true },
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
      },
      passwordHash: { type: String, required: true, select: false },
      role: { type: String, enum: ["admin"], default: "admin", required: true },
      isActive: { type: Boolean, default: true, required: true },
    },
    { timestamps: true, collection: "admins" }
  );

  const AdminModel =
    mongoose.models.Admin || mongoose.model("Admin", adminSchema);

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });

    const existing = await AdminModel.findOne({
      $or: [{ email: adminEmail }, { role: "admin" }],
    })
      .select("publicId email isActive")
      .lean()
      .exec();

    if (existing) {
      console.log(
        `Admin account already exists (${existing.email}, publicId=${existing.publicId}). No duplicate created.`
      );
      return;
    }

    const passwordHash = await argon2.hash(adminPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const publicId = `adm_${randomBytes(12).toString("hex")}`;

    await AdminModel.create({
      publicId,
      email: adminEmail,
      passwordHash,
      role: "admin",
      isActive: true,
    });

    console.log(
      `Seeded initial admin account (${adminEmail}, publicId=${publicId}).`
    );
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error(
    "Admin seeding failed:",
    error instanceof Error ? error.message : "Unknown error"
  );
  process.exit(1);
});
