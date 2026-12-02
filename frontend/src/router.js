export function startRouter(render) {
  function route() {
    const edit = /^#\/organiser\/edit\/([^/]+)$/.exec(location.hash);
    if (edit) {
      render('organiser', edit[1]);
      return;
    }
    const match = /^#\/(events|reservations|tickets|organiser|validator|signin)$|^#\/(reserve|reservations)\/([^/]+)$/.exec(location.hash);
    render(match?.[1] ?? match?.[2] ?? 'events', match?.[3]);
  }

  window.addEventListener('hashchange', route);
  if (location.hash) route();
  else location.hash = '/events';
}
