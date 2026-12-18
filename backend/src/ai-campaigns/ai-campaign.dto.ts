// AI Campaign Assistant-কে admin সাধারণ ভাষায় যা লেখে
import { Transform } from "class-transformer";
import { IsString, MaxLength, MinLength } from "class-validator";

export class AiCampaignDraftDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value)) // আগে-পরের ফাঁকা বাদ
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  prompt!: string; // যেমন "৫ দিনের gadget sale, earbuds আর power bank-এ ২০% ছাড়"
}
