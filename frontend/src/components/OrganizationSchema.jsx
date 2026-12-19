import { Helmet } from "react-helmet-async";

const OrganizationSchema = ({ faqs = [] }) => {
  const graph = [
    {
      "@type": "Organization",
      "@id": "https://tandavv.in/#organization",
      name: "TANDAVV",
      alternateName: "Tandavv Technologies",
      url: "https://tandavv.in/",
      description:
        "TANDAVV is a SaaS website builder that helps businesses create, customize, and manage professional online storefronts.",
      logo: {
        "@type": "ImageObject",
        url: "https://tandavv.in/og-image.png",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://tandavv.in/#website",
      url: "https://tandavv.in/",
      name: "TANDAVV",
      publisher: { "@id": "https://tandavv.in/#organization" },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: "https://tandavv.in/templates?search={search_term_string}",
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://tandavv.in/#software",
      name: "TANDAVV Website Builder",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: "https://tandavv.in/",
      description:
        "Build, customize, and launch your business storefront with ready-to-use templates, visual editor, product management, and custom domains.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
      publisher: { "@id": "https://tandavv.in/#organization" },
    },
  ];

  if (Array.isArray(faqs) && faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs
        .filter((f) => f?.q && f?.a)
        .map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
    });
  }

  const schema = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </Helmet>
  );
};

export default OrganizationSchema;
