const buscar = document.querySelector('#form-nss');

if (buscar) iniciarRecepcion(buscar);
else document.querySelector('#detalle[tabindex]')?.focus();

function iniciarRecepcion(formulario) {
  const campo = (id) => document.getElementById(id);
  const nss = campo('nss');
  const cita = campo('form-cita');
  const medico = campo('medico');
  const fecha = campo('fecha');
  const horario = campo('horario');
  const apartar = campo('apartar');
  const recargar = campo('recargar-agenda');
  const panel = campo('ficha-medico');
  const detalle = campo('detalle');
  const zona = { timeZone: 'America/Hermosillo' };
  const formatoDia = new Intl.DateTimeFormat('sv-SE', { ...zona, dateStyle: 'short' });
  const formatoHora = new Intl.DateTimeFormat('es-MX', {
    ...zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const dias = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const pasos = ['Identificar al paciente', 'Elegir médico', 'Elegir horario'];
  let paciente = null;
  let busqueda = 0;
  let consultaMedico = 0;
  let consultaAgenda = 0;
  let operacion = null;

  function paso(numero) {
    document.querySelector('[aria-current="step"]')?.removeAttribute('aria-current');
    document.querySelectorAll('.pasos__item')[numero - 1].setAttribute('aria-current', 'step');
    campo('paso-actual').textContent = `Paso ${numero} de 4 · ${pasos[numero - 1]}`;
  }

  function estado(id, mensaje = '', tipo = 'pendiente') {
    const elemento = campo(id);
    elemento.className = `estado estado--${tipo}`;
    elemento.textContent = mensaje;
  }

  function invalidarNss(mensaje = '') {
    estado('nss-estado', mensaje, 'error');
    nss.setAttribute('aria-invalid', Boolean(mensaje));
    nss.setAttribute('aria-describedby', mensaje ? 'nss-ayuda nss-estado' : 'nss-ayuda');
  }

  function opciones(select, indicacion, valores = []) {
    select.replaceChildren(new Option(indicacion, ''), ...valores.map(({ id, nombre }) => new Option(nombre, id)));
  }

  function limpiarHorario() {
    consultaAgenda++;
    operacion = null;
    opciones(horario, 'Selecciona un horario');
    campo('campo-horario').hidden = true;
    recargar.hidden = true;
    apartar.disabled = true;
    apartar.textContent = 'Apartar cita';
    estado('agenda-estado');
  }

  function limpiarMedico() {
    consultaMedico++;
    limpiarHorario();
    detalle.textContent = 'Detalle de la cita';
    panel.hidden = true;
    campo('detalle-vacio').hidden = false;
    campo('campo-fecha').hidden = true;
    fecha.value = '';
    estado('cita-estado');
  }

  function limpiarPaciente() {
    busqueda++;
    paciente = null;
    cita.hidden = true;
    campo('paciente-encontrado').hidden = true;
    limpiarMedico();
    paso(1);
  }

  async function solicitar(ruta, datos) {
    const respuesta = await fetch(ruta, datos === undefined ? undefined : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
    const cuerpo = await respuesta.json();
    if (!respuesta.ok) throw Object.assign(new Error(cuerpo.mensaje), { status: respuesta.status, codigo: cuerpo.codigo });
    return cuerpo;
  }

  nss.addEventListener('input', () => {
    limpiarPaciente();
    invalidarNss();
  });

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limpiarPaciente();
    invalidarNss();
    if (!nss.validity.valid) {
      invalidarNss(nss.validity.valueMissing ? 'Escribe el NSS del paciente.' : 'El NSS debe tener 11 dígitos, sin espacios ni guiones.');
      nss.focus();
      return;
    }
    const actual = busqueda;
    try {
      estado('nss-estado', 'Buscando paciente…');
      const encontrado = await solicitar('/pacientes/buscar', { nss: nss.value });
      if (actual !== busqueda) return;
      paciente = encontrado;
      campo('nombre-paciente').textContent = encontrado.nombre;
      campo('paciente-nss').textContent = `NSS ${encontrado.nss}`;
      campo('paciente-encontrado').hidden = false;
      estado('nss-estado');
      const medicos = await solicitar('/medicos');
      if (actual !== busqueda) return;
      if (!medicos.length) {
        estado('nss-estado', 'No hay médicos en el catálogo.', 'error');
        return;
      }
      opciones(medico, 'Selecciona un médico', medicos);
      cita.hidden = false;
      paso(2);
      medico.focus();
    } catch (error) {
      if (actual !== busqueda) return;
      if (error.codigo === 'PACIENTE_INEXISTENTE') {
        invalidarNss(error.message);
        nss.focus();
      } else {
        estado('nss-estado', error.status ? error.message : 'No se pudo completar la consulta. Intenta de nuevo.', 'error');
      }
    }
  });

  function minutoLocal(minuto) {
    return `${String(Math.floor(minuto / 60)).padStart(2, '0')}:${String(minuto % 60).padStart(2, '0')}`;
  }

  function mostrarFicha(ficha) {
    detalle.textContent = ficha.nombre;
    campo('ficha-especialidad').textContent = ficha.especialidad;
    campo('ficha-consultorio').textContent = ficha.consultorio;
    const franjas = ficha.horarios.map(({ dia, inicioMinuto, finMinuto }) => {
      const renglon = document.createElement('li');
      renglon.textContent = `${dias[dia - 1]} · ${minutoLocal(inicioMinuto)}–${minutoLocal(finMinuto)}`;
      return renglon;
    });
    campo('ficha-franjas').replaceChildren(...franjas);
    if (!franjas.length) campo('ficha-franjas').textContent = 'Sin horarios de consulta.';
    campo('detalle-vacio').hidden = true;
    panel.hidden = false;
  }

  async function cargarAgenda() {
    limpiarHorario();
    const actual = consultaAgenda;
    if (!fecha.value || !medico.value || !fecha.validity.valid) {
      estado('agenda-estado', 'Elige una fecha a partir de hoy.', 'error');
      return;
    }
    estado('agenda-estado', 'Consultando disponibilidad…');
    try {
      const espacios = await solicitar(`/medicos/${medico.value}/espacios?fecha=${encodeURIComponent(fecha.value)}`);
      if (actual !== consultaAgenda) return;
      recargar.hidden = false;
      if (!espacios.length) {
        estado('agenda-estado', 'Sin horarios disponibles para esta fecha. Elige otra fecha.');
        return;
      }
      const valores = espacios.map(({ id, inicio, fin }) => ({
        id, nombre: `${formatoHora.format(new Date(inicio))}–${formatoHora.format(new Date(fin))}`,
      }));
      opciones(horario, 'Selecciona un horario', valores);
      campo('campo-horario').hidden = false;
      estado('agenda-estado');
    } catch (error) {
      if (actual !== consultaAgenda) return;
      estado('agenda-estado', error.status ? error.message : 'No se pudo consultar la disponibilidad.', 'error');
      recargar.hidden = false;
    }
  }

  medico.addEventListener('change', async () => {
    limpiarMedico();
    paso(2);
    const actual = consultaMedico;
    if (!medico.value) return;
    try {
      const ficha = await solicitar(`/medicos/${medico.value}`);
      if (actual !== consultaMedico) return;
      mostrarFicha(ficha);
      fecha.min = formatoDia.format(new Date());
      fecha.value = fecha.min;
      campo('campo-fecha').hidden = false;
      paso(3);
      await cargarAgenda();
    } catch (error) {
      if (actual !== consultaMedico) return;
      estado('cita-estado', error.status ? error.message : 'No se pudo cargar la ficha. Selecciona nuevamente al médico.', 'error');
      medico.value = '';
    }
  });

  fecha.addEventListener('change', () => {
    estado('cita-estado');
    void cargarAgenda();
  });
  recargar.addEventListener('click', cargarAgenda);
  horario.addEventListener('change', () => {
    operacion = null;
    apartar.disabled = !horario.value;
    estado('cita-estado');
  });

  function bloquearSeleccion(bloqueado) {
    for (const control of [nss, campo('buscar'), medico, fecha, horario, recargar]) control.disabled = bloqueado;
  }

  cita.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (apartar.disabled || !paciente || !horario.value) return;
    operacion ??= {
      pacienteId: paciente.id, medicoId: Number(medico.value), espacioId: Number(horario.value),
      claveOperacion: crypto.randomUUID(),
    };
    apartar.disabled = true;
    bloquearSeleccion(true);
    estado('cita-estado', 'Guardando la cita…');
    try {
      const { confirmacionUrl } = await solicitar('/citas', operacion);
      window.location.assign(confirmacionUrl);
    } catch (error) {
      if (!error.status || error.status >= 500) {
        estado('cita-estado', 'No se pudo confirmar el guardado. Reintenta para recuperar o completar esta cita.', 'error');
        apartar.textContent = 'Reintentar guardado';
        apartar.disabled = false;
        apartar.focus();
        return;
      }
      bloquearSeleccion(false);
      estado('cita-estado', error.message, 'error');
      await cargarAgenda();
      (horario.closest('[hidden]') ? fecha : horario).focus();
    }
  });
}
