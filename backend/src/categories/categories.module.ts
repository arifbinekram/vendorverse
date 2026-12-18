import { Module } from "@nestjs/common";

import { CategoriesController } from "./categories.controller";
import { CategoriesService } from "./categories.service";

// Homepage-এর category menu আর tile — database থেকে
@Module({
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService], // AI Campaign Assistant-এর list_categories tool এটা ব্যবহার করে
})
export class CategoriesModule {}
