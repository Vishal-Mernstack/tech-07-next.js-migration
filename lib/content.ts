export const brands = ["Apple", "Samsung", "Vivo", "OPPO", "Realme", "Xiaomi / Redmi"];
export const categories = ["Smartphones", "Laptops", "Accessories"];
export const conditions = ["New", "Used", "Refurbished"] as const;
export const availability = ["Check Availability", "In Stock", "Out of Stock"] as const;
export const repairStatuses = [
  "New Request",
  "Contacted",
  "Inspection Scheduled",
  "Diagnosing",
  "Awaiting Approval",
  "Repair In Progress",
  "Ready for Pickup",
  "Completed",
  "Cancelled",
] as const;
export const enquiryStatuses = ["New", "Contacted", "Follow-up", "Resolved", "Closed"] as const;
export const deviceTypes = ["Mobile phone", "Laptop", "Other"] as const;
export const contactMethods = ["Phone call", "WhatsApp", "Email"] as const;
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const defaultSettings = {
  name: "TECH 07",
  logo: "",
  phone: "+91 9289549550",
  secondaryPhone: "+91 9354203194",
  whatsapp: "+91 9289549550",
  address: "LG-231, Gaur City Center, India",
  hours: "",
  headline: "Your Devices. Expertly Repaired.",
  intro:
    "Mobile and laptop repairs, practical advice, and the accessories you need. Visit TECH 07 at Gaur City Center.",
  promo: "Visit TECH 07 at Gaur City Center",
  footer: "Smart Repair, Better Care",
  instagram: "",
  facebook: "",
  seoTitle: "TECH 07 | Mobile & Laptop Repair at Gaur City Center",
  seoDescription:
    "TECH 07 offers mobile and laptop repairs and electronics accessories at Gaur City Center. Browse the catalogue or request a repair.",
};

const models = [
  ["Apple iPhone 13", "Apple"],
  ["Apple iPhone 14", "Apple"],
  ["Apple iPhone 15", "Apple"],
  ["Apple iPhone 16", "Apple"],
  ["Samsung Galaxy A16 5G", "Samsung"],
  ["Samsung Galaxy A35 5G", "Samsung"],
  ["Samsung Galaxy A55 5G", "Samsung"],
  ["Samsung Galaxy S24", "Samsung"],
  ["Vivo Y28 5G", "Vivo"],
  ["Vivo T3 5G", "Vivo"],
  ["Vivo V30 5G", "Vivo"],
  ["OPPO A3 Pro 5G", "OPPO"],
  ["OPPO F27 5G", "OPPO"],
  ["OPPO Reno12 5G", "OPPO"],
  ["Realme C67 5G", "Realme"],
  ["Realme P1 5G", "Realme"],
  ["Realme 13 Pro 5G", "Realme"],
  ["Redmi Note 13 5G", "Xiaomi / Redmi"],
  ["Redmi Note 14 5G", "Xiaomi / Redmi"],
  ["Xiaomi 14", "Xiaomi / Redmi"],
];
export const seedProducts = models.map(([name, brand], index) => ({
  name,
  brand,
  sku: "DEMO-" + String(index + 1).padStart(3, "0"),
  slug: slugify(name),
  category: "Smartphones",
  description:
    "Ask the shop to confirm the configuration, condition and availability of this model.",
  images: [],
  specifications: [],
  variants: [],
  originalPrice: null,
  price: null,
  stock: null,
  condition: null,
  availability: availability[0],
  featured: [2, 7, 10, 19].includes(index),
  published: true,
  sample: true,
  archived: false,
}));

const serviceDetails = [
  [
    "Mobile display replacement",
    "screen",
    "Cracked glass, a blank screen or touch issues? Bring your phone in for a display assessment.",
  ],
  [
    "Battery replacement",
    "battery",
    "We can assess power problems, unexpected shutdowns and reduced battery life.",
  ],
  [
    "Charging port repair",
    "charging",
    "Get help diagnosing a loose port, intermittent charging or a phone that will not charge.",
  ],
  ["Camera repair", "camera", "We inspect blurry images, camera faults and damaged camera glass."],
  [
    "Speaker and microphone repair",
    "audio",
    "We check audio faults affecting calls, recordings, speakers or microphones.",
  ],
  [
    "Software troubleshooting",
    "software",
    "Get help with update errors, crashes, slowdowns and other software problems.",
  ],
  [
    "Water damage diagnostics",
    "water",
    "An inspection can establish the extent of liquid damage and the options available.",
  ],
  [
    "Motherboard and hardware repair",
    "board",
    "We inspect hardware faults and discuss repair options after diagnosis.",
  ],
  [
    "Laptop hardware repair",
    "laptop",
    "Bring your laptop in for help with power, display, input and other hardware issues.",
  ],
  [
    "Laptop software repair",
    "laptop",
    "Get help with boot issues, system errors, updates and software troubleshooting.",
  ],
];
export const seedServices = serviceDetails.map(([title, icon, description], index) => ({
  title,
  slug: slugify(title),
  icon,
  description,
  image: "",
  devices: index >= 8 ? ["Laptop"] : index === 7 ? ["Mobile phone", "Laptop"] : ["Mobile phone"],
  startingPrice: null,
  turnaround: "",
  active: true,
  order: index,
}));
