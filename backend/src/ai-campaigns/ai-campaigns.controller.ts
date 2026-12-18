// AI Campaign Assistant-এর API — শুধু admin (x-admin-token লাগে)
import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";

import { AdminTokenGuard } from "../products/admin-token.guard";
import { AiCampaignDraftDto } from "./ai-campaign.dto";
import { AiCampaignsService } from "./ai-campaigns.service";

@Controller("admin/ai")
@UseGuards(AdminTokenGuard) // token ভুল বা না থাকলে 401
export class AiCampaignsController {
  constructor(private readonly ai: AiCampaignsService) {}

  // POST /api/admin/ai/campaign-draft { prompt: "৫ দিনের gadget sale, earbuds-এ ২০% ছাড়" }
  @Post("campaign-draft")
  @ApiOperation({
    summary:
      "AI Campaign Assistant: describe a campaign in plain words; a Gemini agent searches products with tools and saves a switched-off draft for review",
  })
  draft(@Body() body: AiCampaignDraftDto) {
    return this.ai.draft(body.prompt);
  }
}
