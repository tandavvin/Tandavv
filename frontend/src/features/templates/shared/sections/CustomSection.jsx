//Common_Templates/CustomSection.jsx
//
// Renders one user-added section or element by its type (see src/Editor/customSectionsConfig.js).

import Cta from "./Custom/Cta";
import Faq from "./Custom/Faq";
import Features from "./Custom/Features";
import Gallery from "./Custom/Gallery";
import Pricing from "./Custom/Pricing";
import TextBlock from "./Custom/TextBlock";
import CardsGrid from "./Custom/CardsGrid";
import StatsGrid from "./Custom/StatsGrid";
import TeamGrid from "./Custom/TeamGrid";
import LogosStrip from "./Custom/LogosStrip";
import FormSection from "./Custom/FormSection";
import CountdownSection from "./Custom/CountdownSection";
import ContainerBlock from "./Custom/ContainerBlock";
import ElementBlock from "./Custom/ElementBlock";

const BY_TYPE = {
    cta: Cta,
    faq: Faq,
    features: Features,
    gallery: Gallery,
    pricing: Pricing,
    text: TextBlock,
    cards: CardsGrid,
    stats: StatsGrid,
    team: TeamGrid,
    logos: LogosStrip,
    form: FormSection,
    countdown: CountdownSection,
    container: ContainerBlock,
    element: ElementBlock,
};

function CustomSection({ type, ...props }) {
    const Cmp = BY_TYPE[type] || TextBlock;
    return <Cmp {...props} />;
}

export default CustomSection;
