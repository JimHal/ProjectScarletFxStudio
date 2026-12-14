/* =========================================================================
   Scarlet FX Studio — site data
   -------------------------------------------------------------------------
   Categories and displays are edited here. Products are managed on the
   admin page (#/admin → Products) and come from the database; the PRODUCTS
   below are only shown if the database can't be reached.

   price: number in EUR, or null to show "Price on request"
   image: path like "images/products/my-piece.jpg" (leave "" for placeholder)
   ========================================================================= */

const SITE = {
  currency: "EUR",
  locale: "en-IE",
};

/* Categories shown in the side panel (in this order).
   Add subcategories later like:
   subcategories: [ { slug: "noses", name: "Noses" }, { slug: "ears", name: "Ears" } ] */
const CATEGORIES = [
  {
    slug: "prosthetics",
    name: "All Prosthetics",
    short: "Prosthetics",
    blurb: "Silicone, foam latex and gelatine appliances, sculpted and finished by hand.",
    subcategories: [],
  },
  {
    slug: "hair",
    name: "Hair Pieces",
    short: "Hair",
    blurb: "Hand-tied wigs, facial hair, eyebrows and hair pieces for screen and stage.",
    subcategories: [],
  },
  {
    slug: "custom",
    name: "Custom Orders",
    short: "Custom",
    blurb: "Made-to-measure pieces for productions, characters and one-off projects.",
    route: "#/custom",            // this category opens its own page
    subcategories: [],
  },
  {
    slug: "displays",
    name: "Displays",
    short: "Displays",
    blurb: "See the pieces in use: on set, at conventions and in editorial work.",
    route: "#/displays",
    subcategories: [],
  },
];

/* Placeholder products — replace with real ones. */
const PRODUCTS = [
  {
    id: "aged-brow-appliance",
    name: "Aged Brow Appliance",
    category: "prosthetics",
    price: null,
    image: "",
    summary: "Encapsulated silicone forehead piece with sculpted age lines.",
    details: ["Platinum silicone, encapsulated", "Fine blending edges", "Pre-painted or unpainted"],
    audience: ["Production", "Cosplay"],
  },
  {
    id: "elf-ear-tips",
    name: "Elven Ear Tips",
    category: "prosthetics",
    price: null,
    image: "",
    summary: "Lightweight ear tips, available in several lengths and skin tones.",
    details: ["Foam latex or silicone", "Reusable with care", "Several sizes"],
    audience: ["Cosplay", "Personal Project"],
  },
  {
    id: "scar-transfer-set",
    name: "Scar & Wound Transfer Set",
    category: "prosthetics",
    price: null,
    image: "",
    summary: "Ready-to-apply transfers for scars, cuts and burns.",
    details: ["Bondo / silicone transfers", "Quick application", "Set of assorted pieces"],
    audience: ["Production", "Personal Project"],
  },
  {
    id: "character-nose",
    name: "Character Nose",
    category: "prosthetics",
    price: null,
    image: "",
    summary: "Sculpted nose appliance for character and period looks.",
    details: ["Gelatine or silicone", "Custom sculpt available"],
    audience: ["Production", "Cosplay"],
  },
  {
    id: "lace-front-wig",
    name: "Hand-Tied Lace Front Wig",
    category: "hair",
    price: null,
    image: "",
    summary: "Hand-knotted lace front, styled to your character or period.",
    details: ["Human or synthetic hair", "Swiss lace front", "Cut & styled to order"],
    audience: ["Production", "Cosplay"],
  },
  {
    id: "full-beard",
    name: "Full Beard on Lace",
    category: "hair",
    price: null,
    image: "",
    summary: "Ventilated beard piece for a natural, camera-ready finish.",
    details: ["Yak / human hair blend", "Ventilated on lace", "Colour matched"],
    audience: ["Production"],
  },
  {
    id: "moustache-set",
    name: "Moustache Set",
    category: "hair",
    price: null,
    image: "",
    summary: "A set of ventilated moustaches in a range of shapes.",
    details: ["Ventilated on lace", "Reusable"],
    audience: ["Production", "Cosplay", "Personal Project"],
  },
  {
    id: "eyebrow-pieces",
    name: "Eyebrow Pieces",
    category: "hair",
    price: null,
    image: "",
    summary: "Fine ventilated brows for ageing or character work.",
    details: ["Fine lace", "Colour matched"],
    audience: ["Production", "Cosplay"],
  },
];

/* Displays / gallery entries — how the products can be used. */
const DISPLAYS = [
  { title: "Period drama ageing", tag: "Film & TV", image: "" },
  { title: "Fantasy character build", tag: "Cosplay", image: "" },
  { title: "Wound & trauma FX", tag: "Film & TV", image: "" },
  { title: "Convention showcase", tag: "Cosplay", image: "" },
  { title: "Stage wig styling", tag: "Theatre", image: "" },
  { title: "Editorial creature look", tag: "Editorial", image: "" },
  { title: "Beard & moustache work", tag: "Film & TV", image: "" },
  { title: "Halloween transformation", tag: "Hobby", image: "" },
];
