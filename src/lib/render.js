export function resultHtml(r) {
  if (!r.ok) return '';
  const chips = (r.extra || []).length ? `<ul class="chips">${r.extra.map((e) => `<li>${e}</li>`).join('')}</ul>` : '';
  return `<p class="big">${r.answer}</p>${chips}${r.visual || ''}<h2 class="step-heading">Step-by-step solution</h2><ol class="steps">${r.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;
}
