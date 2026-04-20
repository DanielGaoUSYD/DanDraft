// Body for POST /api/projects/guest-submissions - guest provides contact details
// in addition to all project fields. The contact details let the admin email
// the guest after approval.

import { Type } from 'class-transformer';
import {
  IsEmail,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { FIELD_LIMITS } from '../projects.constants';
import { CreateProjectDto } from './create-project.dto';

export class GuestContactDto {
  @IsString()
  @MinLength(1)
  @MaxLength(FIELD_LIMITS.CONTACT_FIELD_MAX)
  name: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.PHONE_MAX)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.CONTACT_FIELD_MAX)
  organization?: string;
}

export class GuestSubmitProjectDto extends CreateProjectDto {
  @IsObject()
  @ValidateNested()
  @Type(() => GuestContactDto)
  contact: GuestContactDto;
}
