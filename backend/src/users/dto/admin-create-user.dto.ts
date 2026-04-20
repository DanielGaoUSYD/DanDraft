// DTO for the admin "create user" endpoint.
// - `email` and `role` are required.
// - Everything else is optional: name / preferredName / gender / status and
//   the three role-specific profile sub-documents.
// - No `password` field: the backend always generates a one-time temporary
//   password and returns it in the response exactly once.
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { UserRole } from '../../roles/user-role.enum';
import { Gender, UserStatus } from '../schemas/user.schema';
import {
  InstructorProfileAdminUpdateDto,
  SponsorProfileAdminUpdateDto,
  StudentProfileAdminUpdateDto,
} from './update-me.dto';

export class AdminCreateUserDto {
  @IsEmail()
  @MaxLength(200)
  email: string;

  // Primary role. Drives the default landing page and must also appear in
  // `roles` (the service normalises this automatically).
  @IsEnum(UserRole)
  role: UserRole;

  // Optional additional roles. When omitted the account is created with
  // only the primary role. Capped to the number of UserRole values to keep
  // validation cheap and defensive.
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(Object.keys(UserRole).length)
  @IsEnum(UserRole, { each: true })
  roles?: UserRole[];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  preferredName?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @IsOptional()
  @ValidateNested()
  @Type(() => StudentProfileAdminUpdateDto)
  studentProfile?: StudentProfileAdminUpdateDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SponsorProfileAdminUpdateDto)
  sponsorProfile?: SponsorProfileAdminUpdateDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => InstructorProfileAdminUpdateDto)
  instructorProfile?: InstructorProfileAdminUpdateDto;
}
