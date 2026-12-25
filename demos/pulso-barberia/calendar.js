(() => {
  const form = document.querySelector('#calendar');
  const last = form.elements.last;
  const weeks = form.elements.weeks;
  const feedback = document.querySelector('#feedback');
  const output = document.querySelector('#next');
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  last.max = today;
  form.querySelector('button').disabled = false;
  const format = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long', timeZone: 'UTC' });
  function clear() {
    feedback.textContent = '';
    output.value = 'Sin calcular';
    last.removeAttribute('aria-invalid');
    weeks.removeAttribute('aria-invalid');
  }
  form.addEventListener('input', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    clear();
    let field, message;
    if (!last.validity.valid) {
      field = last;
      message = 'Ingresá una fecha válida entre el 1 de enero de 1900 y hoy.';
    } else if (!weeks.validity.valid) {
      field = weeks;
      message = 'Ingresá un número entero entre 1 y 52 semanas.';
    }
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      feedback.textContent = message;
      field.focus();
      return;
    }
    output.value = format.format(new Date(last.valueAsNumber + weeks.valueAsNumber * 7 * 86400000));
  });
})();
