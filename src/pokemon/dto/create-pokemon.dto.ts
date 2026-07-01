import {
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class CreatePokemonDto {
  @IsNotEmpty()
  @IsString()
  @MinLength(1)
  name: string;

  @IsInt()
  @Min(1)
  @IsPositive()
  no: number;
}
