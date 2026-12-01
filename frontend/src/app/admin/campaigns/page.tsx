import CampaignAdmin from "@/components/admin/campaigns/CampaignAdmin";

// Admin: marketing campaign আর voucher manage করার page (/admin/campaigns)
export default function AdminCampaignsPage() {
  return (
    <div className="page-container py-8">
      <div className="rounded-xl border border-line bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-brand-600">VendorVerse administration</p>
        <h1 className="mt-1 text-2xl font-bold">Marketing campaigns</h1>
        <p className="mt-1 text-sm text-muted">
          Create sales, add products at campaign prices and give out vouchers. Everything is saved in PostgreSQL.
        </p>
        <CampaignAdmin />
      </div>
    </div>
  );
}
