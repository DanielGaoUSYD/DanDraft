// Body for POST /api/projects/:id/sponsor-confirm - binds the project to a
// real sponsor user once the guest has been promoted (admin only).
//
// `sponsorId` is optional: when an admin first calls approveGuestSubmission,
// the system auto-creates a sponsor account from guestContact.email and
// pre-binds it to project.sponsor. The confirm call can then omit
// sponsorId, or pass a different id explicitly to override the binding.

import { IsMongoId, IsOptional } from 'class-validator';

export class SponsorConfirmDto {
  @IsOptional()
  @IsMongoId()
  sponsorId?: string;
}
