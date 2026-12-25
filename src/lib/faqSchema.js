// FAQ structured data, built from the same [question, answer] list the page shows.
export const faqSchemaFrom = (items) => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

export const faqsFromSchema = (schema) =>
    ((schema && Array.isArray(schema.mainEntity) && schema.mainEntity) || [])
        .map((q) => [q.name, q.acceptedAnswer?.text])
        .filter(([q, a]) => q && a);
