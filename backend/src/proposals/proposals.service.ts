import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { Proposal, ProposalDocument } from './schemas/proposal.schema';

type NormalizedProposalInput = CreateProposalDto & {
  organizationName?: string;
  expectedBudget?: string;
  timeline?: string;
  additionalNotes?: string;
};

@Injectable()
export class ProposalsService {
  constructor(
    @InjectModel(Proposal.name)
    private readonly proposalModel: Model<ProposalDocument>,
  ) {}

  async create(input: CreateProposalDto) {
    const proposal = await this.proposalModel.create(
      this.normalizeAndValidate(input),
    );

    return {
      id: proposal.id,
      status: proposal.status,
      submittedAt: proposal.submittedAt,
    };
  }

  private normalizeAndValidate(input: CreateProposalDto): NormalizedProposalInput {
    const normalized: NormalizedProposalInput = {
      title: input.title?.trim() ?? '',
      description: input.description?.trim() ?? '',
      contactName: input.contactName?.trim() ?? '',
      contactEmail: input.contactEmail?.trim().toLowerCase() ?? '',
      organizationName: this.normalizeOptional(input.organizationName),
      expectedBudget: this.normalizeOptional(input.expectedBudget),
      timeline: this.normalizeOptional(input.timeline),
      additionalNotes: this.normalizeOptional(input.additionalNotes),
    };

    if (!normalized.title) {
      throw new BadRequestException('Project title is required.');
    }

    if (!normalized.description) {
      throw new BadRequestException('Project description is required.');
    }

    if (!normalized.contactName) {
      throw new BadRequestException('Contact name is required.');
    }

    if (!normalized.contactEmail) {
      throw new BadRequestException('Contact email is required.');
    }

    if (!this.isValidEmail(normalized.contactEmail)) {
      throw new BadRequestException('Contact email is invalid.');
    }

    return normalized;
  }

  private normalizeOptional(value?: string) {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  }

  private isValidEmail(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }
}
