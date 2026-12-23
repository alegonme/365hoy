export const $ = id => document.getElementById(id);
export const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  return e;
};
