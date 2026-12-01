// Admin থেকে campaign বানানো/বদলানোর সময় কোন field লাগবে আর কেমন হতে হবে (ভুল হলে 400 error)
import { CampaignType } from "@prisma/client";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";

// নতুন campaign বা পুরো campaign update (PUT) — একই আকার
export class CampaignDto {
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name!: string; // যেমন "12.12 Grand Sale"

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: "slug can use only small letters, numbers and dashes." })
  slug?: string; // না দিলে name থেকে বানানো হয়

  @IsEnum(CampaignType)
  type!: CampaignType;

  @IsString()
  @MaxLength(60)
  tag!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(20)
  title!: string;

  @IsString()
  @MaxLength(30)
  subtitle!: string;

  @IsString()
  @MaxLength(160)
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(24)
  ctaLabel?: string;

  @IsString()
  @MaxLength(400)
  background!: string; // banner-এর CSS gradient

  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @Matches(/^(https?:\/\/|\/images\/)[^\s]+$/i, {
    each: true,
    message: "each image must be an http(s) URL or a path under /images/.",
  })
  images!: string[];

  @IsDateString()
  startsAt!: string; // ISO সময়, যেমন "2026-12-02T00:00:00.000Z"

  @IsDateString()
  endsAt!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  showOnHome?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999)
  sortOrder?: number;
}

// campaign-এর একটা product: কোন product, কত দামে, কতগুলো
export class CampaignItemDto {
  @IsString()
  @MinLength(1)
  productId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  dealPrice!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  stockLimit!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  soldCount?: number;
}

// campaign-এর পুরো product list একসাথে (আগেরটা মুছে নতুনটা বসে)
export class CampaignProductsDto {
  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => CampaignItemDto)
  items!: CampaignItemDto[];
}
