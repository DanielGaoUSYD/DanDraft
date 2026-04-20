import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminExplorerModule } from './admin/explorer/admin-explorer.module';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { EmailModule } from './common/email/email.module';
import { HealthModule } from './health/health.module';
import { ProjectsModule } from './projects/projects.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const uri = config.get<string>('MONGO_URI');
        if (!uri) {
          throw new Error(
            'MONGO_URI is not set. Provide a MongoDB Atlas connection string (mongodb+srv://...) via environment or .env.',
          );
        }
        return { uri };
      },
    }),
    AuthModule,
    EmailModule,
    HealthModule,
    ProjectsModule,
    UsersModule,
    AdminExplorerModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
