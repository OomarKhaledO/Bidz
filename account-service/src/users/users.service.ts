import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './user.schema';
import type { UserDocument } from './user.schema';
import { isId } from './users.dto';
import type { LoginDto, RegisterDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly users: Model<User>,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register({ password, ...profile }: RegisterDto): Promise<UserDocument> {
    const passwordHash = await this.passwordHasher.hash(password);
    try {
      return await this.users.create({ ...profile, passwordHash });
    } catch (error) {
      // The unique index decides, so two sign-ups at once can't both win.
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('That email is already registered.');
      }
      throw error;
    }
  }

  async checkLogin({ email, password }: LoginDto): Promise<UserDocument> {
    const user = await this.users.findOne({ email }).select('+passwordHash');
    // Runs even with no user, so timing doesn't reveal which emails exist.
    const ok = await this.passwordHasher.verify(
      password,
      user?.passwordHash ?? null,
    );
    if (!user || !ok) {
      throw new UnauthorizedException('Wrong email or password.');
    }
    if (user.status === 'suspended') {
      throw new ForbiddenException('This account is suspended.');
    }
    return user;
  }

  async findById(id: string): Promise<UserDocument | null> {
    return isId(id) ? this.users.findById(id) : null;
  }

  async getById(id: string): Promise<UserDocument> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('Member not found.');
    }
    return user;
  }

  findByIds(ids: string[]): Promise<UserDocument[]> {
    return this.users.find({ _id: { $in: ids } }).exec();
  }

  findAll(): Promise<UserDocument[]> {
    return this.users.find().sort({ createdAt: -1, _id: -1 }).exec();
  }

  async update(
    id: string,
    changes: Partial<Pick<User, 'bio' | 'status' | 'rating' | 'reviewCount'>>,
  ): Promise<UserDocument> {
    const user = isId(id)
      ? await this.users.findByIdAndUpdate(id, changes, {
          returnDocument: 'after',
        })
      : null;
    if (!user) {
      throw new NotFoundException('Member not found.');
    }
    return user;
  }
}
