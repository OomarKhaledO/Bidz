import {
  BadRequestException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

// Sends only the messages written in the schemas, without the field's path.
export const validationPipe = new StandardSchemaValidationPipe({
  exceptionFactory: (issues) =>
    new BadRequestException(issues.map((issue) => issue.message)),
});
