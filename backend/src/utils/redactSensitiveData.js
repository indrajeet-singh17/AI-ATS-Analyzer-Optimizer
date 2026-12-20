const email = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/u;
const link = /(?:https?:\/\/|www\.|(?:linkedin|github)\.com\/)[^\s<>,;]+/i;
const phone = /(?<![\w,])(?:\+\d{1,3}(?:[ .-]?\(?\d{2,5}\)?){2,4}|\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}|(?<!\d)\d{10,15})(?![\w,])/;
const contactLabel = /^\s*(?:candidate name|name|location|address|postal address|phone|mobile|telephone|tel|e-?mail|linkedin|github|website|contact details)\s*:/i;

// Remove whole affected source lines rather than modifying evidence that could
// later be quoted as an original resume statement.
function containsContact(text, known = []) {
  if (email.test(text) || link.test(text) || phone.test(text) || contactLabel.test(text)) return true;
  const normalized = text.toLocaleLowerCase();
  return known.some(value => {
    const escaped = value.toLocaleLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'u').test(normalized);
  });
}

module.exports = { containsContact };
