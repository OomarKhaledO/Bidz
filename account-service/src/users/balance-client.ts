import { Injectable, Logger } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';

const WELCOME_CREDITS = 10;

@Injectable()
export class BalanceClient {
  private readonly logger = new Logger(BalanceClient.name);

  constructor(private readonly tokenService: TokenService) {}

  /** A failure is logged, not thrown: the member's account already exists. */
  async grantWelcomeCredits(userId: string): Promise<void> {
    const baseUrl = process.env.BALANCE_SERVICE_URL;
    if (!baseUrl) {
      return;
    }
    try {
      const { accessToken } = await this.tokenService.issue('account-service', {
        claims: { role: 'service' },
      });
      const response = await fetch(`${baseUrl}/balance/grant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          userId,
          amount: WELCOME_CREDITS,
          label: 'New member credit grant',
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        throw new Error(`Balance service answered ${response.status}`);
      }
    } catch (error) {
      this.logger.error(`No welcome credits for ${userId}: ${String(error)}`);
    }
  }
}
