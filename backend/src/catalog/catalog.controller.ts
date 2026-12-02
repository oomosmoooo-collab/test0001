import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from '../db/database.service.js';

@Controller()
export class CatalogController {
  constructor(private readonly database: DatabaseService) {}

  @Get('products')
  products() {
    return this.database.db.prepare('SELECT * FROM products ORDER BY id').all();
  }

  @Get('promotions')
  promotions() {
    return this.database.db.prepare('SELECT * FROM promotions ORDER BY id').all();
  }

  @Get('health')
  health() {
    return { ok: true };
  }
}
