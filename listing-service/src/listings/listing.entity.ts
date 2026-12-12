import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export const LISTING_CONDITIONS = ['new', 'used'] as const;
export const LISTING_STATUSES = ['active', 'sold'] as const;

@Entity()
export class Listing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // The account id from account-service. Services don't share a database.
  @Index()
  @Column()
  sellerId: string;

  @Column()
  title: string;

  @Column()
  description: string;

  // Whole cents, because decimals such as 19.99 don't store exactly.
  @Column('integer')
  priceCents: number;

  @Column()
  category: string;

  @Column('varchar')
  condition: (typeof LISTING_CONDITIONS)[number];

  @Column('varchar', { default: 'active' })
  status: (typeof LISTING_STATUSES)[number];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
