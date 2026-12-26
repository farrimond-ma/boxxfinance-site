// Social networks show post text exactly as sent, so the model's markdown
// ("**Bold**", "# Heading") reached Facebook as literal asterisks. Asking the
// model not to use it is not reliable, so strip it before posting.
// Hashtags (#BridgingLoans), URLs and emojis are left alone.
function plainSocialText(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/^```.*$/gm, '')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, url) => (label === url ? url : `${label}: ${url}`))
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')   // "# Heading", never "#hashtag"
    .replace(/^[ \t]*[*-][ \t]+/gm, '• ')
    .replace(/\*\*/g, '')
    .replace(/(^|[\s("'])__(?=\S)([^\n]*?\S)__(?=$|[\s.,!?;:)"'])/gm, '$1$2')
    .replace(/(^|[\s("'])\*(?=\S)([^*\n]*?\S)\*(?=$|[\s.,!?;:)"'])/gm, '$1$2')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

module.exports = { plainSocialText };
