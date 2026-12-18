export const companyWhatsApp = 'https://wa.me/46702862773';

export const kevTopics = [
  'services', 'welding', 'fabrication', 'field', 'repairs', 'metalwork', 'custom',
  'coverage', 'quote', 'contact', 'availability', 'materials', 'methods',
  'certification', 'projects', 'company', 'workshop', 'installation', 'companyStrengths', 'websitePurpose', 'clarifySubject',
  'greeting', 'thanks', 'clarify', 'unknown',
];

export function detectKevTopic(question, previousTopic) {
  const q = question.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[’‘]/g, "'").replace(/[‐‑–—]/g, '-');
  if (/^(hi|hey|hello|hej|halla|hejsan)\W*$/i.test(q)) return 'greeting';
  if (/^(thanks|thank you|tack)( sa mycket| very much)?\W*$/i.test(q)) return 'thanks';
  if (/\b(hotel|restaurant|weather|football|cricket|recipe|bitcoin|pizza|vader|recept|fotboll)\b/.test(q)) return 'unknown';

  const website = /\b(web\s*sites?|webbplats\w*|hemsid\w*|sajten|denna sida|this (site|page))\b/.test(q);
  const company = /\b(tjadertuppen|your (company|business)|the company|ni|ert foretag)\b/.test(q);
  const distinction = /\b(special\w*|uniqu\w*|stand out|different|choose|why you|utmark\w*|unik\w*|skiljer|valja|speciell\w*)\b/.test(q);
  const purpose = /\b(why|usef\w*|purpose|help|used for|do here|can (i|we) (do|find|see)|what is|what's|show|find|varfor|anvand\w*|hjalp\w*|syfte\w*|vad finns|vad kan)\b/.test(q);
  const followUp = /^(what(?:'s| is) (?:so )?(?:special|unique|different) (?:about|with) (?:it|that|them|this)|what makes (?:it|that|them|this) (?:special|unique|different)|why (?:choose|use) (?:it|that|them|this|you)|vad ar (?:speciellt|unikt|annorlunda) med (?:det|den|dem|er)|vad gor (?:det|den|dem|er) (?:speciell\w*|unik\w*))[?.!\s]*$/;
  if (website && (purpose || distinction)) return 'websitePurpose';
  if (distinction && company) return 'companyStrengths';
  if (followUp.test(q)) {
    if (['company', 'companyStrengths'].includes(previousTopic) || /\b(you|er)\W*$/.test(q)) return 'companyStrengths';
    if (previousTopic === 'websitePurpose') return 'websitePurpose';
    if (['welding', 'fabrication', 'field', 'repairs', 'metalwork', 'custom'].includes(previousTopic)) return previousTopic;
    return 'clarifySubject';
  }
  if (/\b(quote|quotations?|costs?|prices?|pricing|estimate|budget|offert\w*|kostnad\w*|pris\w*)\b|how much|vad kostar/.test(q)) return 'quote';
  if (/\b(contact|phone|whatsapp|email|ring|telefon|kontakt|kontakta|nummer|mejl|reach you|call you|text you)\b/.test(q)) return 'contact';
  if (/\b(availability|available|weekends?|opening hours|working hours|lead times?|urgent|emergency|timeline|schedule|today|tomorrow|next week|tillganglig\w*|helg\w*|oppettider|ledtid|bradskande|tidsplan|imorgon|nasta vecka)\b|how (soon|long|fast)|hur snabbt/.test(q)) return 'availability';
  if (/\b(certif\w*|qualifications?|accredit\w*|licen[cs]\w*|iso\s*\d+|en\s*1090|behorig\w*|svetslicens\w*|svetscertif\w*)\b/.test(q)) return 'certification';
  if (/\b(tig|mig|mag|mma|stick welding|arc welding|welding (process|method|technique)\w*|svetsmetod\w*|svetsprocess\w*|pinnsvets\w*)\b/.test(q)) return 'methods';
  if (/\b(stainless|alu|aluminium|aluminum|cast iron|galvani[sz]ed|copper|titanium|materials?|rostfri\w*|aluminium|gjutjarn|galvaniser\w*|koppar|material\w*)\b/.test(q)) return 'materials';
  if (/\b(company|who are you|about you|about tjadertuppen|what is tjadertuppen|foretag\w*|vilka ar ni|om er)\b/.test(q)) return 'company';
  if (/\b(service area|where (are|do|can) you|based in|which (town|city|areas)|do you (cover|serve|travel)|cover(?:age)?|service in|sweden|sverige|pitea|norrbotten|vasterbotten|omrade\w*|tacker|var arbetar|var finns|vilka orter)\b/.test(q)) return 'coverage';
  if (/\b(previous (jobs|work)|past (jobs|work)|what have you built|examples?|portfolio|gallery|project[s]?|referens\w*|projekt\w*)\b/.test(q) && !/\b(my|our|mitt|vart)\b/.test(q)) return 'projects';
  if (/\b(install\w*|site fitting|monter\w*)\b/.test(q) && !/\b(component|assembly|komponent)\w*\b/.test(q)) return 'installation';
  if (/on[\s-]?site|at (my|our) (site|facility|workshop|factory)|come (to|out)|travel to|mobile weld|field (weld|service)|faltservice|faltsvets|mobil svets|pa plats|komma (ut|till)/.test(q)) return 'field';
  if (/\b(workshop|bring it|drop it off|verkstad\w*|lamna in)\b/.test(q)) return 'workshop';
  if (/maintenance|repair|fix\b|broken|crack\w*|damaged|repar|underhall|trasig|skadad|sprick\w*/.test(q)) return 'repairs';
  if (/custom|one.off|prototype|made.to.measure|(?:from|to) (my|our|a) (drawing|design)|specialtillverk|prototyp|mattbestall|efter ritning/.test(q)) return 'custom';
  if (/steelwork|metalwork|steel structure|metal work|(?:work with|do you weld) (steel|metal)|stalkonstruk|metallarbete/.test(q)) return 'metalwork';
  if (/fabricat|assembly|assemblies|tillverkning|komponent|montering|make (metal|parts)|build (metal|parts)/.test(q)) return 'fabrication';
  if (/what (services|work)|what do you do|what can you|services|tjanster|vad gor ni|vad erbjuder/.test(q)) return 'services';
  if (/\b(weld\w*|svets\w*)\b/.test(q)) return 'welding';
  if (previousTopic && ['services','welding','fabrication','field','repairs','metalwork','custom','projects','workshop','installation'].includes(previousTopic)
      && /^(what(?:'s| is) included|what does that include|what else|can you (tell me|explain) more|tell me more|more details|vad ingar|beratta mer|mer information)[?.!\s]*$/.test(q)) return previousTopic;
  if (/^(can you help(?: me)?|i need help|question|help|hjalp|kan ni hjalpa mig)[?.!\s]*$/.test(q)) return 'clarify';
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

const extra = {
  en: {
    methods: 'We list industrial, structural, field and repair welding. The site doesn’t list specific processes such as TIG or MIG/MAG. If you need a particular process, tell the team which one and include the material and thickness, if known.',
    materials: 'We offer steel and metal fabrication. The site doesn’t specify which grades or alloys we accept. If you need stainless steel, aluminium or another specific material, ask the team to confirm the grade and thickness for your job.',
    certification: 'We describe finishing and quality checks on the site, but don’t list specific welding certifications. Share the standard your job requires so the team can confirm what documentation it can provide.',
    workshop: 'We offer workshop and on-site welding. Check with the team before dropping off a part so they can confirm where and when to bring it.',
    installation: 'Our steel and metalwork service includes site fitting and installation. Share what needs installing and where, so the team can confirm the scope.',
    companyStrengths: 'Tjädertuppen can bring welding and repairs to your site, so you don’t always have to move equipment to a workshop. The team also makes one-off parts and assemblies to suit the job.',
    websitePurpose: 'Use this site to see which welding, fabrication and repair services we offer, browse examples of past work, and contact the team about a quote. If you’re not sure which service fits, describe the job here and I can point you to the relevant page.',
    clarifySubject: 'Do you mean what’s special about Tjädertuppen, what this website is for, or what’s included in a particular service?',
    company: 'Tjädertuppen Svets & Konsult offers industrial welding, fabrication, repairs and on-site service in Sweden.',
    projects: 'Our project pages cover industrial welding, fabrication, machine repairs, structural steelwork and mobile field service.',
    clarify: 'What do you need help with: on-site welding, an equipment repair, a custom part, or getting a quote?',
    unknown: 'I couldn’t find that in our website information. Try asking me about a specific service, where we work, or what to include in a quote request.',
    details: 'This includes:', team: 'Ask the team on WhatsApp', about: 'About Tjädertuppen', portfolio: 'Browse project types',
  },
  sv: {
    methods: 'Vi erbjuder industri-, konstruktions-, fält- och reparationssvetsning. Webbplatsen anger inte om TIG eller MIG/MAG erbjuds. Fråga teamet om den metod du behöver och ange gärna material och tjocklek.',
    materials: 'Vi erbjuder stål- och metallarbete. Webbplatsen listar inte alla kvaliteter och legeringar. Fråga teamet om ditt arbete gäller rostfritt stål, aluminium eller något annat specifikt material.',
    certification: 'Webbplatsen beskriver kvalitetskontroller men listar inga särskilda svetscertifikat. Skicka standarden som ditt projekt kräver så kan teamet bekräfta vilken dokumentation de kan lämna.',
    workshop: 'Vi erbjuder svetsning i verkstad och på plats. Kontakta teamet innan du lämnar in en del så att de kan bekräfta var och när.',
    installation: 'I våra stål- och metallarbeten ingår passning och installation på plats. Beskriv vad som ska monteras och var, så kan teamet bekräfta omfattningen.',
    companyStrengths: 'Tjädertuppen kan komma ut för att svetsa och reparera på plats, så att utrustningen inte alltid behöver flyttas till en verkstad. Teamet tillverkar också delar och sammansättningar efter arbetets behov.',
    websitePurpose: 'Här kan du se vilka svets-, tillverknings- och reparationstjänster vi erbjuder, läsa om tidigare arbeten och kontakta teamet för en offert. Beskriv gärna jobbet här om du vill ha hjälp att hitta rätt tjänst.',
    clarifySubject: 'Menar du vad som utmärker Tjädertuppen, vad webbplatsen är till för eller vad som ingår i en viss tjänst?',
    company: 'Tjädertuppen Svets & Konsult erbjuder industrisvetsning, tillverkning, reparationer och fältservice i Sverige.',
    projects: 'Våra projektsidor visar industrisvetsning, tillverkning, maskinreparationer, stålkonstruktioner och mobil fältservice.',
    clarify: 'Vad behöver du hjälp med: svetsning på plats, en reparation, en specialtillverkad del eller en offert?',
    unknown: 'Jag hittar inget svar på det på webbplatsen. Prova att fråga om en särskild tjänst, var vi arbetar eller vad en offertförfrågan bör innehålla.',
    details: 'Det här ingår:', team: 'Fråga teamet på WhatsApp', about: 'Om Tjädertuppen', portfolio: 'Se projekttyper',
  },
};
export function kevReply(topic, lang, services, translate = text => text, { details = false } = {}) {
  const key = lang === 'sv' ? 'sv' : 'en';
  const c = { ...canned[key], ...extra[key] };
  if (Object.hasOwn(pages, topic)) {
    const service = services.find(item => item.path === pages[topic]);
    if (service) {
      const summary = translate(service.summary);
      const items = details ? (service.included ?? []).map(item => translate(item)) : [];
      return { text: items.length ? [summary, c.details, items.join(' · ')].join(' ') : summary, href: service.path, label: c.view };
    }
  }
  const text = c[topic] ?? c.unknown;
  if (topic === 'services') return { text, href: '/services', label: c.all };
  if (topic === 'websitePurpose') return { text, href: '/services', label: c.all };
  if (['company', 'companyStrengths'].includes(topic)) return { text, href: '/about', label: c.about };
  if (topic === 'projects') return { text, href: '/projects', label: c.portfolio };
  if (['materials', 'methods', 'certification', 'workshop', 'installation'].includes(topic)) {
    return { text, href: companyWhatsApp, label: c.team };
  }
  if (['quote', 'contact', 'availability'].includes(topic)) {
    return { text, href: topic === 'quote' ? companyWhatsApp + '?text=' + encodeURIComponent(c.draft) : companyWhatsApp, label: c.whatsapp };
  }
  return { text };
}

const aiPages = {
  about: { href: '/about', en: 'About Tjädertuppen', sv: 'Om Tjädertuppen' },
  services: { href: '/services', en: 'See services', sv: 'Se tjänster' },
  projects: { href: '/projects', en: 'Browse projects', sv: 'Se projekt' },
  contact: { href: '/contact', en: 'Contact the team', sv: 'Kontakta teamet' },
};
export const kevAiSources = ['none', ...Object.keys(aiPages)];

export function parseKevAiAnswer(value) {
  let parsed = value;
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); } catch { return null; }
  }
  if (!parsed || Object.keys(parsed).length !== 2 || !kevAiSources.includes(parsed.source) || typeof parsed.answer !== 'string') return null;
  const answer = parsed.answer.trim();
  if (!answer || answer.length > 1000 || /https?:\/\/|www\.|<\s*\/?[a-z]/i.test(answer)) return null;
  return { answer, source: parsed.source };
}

export function kevAiReply(value, lang) {
  const parsed = parseKevAiAnswer(value);
  if (!parsed) return null;
  const page = aiPages[parsed.source];
  return { text: parsed.answer, ...(page ? { href: page.href, label: page[lang === 'sv' ? 'sv' : 'en'] } : {}) };
}
