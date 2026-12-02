// App name in ONE place (working name). Change it here when the final name is decided.
export const HOST_BRAND = {
  name: "Aarogya",
  tagline: "Order your medicines by speaking",
  footer: "Concept for Tata 1mg · All data is made up for this demo",
};

// Each health need is shown with a person who has that problem, plus a plain everyday label.
const CATEGORIES = {
  "Blood Pressure": { scene: "bloodPressure", label: "BP (blood pressure)" },
  Diabetes: { scene: "diabetes", label: "Sugar (diabetes)" },
  Thyroid: { scene: "thyroid", label: "Thyroid" },
  Fever: { scene: "fever", label: "Fever" },
  "Body Pain": { scene: "bodyPain", label: "Body pain" },
  "Ear Care": { scene: "earPain", label: "Ear pain" },
  "Cold & Allergy": { scene: "cold", label: "Cold & sneezing" },
  Acidity: { scene: "acidity", label: "Acidity & gas" },
  Hydration: { scene: "hydration", label: "Weakness & ORS" },
  Vitamins: { scene: "vitamins", label: "Vitamins & strength" },
  Antibiotics: { scene: "infection", label: "Infection" },
  "Heart & Cholesterol": { scene: "heart", label: "Heart & cholesterol" },
  Digestion: { scene: "digestion", label: "Stomach & digestion" },
  "Ayurveda & Tonics": { scene: "ayurveda", label: "Ayurveda & tonics" },
  "Skin Care": { scene: "skin", label: "Skin care" },
  "Eye Care": { scene: "eyes", label: "Eye care" },
  "Women's Health": { scene: "women", label: "Women's health" },
  "Child Care": { scene: "child", label: "Child care" },
  "First Aid": { scene: "firstAid", label: "First aid" },
  "Health Devices": { scene: "devices", label: "BP & sugar machines" },
  Sleep: { scene: "sleep", label: "Sleep" },
};

export const sceneFor = (category) => CATEGORIES[category]?.scene ?? "welcome";
export const labelFor = (category) => CATEGORIES[category]?.label ?? category;
export const CATEGORY_ORDER = Object.keys(CATEGORIES);
