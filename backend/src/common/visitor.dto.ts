import { IsString, Length } from "class-validator";

// login এখনো নেই, তাই browser নিজের জন্য একটা random visitorId বানিয়ে রাখে (localStorage)।
// voucher collect আর coin check-in কার — সেটা এই id দিয়ে চেনা হয়।
export class VisitorDto {
  @IsString()
  @Length(8, 100)
  visitorId!: string;
}
