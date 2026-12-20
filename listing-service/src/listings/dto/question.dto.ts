import { IsNotEmpty, IsString } from 'class-validator';

export class AskQuestionDto {
  @IsString() @IsNotEmpty({ message: 'Write your question first.' })
  question: string;
}

export class AnswerQuestionDto {
  @IsString() @IsNotEmpty({ message: 'Write your answer first.' })
  answer: string;
}
