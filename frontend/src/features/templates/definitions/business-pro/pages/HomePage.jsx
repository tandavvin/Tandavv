// src/features/templates/definitions/business-pro/pages/HomePage.jsx

import { businessProPages } from "../defaults/pageConfig";

export const homePageConfig = businessProPages.find((p) => p.id === "home");
export default homePageConfig;
