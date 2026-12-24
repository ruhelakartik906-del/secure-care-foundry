import { applySeo } from "@/lib/cms/apply";
/** Company-requested Task 4 overrides; unlisted URLs retain their existing copy. */
export type PageCopy = { title?: string; h1?: string; description?: string; canonical?: string };

export const pageSeo: Record<string, PageCopy> = {
  "/products/oxygen-outlet": {
    title: "Oxygen Outlet & Medical Gas Outlet Supplier | Unicare",
    h1: "Medical Gas & Oxygen Outlet Manufacturer",
    description: "Oxygen wall outlets and medical gas outlets for O2, air, vacuum and N2O, fitted to walls, bed head panels and OT pendants. Supply and testing. Get a quote.",
  },
  "/mgps-cost-india": {
    title: "MGPS Cost in India 2026: Price Guide | Unicare",
    h1: "Medical Gas Pipeline System Cost in India 2026",
    description: "Indicative 2026 MGPS cost in India: ₹60,000–₹1 lakh inside one OT and ₹5–30 lakh per hospital project, plus what drives the final quote. Get a quote.",
  },
  "/": {
    title: "Modular OT & MGPS Manufacturer in India | Unicare",
    h1: "Modular Operation Theatre & MGPS Manufacturer in India",
    description: "Modular operation theatres, medical gas pipelines and ICU fit-outs, designed, made and installed by Unicare. Factory in Faridabad. Get a project quote.",
  },
  "/products": {
    title: "Hospital Infrastructure Products: OT, MGPS & ICU | Unicare",
    h1: "Hospital Infrastructure Products: OT, MGPS, ICU & CSSD",
    description: "Explore modular OT, medical gas pipelines, laminar air flow, CSSD and ICU infrastructure products. Discuss supply and installation. Get a quote.",
  },
  "/about": { title: "About Unicare | Modular OT & MGPS Manufacturer" },
  "/contact": { title: "Contact Unicare | Ghaziabad Office & Faridabad Works" },
  "/solutions": {
    h1: "Modular OT & Hospital Infrastructure Solutions",
    description: "Explore modular OT, HVAC, HEPA, ceilings, doors, electrical and hospital infrastructure solutions. Discuss your project with Unicare. Get a quote.",
  },
  "/get-a-quote": {
    h1: "Get a Quote for Your Modular OT or MGPS Project",
    description: "Request a project-specific quote for a modular operation theatre, medical gas pipeline or hospital infrastructure. Share your requirement with Unicare.",
  },
  "/modular-ot-cost-india": {
    title: "Modular OT Cost in India 2026: Price List | Unicare",
    description: "Explore indicative 2026 modular OT prices, paneling, laminar air flow, OT pendant and MGPS ranges. Discuss your project scope with Unicare. Get a quote.",
  },
  "/faqs": { h1: "Modular OT & MGPS: Frequently Asked Questions" },
  "/products/modular-operation-theatre": {
    title: "Modular Operation Theatre Manufacturers & Suppliers in India | Unicare",
    h1: "Modular Operation Theatre Manufacturers & Suppliers in India",
    description: "Unicare Medical Solutions – modular operation theatre manufacturers & modular OT suppliers in India. Design, manufacturing, installation. Get a quote.",
  },
  "/products/medical-gas-pipeline-system": {
    title: "Medical Gas Pipeline System (MGPS) Manufacturer | Unicare",
    h1: "Medical Gas Pipeline System (MGPS) Manufacturer in India",
    description: "Medical Gas Pipeline System supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/laminar-air-flow": {
    h1: "Laminar Air Flow System for Operation Theatres",
    description: "Laminar Air Flow supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/ot-pendant": {
    title: "OT Pendant Manufacturer & Price in India | Unicare",
    h1: "OT Pendant Manufacturer – Surgical & Anaesthesia Pendants",
    description: "Single and double arm surgical and anaesthesia OT pendants from ₹30,000 to ₹1 lakh, with gas outlets, power and shelves. Supply and installation.",
  },
  "/products/led-surgical-light": {
    h1: "LED OT Light & Surgical Light Manufacturer",
    description: "LED Surgical Light supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/modular-icu-nicu": {
    title: "Modular ICU & NICU Setup – Design & Installation | Unicare",
    h1: "Modular ICU & NICU Setup – Design and Installation",
    description: "Modular ICU & NICU supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/pass-box": {
    h1: "Pass Box Manufacturer – Dynamic & Static Pass Box",
    description: "Stainless Steel Pass Box supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/hermetic-ot-door": {
    h1: "Hermetic Sliding OT Door Manufacturer",
    description: "Hermetic OT Door supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/manifold-room-system": {
    title: "Medical Gas Manifold Room System | Unicare",
    h1: "Oxygen Manifold & Medical Gas Manifold Room System",
    description: "Manifold Room System supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/agss": {
    title: "AGSS – Anaesthetic Gas Scavenging System | Unicare",
    h1: "AGSS – Anaesthetic Gas Scavenging System Manufacturer",
    description: "AGSS (Anaesthetic Gas Scavenging System) supply and installation for hospitals, planned around facility layout and project requirements. Get a quote.",
  },
  "/products/surgical-scrub-sink-station": {
    h1: "Surgical Scrub Sink & Scrub Station Manufacturer",
    description: "Surgical Scrub Sink supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/cssd-systems": {
    h1: "CSSD Equipment & Systems for Hospitals",
    description: "CSSD Systems and equipment supply and installation for hospitals, with scope planned around your layout and project requirements. Get a quote.",
  },
  "/products/cubicle-curtain-system": {
    title: "Hospital Cubicle Curtain Tracks & Installation | Unicare",
    h1: "Hospital Cubicle Curtain & Curtain Track System",
    description: "Cubicle Curtain Tracks supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/hospital-furniture": {
    h1: "Hospital Furniture Manufacturer & Supplier",
    description: "Hospital Furniture supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/products/bed-head-panel": {
    h1: "Bed Head Panel Manufacturer for ICU & Wards",
    description: "Bed Head Panel supply and installation for hospitals, with scope planned around your facility, layout and project requirements. Get a quote.",
  },
  "/modular-ot-wall-panels": { h1: "Modular OT Wall Panels – PUF, HPL & Stainless Steel" },
  "/operation-theatre-hvac-system": { h1: "Operation Theatre HVAC System Design & Installation" },
  "/operation-theatre-electrical-system": { h1: "Operation Theatre Electrical System & Control Panel" },
  "/products/ot-table": {
    title: "OT Table (Operating Table) Supplier | Unicare",
    h1: "OT Table – Operating Tables for Every Surgical Speciality",
    description: "Operating tables for every surgical speciality: orthopaedic extensions, neurosurgery clamps and C-arm compatible tables, premium and economy. Get a quote.",
  },
  "/modular-ot-flooring": {
    title: "Modular OT Flooring – Anti-Static Vinyl | Unicare",
    h1: "Anti-Static Vinyl Flooring for Operation Theatres",
    description: "Anti-static vinyl flooring for operation theatres, laid on prepared, self-levelled and cured base floors by trained installers. Get a project quote.",
  },
  "/ot-accessories": {
    title: "OT Accessories – Storage, X-Ray Viewer, Boards | Unicare",
    h1: "Operation Theatre Accessories",
    description: "Operation theatre accessories: clean utility storage units, LED X-ray film viewers and OT schedule boards, sized to your theatre. Get a quote.",
  },
  "/digital-operation-theatre": {
    title: "Digital OT – Recording, Integration & Streaming | Unicare",
    h1: "Digital Operation Theatre – OT Integration and Live Streaming",
    description: "Digital operation theatre with recording, imaging integration, two-way IP communication and live streaming for teaching, plus an economical BMS option.",
  },
  "/services/hospital-project-consulting": {
    title: "Hospital Project Consulting – OT, MGPS, ICU | Unicare",
    h1: "Hospital Project & Healthcare Consulting",
    description: "Independent online consulting for hospital projects: OT, MGPS, CSSD, ICU and MEP planning, vendor selection, NABH compliance and commissioning checks.",
  },
  "/modular-ot-manufacturer-agra": {
    title: "Modular OT Manufacturer in Agra | Unicare",
    description: "Modular OT design, panels, laminar air flow, MGPS and installation for hospitals in Agra, Uttar Pradesh. Discuss your project with Unicare. Get a quote.",
  },
  "/modular-ot-manufacturer-kanpur": {
    description: "Modular OT, laminar air flow and MGPS for hospitals in Kanpur, Unnao and Etawah. Panels made at our Faridabad works and installed by our team.",
  },
};
applySeo(pageSeo);
