import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';

import { CreatePokemonDto } from './dto/create-pokemon.dto';
import { UpdatePokemonDto } from './dto/update-pokemon.dto';
import { Pokemon } from './entities/pokemon.entity';

@Injectable()
export class PokemonService {
  private readonly logger = new Logger(PokemonService.name);

  constructor(
    @InjectModel(Pokemon.name) private readonly pokemonModel: Model<Pokemon>,
  ) {}

  async create(createPokemonDto: CreatePokemonDto) {
    createPokemonDto.name = createPokemonDto.name.toLocaleLowerCase();
    try {
      const pokemon = await this.pokemonModel.create(createPokemonDto);
      return pokemon;
    } catch (error: unknown) {
      this.handleExceptions(error);
    }
  }

  async findAll(): Promise<Pokemon[]> {
    return this.pokemonModel.find().sort({ no: 1 });
  }

  async findOne(term: string) {
    let pokemon: Pokemon | null = null;
    if (!isNaN(+term)) {
      pokemon = await this.pokemonModel.findOne({ no: +term });
    } else if (isValidObjectId(term)) {
      pokemon = await this.pokemonModel.findById(term);
    }

    if (!pokemon && term.toLowerCase()) {
      pokemon = await this.pokemonModel.findOne({ name: term.toLowerCase() });
    }

    if (!pokemon) {
      throw new NotFoundException(
        `Pokemon with id, name or no "${term}" not found`,
      );
    }
    return pokemon;
  }

  async update(
    term: string,
    updatePokemonDto: UpdatePokemonDto = {},
  ): Promise<Pokemon> {
    const pokemon = await this.findOne(term);
    const updateData: UpdatePokemonDto = { ...updatePokemonDto };

    if (updateData.name) {
      updateData.name = updateData.name.toLocaleLowerCase();
    }
    try {
      await pokemon.updateOne(updateData, { new: true });
    } catch (error: unknown) {
      this.handleExceptions(error);
    }

    return { ...pokemon.toJSON(), ...updateData } as Pokemon;
  }

  async remove(id: string) {
    const { deletedCount } = await this.pokemonModel.deleteOne({ _id: id });
    if (deletedCount === 0) {
      throw new NotFoundException(`Pokemon with id "${id}" not found`);
    }
    return;
  }

  private handleExceptions(error: unknown) {
    const mongoError = error as { code?: number; keyValue?: unknown };

    if (mongoError.code === 11000) {
      throw new BadRequestException(
        `Pokemon already exists in db ${JSON.stringify(mongoError.keyValue)}`,
      );
    } else {
      this.logger.error('Unexpected error creating Pokemon', error);
      throw new InternalServerErrorException(
        `Can't create Pokemon - Check server logs`,
      );
    }
  }
}
