// Fail closed in embedded documents, even when the parent disables scripts.
if (window.self === window.top) {
  await import('./app.js');
  document.body.hidden = false;
}
