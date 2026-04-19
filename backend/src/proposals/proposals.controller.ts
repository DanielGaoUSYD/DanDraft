import { Body, Controller, Post } from '@nestjs/common';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { ProposalsService } from './proposals.service';

@Controller('proposals')
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Post()
  create(@Body() body: CreateProposalDto) {
    return this.proposalsService.create(body);
  }
}
