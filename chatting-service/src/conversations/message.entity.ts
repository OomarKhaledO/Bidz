import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Conversation } from './conversation.entity';

@Entity()
export class Message {
  // Counts up, so it also gives the order messages were sent in.
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  conversationId: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  conversation?: Conversation;

  @Column()
  senderId: string;

  @Column()
  text: string;

  @CreateDateColumn()
  createdAt: Date;
}
