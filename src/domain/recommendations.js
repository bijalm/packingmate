import { generateItems, normalizeName, validateCustom } from './packing.js';
import { applyLaundry } from './laundry.js';

// Pure initial-generation contract. No template linkage is retained. Saved
// template CRUD/authorization is separate; regeneration calls without a template.
export function mergeTemplateItems(recommendations, templateItems = []) {
  if (!Array.isArray(templateItems) || templateItems.length > 200) throw new Error('Invalid template items.');
  const definitions = [];
  for (const input of templateItems) {
    const { errors, value } = validateCustom(input, definitions);
    if (Object.keys(errors).length) throw new Error('Invalid template items.');
    definitions.push(value);
  }
  const result = recommendations.map(item => ({ ...item, isPacked: false }));
  for (const [index, definition] of definitions.entries()) {
    const matching = result.findIndex(item => normalizeName(item.name) === normalizeName(definition.name));
    if (matching >= 0) result[matching] = { ...result[matching], ...definition, source: 'custom', isPacked: false };
    else result.push({ ...definition, id: `template-${index}`, source: 'custom', recommendationKey: null, isPacked: false });
  }
  if (result.length > 200) throw new Error('A list can contain at most 200 entries.');
  return result;
}

export function generateRecommendations(trip, { templateItems = [] } = {}) {
  const normal = generateItems(trip, { optionalTripType: true });
  const reduced = applyLaundry(normal, trip.durationDays, trip.laundry ?? { enabled: false });
  return mergeTemplateItems(reduced, templateItems);
}
