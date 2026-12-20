import { Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import type { TokenUser } from '../auth/auth.types';
import { ChatService } from './chat.service';

// WebSockets (Socket.IO). The browser opens one connection after signing in and keeps it open.
// Messages are pushed to both people at once, so nobody has to refresh or poll.
//
// Event flow:
//   client connects with { auth: { token } }  -> server checks the JWT, puts the socket in room "user:<id>"
//   client emits "message:send" { conversationId, text } -> server saves it, emits "message:new" to both rooms
@WebSocketGateway({ cors: { origin: process.env.FRONTEND_URL ?? 'http://localhost:3000' } })
export class ChatGateway implements OnGatewayConnection {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer() server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly chatService: ChatService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const user = await this.jwtService.verifyAsync<TokenUser>(String(client.handshake.auth?.token ?? ''));
      client.data.userId = user.sub;
      await client.join('user:' + user.sub);
    } catch (error) {
      client.emit('error', { message: 'Sign in again.' });
      client.disconnect(true);
    }
  }

  @SubscribeMessage('message:send')
  async onSend(@ConnectedSocket() client: Socket, @MessageBody() body: { conversationId: string; text: string }) {
    const userId = client.data.userId as string | undefined;
    if (!userId) throw new UnauthorizedException('Sign in first.');
    if (typeof body?.text !== 'string' || body.text.trim() === '') return { ok: false, message: 'Write a message first.' };
    try {
      const { message, members } = await this.chatService.send(body.conversationId, userId, body.text);
      this.broadcast(message, members);
      return { ok: true };
    } catch (error: any) {
      this.logger.warn('Message refused: ' + error?.message);
      return { ok: false, message: error?.message ?? 'Could not send.' };
    }
  }

  // Also used by the REST endpoint, so a message sent over HTTP still arrives live.
  broadcast(message: unknown, members: string[]) {
    for (const id of members) this.server.to('user:' + id).emit('message:new', message);
  }
}
