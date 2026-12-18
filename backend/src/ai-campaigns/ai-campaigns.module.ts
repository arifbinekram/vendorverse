import { Module } from "@nestjs/common";

import { BrowseModule } from "../browse/browse.module";
import { CategoriesModule } from "../categories/categories.module";
import { AdminTokenGuard } from "../products/admin-token.guard";
import { AiCampaignsController } from "./ai-campaigns.controller";
import { AiCampaignsService } from "./ai-campaigns.service";
import { GeminiClient } from "./gemini.client";

// AI Campaign Assistant (Marketing Campaign, Arif): Gemini agent + আমাদের backend-এর tool
@Module({
  imports: [BrowseModule, CategoriesModule], // agent-এর tool: product খোঁজা আর category দেখা
  controllers: [AiCampaignsController],
  providers: [AiCampaignsService, GeminiClient, AdminTokenGuard],
})
export class AiCampaignsModule {}
