export interface CambodiaProvince {
  id: string;
  name: string;
  khmerName: string;
  region:
    | "Capital"
    | "Tonle Sap"
    | "Central & Mekong"
    | "Coastal"
    | "Northeast"
    | "Northwest";
  isCapital?: boolean;
  /** Optional link to DOMNER's featured destination modal */
  destinationId?: string;
}

export const CAMBODIA_PROVINCES: CambodiaProvince[] = [
  { id: "phnom-penh", name: "Phnom Penh", khmerName: "ភ្នំពេញ", region: "Capital", isCapital: true, destinationId: "phnom-penh" },
  { id: "banteay-meanchey", name: "Banteay Meanchey", khmerName: "បន្ទាយមានជ័យ", region: "Northwest" },
  { id: "battambang", name: "Battambang", khmerName: "បាត់ដំបង", region: "Northwest" },
  { id: "kampong-cham", name: "Kampong Cham", khmerName: "កំពង់ចាម", region: "Central & Mekong" },
  { id: "kampong-chhnang", name: "Kampong Chhnang", khmerName: "កំពង់ឆ្នាំង", region: "Tonle Sap" },
  { id: "kampong-speu", name: "Kampong Speu", khmerName: "កំពង់ស្ពឺ", region: "Central & Mekong" },
  { id: "kampong-thom", name: "Kampong Thom", khmerName: "កំពង់ធំ", region: "Tonle Sap" },
  { id: "kampot", name: "Kampot", khmerName: "កំពត", region: "Coastal", destinationId: "kampot" },
  { id: "kandal", name: "Kandal", khmerName: "កណ្ដាល", region: "Central & Mekong" },
  { id: "kep", name: "Kep", khmerName: "កែប", region: "Coastal" },
  { id: "koh-kong", name: "Koh Kong", khmerName: "កោះកុង", region: "Coastal" },
  { id: "kratie", name: "Kratie", khmerName: "ក្រចេះ", region: "Northeast" },
  { id: "mondulkiri", name: "Mondulkiri", khmerName: "មណ្ឌលគិរី", region: "Northeast" },
  { id: "oddar-meanchey", name: "Oddar Meanchey", khmerName: "ឧត្តរមានជ័យ", region: "Northwest" },
  { id: "pailin", name: "Pailin", khmerName: "ប៉ៃលិន", region: "Northwest" },
  { id: "preah-sihanouk", name: "Preah Sihanouk", khmerName: "ព្រះសីហនុ", region: "Coastal", destinationId: "koh-rong" },
  { id: "preah-vihear", name: "Preah Vihear", khmerName: "ព្រះវិហារ", region: "Northeast" },
  { id: "prey-veng", name: "Prey Veng", khmerName: "ព្រៃវែង", region: "Central & Mekong" },
  { id: "pursat", name: "Pursat", khmerName: "ពោធិ៍សាត់", region: "Tonle Sap" },
  { id: "ratanakiri", name: "Ratanakiri", khmerName: "រតនគិរី", region: "Northeast" },
  { id: "siem-reap", name: "Siem Reap", khmerName: "សៀមរាប", region: "Tonle Sap", destinationId: "siem-reap" },
  { id: "stung-treng", name: "Stung Treng", khmerName: "ស្ទឹងត្រែង", region: "Northeast" },
  { id: "svay-rieng", name: "Svay Rieng", khmerName: "ស្វាយរៀង", region: "Central & Mekong" },
  { id: "takeo", name: "Takeo", khmerName: "តាកែវ", region: "Central & Mekong" },
  { id: "tboung-khmum", name: "Tboung Khmum", khmerName: "ត្បូងឃ្មុំ", region: "Central & Mekong" },
];

export type AdministrativeLevel = "all" | "district" | "commune" | "village";

export const ADMIN_LEVEL_ZOOM: Record<AdministrativeLevel | "province", number> = {
  province: 9,
  all: 12,
  district: 12,
  commune: 14,
  village: 15,
};

export function buildCambodiaSearchQuery(params: {
  query: string;
  provinceName?: string;
  level: AdministrativeLevel;
}): string {
  const base = params.query.trim();
  const levelHint =
    params.level === "district"
      ? "district"
      : params.level === "commune"
        ? "commune"
        : params.level === "village"
          ? "village"
          : "";
  const parts = [base];
  if (levelHint && !base.toLowerCase().includes(levelHint)) {
    parts.push(levelHint);
  }
  if (params.provinceName) {
    parts.push(params.provinceName);
  }
  parts.push("Cambodia");
  return parts.filter(Boolean).join(", ");
}

export function buildProvinceSearchQuery(province: CambodiaProvince): string {
  return province.isCapital
    ? `${province.name}, Cambodia`
    : `${province.name} Province, Cambodia`;
}
