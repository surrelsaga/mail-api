import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Template } from './templates.entity.js';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateTemplateDto } from './dto/create-template.dto.js';
import { UpdateTemplateDto } from './dto/update-template.dto.js';

@Injectable()
export class TemplatesService {
    private readonly logger = new Logger(TemplatesService.name);
  
    // inject Templates repository: table in the remote DB
    constructor(
        @InjectRepository(Template)
        private templatesRepository: Repository<Template>
    ) {}

    findAll(): Promise<Template[]> {
        return this.templatesRepository.find();
    }

    async findOne(id: number): Promise<Template> {
        const template = await this.templatesRepository.findOneBy({ id });

        if (!template) throw new NotFoundException(`Template ${id} not found`);

        return template;
    }

    async create(createTemplateDto: CreateTemplateDto) {
        const newTemplate = this.templatesRepository.create(createTemplateDto);

        const saved = await this.templatesRepository.save(newTemplate);

        this.logger.log(`Created template ${saved.id}`);

        return saved;
    }

    async update(id: number, updateTemplateDto: UpdateTemplateDto) {
        await this.findOne(id);

        await this.templatesRepository.update(
            id,
            updateTemplateDto,
        );

        this.logger.log(`Updated template ${id}`);

        // return the UPDATED version
        return this.findOne(id);
    }

    async remove(id: number) {
        const removedTemplate = await this.findOne(id);

        try {
            await this.templatesRepository.delete(id);
        } catch (err) {
            if (err instanceof QueryFailedError && err.driverError.code === '23503') {
                throw new ConflictException(`Template ${id} cannot be deleted because emails still use it`);
            }

            throw err;
        }

        this.logger.log(`Deleted template ${id}`);

        return removedTemplate;
    }
}
