import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Account } from './account.entity';
import type {
  ChangePasswordDto,
  SignInDto,
  SignUpDto,
  UpdateAccountDto,
} from './accounts.dto';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accounts: Repository<Account>,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  findById(id: string): Promise<Account | null> {
    return this.accounts.findOneBy({ id });
  }

  async signUp({ email, displayName, password }: SignUpDto): Promise<Account> {
    const passwordHash = await this.passwordHasher.hash(password);
    const { id } = await this.saveUniqueEmail({
      email,
      displayName,
      passwordHash,
    });
    return this.accounts.findOneByOrFail({ id });
  }

  async checkSignIn({ email, password }: SignInDto): Promise<Account> {
    const account = await this.findWithPassword({ email });
    // Runs even with no account, so timing doesn't reveal which emails exist.
    const ok = await this.passwordHasher.verify(
      password,
      account?.passwordHash ?? null,
    );
    if (!account || !ok) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return account;
  }

  async update(id: string, changes: UpdateAccountDto): Promise<Account> {
    const account = await this.accounts.findOneByOrFail({ id });
    return this.saveUniqueEmail(Object.assign(account, changes));
  }

  async changePassword(
    id: string,
    { currentPassword, newPassword }: ChangePasswordDto,
  ): Promise<void> {
    await this.requirePassword(id, currentPassword);
    const passwordHash = await this.passwordHasher.hash(newPassword);
    await this.accounts.update(id, { passwordHash });
  }

  async remove(id: string, password: string): Promise<void> {
    await this.requirePassword(id, password);
    await this.accounts.delete(id);
  }

  private async requirePassword(id: string, password: string): Promise<void> {
    const account = await this.findWithPassword({ id });
    const ok = await this.passwordHasher.verify(
      password,
      account?.passwordHash ?? null,
    );
    if (!ok) {
      throw new UnauthorizedException('Wrong password');
    }
  }

  private findWithPassword(where: { id: string } | { email: string }) {
    return this.accounts.findOne({
      where,
      select: { id: true, passwordHash: true },
    });
  }

  // The database's unique index decides, so two sign-ups at once can't both win.
  private async saveUniqueEmail(account: Partial<Account>): Promise<Account> {
    try {
      return await this.accounts.save(account as Account);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.message.includes('UNIQUE')
      ) {
        throw new ConflictException('This email is already in use');
      }
      throw error;
    }
  }
}
