import { Controller, Get, Param } from '@nestjs/common';
import { UsersService } from './users.service';

// No sign-in needed: the Next.js SSR page for a member profile calls this from the server.
@Controller('users/public')
export class PublicUsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  profile(@Param('id') id: string) {
    return this.usersService.publicProfile(id);
  }
}
