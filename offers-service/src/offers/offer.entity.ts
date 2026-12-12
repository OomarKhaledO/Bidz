import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

// The database enforces both rules, so two requests at once can't break them:
// a buyer has one pending offer per listing, and a listing has one accepted offer.
@Entity()
@Index(['listingId', 'buyerId'], { unique: true, where: "status = 'pending'" })
@Index(['listingId'], { unique: true, where: "status = 'accepted'" })
export class Offer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  listingId: string;

  @Index()
  @Column()
  buyerId: string;

  // Copied from the listing when the offer is placed.
  @Index()
  @Column()
  sellerId: string;

  // Whole cents, like priceCents in listing-service.
  @Column('integer')
  amountCents: number;

  @Column('varchar', { default: 'pending' })
  status: OfferStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
