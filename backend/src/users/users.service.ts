import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Model } from 'mongoose';
import { adminDemoUserSeed } from '../roles/admin.role-definition';
import { instructorDemoUserSeed } from '../roles/instructor.role-definition';
import { sponsorDemoUserSeed } from '../roles/sponsor.role-definition';
import { studentDemoUserSeed } from '../roles/student.role-definition';
import { UserRole } from '../roles/user-role.enum';
import { User, UserDocument } from './schemas/user.schema';

/** 演示账号列表：由各角色独立文件导出后在此汇总（仅用于 SEED_DEMO_USERS）。 */
const DEMO_ACCOUNTS: { email: string; role: UserRole }[] = [
  adminDemoUserSeed,
  studentDemoUserSeed,
  sponsorDemoUserSeed,
  instructorDemoUserSeed,
];

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedDemoUsersIfEnabled();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    const normalized = email.toLowerCase().trim();
    return this.userModel.findOne({ email: normalized }).exec();
  }

  async validatePassword(
    user: UserDocument,
    plainPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, user.passwordHash);
  }

  /**
   * When SEED_DEMO_USERS=true, creates four role accounts if missing (idempotent).
   * Password for all: SEED_USER_PASSWORD or DemoPass123!
   */
  private async seedDemoUsersIfEnabled(): Promise<void> {
    if (this.config.get<string>('SEED_DEMO_USERS') !== 'true') {
      return;
    }
    const plain =
      this.config.get<string>('SEED_USER_PASSWORD') || 'DemoPass123!';
    const passwordHash = await bcrypt.hash(plain, 10);

    for (const { email, role } of DEMO_ACCOUNTS) {
      const res = await this.userModel.updateOne(
        { email },
        {
          $setOnInsert: {
            email,
            passwordHash,
            role,
          },
        },
        { upsert: true },
      );
      if (res.upsertedCount > 0) {
        this.logger.log(`Seeded demo user: ${email} (${role})`);
      }
    }
    this.logger.warn(
      'SEED_DEMO_USERS is on: demo accounts exist. Turn it off in production when using real users only.',
    );
  }
}
