// Shared auth module: registers JwtModule and exposes guards for reuse by
// business modules. Kept separate from Haoyun's AuthModule so the two can be
// merged together without conflicts.

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // Same env vars Haoyun's AuthModule uses, so signing and verification agree.
        secret:
          config.get<string>('JWT_SECRET') ||
          'development-only-change-with-JWT_SECRET',
        signOptions: {
          // jsonwebtoken's typings narrow expiresIn very tightly; cast through
          // unknown to keep the public env contract simple.
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ||
            '7d') as unknown as number,
        },
      }),
    }),
  ],
  providers: [JwtAuthGuard, OptionalJwtAuthGuard, RolesGuard],
  exports: [JwtModule, JwtAuthGuard, OptionalJwtAuthGuard, RolesGuard],
})
export class AuthSharedModule {}
