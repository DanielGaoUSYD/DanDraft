// EmailModule wires the default logging transport behind the EmailService.
// To use a real SMTP provider, replace LoggingEmailTransport in the providers
// array with a transport that implements EmailTransport.

import { Global, Module } from '@nestjs/common';
import { EmailService, LoggingEmailTransport } from './email.service';

@Global()
@Module({
  providers: [LoggingEmailTransport, EmailService],
  exports: [EmailService],
})
export class EmailModule {}
