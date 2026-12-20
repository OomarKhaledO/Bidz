import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

// A malformed id can never match a listing, so answer 404 instead of a database error.
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isValidObjectId(value)) throw new NotFoundException('Listing not found.');
    return value;
  }
}
