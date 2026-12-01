/* Product pages: the shared site script, the product styles, and copy buttons for install commands.
 * A [data-copy] button copies its value; its .cp label (or its own text) reads "Copied" for a moment. */
import '../lib/site.js';
import '../styles/product.css';

document.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
  const label = btn.querySelector('.cp') ?? btn;
  try { await navigator.clipboard.writeText(btn.dataset.copy); } catch { return; }
  label.textContent = 'Copied';
  setTimeout(() => (label.textContent = 'Copy'), 1600);
}));
