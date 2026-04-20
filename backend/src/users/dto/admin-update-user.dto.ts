// DTO for the admin "edit another user" endpoint. Extends UpdateMeDto with
// role / status and other privileged fields.
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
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

export class AdminUpdateUserDto {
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

  // Primary role. When changed the service also ensures the new value is
  // present in `roles`.
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  // Full set of roles this account may act as. If omitted the stored value
  // is left untouched; if provided it replaces the list wholesale and must
  // include the (new or existing) primary role.
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(Object.keys(UserRole).length)
  @IsEnum(UserRole, { each: true })
  roles?: UserRole[];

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
