import rawLocations from '../data/ghatail_locations.json';
import type { LanguageCode } from '../types/models';

export const MUNICIPALITY_NAME = 'ঘাটাইল পৌরসভা';

const ENGLISH_AREAS: Record<string, string> = {
  আনেহলা: 'Anehla',
  দেওপাড়া: 'Deopara',
  দেউলাবাড়ী: 'Deulabari',
  দিঘলকান্দি: 'Dighalkandi',
  দিগড়: 'Digar',
  ঘাটাইল: 'Ghatail',
  জামুরিয়া: 'Jamuria',
  লোকেরপাড়া: 'Lokerpara',
  লক্ষিন্দর: 'Lakkhindar',
  রসুলপুর: 'Rasulpur',
  ধলাপাড়া: 'Dhalapara',
  সন্ধানপুর: 'Sandhanpur',
  সংগ্রামপুর: 'Sangrampur',
  সাগরদিঘী: 'Sagardighi',
  'ঘাটাইল পৌরসভা': 'Ghatail Municipality',
};

function alphabetical(names: string[]): string[] {
  return [...names].sort((a, b) => {
    const cmp = a.trim().toLowerCase().localeCompare(b.trim().toLowerCase());
    return cmp !== 0 ? cmp : a.localeCompare(b);
  });
}

const villagesByUnion: Record<string, string[]> = {};
for (const entry of rawLocations.unions) {
  villagesByUnion[entry.name] = alphabetical(entry.villages);
}

const municipalityMahallas = alphabetical(rawLocations.municipality.mahallas);

export function areaLabel(area: string, lang: LanguageCode): string {
  return lang === 'en' ? (ENGLISH_AREAS[area] ?? area) : area;
}

export function isMunicipality(area: string): boolean {
  return area === MUNICIPALITY_NAME;
}

export function getLocationAreas(lang: LanguageCode): string[] {
  const all = [...Object.keys(villagesByUnion), MUNICIPALITY_NAME];
  if (lang === 'en') {
    return all.sort((a, b) =>
      areaLabel(a, 'en').toLowerCase().localeCompare(areaLabel(b, 'en').toLowerCase()),
    );
  }
  return alphabetical(all);
}

export function getLocalitiesForArea(area: string): string[] {
  if (!area) return [];
  if (isMunicipality(area)) return municipalityMahallas;
  return villagesByUnion[area] ?? [];
}

export const TOTAL_UNIONS = Object.keys(villagesByUnion).length;
export const TOTAL_VILLAGES = Object.values(villagesByUnion).reduce(
  (sum, list) => sum + list.length,
  0,
);
export const TOTAL_MAHALLAS = municipalityMahallas.length;
