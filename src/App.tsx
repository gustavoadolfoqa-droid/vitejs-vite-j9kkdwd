import { useState, useEffect, type FormEvent } from 'react';
import { supabase } from './supabase';
import './App.css';

interface Employee {
  id: string;
  full_name: string;
  active: boolean;
  project_id: string | null;
  projects:
    | {
        name: string;
      }[]
    | null;
}

interface Project {
  id: string;
  name: string;
  active: boolean;
}

interface Vacation {
  id: string;
  employee_id: string;
  start_date: string;
  end_date: string;
  status: string;
  days_count: number;
  leave_type: string;
}

const holidays = [
  { date: '2027-01-01', name: 'Año Nuevo', type: 'feriado' },
  { date: '2027-02-08', name: 'Carnaval', type: 'feriado' },
  { date: '2027-02-09', name: 'Carnaval', type: 'feriado' },
  { date: '2027-03-24', name: 'Día de la Memoria', type: 'feriado' },
  { date: '2027-03-25', name: 'Jueves Santo', type: 'no_laborable' },
  { date: '2027-03-26', name: 'Viernes Santo', type: 'feriado' },
  { date: '2027-04-02', name: 'Día de Malvinas', type: 'feriado' },
  { date: '2027-05-01', name: 'Día del Trabajador', type: 'feriado' },
  { date: '2027-05-25', name: 'Revolución de Mayo', type: 'feriado' },
  { date: '2027-06-20', name: 'Día de la Bandera', type: 'feriado' },
  { date: '2027-06-21', name: 'Feriado trasladado de Güemes', type: 'feriado' },
  { date: '2027-07-09', name: 'Día de la Independencia', type: 'feriado' },
  {
    date: '2027-08-16',
    name: 'Feriado trasladado de San Martín',
    type: 'feriado',
  },
  {
    date: '2027-10-11',
    name: 'Feriado trasladado de Diversidad Cultural',
    type: 'feriado',
  },
  { date: '2027-11-20', name: 'Día de la Soberanía Nacional', type: 'feriado' },
  { date: '2027-12-08', name: 'Inmaculada Concepción', type: 'feriado' },
  { date: '2027-12-25', name: 'Navidad', type: 'feriado' },
];

const monthNames = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const weekDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function calculateDays(start: string, end: string) {
  if (!start || !end || end < start) return 0;

  const [startYear, startMonth, startDay] = start.split('-').map(Number);
  const [endYear, endMonth, endDay] = end.split('-').map(Number);

  const startTime = Date.UTC(startYear, startMonth - 1, startDay);
  const endTime = Date.UTC(endYear, endMonth - 1, endDay);

  return Math.floor((endTime - startTime) / 86400000) + 1;
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('es-AR');
}

function App() {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [vacations, setVacations] = useState<Vacation[]>([]);

  const [connectionStatus, setConnectionStatus] = useState(
    'Conectando con Supabase...'
  );
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentMonth, setCurrentMonth] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');

  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedLeaveType, setSelectedLeaveType] = useState('Vacaciones');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState('');
  const [deletingVacationId, setDeletingVacationId] = useState<string | null>(
    null
  );
  const [deleteMessage, setDeleteMessage] = useState('');
  const [editingVacationId, setEditingVacationId] = useState<string | null>(
    null
  );
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editMessage, setEditMessage] = useState('');

  // Estados para agregar integrantes
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [newEmployeeProject, setNewEmployeeProject] = useState('');
  const [newEmployeeActive, setNewEmployeeActive] = useState(true);
  const [employeeMessage, setEmployeeMessage] = useState('');
  const [savingEmployee, setSavingEmployee] = useState(false);

  // Obtener el nombre del integrante usando su ID
  function getEmployeeName(employeeId: string) {
    return (
      employees.find((employee) => employee.id === employeeId)?.full_name ??
      'Integrante no encontrado'
    );
  }

  async function loadVacations() {
    const { data, error } = await supabase
      .from('vacations')
      .select(
        'id, employee_id, start_date, end_date, status, days_count, leave_type'
      );

    if (error) {
      setConnectionStatus('Error al cargar vacaciones: ' + error.message);
      return;
    }

    setVacations((data ?? []) as Vacation[]);
  }

  useEffect(() => {
    async function loadData() {
      const [employeeResult, vacationResult, projectResult] = await Promise.all(
        [
          supabase
            .from('employees')
            .select('id, full_name, active, project_id, projects(name)')
            .order('full_name'),

          supabase
            .from('vacations')
            .select(
              'id, employee_id, start_date, end_date, status, days_count, leave_type'
            ),

          supabase
            .from('projects')
            .select('id, name, active')
            .eq('active', true)
            .order('name'),
        ]
      );

      if (employeeResult.error) {
        setConnectionStatus(
          'Error al cargar integrantes: ' + employeeResult.error.message
        );
      } else {
        setEmployees((employeeResult.data ?? []) as Employee[]);
      }

      if (vacationResult.error) {
        setConnectionStatus(
          'Error al cargar vacaciones: ' + vacationResult.error.message
        );
      } else {
        setVacations((vacationResult.data ?? []) as Vacation[]);
      }

      if (projectResult.error) {
        setConnectionStatus(
          'Error al cargar proyectos: ' + projectResult.error.message
        );
      } else {
        setProjects((projectResult.data ?? []) as Project[]);
      }

      if (
        !employeeResult.error &&
        !vacationResult.error &&
        !projectResult.error
      ) {
        setConnectionStatus('Conexión correcta con Supabase');
      }

      setLoading(false);
    }

    loadData();
  }, []);

  // Registrar un nuevo integrante
  async function handleAddEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmployeeMessage('');

    const cleanName = newEmployeeName.trim();

    if (!cleanName || !newEmployeeProject) {
      setEmployeeMessage('Completa el nombre y selecciona un proyecto.');
      return;
    }

    const duplicate = employees.some(
      (employee) =>
        employee.full_name.trim().toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
      setEmployeeMessage('Ya existe un integrante con ese nombre.');
      return;
    }

    setSavingEmployee(true);

    try {
      const { error } = await supabase.from('employees').insert({
        full_name: cleanName,
        project_id: newEmployeeProject,
        active: newEmployeeActive,
      });

      if (error) {
        throw new Error(error.message);
      }

      const { data, error: reloadError } = await supabase
        .from('employees')
        .select('id, full_name, active, project_id, projects(name)')
        .order('full_name');

      if (reloadError) {
        throw new Error(reloadError.message);
      }

      setEmployees((data ?? []) as Employee[]);
      setEmployeeMessage('¡Integrante agregado correctamente!');
      setNewEmployeeName('');
      setNewEmployeeProject('');
      setNewEmployeeActive(true);
      setShowEmployeeForm(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error desconocido';

      setEmployeeMessage('No se pudo agregar el integrante: ' + message);
    } finally {
      setSavingEmployee(false);
    }
  }

  const filteredEmployees = employees.filter((employee) => {
    const text = search.toLowerCase();

    return (
      employee.full_name.toLowerCase().includes(text) ||
      (employee.projects?.[0]?.name ?? '').toLowerCase().includes(text)
    );
  });

  const approvedRecords = vacations.filter(
    (record) => record.status?.toLowerCase().trim() === 'active'
  );

  const approvedVacations = approvedRecords.filter(
    (record) => (record.leave_type || 'Vacaciones') === 'Vacaciones'
  );

  const today = dateKey(new Date());
  const activeEmployees = employees.filter((employee) => employee.active);

  const employeesOnVacation = approvedVacations.filter(
    (vacation) => vacation.start_date <= today && vacation.end_date >= today
  );

  const upcomingVacations = approvedVacations
    .filter((vacation) => vacation.start_date > today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));

  const totalDaysRegistered = approvedVacations.reduce(
    (total, vacation) =>
      total +
      (vacation.days_count ||
        calculateDays(vacation.start_date, vacation.end_date)),
    0
  );

  const firstDay = new Date(2027, currentMonth, 1).getDay();
  const daysInMonth = new Date(2027, currentMonth + 1, 0).getDate();

  const calendarCells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  while (calendarCells.length % 7 !== 0) {
    calendarCells.push(null);
  }

  function changeMonth(direction: number) {
    setCurrentMonth((month) => Math.max(0, Math.min(11, month + direction)));
    setSelectedDate('');
  }

  function getVacationsForDate(date: string) {
    return approvedRecords.filter(
      (record) => record.start_date <= date && record.end_date >= date
    );
  }

  function getHolidayForDate(date: string) {
    return holidays.find((holiday) => holiday.date === date);
  }

  const selectedDayVacations = selectedDate
    ? getVacationsForDate(selectedDate)
    : [];

  const selectedDayHoliday = selectedDate
    ? getHolidayForDate(selectedDate)
    : null;

  const daysCount = calculateDays(startDate, endDate);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage('');

    if (!selectedEmployee || !startDate || !endDate) {
      setFormMessage(
        selectedLeaveType === 'Cumpleaños'
          ? 'Completa el integrante y la fecha del cumpleaños.'
          : 'Completa el integrante y las dos fechas.'
      );
      return;
    }

    if (endDate < startDate) {
      setFormMessage(
        'La fecha de finalización no puede ser anterior al inicio.'
      );
      return;
    }

    const employee = employees.find((item) => item.id === selectedEmployee);

    if (!employee) {
      setFormMessage('No se encontró el integrante seleccionado.');
      return;
    }

    if (!employee.project_id) {
      setFormMessage(
        'El integrante seleccionado no tiene un proyecto asignado.'
      );
      return;
    }

    setSaving(true);

    try {
      const { data: overlapping, error: overlapError } = await supabase
        .from('vacations')
        .select('id')
        .eq('employee_id', selectedEmployee)
        .lte('start_date', endDate)
        .gte('end_date', startDate)
        .eq('status', 'active');

      if (overlapError) {
        throw new Error(overlapError.message);
      }

      if (overlapping && overlapping.length > 0) {
        setFormMessage(
          'Este integrante ya tiene otro registro que coincide con esas fechas.'
        );
        return;
      }

      const { error: insertError } = await supabase.from('vacations').insert({
        employee_id: selectedEmployee,
        project_id: employee.project_id,
        start_date: startDate,
        end_date: endDate,
        days_count: daysCount,
        leave_type: selectedLeaveType,
        notes: notes.trim() || null,
        status: 'active',
      });

      if (insertError) {
        throw new Error(insertError.message);
      }

      await loadVacations();

      setFormMessage(
        `¡${selectedLeaveType} registrado correctamente! Se contabilizaron ${daysCount} ${
          daysCount === 1 ? 'día' : 'días'
        }.`
      );

      setSelectedEmployee('');
      setSelectedLeaveType('Vacaciones');
      setStartDate('');
      setEndDate('');
      setNotes('');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error desconocido';

      setFormMessage('No se pudo registrar la solicitud: ' + message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteVacation(vacation: Vacation) {
    const employeeName = getEmployeeName(vacation.employee_id);
    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar el registro de ${
        vacation.leave_type || 'Vacaciones'
      } de ${employeeName} del ${formatDate(
        vacation.start_date
      )} al ${formatDate(vacation.end_date)}? Esta acción no se puede deshacer.`
    );

    if (!confirmed) return;

    setDeletingVacationId(vacation.id);
    setDeleteMessage('');

    try {
      const { error } = await supabase
        .from('vacations')
        .delete()
        .eq('id', vacation.id);

      if (error) {
        throw new Error(error.message);
      }

      setVacations((current) =>
        current.filter((item) => item.id !== vacation.id)
      );
      setDeleteMessage(
        `Se eliminó el registro de ${
          vacation.leave_type || 'Vacaciones'
        } de ${employeeName}.`
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error desconocido';
      setDeleteMessage('No se pudieron eliminar las vacaciones: ' + message);
    } finally {
      setDeletingVacationId(null);
    }
  }

  function handleStartEdit(vacation: Vacation) {
    // Ocultar el mensaje del registro anterior para evitar confusiones al editar.
    setFormMessage('');
    setEditingVacationId(vacation.id);
    setEditStartDate(vacation.start_date);
    setEditEndDate(vacation.end_date);
    setEditMessage('');
  }

  function handleCancelEdit() {
    setEditingVacationId(null);
    setEditStartDate('');
    setEditEndDate('');
    setEditMessage('');
  }

  async function handleSaveEdit(vacation: Vacation) {
    setEditMessage('');

    const isBirthday = (vacation.leave_type || 'Vacaciones') === 'Cumpleaños';
    const updatedEndDate = isBirthday ? editStartDate : editEndDate;

    if (!editStartDate || !updatedEndDate) {
      setEditMessage(
        isBirthday
          ? 'Completa la fecha del cumpleaños.'
          : 'Completa las dos fechas.'
      );
      return;
    }

    if (updatedEndDate < editStartDate) {
      setEditMessage(
        'La fecha de finalización no puede ser anterior al inicio.'
      );
      return;
    }

    setSavingEdit(true);

    try {
      const { data: overlapping, error: overlapError } = await supabase
        .from('vacations')
        .select('id')
        .eq('employee_id', vacation.employee_id)
        .eq('status', 'active')
        .neq('id', vacation.id)
        .lte('start_date', updatedEndDate)
        .gte('end_date', editStartDate);

      if (overlapError) {
        throw new Error(overlapError.message);
      }

      if (overlapping && overlapping.length > 0) {
        setEditMessage(
          'Este integrante ya tiene otros registros que coinciden con esas fechas.'
        );
        return;
      }

      const updatedDays = calculateDays(editStartDate, updatedEndDate);

      const { error } = await supabase
        .from('vacations')
        .update({
          start_date: editStartDate,
          end_date: updatedEndDate,
          days_count: updatedDays,
        })
        .eq('id', vacation.id);

      if (error) {
        throw new Error(error.message);
      }

      setVacations((current) =>
        current.map((item) =>
          item.id === vacation.id
            ? {
                ...item,
                start_date: editStartDate,
                end_date: updatedEndDate,
                days_count: updatedDays,
              }
            : item
        )
      );

      setEditMessage('¡Fechas actualizadas correctamente!');
      setEditingVacationId(null);
      setEditStartDate('');
      setEditEndDate('');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error desconocido';
      setEditMessage('No se pudieron actualizar las fechas: ' + message);
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>Vacaciones Equipo QA</h2>
        <p>GESTIÓN DE EQUIPO</p>

        {[
          'Dashboard',
          'Calendario',
          'Integrantes',
          'Solicitudes',
          'Administración',
        ].map((item) => (
          <button
            key={item}
            className={activeTab === item ? 'active' : ''}
            onClick={() => {
              setActiveTab(item);
              setSearch('');
            }}
          >
            {item}
          </button>
        ))}
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <h1>{activeTab}</h1>
            <p>Vacaciones Equipo QA · Gestión de vacaciones del equipo</p>
          </div>
          <span>Vacaciones Equipo QA</span>
        </header>

        <section className="panel">
          <h2>Conexión con Supabase</h2>
          <p>{connectionStatus}</p>
        </section>

        {activeTab === 'Dashboard' && (
          <>
            <section className="stats">
              <article className="stat-card">
                <span>Integrantes activos</span>
                <strong>{activeEmployees.length}</strong>
              </article>

              <article className="stat-card">
                <span>De vacaciones hoy</span>
                <strong>{employeesOnVacation.length}</strong>
              </article>

              <article className="stat-card">
                <span>Próximas vacaciones</span>
                <strong>{upcomingVacations.length}</strong>
              </article>

              <article className="stat-card">
                <span>Días registrados</span>
                <strong>{totalDaysRegistered}</strong>
              </article>
            </section>

            <section className="panel">
              <h2>Próximas vacaciones del equipo</h2>
              <p>Integrantes que tienen vacaciones programadas</p>

              <div className="employee-list">
                {loading ? (
                  <p>Cargando información...</p>
                ) : upcomingVacations.length === 0 ? (
                  <p>No hay próximas vacaciones registradas.</p>
                ) : (
                  upcomingVacations.slice(0, 8).map((vacation) => (
                    <div className="employee" key={vacation.id}>
                      <div>
                        <strong>{getEmployeeName(vacation.employee_id)}</strong>
                        <p>
                          {formatDate(vacation.start_date)} al{' '}
                          {formatDate(vacation.end_date)}
                        </p>
                      </div>
                      <span>
                        {vacation.days_count ||
                          calculateDays(
                            vacation.start_date,
                            vacation.end_date
                          )}{' '}
                        días
                      </span>
                    </div>
                  ))
                )}
              </div>

              <button onClick={() => setActiveTab('Calendario')}>
                Ver calendario completo
              </button>
            </section>

            <section className="panel">
              <h2>Personas de vacaciones hoy</h2>

              {employeesOnVacation.length === 0 ? (
                <p>Hoy no hay integrantes de vacaciones.</p>
              ) : (
                <div className="employee-list">
                  {employeesOnVacation.map((vacation) => (
                    <div className="employee" key={vacation.id}>
                      <strong>{getEmployeeName(vacation.employee_id)}</strong>
                      <span>De vacaciones</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="panel">
              <h2>Actividad reciente</h2>
              <p>
                {approvedVacations.length === 0
                  ? 'Todavía no hay vacaciones registradas.'
                  : `Hay ${approvedVacations.length} períodos de vacaciones aprobados.`}
              </p>
            </section>
          </>
        )}

        {activeTab === 'Integrantes' && (
          <section className="panel">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h2>Equipo de trabajo</h2>
                <p>Total de integrantes registrados: {employees.length}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowEmployeeForm(!showEmployeeForm);
                  setEmployeeMessage('');
                }}
                style={{
                  padding: '11px 16px',
                  border: 'none',
                  borderRadius: '8px',
                  background: '#2563eb',
                  color: '#ffffff',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                {showEmployeeForm ? 'Cancelar' : '+ Agregar integrante'}
              </button>
            </div>

            {showEmployeeForm && (
              <form
                onSubmit={handleAddEmployee}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  maxWidth: '600px',
                  marginTop: '22px',
                  padding: '18px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                }}
              >
                <h3 style={{ margin: '0 0 5px' }}>Nuevo integrante</h3>

                <label>
                  <strong>Nombre y apellido</strong>
                  <input
                    type="text"
                    value={newEmployeeName}
                    onChange={(event) => setNewEmployeeName(event.target.value)}
                    placeholder="Ej. Juan Pérez"
                    required
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '12px',
                      marginTop: '6px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      boxSizing: 'border-box',
                    }}
                  />
                </label>

                <label>
                  <strong>Proyecto</strong>
                  <select
                    value={newEmployeeProject}
                    onChange={(event) =>
                      setNewEmployeeProject(event.target.value)
                    }
                    required
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '12px',
                      marginTop: '6px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="">Seleccionar proyecto...</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <strong>Estado</strong>
                  <select
                    value={newEmployeeActive ? 'true' : 'false'}
                    onChange={(event) =>
                      setNewEmployeeActive(event.target.value === 'true')
                    }
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '12px',
                      marginTop: '6px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="true">Activo</option>
                    <option value="false">Inactivo</option>
                  </select>
                </label>

                {employeeMessage && (
                  <p
                    role="status"
                    style={{
                      padding: '12px',
                      borderRadius: '8px',
                      background: employeeMessage.startsWith('¡')
                        ? '#dcfce7'
                        : '#fee2e2',
                      color: employeeMessage.startsWith('¡')
                        ? '#166534'
                        : '#991b1b',
                    }}
                  >
                    {employeeMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingEmployee || projects.length === 0}
                  style={{
                    padding: '13px',
                    border: 'none',
                    borderRadius: '8px',
                    background:
                      savingEmployee || projects.length === 0
                        ? '#9ca3af'
                        : '#2563eb',
                    color: '#ffffff',
                    fontWeight: 'bold',
                    cursor:
                      savingEmployee || projects.length === 0
                        ? 'not-allowed'
                        : 'pointer',
                  }}
                >
                  {savingEmployee ? 'Guardando...' : 'Guardar integrante'}
                </button>

                {projects.length === 0 && (
                  <p>No hay proyectos activos disponibles.</p>
                )}
              </form>
            )}

            {employeeMessage && !showEmployeeForm && (
              <p
                role="status"
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  background: '#dcfce7',
                  color: '#166534',
                  marginTop: '15px',
                }}
              >
                {employeeMessage}
              </p>
            )}

            <input
              type="text"
              placeholder="Buscar por nombre o proyecto..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={{
                width: '100%',
                padding: '12px',
                margin: '15px 0',
                border: '1px solid #ddd',
                borderRadius: '8px',
                boxSizing: 'border-box',
              }}
            />

            <div className="employee-list">
              {loading ? (
                <p>Cargando integrantes...</p>
              ) : filteredEmployees.length === 0 ? (
                <p>No se encontraron integrantes.</p>
              ) : (
                filteredEmployees.map((employee) => (
                  <div className="employee" key={employee.id}>
                    <div>
                      <strong>{employee.full_name}</strong>
                      <p>
                        Proyecto:{' '}
                        {employee.projects?.[0]?.name ?? 'Sin proyecto'}
                      </p>
                    </div>
                    <span>{employee.active ? 'Activo' : 'Inactivo'}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {activeTab === 'Calendario' && (
          <>
            <section className="panel">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h2>Calendario de vacaciones</h2>
                  <p>Todo el equipo · Año 2027</p>
                </div>

                <div
                  style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
                >
                  <button
                    onClick={() => changeMonth(-1)}
                    disabled={currentMonth === 0}
                  >
                    ←
                  </button>
                  <strong>{monthNames[currentMonth]} 2027</strong>
                  <button
                    onClick={() => changeMonth(1)}
                    disabled={currentMonth === 11}
                  >
                    →
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '16px',
                  flexWrap: 'wrap',
                  margin: '20px 0',
                  fontSize: '13px',
                }}
              >
                <span>🔵 Vacaciones y otros registros</span>
                <span>🟡 Feriado</span>
                <span>⚪ Día no laborable</span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                  gap: '4px',
                }}
              >
                {weekDays.map((day) => (
                  <div
                    key={day}
                    style={{
                      textAlign: 'center',
                      fontWeight: 'bold',
                      padding: '8px 0',
                      fontSize: '12px',
                    }}
                  >
                    {day}
                  </div>
                ))}

                {calendarCells.map((day, index) => {
                  if (!day) return <div key={`empty-${index}`} />;

                  const date = dateKey(new Date(2027, currentMonth, day));
                  const holiday = getHolidayForDate(date);
                  const dayVacations = getVacationsForDate(date);
                  const isSelected = selectedDate === date;

                  return (
                    <button
                      key={date}
                      onClick={() => setSelectedDate(date)}
                      style={{
                        minHeight: '92px',
                        padding: '5px',
                        border: isSelected
                          ? '2px solid #2563eb'
                          : '1px solid #e5e7eb',
                        borderRadius: '8px',
                        background: holiday
                          ? '#fff7d6'
                          : isSelected
                          ? '#eff6ff'
                          : '#ffffff',
                        color: '#1f2937',
                        textAlign: 'left',
                        cursor: 'pointer',
                        overflow: 'hidden',
                      }}
                    >
                      <strong style={{ fontSize: '13px' }}>{day}</strong>

                      {holiday && (
                        <div
                          style={{
                            fontSize: '10px',
                            color: '#946200',
                            fontWeight: 'bold',
                            marginTop: '4px',
                          }}
                        >
                          {holiday.type === 'no_laborable'
                            ? 'No laborable'
                            : 'Feriado'}
                        </div>
                      )}

                      {dayVacations.slice(0, 2).map((vacation) => (
                        <div
                          key={vacation.id}
                          style={{
                            background: '#dbeafe',
                            color: '#1d4ed8',
                            borderRadius: '4px',
                            padding: '2px 3px',
                            fontSize: '9px',
                            marginTop: '3px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {(vacation.leave_type || 'Vacaciones') ===
                          'Vacaciones'
                            ? ''
                            : `${vacation.leave_type || 'Vacaciones'} · `}
                          {getEmployeeName(vacation.employee_id)}
                        </div>
                      ))}

                      {dayVacations.length > 2 && (
                        <div style={{ fontSize: '9px', marginTop: '2px' }}>
                          +{dayVacations.length - 2} más
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="panel">
              <h2>Detalle del día seleccionado</h2>

              {!selectedDate ? (
                <p>Selecciona un día del calendario para ver sus detalles.</p>
              ) : (
                <>
                  <p>Fecha: {formatDate(selectedDate)}</p>

                  {selectedDayHoliday && (
                    <p>
                      <strong>
                        {selectedDayHoliday.type === 'no_laborable'
                          ? 'Día no laborable: '
                          : 'Feriado: '}
                      </strong>
                      {selectedDayHoliday.name}
                    </p>
                  )}

                  <h3>Registros del equipo</h3>

                  {selectedDayVacations.length === 0 ? (
                    <p>No hay registros para este día.</p>
                  ) : (
                    selectedDayVacations.map((vacation) => (
                      <div className="employee" key={vacation.id}>
                        <div>
                          <strong>
                            {getEmployeeName(vacation.employee_id)}
                          </strong>
                          <p style={{ margin: '3px 0', color: '#2563eb' }}>
                            {vacation.leave_type || 'Vacaciones'}
                          </p>
                        </div>
                        <span>
                          {vacation.start_date} al {vacation.end_date}
                        </span>
                      </div>
                    ))
                  )}
                </>
              )}
            </section>

            <section className="panel">
              <h2>Información de feriados 2027</h2>
              <p>
                Los feriados se muestran en amarillo. El Jueves Santo aparece
                como día no laborable. Las vacaciones se contabilizan en días
                corridos, incluidos sábados, domingos y feriados.
              </p>
              <p>
                El traslado del Día de la Soberanía Nacional del 20 de noviembre
                todavía no está confirmado.
              </p>
            </section>
          </>
        )}

        {activeTab === 'Solicitudes' && (
          <>
            <section className="panel">
              <h2>Registrar ausencia o vacaciones</h2>
              <p>
                Selecciona el tipo de registro, el integrante y la fecha o
                período. La aprobación será automática.
              </p>

              {loading ? (
                <p>Cargando integrantes...</p>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    maxWidth: '600px',
                    marginTop: '20px',
                  }}
                >
                  <label>
                    <strong>Tipo de registro</strong>
                    <select
                      value={selectedLeaveType}
                      onChange={(event) => {
                        const type = event.target.value;
                        setSelectedLeaveType(type);
                        if (type === 'Cumpleaños' && startDate)
                          setEndDate(startDate);
                        setFormMessage('');
                      }}
                      required
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '12px',
                        marginTop: '6px',
                        border: '1px solid #ddd',
                        borderRadius: '8px',
                        boxSizing: 'border-box',
                      }}
                    >
                      <option value="Vacaciones">Vacaciones</option>
                      <option value="Permiso examen-estudio">
                        Permiso examen-estudio
                      </option>
                      <option value="Días Tsoft">Días Tsoft</option>
                      <option value="Cumpleaños">Cumpleaños</option>
                      <option value="Licencia médica">Licencia médica</option>
                      <option value="Mudanza">Mudanza</option>
                      <option value="Licencia por Casamiento">
                        Licencia por Casamiento
                      </option>
                    </select>
                  </label>

                  <label>
                    <strong>Integrante</strong>
                    <select
                      value={selectedEmployee}
                      onChange={(event) =>
                        setSelectedEmployee(event.target.value)
                      }
                      required
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '12px',
                        marginTop: '6px',
                        border: '1px solid #ddd',
                        borderRadius: '8px',
                        boxSizing: 'border-box',
                      }}
                    >
                      <option value="">Seleccionar integrante...</option>
                      {employees
                        .filter((employee) => employee.active)
                        .map((employee) => (
                          <option key={employee.id} value={employee.id}>
                            {employee.full_name}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label>
                    <strong>
                      {selectedLeaveType === 'Cumpleaños'
                        ? 'Fecha del cumpleaños'
                        : 'Fecha de inicio'}
                    </strong>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(event) => {
                        setStartDate(event.target.value);
                        if (selectedLeaveType === 'Cumpleaños')
                          setEndDate(event.target.value);
                      }}
                      required
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '12px',
                        marginTop: '6px',
                        border: '1px solid #ddd',
                        borderRadius: '8px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </label>

                  {selectedLeaveType !== 'Cumpleaños' && (
                    <label>
                      <strong>Fecha de finalización</strong>
                      <input
                        type="date"
                        value={endDate}
                        min={startDate || undefined}
                        onChange={(event) => setEndDate(event.target.value)}
                        required
                        style={{
                          display: 'block',
                          width: '100%',
                          padding: '12px',
                          marginTop: '6px',
                          border: '1px solid #ddd',
                          borderRadius: '8px',
                          boxSizing: 'border-box',
                        }}
                      />
                    </label>
                  )}

                  {daysCount > 0 && (
                    <div
                      style={{
                        background: '#eff6ff',
                        padding: '14px',
                        borderRadius: '8px',
                        color: '#1d4ed8',
                      }}
                    >
                      <strong>
                        Total: {daysCount} {daysCount === 1 ? 'día' : 'días'}
                        {selectedLeaveType === 'Vacaciones' ? ' corridos' : ''}
                      </strong>
                      <p style={{ margin: '5px 0 0' }}>
                        {selectedLeaveType === 'Vacaciones'
                          ? 'Se cuentan todos los días, incluyendo sábados, domingos y feriados.'
                          : 'Se contabilizan los días incluidos en el período seleccionado.'}
                      </p>
                    </div>
                  )}

                  <label>
                    <strong>Observaciones (opcional)</strong>
                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Agregar una observación..."
                      rows={3}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '12px',
                        marginTop: '6px',
                        border: '1px solid #ddd',
                        borderRadius: '8px',
                        boxSizing: 'border-box',
                        resize: 'vertical',
                      }}
                    />
                  </label>

                  {formMessage && (
                    <p
                      role="status"
                      style={{
                        padding: '12px',
                        borderRadius: '8px',
                        background: formMessage.startsWith('¡')
                          ? '#dcfce7'
                          : '#fee2e2',
                        color: formMessage.startsWith('¡')
                          ? '#166534'
                          : '#991b1b',
                      }}
                    >
                      {formMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={saving || daysCount <= 0}
                    style={{
                      padding: '13px',
                      border: 'none',
                      borderRadius: '8px',
                      background:
                        saving || daysCount <= 0 ? '#9ca3af' : '#2563eb',
                      color: '#ffffff',
                      fontWeight: 'bold',
                      cursor:
                        saving || daysCount <= 0 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {saving
                      ? 'Registrando...'
                      : `Registrar ${selectedLeaveType.toLowerCase()}`}
                  </button>
                </form>
              )}
            </section>

            <section className="panel">
              <h2>Registros del equipo</h2>

              {deleteMessage && (
                <p
                  role="status"
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    background: deleteMessage.startsWith('Se eliminó')
                      ? '#dcfce7'
                      : '#fee2e2',
                    color: deleteMessage.startsWith('Se eliminó')
                      ? '#166534'
                      : '#991b1b',
                  }}
                >
                  {deleteMessage}
                </p>
              )}

              {approvedRecords.length === 0 ? (
                <p>Todavía no hay registros aprobados.</p>
              ) : (
                <div className="employee-list">
                  {approvedRecords
                    .slice()
                    .sort((a, b) => a.start_date.localeCompare(b.start_date))
                    .map((vacation) => (
                      <div
                        className="employee"
                        key={vacation.id}
                        style={{ display: 'block' }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '12px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div>
                            <strong>
                              {getEmployeeName(vacation.employee_id)}
                            </strong>
                            <p
                              style={{
                                margin: '3px 0',
                                color: '#2563eb',
                                fontWeight: 'bold',
                              }}
                            >
                              {vacation.leave_type || 'Vacaciones'}
                            </p>
                            <p>
                              {formatDate(vacation.start_date)} al{' '}
                              {formatDate(vacation.end_date)} ·{' '}
                              {vacation.days_count ||
                                calculateDays(
                                  vacation.start_date,
                                  vacation.end_date
                                )}{' '}
                              días
                            </p>
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <span>Aprobada</span>
                            <button
                              type="button"
                              onClick={() =>
                                editingVacationId === vacation.id
                                  ? handleCancelEdit()
                                  : handleStartEdit(vacation)
                              }
                              disabled={
                                savingEdit || deletingVacationId === vacation.id
                              }
                              style={{
                                padding: '8px 12px',
                                border: 'none',
                                borderRadius: '8px',
                                background: '#2563eb',
                                color: '#ffffff',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                              }}
                            >
                              {editingVacationId === vacation.id
                                ? 'Cancelar edición'
                                : '✏️ Editar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteVacation(vacation)}
                              disabled={
                                deletingVacationId === vacation.id || savingEdit
                              }
                              style={{
                                padding: '8px 12px',
                                border: 'none',
                                borderRadius: '8px',
                                background:
                                  deletingVacationId === vacation.id
                                    ? '#9ca3af'
                                    : '#dc2626',
                                color: '#ffffff',
                                fontWeight: 'bold',
                                cursor:
                                  deletingVacationId === vacation.id
                                    ? 'not-allowed'
                                    : 'pointer',
                              }}
                            >
                              {deletingVacationId === vacation.id
                                ? 'Eliminando...'
                                : '🗑️ Eliminar'}
                            </button>
                          </div>
                        </div>

                        {editingVacationId === vacation.id && (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '12px',
                              marginTop: '16px',
                              padding: '16px',
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              borderRadius: '8px',
                            }}
                          >
                            <strong>
                              Editar fechas ·{' '}
                              {vacation.leave_type || 'Vacaciones'}
                            </strong>
                            <label>
                              {(vacation.leave_type || 'Vacaciones') ===
                              'Cumpleaños'
                                ? 'Fecha del cumpleaños'
                                : 'Fecha de inicio'}
                              <input
                                type="date"
                                value={editStartDate}
                                onChange={(event) =>
                                  setEditStartDate(event.target.value)
                                }
                                required
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  padding: '10px',
                                  marginTop: '5px',
                                  border: '1px solid #ddd',
                                  borderRadius: '8px',
                                  boxSizing: 'border-box',
                                }}
                              />
                            </label>
                            {(vacation.leave_type || 'Vacaciones') !==
                              'Cumpleaños' && (
                              <label>
                                Fecha de finalización
                                <input
                                  type="date"
                                  value={editEndDate}
                                  min={editStartDate || undefined}
                                  onChange={(event) =>
                                    setEditEndDate(event.target.value)
                                  }
                                  required
                                  style={{
                                    display: 'block',
                                    width: '100%',
                                    padding: '10px',
                                    marginTop: '5px',
                                    border: '1px solid #ddd',
                                    borderRadius: '8px',
                                    boxSizing: 'border-box',
                                  }}
                                />
                              </label>
                            )}
                            {calculateDays(
                              editStartDate,
                              (vacation.leave_type || 'Vacaciones') ===
                                'Cumpleaños'
                                ? editStartDate
                                : editEndDate
                            ) > 0 && (
                              <p style={{ margin: 0, color: '#1d4ed8' }}>
                                Total:{' '}
                                {calculateDays(
                                  editStartDate,
                                  (vacation.leave_type || 'Vacaciones') ===
                                    'Cumpleaños'
                                    ? editStartDate
                                    : editEndDate
                                )}{' '}
                                {calculateDays(
                                  editStartDate,
                                  (vacation.leave_type || 'Vacaciones') ===
                                    'Cumpleaños'
                                    ? editStartDate
                                    : editEndDate
                                ) === 1
                                  ? 'día'
                                  : 'días'}
                              </p>
                            )}
                            {editMessage && (
                              <p
                                role="status"
                                style={{
                                  margin: 0,
                                  padding: '10px',
                                  borderRadius: '8px',
                                  background: editMessage.startsWith('¡')
                                    ? '#dcfce7'
                                    : '#fee2e2',
                                  color: editMessage.startsWith('¡')
                                    ? '#166534'
                                    : '#991b1b',
                                }}
                              >
                                {editMessage}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(vacation)}
                              disabled={
                                savingEdit ||
                                calculateDays(
                                  editStartDate,
                                  (vacation.leave_type || 'Vacaciones') ===
                                    'Cumpleaños'
                                    ? editStartDate
                                    : editEndDate
                                ) <= 0
                              }
                              style={{
                                padding: '11px',
                                border: 'none',
                                borderRadius: '8px',
                                background: savingEdit ? '#9ca3af' : '#16a34a',
                                color: '#ffffff',
                                fontWeight: 'bold',
                                cursor: savingEdit ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {savingEdit ? 'Guardando...' : 'Guardar cambios'}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'Administración' && (
          <section className="panel">
            <h2>Administración</h2>
            <p>Próximamente podrás administrar la configuración del equipo.</p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
