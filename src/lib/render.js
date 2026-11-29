export function resultHtml(r) {
  if (!r.ok) return '';
  const chips = (r.extra || []).length ? `<ul class="chips">${r.extra.map((e) => `<li>${e}</li>`).join('')}</ul>` : '';
  return `<p class="big">${r.answer}</p>${chips}${r.visual || ''}<h3>Step-by-step solution</h3><ol class="steps">${r.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;
}
