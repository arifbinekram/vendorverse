import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";

import { AdminTokenGuard } from "./admin-token.guard";
import { CreateProductDto } from "./create-product.dto";
import { ProductsService } from "./products.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  listProducts() {
    return this.productsService.listProducts();
  }

  @Get("flash-sale")
  listFlashSaleProducts() {
    return this.productsService.listFlashSaleProducts();
  }

  @Get(":slug")
  getProductBySlug(@Param("slug") slug: string) {
    return this.productsService.getProductBySlug(slug);
  }

  @Post()
  @UseGuards(AdminTokenGuard)
  createProduct(@Body() product: CreateProductDto) {
    return this.productsService.createProduct(product);
  }
}