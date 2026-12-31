// src/pages/Templates.jsx

import Navbar from "../../../../pages/Components/Navbar";
import Footer from "../../../../pages/Components/Footer";
import SEO from "../../../../components/SEO";
import OrganizationSchema from "../../../../components/OrganizationSchema";
import TemplateMarketplace from "../../marketplace/pages/MarketplacePage";

export default function Templates() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <OrganizationSchema />
      <SEO
        title="Website Templates for Every Business"
        description="Explore professional website templates for fashion, restaurant, healthcare, education, electronics and more. Customize and launch with TANDAVV."
        path="/templates"
      />

      <Navbar activeLink="templates" />

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-12">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
            Template Marketplace
          </p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-950 sm:text-3xl">
            Website Templates for Every Business
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            Browse all TANDAVV storefront designs, preview desktop and mobile
            layouts live, and sign in to launch directly in your dashboard.
          </p>
        </div>

        <TemplateMarketplace mode="public" />
      </main>

      <Footer />
    </div>
  );
}
