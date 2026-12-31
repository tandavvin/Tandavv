// src/pages/PublicTemplateDetails.jsx

import { useParams } from "react-router-dom";
import Navbar from "../../../../pages/Components/Navbar";
import Footer from "../../../../pages/Components/Footer";
import SEO from "../../../../components/SEO";
import TemplateDetails from "./TemplateDetailsPage";

export default function PublicTemplateDetails() {
  const { templateId } = useParams();

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <SEO
        title="Template Details"
        description="Inspect features, included storefront sections, and subscription plans for TANDAVV website templates."
        path={templateId ? `/templates/${templateId}` : "/templates"}
      />

      <Navbar activeLink="templates" />

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
        <TemplateDetails mode="public" />
      </main>

      <Footer />
    </div>
  );
}
