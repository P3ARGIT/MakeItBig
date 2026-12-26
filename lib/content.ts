import { phone, services, serviceSlugs } from './services';
export const studio = { name: 'MAKE IT BIG', owner: 'Dries', phone, languages: ['nl', 'fr', 'en'], services: serviceSlugs.map((slug) => ({ name: services[slug].en.name, description: services[slug].en.intro })) };
export const examples = ['I want to create a 2-metre sculpture…', 'Can you 3D print my design?', 'I have a sketch. Can you model it in 3D?'];
