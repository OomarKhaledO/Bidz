import {
  ArgumentsHost,
  Catch,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthenticationError } from '@nestjs/authentication';
import { BaseExceptionFilter } from '@nestjs/core';

// The frontend shows `message` to people as written, so the authentication
// package's own texts, such as "token expired", get a readable one.
@Catch(UnauthorizedException)
export class SignInMessageFilter extends BaseExceptionFilter {
  catch(error: HttpException, host: ArgumentsHost) {
    if (error.errorCode === 'missing_credentials') {
      return super.catch(new UnauthorizedException('Sign in first.'), host);
    }
    if (error.cause instanceof AuthenticationError) {
      const message = 'Your session has ended. Sign in again.';
      return super.catch(new UnauthorizedException(message), host);
    }
    return super.catch(error, host);
  }
}
