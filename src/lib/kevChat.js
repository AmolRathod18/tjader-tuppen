export const companyWhatsApp = 'https://wa.me/46702862773';

export const kevTopics = [
  'services', 'welding', 'fabrication', 'field', 'repairs', 'metalwork', 'custom',
  'coverage', 'quote', 'contact', 'availability', 'greeting', 'thanks', 'unknown',
];

export function detectKevTopic(question) {
  const q = question.trim().toLowerCase().normalize('NFC');
  if (/^(hi|hey|hello|hej|hallå|hejsan)[!.\s]*$/i.test(q)) return 'greeting';
  if (/^(thanks|thank you|tack)( så mycket| very much)?[!.\s]*$/i.test(q)) return 'thanks';
  if (/\b(quote|quotation|cost|price|pricing|estimate|budget|offert|kostnad|pris|priser|prissättning)\b|how much|vad kostar/.test(q)) return 'quote';
  if (/\b(contact|phone|whatsapp|email|ring|telefon|kontakt|kontakta|nummer|mejl)\b/.test(q)) return 'contact';
  if (/\b(availability|available|weekend|opening hours|working hours|lead time|urgent|timeline|schedule|tillgänglig|helg|öppettider|ledtid|brådskande|tidsplan)\b|how soon|hur snabbt/.test(q)) return 'availability';
  if (/service area|where (are|do|can) you|based in|which (town|city|areas)|\b(sweden|sverige|piteå|norrbotten|västerbotten|område|täcker)\b|var arbetar|var finns/.test(q)) return 'coverage';
  if (/on.?site|at (my|our) (site|facility|workshop|factory)|come to (us|our|my)|mobile weld|field (weld|service)|fältservice|fältsvets|mobil svets|på plats|komma till/.test(q)) return 'field';
  if (/maintenance|repair|broken|damaged|repar|underhåll|trasig|skadad/.test(q)) return 'repairs';
  if (/custom|one.off|prototype|made.to.measure|specialtillverk|prototyp|måttbeställ/.test(q)) return 'custom';
  if (/steelwork|metalwork|steel structure|metal work|stålkonstruk|metallarbete/.test(q)) return 'metalwork';
  if (/fabricat|assembly|assemblies|tillverkning|komponent|montering/.test(q)) return 'fabrication';
  if (/what (services|work)|what do you do|what can you|services|tjänster|vad gör ni|vad erbjuder/.test(q)) return 'services';
  if (/weld|svets/.test(q)) return 'welding';
  return 'unknown';
}

const pages = {
  welding: '/services/welding',
  fabrication: '/services/industrial-fabrication',
  field: '/services/field-welding',
  repairs: '/services/maintenance-repairs',
  metalwork: '/services/steel-metalwork',
  custom: '/services/custom-fabrication',
};

const canned = {
  en: {
    greeting: 'Hi, I’m Kev. Ask me about our welding services, where we work, or how to get a quote.',
    services: 'We offer industrial welding, fabrication, on-site field welding, maintenance and repairs, steelwork, and custom fabrication. What kind of work do you need?',
    coverage: 'Tjädertuppen offers field service in Sweden. Tell the team your town and what the work involves so they can confirm whether they can travel to your site.',
    quote: 'The team can prepare a quote once they know what needs doing. Include your town, a short description, and any timing requirements. I can’t give a price or confirm availability here.',
    contact: 'You can call +46 70 286 27 73 or open WhatsApp to speak with the team.',
    availability: 'I don’t have access to the team’s schedule. Contact them with your location, the job details, and your preferred date so they can check.',
    thanks: 'You’re welcome. If you have a project in mind, you can reach the team on WhatsApp.',
    unknown: 'I’m not sure about that one. I can help with Tjädertuppen’s services, service area, and quote enquiries. For anything job-specific, ask the team directly.',
    view: 'View service', all: 'See all services', whatsapp: 'Open WhatsApp',
    draft: 'Hi Tjädertuppen! I’d like to ask for a quote. Town: [your town]. Work needed: [describe the job]. Preferred timing: [if known].',
  },
  sv: {
    greeting: 'Hej, jag heter Kev. Fråga mig om våra svetstjänster, var vi arbetar eller hur du får en offert.',
    services: 'Vi erbjuder industrisvetsning, tillverkning, svetsning på plats, underhåll och reparationer, stålarbeten och specialtillverkning. Vad behöver du hjälp med?',
    coverage: 'Tjädertuppen erbjuder fältservice i Sverige. Berätta för teamet var arbetet ska utföras och vad som behövs, så kan de bekräfta om de kan komma till er.',
    quote: 'För att kunna ta fram en offert behöver teamet veta vad som ska göras. Ange ort, en kort beskrivning och önskad tidsram. Jag kan inte ge ett pris eller bekräfta tillgänglighet här.',
    contact: 'Ring +46 70 286 27 73 eller öppna WhatsApp för att prata med teamet.',
    availability: 'Jag har inte tillgång till teamets schema. Kontakta dem med ort, arbetsbeskrivning och önskat datum, så kan de kontrollera tillgängligheten.',
    thanks: 'Varsågod! Om du har ett projekt på gång kan du nå teamet på WhatsApp.',
    unknown: 'Det är jag inte säker på. Jag kan svara om Tjädertuppens tjänster, arbetsområde och offertförfrågningar. För frågor om ett specifikt jobb, kontakta teamet direkt.',
    view: 'Visa tjänst', all: 'Se alla tjänster', whatsapp: 'Öppna WhatsApp',
    draft: 'Hej Tjädertuppen! Jag vill gärna be om en offert. Ort: [din ort]. Arbete: [beskriv arbetet]. Önskad tidsram: [om du vet].',
  },
};

export function kevReply(topic, lang, services, translate = text => text) {
  const c = canned[lang === 'sv' ? 'sv' : 'en'];
  if (Object.hasOwn(pages, topic)) {
    const service = services.find(item => item.path === pages[topic]);
    if (service) return { text: translate(service.summary), href: service.path, label: c.view };
  }
  const text = c[topic] ?? c.unknown;
  if (topic === 'services') return { text, href: '/services', label: c.all };
  if (['quote', 'contact', 'availability', 'unknown'].includes(topic)) {
    return { text, href: topic === 'quote' ? companyWhatsApp + '?text=' + encodeURIComponent(c.draft) : companyWhatsApp, label: c.whatsapp };
  }
  return { text };
}
