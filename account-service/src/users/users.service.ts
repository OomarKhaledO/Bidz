import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { User, UserDocument } from './user.schema';

// Public shape of a user. Never includes the password hash.
function toUser(doc: UserDocument) {
  return {
    id: doc.id as string,
    name: doc.name,
    handle: doc.handle,
    email: doc.email,
    location: doc.location,
    bio: doc.bio,
    joined: doc.joined,
    rating: doc.rating,
    reviewCount: doc.reviewCount,
    verified: doc.verified,
    status: doc.status,
    role: doc.role,
  };
}

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly model: Model<User>) {}

  findByEmail(email: string) {
    return this.model.findOne({ email }).exec();
  }

  async create(data: { name: string; email: string; location: string; passwordHash: string }) {
    const handle = '@' + data.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
    return this.model.create({ ...data, handle, joined: String(new Date().getFullYear()) });
  }

  async getOne(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('Member not found.');
    const doc = await this.model.findById(id).exec();
    if (!doc) throw new NotFoundException('Member not found.');
    return doc;
  }

  async me(id: string) {
    return toUser(await this.getOne(id));
  }

  async updateBio(id: string, bio: string) {
    const doc = await this.getOne(id);
    doc.bio = bio;
    return toUser(await doc.save());
  }

  // Public data for the "look up members" call: no email, no role, no password.
  async lookup(ids: string) {
    const list = ids.split(',').filter((id) => isValidObjectId(id));
    const docs = await this.model.find({ _id: { $in: list } }).exec();
    return docs.map((doc) => {
      const { email, role, ...publicData } = toUser(doc);
      return publicData;
    });
  }

  // Public profile for the server-rendered member page: no email, no role.
  async publicProfile(id: string) {
    const { email, role, ...publicData } = toUser(await this.getOne(id));
    return publicData;
  }

  async all() {
    return (await this.model.find().sort({ createdAt: -1 }).exec()).map(toUser);
  }

  async setStatus(id: string, status: string) {
    const doc = await this.getOne(id);
    if (doc.role === 'admin' && status === 'suspended') {
      throw new BadRequestException('An admin cannot be suspended.');
    }
    doc.status = status;
    return toUser(await doc.save());
  }

  async setRating(id: string, rating: number, reviewCount: number) {
    const doc = await this.getOne(id);
    doc.rating = rating;
    doc.reviewCount = reviewCount;
    return toUser(await doc.save());
  }
}
