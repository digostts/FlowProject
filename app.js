(function () {
  "use strict";

  const STORAGE_KEY = "flowproject.workspace.v1";
  const STATUSES = ["Backlog", "A fazer", "Em andamento", "Em revisão", "Concluído"];
  const PRIORITIES = ["Crítica", "Alta", "Média", "Baixa"];
  const PROJECT_TYPES = ["Business Intelligence", "Análise de Dados", "Ciência de Dados", "Desenvolvimento", "Automação", "Outro"];
  const STATUS_COLORS = {"Backlog":"#aab3c1","A fazer":"#7c91cb","Em andamento":"#5277f4","Em revisão":"#a18ae8","Concluído":"#35ad83"};
  const PRIORITY_COLORS = {"Crítica":"#e76c73","Alta":"#ee9a48","Média":"#6d8de6","Baixa":"#49a780"};
  const PROJECT_COLORS = ["#5277f4","#34aaa8","#9a82e8","#e9a04f","#e37682","#5c9dc9"];
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  function uid() {
    return "fp-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }
  function localDate(offset) {
    const date = new Date();
    date.setDate(date.getDate() + (offset || 0));
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }
  function seedData() {
    const p1 = uid(), p2 = uid(), p3 = uid(), p4 = uid();
    return {
      version: 1,
      projects: [
        {id:p1,name:"Painel de Indicadores",description:"Centralização dos principais indicadores operacionais em uma visão executiva.",type:"Business Intelligence",owner:"Equipe de Dados",status:"Ativo",color:"#5277f4",startDate:localDate(-20),endDate:localDate(28),createdAt:Date.now()-900000},
        {id:p2,name:"Análise de Desempenho",description:"Exploração de dados e identificação de oportunidades de melhoria.",type:"Análise de Dados",owner:"Analytics",status:"Ativo",color:"#34aaa8",startDate:localDate(-12),endDate:localDate(18),createdAt:Date.now()-800000},
        {id:p3,name:"Modelo Preditivo",description:"Estudo e validação de modelos para apoiar decisões com dados.",type:"Ciência de Dados",owner:"Data Science",status:"Ativo",color:"#9a82e8",startDate:localDate(-5),endDate:localDate(45),createdAt:Date.now()-700000},
        {id:p4,name:"Automação de Rotinas",description:"Redução de atividades manuais com fluxos automatizados.",type:"Automação",owner:"Desenvolvimento",status:"Pausado",color:"#e9a04f",startDate:localDate(-30),endDate:localDate(10),createdAt:Date.now()-600000}
      ],
      tasks: [
        {id:uid(),projectId:p1,title:"Definir indicadores prioritários",description:"Alinhar métricas e regras de negócio com as áreas envolvidas.",status:"Concluído",priority:"Alta",assignee:"Equipe BI",dueDate:localDate(-3),createdAt:Date.now()-500000},
        {id:uid(),projectId:p1,title:"Construir visão executiva",description:"Organizar os principais KPIs em uma página inicial.",status:"Em andamento",priority:"Crítica",assignee:"Equipe BI",dueDate:localDate(2),createdAt:Date.now()-400000},
        {id:uid(),projectId:p1,title:"Validar atualização dos dados",description:"Conferir frequência de carga e consistência das fontes.",status:"A fazer",priority:"Média",assignee:"Analytics",dueDate:localDate(6),createdAt:Date.now()-300000},
        {id:uid(),projectId:p2,title:"Mapear fontes de dados",description:"Identificar tabelas e campos necessários para a análise.",status:"Em revisão",priority:"Alta",assignee:"Analytics",dueDate:localDate(1),createdAt:Date.now()-200000},
        {id:uid(),projectId:p2,title:"Preparar base analítica",description:"Tratar valores ausentes e padronizar campos.",status:"Em andamento",priority:"Média",assignee:"Analytics",dueDate:localDate(8),createdAt:Date.now()-100000},
        {id:uid(),projectId:p3,title:"Explorar variáveis",description:"Analisar distribuição, correlação e qualidade dos dados.",status:"A fazer",priority:"Alta",assignee:"Data Science",dueDate:localDate(12),createdAt:Date.now()-90000},
        {id:uid(),projectId:p4,title:"Documentar fluxo atual",description:"Registrar as etapas que serão automatizadas.",status:"Backlog",priority:"Baixa",assignee:"Desenvolvimento",dueDate:localDate(15),createdAt:Date.now()-80000}
      ]
    };
  }
  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = seedData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks)) throw new Error("Formato inválido");
      return {version:1,projects:parsed.projects,tasks:parsed.tasks};
    } catch (error) {
      console.warn("Não foi possível carregar os dados salvos.", error);
      return seedData();
    }
  }
  let db = loadData();
  let activeView = "dashboard";
  let taskMode = "board";
  let projectSearch = "";
  let taskSearch = "";
  let toastTimer;

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      updateNavigationCounts();
    } catch (error) {
      showToast("Não foi possível salvar. Verifique o espaço disponível no navegador.");
      console.error(error);
    }
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return ({"&":"&amp;","<":"&lt;",">":"&gt;"})[char] || (char === String.fromCharCode(34) ? "&quot;" : "&#39;");
    });
  }
  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0,2).map(part => part.charAt(0).toUpperCase()).join("") || "?";
  }
  function formatDate(value, includeYear) {
    if (!value) return "Sem prazo";
    const date = new Date(value + "T00:00:00");
    if (Number.isNaN(date.getTime())) return "Sem prazo";
    return date.toLocaleDateString("pt-BR", includeYear ? {day:"2-digit",month:"short",year:"numeric"} : {day:"2-digit",month:"short"});
  }
  function dateDiff(value) {
    if (!value) return null;
    const today = new Date(localDate() + "T00:00:00");
    const due = new Date(value + "T00:00:00");
    return Math.round((due - today) / 86400000);
  }
  function getProject(id) { return db.projects.find(project => project.id === id); }
  function getProjectTasks(projectId) { return db.tasks.filter(task => task.projectId === projectId); }
  function projectProgress(projectId) {
    const tasks = getProjectTasks(projectId);
    if (!tasks.length) return 0;
    return Math.round(tasks.filter(task => task.status === "Concluído").length / tasks.length * 100);
  }
  function openTasks() { return db.tasks.filter(task => task.status !== "Concluído"); }
  function slug(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g,"-");
  }
  function showToast(message) {
    const region = $("#toastRegion");
    const node = document.createElement("div");
    node.className = "toast";
    node.textContent = message;
    region.appendChild(node);
    clearTimeout(toastTimer);
    setTimeout(() => { node.remove(); }, 3200);
  }
  function updateNavigationCounts() {
    $("#navProjectCount").textContent = db.projects.length;
    $("#navTaskCount").textContent = db.tasks.length;
  }
  function setView(view) {
    activeView = view;
    $$(".view-section").forEach(section => section.classList.toggle("active", section.id === view + "View"));
    $$(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.nav === view));
    $("#breadcrumbCurrent").textContent = view === "dashboard" ? "Visão geral" : view === "projects" ? "Projetos" : "Demandas";
    $("#pageTitle").textContent = view === "dashboard" ? "Visão geral" : view === "projects" ? "Projetos" : "Demandas";
    $("#pageEyebrow").textContent = view === "dashboard" ? "SEU ESPAÇO DE TRABALHO" : view === "projects" ? "ORGANIZE SUAS INICIATIVAS" : "ACOMPANHE SUAS ENTREGAS";
    $("#pageSubtitle").textContent = view === "dashboard" ? "Acompanhe o que está acontecendo nos seus projetos." : view === "projects" ? "Centralize objetivos, responsáveis e evolução de cada projeto." : "Visualize prioridades, prazos e etapas do seu fluxo de trabalho.";
    if (view === "dashboard") renderDashboard();
    if (view === "projects") renderProjects();
    if (view === "tasks") renderTasks();
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function renderDashboard() {
    const total = db.tasks.length;
    const done = db.tasks.filter(task => task.status === "Concluído").length;
    const inProgress = db.tasks.filter(task => task.status === "Em andamento").length;
    const overdue = openTasks().filter(task => dateDiff(task.dueDate) !== null && dateDiff(task.dueDate) < 0).length;
    const stats = [
      {label:"Projetos cadastrados",value:db.projects.length,note:"Iniciativas no workspace",icon:"▦",tone:"blue"},
      {label:"Demandas abertas",value:openTasks().length,note:"Itens que ainda precisam de ação",icon:"☷",tone:"cyan"},
      {label:"Em andamento",value:inProgress,note:"Demandas em execução",icon:"↗",tone:"orange"},
      {label:"Demandas concluídas",value:done,note:total ? Math.round(done/total*100) + "% do total cadastrado" : "Nenhuma demanda cadastrada",icon:"✓",tone:"purple"}
    ];
    $("#statsGrid").innerHTML = stats.map(item => '<article class="stat-card"><div class="stat-top"><span>' + item.label + '</span><span class="stat-icon ' + item.tone + '">' + item.icon + '</span></div><div class="stat-value">' + item.value + '</div><div class="stat-note">' + item.note + '</div></article>').join("");

    const projects = db.projects.filter(project => project.status !== "Concluído").slice(0,5);
    $("#dashboardProjects").innerHTML = projects.length ? projects.map(project => {
      const progress = projectProgress(project.id);
      return '<div class="dashboard-project"><div class="project-ident"><span class="project-color" style="background:' + escapeHtml(project.color || "#5277f4") + '"></span><div><strong>' + escapeHtml(project.name) + '</strong><small>' + escapeHtml(project.type) + '</small></div></div><div class="mini-progress"><span style="width:' + progress + '%"></span></div><div class="progress-number">' + progress + '%</div></div>';
    }).join("") : '<div class="empty-inline">Nenhum projeto ativo no momento.</div>';

    const priorities = ["Crítica","Alta","Média","Baixa"];
    const maxPriority = Math.max(1, ...priorities.map(priority => openTasks().filter(task => task.priority === priority).length));
    $("#prioritySummary").innerHTML = priorities.map(priority => {
      const count = openTasks().filter(task => task.priority === priority).length;
      return '<div class="priority-row"><label>' + priority + '</label><div class="priority-track"><span style="width:' + (count/maxPriority*100) + '%;background:' + PRIORITY_COLORS[priority] + '"></span></div><b>' + count + '</b></div>';
    }).join("");
    const upcoming = openTasks().filter(task => task.dueDate).sort((a,b) => a.dueDate.localeCompare(b.dueDate)).slice(0,4);
    $("#upcomingTasks").innerHTML = upcoming.length ? upcoming.map(task => {
      const date = new Date(task.dueDate + "T00:00:00");
      const delta = dateDiff(task.dueDate);
      const month = date.toLocaleDateString("pt-BR",{month:"short"}).replace(".","");
      const label = delta < 0 ? "Atrasada" : delta === 0 ? "Hoje" : delta === 1 ? "Amanhã" : formatDate(task.dueDate);
      return '<div class="upcoming-item"><div class="due-date-box"><b>' + date.getDate() + '</b><small>' + month + '</small></div><div class="upcoming-copy"><strong>' + escapeHtml(task.title) + '</strong><small>' + escapeHtml((getProject(task.projectId) || {}).name || "Sem projeto") + '</small></div><span class="due-tag">' + label + '</span></div>';
    }).join("") : '<div class="empty-inline">Nenhum prazo próximo. Respire, mas não muito.</div>';

    $("#flowSummary").innerHTML = STATUSES.map(status => {
      const count = db.tasks.filter(task => task.status === status).length;
      return '<div class="flow-summary-row"><label>' + status + '</label><div class="flow-track"><span style="width:' + (total ? count/total*100 : 0) + '%;background:' + STATUS_COLORS[status] + '"></span></div><b>' + count + '</b></div>';
    }).join("");
    updateNavigationCounts();
  }

  function renderProjects() {
    const status = $("#projectStatusFilter").value;
    const type = $("#projectTypeFilter").value;
    const query = projectSearch.trim().toLowerCase();
    const list = db.projects.filter(project => {
      const matchesQuery = !query || (project.name + " " + project.description + " " + project.type + " " + project.owner).toLowerCase().includes(query);
      return matchesQuery && (!status || project.status === status) && (!type || project.type === type);
    });
    $("#projectsResultCount").textContent = list.length + (list.length === 1 ? " projeto" : " projetos");
    $("#projectsGrid").innerHTML = list.length ? list.map(project => {
      const count = getProjectTasks(project.id).length;
      const progress = projectProgress(project.id);
      const statusClass = project.status === "Ativo" ? "status-active" : project.status === "Pausado" ? "status-paused" : "status-completed";
      const typeIcon = {"Business Intelligence":"▥","Análise de Dados":"⌕","Ciência de Dados":"⌁","Desenvolvimento":"⌘","Automação":"↻","Outro":"◇"}[project.type] || "◇";
      return '<article class="project-card"><div class="project-card-top"><span class="project-type-dot" style="background:' + escapeHtml(project.color || "#5277f4") + '1a;color:' + escapeHtml(project.color || "#5277f4") + '">' + typeIcon + '</span><button class="card-menu" data-action="edit-project" data-id="' + project.id + '" aria-label="Editar projeto">•••</button></div><h3>' + escapeHtml(project.name) + '</h3><p class="project-description">' + escapeHtml(project.description || "Sem descrição cadastrada.") + '</p><span class="status-pill ' + statusClass + '">' + escapeHtml(project.status) + '</span><div class="project-card-progress"><div class="progress-label"><span>' + count + (count === 1 ? " demanda" : " demandas") + '</span><strong>' + progress + '%</strong></div><div class="card-progress-track"><span style="width:' + progress + '%;background:' + escapeHtml(project.color || "#5277f4") + '"></span></div></div><div class="project-meta"><span class="project-owner"><span class="owner-dot">' + escapeHtml(initials(project.owner)) + '</span>' + escapeHtml(project.owner || "Sem responsável") + '</span><span class="project-owner">' + (project.endDate ? "Até " + formatDate(project.endDate) : "Sem prazo") + '</span></div><div class="project-card-actions"><button class="card-link muted" data-action="delete-project" data-id="' + project.id + '">Excluir</button><button class="card-link" data-action="project-demands" data-id="' + project.id + '">Ver demandas →</button></div></article>';
    }).join("") : '<div class="empty-state"><div class="empty-icon">▦</div><strong>' + (db.projects.length ? "Nenhum projeto encontrado" : "Seu workspace começa aqui") + '</strong><p>' + (db.projects.length ? "Tente ajustar os filtros de busca." : "Cadastre seu primeiro projeto para organizar as entregas.") + '</p>' + (db.projects.length ? "" : '<button class="button button-primary" data-action="new-project">＋ Criar projeto</button>') + '</div>';
  }

  function populateTaskProjectFilter() {
    const select = $("#taskProjectFilter");
    const current = select.value;
    select.innerHTML = '<option value="">Todos os projetos</option>' + db.projects.map(project => '<option value="' + project.id + '">' + escapeHtml(project.name) + '</option>').join("");
    if (db.projects.some(project => project.id === current)) select.value = current;
  }
  function filteredTasks() {
    const query = taskSearch.trim().toLowerCase();
    const projectId = $("#taskProjectFilter").value;
    const priority = $("#taskPriorityFilter").value;
    const status = $("#taskStatusFilter").value;
    return db.tasks.filter(task => {
      const project = getProject(task.projectId);
      const searchable = (task.title + " " + task.description + " " + task.assignee + " " + (project ? project.name : "")).toLowerCase();
      return (!query || searchable.includes(query)) && (!projectId || task.projectId === projectId) && (!priority || task.priority === priority) && (!status || task.status === status);
    });
  }
  function taskPriorityClass(priority) { return "priority-" + slug(priority); }
  function renderTaskCard(task) {
    const project = getProject(task.projectId);
    const delta = dateDiff(task.dueDate);
    const dueClass = delta !== null && delta < 0 && task.status !== "Concluído" ? "overdue" : "";
    const dueText = !task.dueDate ? "Sem prazo" : delta < 0 && task.status !== "Concluído" ? "Atrasada · " + formatDate(task.dueDate) : delta === 0 ? "Hoje" : formatDate(task.dueDate);
    return '<article class="task-card" draggable="true" data-task-card="' + task.id + '" data-action="edit-task" data-id="' + task.id + '"><p class="task-card-title">' + escapeHtml(task.title) + '</p>' + (task.description ? '<p class="task-card-description">' + escapeHtml(task.description) + '</p>' : '') + '<span class="task-card-project">' + escapeHtml(project ? project.name : "Sem projeto") + '</span><div class="task-card-bottom"><span class="priority-pill ' + taskPriorityClass(task.priority) + '">' + escapeHtml(task.priority) + '</span><span class="task-due ' + dueClass + '">' + dueText + '</span><span class="task-assignee" title="' + escapeHtml(task.assignee || "Sem responsável") + '">' + escapeHtml(initials(task.assignee)) + '</span></div></article>';
  }
  function renderTasks() {
    populateTaskProjectFilter();
    const list = filteredTasks();
    $("#tasksResultCount").textContent = list.length + (list.length === 1 ? " demanda" : " demandas");
    $("#kanbanBoard").hidden = taskMode !== "board";
    $("#taskList").hidden = taskMode !== "list";
    $$(".view-switch-button").forEach(button => button.classList.toggle("active", button.dataset.taskMode === taskMode));
    if (taskMode === "board") {
      $("#kanbanBoard").innerHTML = STATUSES.map(status => {
        const items = list.filter(task => task.status === status);
        return '<section class="kanban-column" data-status="' + status + '"><div class="kanban-column-heading"><div class="column-title"><span class="column-dot" style="background:' + STATUS_COLORS[status] + '"></span>' + status + '</div><span class="column-count">' + items.length + '</span></div><div class="kanban-cards">' + (items.length ? items.map(renderTaskCard).join("") : '<div class="empty-kanban">Solte uma demanda aqui</div>') + '</div></section>';
      }).join("");
    } else {
      $("#taskList").innerHTML = list.length ? '<table class="list-table"><thead><tr><th>DEMANDA</th><th>PROJETO</th><th>STATUS</th><th>PRIORIDADE</th><th>PRAZO</th><th>RESPONSÁVEL</th></tr></thead><tbody>' + list.map(task => {
        const project = getProject(task.projectId);
        return '<tr data-action="edit-task" data-id="' + task.id + '"><td><span class="table-task-title">' + escapeHtml(task.title) + '</span></td><td><span class="table-project">' + escapeHtml(project ? project.name : "Sem projeto") + '</span></td><td><span class="status-pill" style="background:#f1f3f8;color:' + STATUS_COLORS[task.status] + '">' + escapeHtml(task.status) + '</span></td><td><span class="priority-pill ' + taskPriorityClass(task.priority) + '">' + escapeHtml(task.priority) + '</span></td><td>' + formatDate(task.dueDate) + '</td><td>' + escapeHtml(task.assignee || "—") + '</td></tr>';
      }).join("") + '</tbody></table>' : '<div class="empty-state"><div class="empty-icon">☷</div><strong>Nenhuma demanda encontrada</strong><p>Ajuste os filtros ou crie uma nova demanda.</p><button class="button button-primary" data-action="new-task">＋ Nova demanda</button></div>';
    }
    updateNavigationCounts();
  }

  function projectOptions(selected) {
    return '<option value="">Sem projeto vinculado</option>' + db.projects.map(project => '<option value="' + project.id + '"' + (project.id === selected ? " selected" : "") + '>' + escapeHtml(project.name) + '</option>').join("");
  }
  function openModal(kind, id, presetProjectId) {
    const editing = Boolean(id);
    const project = editing && kind === "project" ? getProject(id) : null;
    const task = editing && kind === "task" ? db.tasks.find(item => item.id === id) : null;
    if (editing && !project && !task) return;
    $("#modalTitle").textContent = kind === "project" ? (editing ? "Editar projeto" : "Novo projeto") : (editing ? "Editar demanda" : "Nova demanda");
    $("#modalDescription").textContent = kind === "project" ? "Defina as informações principais e acompanhe a evolução." : "Registre a atividade, defina uma prioridade e organize o próximo passo.";
    let form = "";
    if (kind === "project") {
      form = '<form id="entityForm" data-kind="project" data-id="' + (project ? project.id : "") + '"><div class="form-grid">' +
        field("Nome do projeto",'<input name="name" required maxlength="90" placeholder="Ex.: Painel de Indicadores" value="' + escapeHtml(project ? project.name : "") + '">',true) +
        field("Área",'<select name="type">' + PROJECT_TYPES.map(type => '<option' + (project && project.type === type ? " selected" : "") + '>' + type + '</option>').join("") + '</select>') +
        field("Status",'<select name="status">' + ["Ativo","Pausado","Concluído"].map(status => '<option' + (project && project.status === status ? " selected" : "") + '>' + status + '</option>').join("") + '</select>') +
        field("Responsável",'<input name="owner" maxlength="60" placeholder="Pessoa ou equipe" value="' + escapeHtml(project ? project.owner : "") + '">') +
        field("Data de início",'<input type="date" name="startDate" value="' + escapeHtml(project ? project.startDate : localDate()) + '">') +
        field("Prazo previsto",'<input type="date" name="endDate" value="' + escapeHtml(project ? project.endDate : "") + '">') +
        field("Descrição",'<textarea name="description" maxlength="500" placeholder="Qual é o objetivo deste projeto?">' + escapeHtml(project ? project.description : "") + '</textarea>',true) +
        field("Cor de identificação",'<div class="color-control"><input type="color" name="color" value="' + escapeHtml(project ? project.color : PROJECT_COLORS[db.projects.length % PROJECT_COLORS.length]) + '"><span class="form-help">Use uma cor para identificar o projeto.</span></div>',true) +
        '</div>' + modalActions(kind, editing) + '</form>';
    } else {
      form = '<form id="entityForm" data-kind="task" data-id="' + (task ? task.id : "") + '"><div class="form-grid">' +
        field("Título da demanda",'<input name="title" required maxlength="120" placeholder="Ex.: Validar indicadores do painel" value="' + escapeHtml(task ? task.title : "") + '">',true) +
        field("Projeto",'<select name="projectId">' + projectOptions(task ? task.projectId : presetProjectId) + '</select>',true) +
        field("Status",'<select name="status">' + STATUSES.map(status => '<option' + (task && task.status === status ? " selected" : "") + '>' + status + '</option>').join("") + '</select>') +
        field("Prioridade",'<select name="priority">' + PRIORITIES.map(priority => '<option' + ((task ? task.priority : "Média") === priority ? " selected" : "") + '>' + priority + '</option>').join("") + '</select>') +
        field("Responsável",'<input name="assignee" maxlength="60" placeholder="Pessoa ou equipe" value="' + escapeHtml(task ? task.assignee : "") + '">') +
        field("Prazo",'<input type="date" name="dueDate" value="' + escapeHtml(task ? task.dueDate : "") + '">') +
        field("Descrição",'<textarea name="description" maxlength="1000" placeholder="Detalhes, critérios de aceite ou próximos passos...">' + escapeHtml(task ? task.description : "") + '</textarea>',true) +
        '</div>' + modalActions(kind, editing) + '</form>';
    }
    $("#modalContent").innerHTML = form;
    $("#modalBackdrop").hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => { const first = $("#entityForm input:not([type=color]), #entityForm textarea"); if (first) first.focus(); }, 30);
  }
  function field(label, control, full) {
    return '<div class="form-field' + (full ? ' full' : '') + '"><label>' + label + '</label>' + control + '</div>';
  }
  function modalActions(kind, editing) {
    return '<div class="modal-actions">' + (editing ? '<button type="button" class="button button-danger" data-action="delete-from-modal" data-kind="' + kind + '">Excluir</button>' : '<span class="form-help">* Campos obrigatórios</span>') + '<div class="modal-actions-right"><button type="button" class="button button-secondary" data-close-modal>Cancelar</button><button type="submit" class="button button-primary">' + (editing ? "Salvar alterações" : "Criar " + (kind === "project" ? "projeto" : "demanda")) + '</button></div></div>';
  }
  function closeModal() {
    $("#modalBackdrop").hidden = true;
    $("#modalContent").innerHTML = "";
    document.body.style.overflow = "";
  }
  function saveEntity(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const kind = form.dataset.kind;
    const id = form.dataset.id;
    if (kind === "project") {
      const existing = id ? getProject(id) : null;
      const value = {id:id || uid(),name:data.name.trim(),description:data.description.trim(),type:data.type,owner:data.owner.trim(),status:data.status,color:data.color,startDate:data.startDate,endDate:data.endDate,createdAt:existing ? existing.createdAt : Date.now()};
      if (existing) Object.assign(existing,value); else db.projects.unshift(value);
      showToast(existing ? "Projeto atualizado com sucesso." : "Projeto criado com sucesso.");
    } else {
      const existing = id ? db.tasks.find(item => item.id === id) : null;
      const value = {id:id || uid(),projectId:data.projectId || "",title:data.title.trim(),description:data.description.trim(),status:data.status,priority:data.priority,assignee:data.assignee.trim(),dueDate:data.dueDate,createdAt:existing ? existing.createdAt : Date.now()};
      if (existing) Object.assign(existing,value); else db.tasks.unshift(value);
      showToast(existing ? "Demanda atualizada com sucesso." : "Demanda criada com sucesso.");
    }
    saveData();
    closeModal();
    renderAll();
  }
  function deleteProject(id) {
    const project = getProject(id);
    if (!project) return;
    const count = getProjectTasks(id).length;
    const message = count ? 'Excluir "' + project.name + '"? As ' + count + ' demanda(s) vinculada(s) serão mantidas sem projeto.' : 'Excluir "' + project.name + '"?';
    if (!window.confirm(message)) return;
    db.projects = db.projects.filter(item => item.id !== id);
    db.tasks.forEach(task => { if (task.projectId === id) task.projectId = ""; });
    saveData();
    closeModal();
    renderAll();
    showToast("Projeto excluído. As demandas foram preservadas.");
  }
  function deleteTask(id) {
    const task = db.tasks.find(item => item.id === id);
    if (!task || !window.confirm('Excluir a demanda "' + task.title + '"?')) return;
    db.tasks = db.tasks.filter(item => item.id !== id);
    saveData();
    closeModal();
    renderAll();
    showToast("Demanda excluída.");
  }
  function renderAll() {
    updateNavigationCounts();
    if (activeView === "dashboard") renderDashboard();
    if (activeView === "projects") renderProjects();
    if (activeView === "tasks") renderTasks();
  }
  function exportBackup() {
    const payload = {app:"FlowProject",version:1,exportedAt:new Date().toISOString(),data:db};
    const blob = new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "flowproject-backup-" + localDate() + ".json";
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    showToast("Backup exportado.");
  }
  function importBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(reader.result);
        const incoming = parsed.data || parsed;
        if (!incoming || !Array.isArray(incoming.projects) || !Array.isArray(incoming.tasks)) throw new Error("Estrutura inválida");
        if (!window.confirm("A importação substituirá os dados atuais deste navegador. Deseja continuar?")) return;
        db = {version:1,projects:incoming.projects,tasks:incoming.tasks};
        saveData();
        renderAll();
        showToast("Backup importado com sucesso.");
      } catch (error) {
        showToast("Arquivo inválido. Selecione um backup do FlowProject.");
      } finally {
        $("#importFile").value = "";
      }
    };
    reader.onerror = () => showToast("Não foi possível ler o arquivo.");
    reader.readAsText(file);
  }
  function handleAction(target) {
    const action = target.dataset.action;
    const id = target.dataset.id;
    if (action === "new-project") openModal("project");
    if (action === "new-task") openModal("task");
    if (action === "edit-project") openModal("project",id);
    if (action === "edit-task") openModal("task",id);
    if (action === "delete-project") deleteProject(id);
    if (action === "delete-task") deleteTask(id);
    if (action === "project-demands") {
      $("#taskProjectFilter").value = id;
      setView("tasks");
      $("#taskProjectFilter").value = id;
      renderTasks();
    }
    if (action === "delete-from-modal") {
      const form = $("#entityForm");
      if (form.dataset.kind === "project") deleteProject(form.dataset.id);
      else deleteTask(form.dataset.id);
    }
  }
  function setupDragAndDrop() {
    document.addEventListener("dragstart", event => {
      const card = event.target.closest("[data-task-card]");
      if (!card) return;
      event.dataTransfer.setData("text/plain",card.dataset.id);
      event.dataTransfer.effectAllowed = "move";
    });
    document.addEventListener("dragover", event => {
      const column = event.target.closest(".kanban-column");
      if (!column) return;
      event.preventDefault();
      column.classList.add("drop-target");
    });
    document.addEventListener("dragleave", event => {
      const column = event.target.closest(".kanban-column");
      if (column && !column.contains(event.relatedTarget)) column.classList.remove("drop-target");
    });
    document.addEventListener("drop", event => {
      const column = event.target.closest(".kanban-column");
      if (!column) return;
      event.preventDefault();
      column.classList.remove("drop-target");
      const task = db.tasks.find(item => item.id === event.dataTransfer.getData("text/plain"));
      const nextStatus = column.dataset.status;
      if (task && STATUSES.includes(nextStatus) && task.status !== nextStatus) {
        task.status = nextStatus;
        saveData();
        renderTasks();
        showToast("Demanda movida para " + nextStatus + ".");
      }
    });
  }

  document.addEventListener("click", event => {
    const nav = event.target.closest("[data-nav]");
    if (nav) { event.preventDefault(); setView(nav.dataset.nav); return; }
    const action = event.target.closest("[data-action]");
    if (action) { handleAction(action); return; }
    if (event.target.closest("[data-close-modal]")) closeModal();
    if (event.target === $("#modalBackdrop")) closeModal();
    const mode = event.target.closest("[data-task-mode]");
    if (mode) { taskMode = mode.dataset.taskMode; renderTasks(); }
  });
  document.addEventListener("submit", event => {
    if (event.target && event.target.id === "entityForm") {
      event.preventDefault();
      if (!event.target.reportValidity()) return;
      saveEntity(event.target);
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("#modalBackdrop").hidden) closeModal();
  });
  $("#projectSearch").addEventListener("input", event => { projectSearch = event.target.value; renderProjects(); });
  ["projectStatusFilter","projectTypeFilter"].forEach(id => $("#" + id).addEventListener("change",renderProjects));
  $("#taskSearch").addEventListener("input", event => { taskSearch = event.target.value; renderTasks(); });
  ["taskProjectFilter","taskPriorityFilter","taskStatusFilter"].forEach(id => $("#" + id).addEventListener("change",renderTasks));
  $("#exportButton").addEventListener("click",exportBackup);
  $("#importButton").addEventListener("click",() => $("#importFile").click());
  $("#importFile").addEventListener("change",event => importBackup(event.target.files[0]));

  $("#todayLabel").textContent = new Date().toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"long"}).replace(".","");
  updateNavigationCounts();
  renderDashboard();
  setupDragAndDrop();
})();