import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

// Checks that the id in the URL looks like a MongoDB id.
// A report id that cannot exist is "not found", so the answer is 404.
@Injectable()
export class ParseReportIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isValidObjectId(value)) {
      throw new NotFoundException('Report not found.');
    }
    return value;
  }
}
