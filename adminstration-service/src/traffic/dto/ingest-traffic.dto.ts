import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

// One critical request, reported by the API gateway.
export class IngestTrafficDto {
  @IsString() method: string;
  @IsString() path: string;
  @IsInt() @Min(100) @Max(599) status: number;
  @IsInt() @Min(0) milliseconds: number;
  @IsOptional() @IsString() user?: string;
  @IsString() service: string;
  @IsString() reason: string;
}
