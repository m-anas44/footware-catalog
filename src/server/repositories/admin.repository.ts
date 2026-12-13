import { connectToDatabase } from "@/lib/db/mongodb";
import { AdminModel, type AdminDocument } from "@/server/models/admin.model";

export const adminRepository = {
  async findByEmailWithPassword(email: string): Promise<AdminDocument | null> {
    await connectToDatabase();
    return AdminModel.findOne({ email: email.toLowerCase().trim() })
      .select("+passwordHash")
      .exec();
  },

  async findByPublicId(publicId: string): Promise<AdminDocument | null> {
    await connectToDatabase();
    return AdminModel.findOne({ publicId }).exec();
  },

  async countAdmins(): Promise<number> {
    await connectToDatabase();
    return AdminModel.countDocuments().exec();
  },
};
