import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

// A buyer and a seller have one conversation per listing.
@Entity()
@Index(['listingId', 'buyerId'], { unique: true })
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  listingId: string;

  @Index()
  @Column()
  buyerId: string;

  // Copied from the listing when the conversation starts.
  @Index()
  @Column()
  sellerId: string;

  @CreateDateColumn()
  createdAt: Date;

  // Moves a conversation to the top of the list when a message is sent.
  @Column()
  lastActivityAt: Date;
}
