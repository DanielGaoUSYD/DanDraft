// Email transport abstraction. The default implementation only logs the message,
// so the rest of the codebase can call EmailService.send(...) today and a real
// SMTP/Sendgrid/Resend implementation can be plugged in later without touching
// callers.

import { Injectable, Logger } from '@nestjs/common';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  // Free-form metadata that backends (e.g. SES, Sendgrid) may consume.
  metadata?: Record<string, string>;
}

export interface EmailTransport {
  send(message: EmailMessage): Promise<void>;
}

// Default transport: writes a structured log line. Safe for local development
// and CI; in production, swap this for a real SMTP transport via DI.
@Injectable()
export class LoggingEmailTransport implements EmailTransport {
  private readonly logger = new Logger(LoggingEmailTransport.name);

  async send(message: EmailMessage): Promise<void> {
    this.logger.log(
      `[EMAIL][stub] to=${message.to} subject="${message.subject}" body="${message.text.slice(0, 1000)}${message.text.length > 1000 ? '...' : ''}"`,
    );
  }
}

// EmailService is the public API used by other modules. It hides the transport
// behind a stable shape so we can swap implementations later.
@Injectable()
export class EmailService {
  constructor(private readonly transport: LoggingEmailTransport) {}

  async send(message: EmailMessage): Promise<void> {
    await this.transport.send(message);
  }
}
