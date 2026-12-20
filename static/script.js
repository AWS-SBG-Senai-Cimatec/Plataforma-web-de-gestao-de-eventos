/* =========================================================
                  Projeto Gestão de Eventos
   Abas: Home | Inscritos | Check-in | Certificados | Relatórios | Configurações
   ========================================================= */

// ---------- Dados ----------
const STORAGE_KEY = 'aws-events-manager-v1';

const DEFAULT_ATTENDEES = [
    { id: 1001, name: "Ana Paula Silva",  cpf: "123.456.789-00", email: "anapsilva@email.com",       company: "AWS",            sector: "Comunidades",  status: "Confirmado" },
    { id: 1002, name: "Bruno Costa",      cpf: "234.567.890-11", email: "brunocosta@cloud.br",       company: "Tech Solutions", sector: "Engenharia",   status: "Pendente" },
    { id: 1003, name: "Carlos Mendes",    cpf: "345.678.901-22", email: "carlos.mendes@globex.com",  company: "Globex",         sector: "Infraestrutura", status: "Confirmado" },
    { id: 1004, name: "Daniela Rocha",    cpf: "456.789.012-33", email: "daniela.rocha@dev.io",      company: "DevStudio",      sector: "Produto",      status: "Pendente" },
    { id: 1005, name: "Eduardo Lima",     cpf: "567.890.123-44", email: "eduardo.lima@nimbus.com.br", company: "Nimbus Cloud",  sector: "Dados",        status: "Confirmado" },
    { id: 1006, name: "Fernanda Alves",   cpf: "678.901.234-55", email: "fernanda.alves@datahub.io", company: "DataHub",        sector: "Analytics",    status: "Pendente" },
    { id: 1007, name: "Gustavo Pereira",  cpf: "789.012.345-66", email: "gustavo.pereira@secureops.com", company: "SecureOps",  sector: "Segurança",    status: "Confirmado" },
    { id: 1008, name: "Helena Martins",   cpf: "890.123.456-77", email: "helena.martins@aws.com",    company: "AWS",            sector: "Eventos",      status: "Pendente" }
];

// ---------- Datas (sempre ISO "AAAA-MM-DD" no horário local, sem problemas de fuso) ----------
function toISO(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function fromISO(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
function addDaysISO(iso, n) { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); }
function todayISO() { return toISO(new Date()); }
function diffDays(aIso, bIso) { return Math.round((fromISO(aIso) - fromISO(bIso)) / 86400000); }

// Eventos. Campos: date = início, endDate = término (opcional), format = Presencial | Online | Híbrido,
// draft = true marca rascunho (não publicado). A situação (Agendado / Em andamento / Concluído)
// é calculada pela data; só o "Rascunho" é manual.
// Os 3 primeiros têm data fixa (usados nos certificados). Os demais são exemplos relativos a HOJE,
// para sempre haver eventos em andamento e próximos; troque por datas fixas ou por sua API.
const _hoje = todayISO();
const _em = (n) => addDaysISO(_hoje, n);

const EVENTS = [
    {
        id: 'tech-immersion',
        name: 'AWS re:Invent 2024 - Tech Immersion Day',
        date: '2024-11-20', endDate: '2024-11-20', time: '08:00',
        format: 'Híbrido', location: 'Las Vegas, NV & Online',
        hours: 8, enrolled: 1240, checkins: 842, draft: false,
        topics: 'serviços e inovação na nuvem AWS, incluindo IA generativa, DevOps avançado e segurança de dados'
    },
    {
        id: 'genai-workshop',
        name: 'AWS re:Invent 2024 - Workshop de IA Generativa',
        date: '2024-11-21', endDate: '2024-11-21', time: '09:00',
        format: 'Presencial', location: 'Las Vegas, NV',
        hours: 6, enrolled: 420, checkins: 388, draft: false,
        topics: 'Amazon Bedrock, agentes de IA, RAG e boas práticas para levar aplicações de IA generativa à produção'
    },
    {
        id: 'security-devops',
        name: 'AWS re:Invent 2024 - Security & DevOps Summit',
        date: '2024-11-22', endDate: '2024-11-22', time: '10:00',
        format: 'Online', location: 'Online (Virtual)',
        hours: 4, enrolled: 960, checkins: 611, draft: false,
        topics: 'segurança em nuvem, infraestrutura como código e pipelines de CI/CD na AWS'
    },
    {
        id: 'builders-iot',
        name: 'AWS Builders Day - IoT',
        date: _em(-1), endDate: _em(1), time: '08:30',
        format: 'Híbrido', location: 'São Paulo, SP & Online',
        hours: 12, enrolled: 540, checkins: 318, draft: false,
        topics: 'AWS IoT Core, edge computing e integração de dispositivos com serviços em nuvem'
    },
    {
        id: 'summit-sp',
        name: 'AWS Summit São Paulo',
        date: _em(5), endDate: _em(5), time: '09:00',
        format: 'Presencial', location: 'Transamerica Expo, São Paulo, SP',
        hours: 12, enrolled: 3150, checkins: 0, draft: false,
        topics: 'novidades da AWS, casos de clientes brasileiros e trilhas técnicas de arquitetura, dados e IA'
    },
    {
        id: 'finops-workshop',
        name: 'Workshop FinOps na Nuvem',
        date: _em(12), endDate: _em(12), time: '19:00',
        format: 'Online', location: 'Online (Virtual)',
        hours: 3, enrolled: 210, checkins: 0, draft: false,
        topics: 'controle de custos, Savings Plans e cultura FinOps em ambientes AWS'
    },
    {
        id: 'cloud-women',
        name: 'AWS Cloud Women Meetup',
        date: _em(12), endDate: _em(12), time: '14:00',
        format: 'Presencial', location: 'Rio de Janeiro, RJ',
        hours: 4, enrolled: 120, checkins: 0, draft: false,
        topics: 'carreira em nuvem, mentoria e experiências da comunidade'
    },
    {
        id: 'security-bootcamp',
        name: 'Security Bootcamp AWS',
        date: _em(19), endDate: _em(20), time: '09:00',
        format: 'Online', location: 'Online (Virtual)',
        hours: 16, enrolled: 380, checkins: 0, draft: false,
        topics: 'IAM, GuardDuty, proteção de dados e resposta a incidentes na AWS'
    },
    {
        id: 'devops-day',
        name: 'AWS DevOps Day',
        date: _em(33), endDate: _em(33), time: '09:00',
        format: 'Presencial', location: 'Belo Horizonte, MG',
        hours: 8, enrolled: 260, checkins: 0, draft: false,
        topics: 'CI/CD, observabilidade e infraestrutura como código'
    },
    {
        id: 'community-day',
        name: 'AWS Community Day - Serverless Edition',
        date: _em(50), endDate: _em(50), time: '10:00',
        format: 'Online', location: 'Online (Virtual)',
        hours: 6, enrolled: 0, checkins: 0, draft: true,
        topics: 'Lambda, Step Functions, EventBridge e arquiteturas orientadas a eventos'
    },
    {
        id: 'ia-meetup',
        name: 'Meetup IA Generativa na AWS',
        date: _em(-20), endDate: _em(-20), time: '18:30',
        format: 'Presencial', location: 'Curitiba, PR',
        hours: 3, enrolled: 150, checkins: 132, draft: false,
        topics: 'Amazon Bedrock na prática e casos de uso corporativos'
    }
];

// Cada aba define: título da página, item ativo no menu superior e botão ativo na barra lateral
const TAB_META = {
    home:          { title: 'AWS Events Manager | Home',                 nav: 'home',          rail: null },
    geral:         { title: 'AWS Events Manager | Meus Eventos',         nav: 'geral',         rail: 'geral', sub: 'Gestão e monitoramento de eventos AWS' },
    inscritos:     { title: 'AWS Events Manager | Gestão de Inscritos',  nav: 'inscritos',     rail: null },
    checkin:       { title: 'AWS Events Manager | Check-in Presencial',  nav: 'checkin',       rail: null },
    certificados:  { title: 'AWS Events Manager | Emissão de Certificados',   nav: 'relatorios',    rail: 'certificados' },
    eventos:       { title: 'AWS Events Manager | Eventos',              nav: 'eventos',       rail: 'eventos' },
    calendario:    { title: 'AWS Events Manager | Calendário',           nav: 'calendario',    rail: 'calendario' },
    relatorios:    { title: 'AWS Events Manager | Relatórios',           nav: 'relatorios',    rail: 'relatorios' },
    configuracoes: { title: 'AWS Events Manager | Configurações',        nav: 'configuracoes', rail: null }
};

// ---------- Configurações (valores padrão e persistência) ----------
const SETTINGS_KEY = 'aws-events-settings-v1';

const DEFAULT_SETTINGS = {
    profile: { name: 'Raphael Leão', role: 'Administrador', email: '', phone: '', company: 'AWS', sector: 'Eventos', avatar: '' },
    ui: { theme: 'dark', language: 'pt-BR', hud: '100', text: '16', accent: 'orange', density: 'comfortable', highContrast: false, reduceMotion: false, bgEffects: true },
    event: { name: 'AWS re:Invent 2024 - Tech Immersion', location: 'Las Vegas, NV', mode: 'Presencial', start: '2024-12-02', end: '2024-12-06', timezone: 'America/Sao_Paulo', capacity: 500, registrationOpen: true, checkinEnabled: true },
    email: {
        sender: 'suporte.eventos@aws.com',
        subject: 'Confirmação de Inscrição',
        template: 'Olá, {nome}!\n\nSua inscrição no evento {evento} foi confirmada.\n\nData: {data}\nLocal: {local}\n\nNo dia, informe o seu CPF no credenciamento para fazer o check-in.\n\nAté lá!\nEquipe de Eventos',
        copyToOrganizer: false
    },
    cert: { prefix: 'AWS-2024-', hours: 8, useDefaultHours: false, sign1Name: 'Ricardo Almeida', sign1Role: 'Diretor de Eventos, AWS Americas', sign2Name: 'Paulo Henrique', sign2Role: 'Coordenador Técnico', qr: true },
    notif: { toasts: true, duration: 4, position: 'right', sound: false, newAttendee: true, checkin: true, feedback: true },
    security: { maskCpf: false, maskEmail: false, confirmDelete: true }
};

// main = cor no tema escuro e botões; soft = texto de destaque no escuro; light = texto de destaque no claro; on = texto sobre a cor
const ACCENTS = {
    orange: { main: '#ff9900', soft: '#fb923c', light: '#c2410c', on: '#111827' },
    blue:   { main: '#3b82f6', soft: '#60a5fa', light: '#1d4ed8', on: '#ffffff' },
    green:  { main: '#22c55e', soft: '#4ade80', light: '#15803d', on: '#052e16' },
    purple: { main: '#8b5cf6', soft: '#a78bfa', light: '#6d28d9', on: '#ffffff' },
    pink:   { main: '#ec4899', soft: '#f472b6', light: '#be185d', on: '#ffffff' }
};

const clone = (obj) => JSON.parse(JSON.stringify(obj));

// Mescla o que veio salvo com os padrões, aceitando só chaves conhecidas e do mesmo tipo
function deepMerge(base, extra) {
    const out = {};
    for (const key of Object.keys(base)) {
        const b = base[key];
        const e = extra && typeof extra === 'object' ? extra[key] : undefined;
        if (b && typeof b === 'object' && !Array.isArray(b)) out[key] = deepMerge(b, e);
        else out[key] = typeof e === typeof b ? e : b;
    }
    return out;
}

function loadSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) return deepMerge(DEFAULT_SETTINGS, JSON.parse(raw));
    } catch (e) { /* ignora: usa o padrão */ }
    return clone(DEFAULT_SETTINGS);
}

function persistSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignora */ }
}

function resolveTheme(theme) {
    if (theme === 'auto') return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    return theme === 'light' ? 'light' : 'dark';
}

let settings = loadSettings();
let draft = clone(settings);

let attendees = loadAttendees();
let editingId = null;

const FEEDBACK_KEY = 'aws-events-feedback-v1';
let feedbacks = loadFeedbacks();

// ---------- Utilitários ----------
const $ = (id) => document.getElementById(id);

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
}

function normalize(text) {
    return String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function onlyDigits(text) {
    return String(text).replace(/\D/g, '');
}

function maskCPF(value) {
    let v = onlyDigits(value).slice(0, 11);
    v = v.replace(/(\d{3})(\d)/, '$1.$2');
    v = v.replace(/(\d{3})(\d)/, '$1.$2');
    v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    return v;
}

// Formatador automático de CPF (usado nos campos via oninput)
function formatCPF(input) {
    input.value = maskCPF(input.value);
}

function formatDateBR(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
}

function refreshIcons() {
    if (window.lucide) lucide.createIcons();
}

function toast(message, type = 'info', force = false) {
    // Erros sempre aparecem; os demais respeitam a opção "Exibir avisos"
    if (!force && type !== 'error' && !settings.notif.toasts) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon = type === 'ok' ? 'circle-check' : type === 'error' ? 'circle-alert' : 'info';
    el.innerHTML = `<i data-lucide="${icon}" class="w-4 h-4 shrink-0"></i><span>${esc(message)}</span>`;
    $('toast-area').appendChild(el);
    refreshIcons();
    if (settings.notif.sound) playBeep(type);
    setTimeout(() => el.remove(), settings.notif.duration * 1000);
}

// ---------- Persistência (localStorage, com fallback em memória) ----------
function loadAttendees() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const data = JSON.parse(raw);
            if (Array.isArray(data)) return data;
        }
    } catch (e) { /* ignora: usa dados de exemplo */ }
    return DEFAULT_ATTENDEES.map((a) => ({ ...a }));
}

function saveAttendees() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(attendees)); } catch (e) { /* ignora */ }
}

function resetData() {
    if (!confirm('Restaurar a lista de inscritos de exemplo? As alterações feitas serão perdidas.')) return;
    attendees = DEFAULT_ATTENDEES.map((a) => ({ ...a }));
    editingId = null;
    saveAttendees();
    renderTable();
    populateCertificatesDropdown();
    toast('Dados de exemplo restaurados.', 'ok');
}

// ---------- Navegação entre abas ----------
function switchTab(tabId) {
    const meta = TAB_META[tabId];
    if (!meta) return;

    // Saindo da aba Configurações com alterações pendentes: descarta a pré-visualização
    if (document.body.dataset.tab === 'configuracoes' && tabId !== 'configuracoes' && isDirty()) {
        discardSettings(true);
        toast('Alterações não salvas foram descartadas.', 'info', true);
    }

    editingId = null;
    toggleAddPopover(false);
    toggleReportsPanel(false);

    // Antes o código buscava #tab-home (inexistente) e quebrava aqui, antes de marcar o menu como ativo
    const section = $(meta.placeholder ? 'tab-placeholder' : `tab-${tabId}`);
    if (!section) return;

    document.querySelectorAll('.tab-content').forEach((s) => s.classList.add('hidden'));
    section.classList.remove('hidden');
    document.body.dataset.tab = tabId;

    $('page-title').textContent = meta.title;
    document.title = `${meta.title} - ${settings.event.name}`;

    document.querySelectorAll('.top-link, .hdr-icon-btn').forEach((b) => b.classList.toggle('active', b.dataset.nav === meta.nav));
    document.querySelectorAll('.rail-btn').forEach((b) => b.classList.toggle('active', b.dataset.rail === meta.rail));
    document.body.dataset.rail = meta.rail ? 'on' : 'off';
    // Barra lateral: Visão geral / Eventos / Calendário (grupo "main"); Relatórios / Certificados mantêm o grupo "docs"
    document.body.dataset.railGroup = ['geral', 'eventos', 'calendario'].includes(meta.rail) ? 'main' : 'docs';
    $('page-sub').textContent = meta.sub || '';
    $('page-sub').classList.toggle('hidden', !meta.sub);

    if (meta.placeholder) $('placeholder-name').textContent = meta.placeholder;
    if (tabId === 'inscritos') renderTable();
    if (tabId === 'configuracoes') openConfigTab();
    if (tabId === 'certificados') populateCertificatesDropdown();
    if (tabId === 'geral') renderGeral();
    if (tabId === 'eventos') renderEvents();
    if (tabId === 'calendario') renderCalendar();
    if (tabId === 'home') startHero(); else stopHero();
    if (tabId === 'checkin') setTimeout(() => $('checkin-cpf').focus(), 0);

    window.scrollTo({ top: 0 });
}

// =========================================================
// ABA INSCRITOS
// =========================================================
function onSearch() {
    editingId = null; // evita perder campos em edição ao filtrar
    renderTable();
}

function actionButtons(a, editing) {
    const confirmed = a.status === 'Confirmado';
    return `
        <button type="button" onclick="startEdit(${a.id})" class="btn-row ${editing ? 'is-editing' : ''}">
            <i data-lucide="pencil"></i> Editar
        </button>
        <button type="button" onclick="openCertificate(${a.id})" class="btn-cert ${confirmed ? '' : 'is-disabled'}"
                title="${confirmed ? 'Emitir certificado' : 'Faça o check-in para liberar o certificado'}">
            <i data-lucide="file-check"></i> Certificado
        </button>`;
}

function displayCpf(cpf) {
    if (!settings.security.maskCpf) return cpf;
    const d = onlyDigits(cpf);
    return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : '***';
}

function displayEmail(email) {
    if (!settings.security.maskEmail) return email;
    const [local, domain] = String(email).split('@');
    return domain ? `${local[0] || ''}***@${domain}` : '***';
}

function rowView(a) {
    const confirmed = a.status === 'Confirmado';
    return `
        <tr>
            <td class="font-mono text-slate-300">${a.id}</td>
            <td>
                <div class="font-medium text-slate-50">${esc(a.name)}</div>
                <div class="text-[11px] font-mono text-slate-500">${esc(displayCpf(a.cpf))}</div>
            </td>
            <td class="text-slate-300">${esc(displayEmail(a.email))}</td>
            <td class="text-slate-200">
                ${esc(a.company)}
                ${a.sector ? `<div class="text-[11px] text-slate-500">${esc(a.sector)}</div>` : ''}
            </td>
            <td><span class="${confirmed ? 'status-ok' : 'status-pending'}">${esc(a.status)}</span></td>
            <td class="text-right whitespace-nowrap">${actionButtons(a, false)}</td>
        </tr>`;
}

function rowEdit(a) {
    return `
        <tr class="row-editing">
            <td class="font-mono text-slate-300 align-top pt-5">${a.id}</td>
            <td>
                <div class="edit-box">
                    <input type="text" id="edit-name" class="field" value="${esc(a.name)}" placeholder="Nome completo">
                    <input type="text" id="edit-cpf" class="field mt-2 font-mono" value="${esc(a.cpf)}" maxlength="14" inputmode="numeric" oninput="formatCPF(this)" placeholder="000.000.000-00">
                    <div class="flex items-center gap-1 mt-3">
                        <button type="button" class="btn-save" onclick="saveEdit(${a.id})">Salvar</button>
                        <button type="button" class="btn-ghost" onclick="cancelEdit()">Cancelar</button>
                        <button type="button" class="btn-danger ml-auto" onclick="deleteAttendee(${a.id})">Excluir</button>
                    </div>
                </div>
            </td>
            <td class="align-top pt-4"><input type="email" id="edit-email" class="field" value="${esc(a.email)}" placeholder="E-mail"></td>
            <td class="align-top pt-4">
                <input type="text" id="edit-company" class="field" value="${esc(a.company)}" placeholder="Empresa">
                <input type="text" id="edit-sector" class="field mt-2" value="${esc(a.sector || '')}" placeholder="Setor">
            </td>
            <td class="align-top pt-4">
                <select id="edit-status" class="field">
                    <option value="Pendente" ${a.status === 'Pendente' ? 'selected' : ''}>Pendente</option>
                    <option value="Confirmado" ${a.status === 'Confirmado' ? 'selected' : ''}>Confirmado</option>
                </select>
            </td>
            <td class="text-right whitespace-nowrap align-top pt-4">${actionButtons(a, true)}</td>
        </tr>`;
}

function renderTable() {
    const query = normalize($('search-input').value.trim());
    const filtered = attendees.filter((a) =>
        normalize(`${a.name} ${a.email} ${a.company} ${a.sector || ''} ${a.cpf}`).includes(query)
    );

    const tbody = $('attendees-table-body');
    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-slate-400 !py-10">Nenhum inscrito encontrado.</td></tr>`;
    } else {
        tbody.innerHTML = filtered.map((a) => (a.id === editingId ? rowEdit(a) : rowView(a))).join('');
    }

    const present = attendees.filter((a) => a.status === 'Confirmado').length;
    $('table-summary').textContent =
        `${attendees.length} inscritos • ${present} confirmados • ${attendees.length - present} pendentes`;

    refreshIcons();
}

// Validação compartilhada por "adicionar" e "editar"
function validateAttendee(d, ignoreId) {
    if (!d.name.trim()) return 'Informe o nome completo.';
    if (onlyDigits(d.cpf).length !== 11) return 'Informe um CPF com 11 dígitos.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return 'Informe um e-mail válido.';
    if (!d.company.trim()) return 'Informe a empresa.';
    const duplicate = attendees.some((a) => a.id !== ignoreId && onlyDigits(a.cpf) === onlyDigits(d.cpf));
    if (duplicate) return 'Já existe um inscrito com este CPF.';
    return null;
}

// --- Adicionar ---
function toggleAddPopover(force) {
    const pop = $('add-popover');
    if (!pop) return;
    const open = typeof force === 'boolean' ? force : pop.classList.contains('hidden');
    pop.classList.toggle('hidden', !open);
    if (open) {
        editingId = null;
        renderTable();
        $('add-name').focus();
    }
}

function handleAddAttendee(event) {
    event.preventDefault();
    if (!settings.event.registrationOpen) { toast('As inscrições estão encerradas. Reabra em Configurações > Sistema.', 'error'); return; }
    if (attendees.length >= settings.event.capacity) { toast(`Capacidade máxima de ${settings.event.capacity} inscritos atingida.`, 'error'); return; }
    const data = {
        name: $('add-name').value,
        cpf: $('add-cpf').value,
        email: $('add-email').value,
        company: $('add-company').value,
        sector: $('add-sector').value
    };
    const error = validateAttendee(data, null);
    if (error) { toast(error, 'error'); return; }

    const newId = attendees.length ? Math.max(...attendees.map((a) => a.id)) + 1 : 1001;
    attendees.push({
        id: newId,
        name: data.name.trim(),
        cpf: maskCPF(data.cpf),
        email: data.email.trim(),
        company: data.company.trim(),
        sector: data.sector.trim(),
        status: 'Pendente'
    });
    saveAttendees();

    $('add-popover').reset();
    toggleAddPopover(false);
    $('search-input').value = '';
    renderTable();
    populateCertificatesDropdown();
    if (settings.notif.newAttendee) toast(`${data.name.trim()} foi adicionado(a) à lista.`, 'ok');
}

// --- Editar (na própria linha) ---
function startEdit(id) {
    editingId = id;
    renderTable();
    const input = $('edit-name');
    if (input) { input.focus(); input.select(); }
}

function cancelEdit() {
    editingId = null;
    renderTable();
}

function saveEdit(id) {
    const data = {
        name: $('edit-name').value,
        cpf: $('edit-cpf').value,
        email: $('edit-email').value,
        company: $('edit-company').value,
        sector: $('edit-sector').value
    };
    const error = validateAttendee(data, id);
    if (error) { toast(error, 'error'); return; }

    const index = attendees.findIndex((a) => a.id === id);
    if (index === -1) return;
    attendees[index] = {
        id,
        name: data.name.trim(),
        cpf: maskCPF(data.cpf),
        email: data.email.trim(),
        company: data.company.trim(),
        sector: data.sector.trim(),
        status: $('edit-status').value
    };
    saveAttendees();
    editingId = null;
    renderTable();
    populateCertificatesDropdown();
    toast('Inscrito atualizado.', 'ok');
}

function deleteAttendee(id) {
    const a = attendees.find((x) => x.id === id);
    if (!a) return;
    if (settings.security.confirmDelete && !confirm(`Remover ${a.name} da lista de inscritos?`)) return;
    attendees = attendees.filter((x) => x.id !== id);
    saveAttendees();
    editingId = null;
    renderTable();
    populateCertificatesDropdown();
    toast('Inscrito removido.', 'ok');
}

// Enter salva, Esc cancela durante a edição
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        toggleAddPopover(false);
        toggleReportsPanel(false);
        if (editingId !== null) cancelEdit();
    }
    if (e.key === 'Enter' && editingId !== null && e.target.closest && e.target.closest('.row-editing') && e.target.tagName === 'INPUT') {
        e.preventDefault();
        saveEdit(editingId);
    }
});

// Clique fora fecha o pop-up de "Adicionar"
document.addEventListener('click', (e) => {
    const wrapper = $('add-wrapper');
    if (wrapper && !wrapper.contains(e.target)) toggleAddPopover(false);
});

// =========================================================
// ABA CHECK-IN
// =========================================================
function showCheckinAlert(type, html) {
    const box = $('checkin-alert');
    box.className = `alert-box alert-${type}`;
    box.innerHTML = html;
    refreshIcons();
}

function handleCheckIn(event) {
    event.preventDefault();
    const input = $('checkin-cpf');
    const digits = onlyDigits(input.value);

    if (!settings.event.checkinEnabled) {
        showCheckinAlert('error', `<i data-lucide="circle-alert" class="w-5 h-5 shrink-0"></i><span>O check-in está desabilitado. Ative em Configurações > Sistema.</span>`);
        return;
    }

    if (digits.length !== 11) {
        showCheckinAlert('error', `<i data-lucide="circle-alert" class="w-5 h-5 shrink-0"></i><span>Informe um CPF com 11 dígitos.</span>`);
        input.focus();
        return;
    }

    const attendee = attendees.find((a) => onlyDigits(a.cpf) === digits);

    if (!attendee) {
        showCheckinAlert('error', `<i data-lucide="circle-alert" class="w-5 h-5 shrink-0"></i><span>CPF não encontrado na lista de inscritos.</span>`);
    } else if (attendee.status === 'Confirmado') {
        showCheckinAlert('info', `<i data-lucide="info" class="w-5 h-5 shrink-0"></i><span>A presença de <strong>${esc(attendee.name)}</strong> já estava confirmada.</span>`);
    } else {
        attendee.status = 'Confirmado';
        saveAttendees();
        showCheckinAlert('success', `<i data-lucide="circle-check" class="w-5 h-5 shrink-0"></i><span>Presença confirmada com sucesso para <strong>${esc(attendee.name)}</strong>!</span>`);
        renderTable();
        populateCertificatesDropdown();
        if (settings.notif.checkin) toast(`Check-in registrado: ${attendee.name}.`, 'ok');
    }

    input.value = '';
    input.focus();
}

function cancelCheckIn() {
    $('checkin-cpf').value = '';
    $('checkin-alert').className = 'alert-box hidden';
    switchTab('inscritos');
}

// =========================================================
// ABA CERTIFICADOS
// =========================================================
function getSelectedEvent() {
    return EVENTS.find((e) => e.id === $('cert-event-select').value) || EVENTS[0];
}

function getSelectedAttendee() {
    const id = $('cert-participant-select').value;
    return attendees.find((a) => String(a.id) === id && a.status === 'Confirmado') || null;
}

function initCertificateForm() {
    const select = $('cert-event-select');
    select.innerHTML = startedEvents().map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('');
    onEventChange();
}

// Ao trocar de evento, preenche data e tópicos (continuam editáveis)
function onEventChange() {
    const ev = getSelectedEvent();
    $('cert-date').value = ev.date;
    $('cert-topics').value = ev.topics;
    updateCertificatePreview();
}

// Lista só os confirmados; o campo de busca filtra a lista
function populateCertificatesDropdown(preferId) {
    const select = $('cert-participant-select');
    const previous = preferId !== undefined ? String(preferId) : select.value;
    const query = normalize($('cert-search').value.trim());

    const confirmed = attendees.filter((a) => a.status === 'Confirmado');
    const matches = confirmed.filter((a) => normalize(`${a.name} ${a.company} ${a.cpf}`).includes(query));

    if (matches.length === 0) {
        select.innerHTML = `<option value="">${confirmed.length === 0 ? 'Nenhum participante confirmado' : 'Nenhum resultado'}</option>`;
    } else {
        select.innerHTML = matches
            .map((a) => `<option value="${a.id}">${esc(a.name)} (${esc(a.company)})</option>`)
            .join('');
        if (matches.some((a) => String(a.id) === previous)) select.value = previous;
    }
    updateCertificatePreview();
}

function buildCertificateId(attendee, isoDate) {
    const datePart = (isoDate || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
    return `${settings.cert.prefix}${datePart}${String(attendee.id).padStart(6, '0')}`;
}

function renderQR(text) {
    const img = $('preview-qr');
    if (!text || typeof qrcode !== 'function') {
        img.removeAttribute('src');
        img.style.visibility = 'hidden';
        return;
    }
    try {
        if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) {
            qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
        }
        const qr = qrcode(0, 'M');
        qr.addData(text);
        qr.make();
        img.src = qr.createDataURL(4, 0);
        img.style.visibility = 'visible';
    } catch (e) {
        img.style.visibility = 'hidden';
    }
}

function updateCertificatePreview() {
    const attendee = getSelectedAttendee();
    const ev = getSelectedEvent();
    const isoDate = $('cert-date').value;
    const dateBR = formatDateBR(isoDate);
    const topics = $('cert-topics').value.trim();

    $('preview-participant-name').textContent = attendee ? attendee.name : 'Nome do Participante';
    $('preview-event-name').textContent = ev.name;
    $('preview-date').textContent = dateBR || '--/--/----';
    $('preview-topics').textContent = topics || 'os temas do evento';
    $('preview-hours').textContent = settings.cert.useDefaultHours ? settings.cert.hours : ev.hours;

    if (attendee) {
        const certId = buildCertificateId(attendee, isoDate);
        $('preview-cert-id').textContent = certId;
        renderQR(`Certificado ${certId} | ${attendee.name} | ${ev.name} | ${dateBR}`);
    } else {
        $('preview-cert-id').textContent = '—';
        renderQR('');
    }
    $('preview-cert-date').textContent = dateBR || '—';
}

function emitCertificate() {
    const attendee = getSelectedAttendee();
    if (!attendee) { toast('Selecione um participante com presença confirmada.', 'error'); return; }
    updateCertificatePreview();
    $('certificate-print-area').scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast(`Certificado emitido para ${attendee.name} (ID ${buildCertificateId(attendee, $('cert-date').value)}).`, 'ok');
}

// "Baixar PDF": abre a impressão já configurada; é só escolher "Salvar como PDF"
function downloadPDF() {
    const attendee = getSelectedAttendee();
    if (!attendee) { toast('Selecione um participante com presença confirmada.', 'error'); return; }
    updateCertificatePreview();

    const originalTitle = document.title;
    document.title = `Certificado - ${attendee.name}`; // vira o nome sugerido do arquivo
    const restore = () => { document.title = originalTitle; window.removeEventListener('afterprint', restore); };
    window.addEventListener('afterprint', restore);
    window.print();
}

// Botão "Certificado" da tabela de inscritos
function openCertificate(id) {
    const attendee = attendees.find((a) => a.id === id);
    if (!attendee) return;
    if (attendee.status !== 'Confirmado') {
        toast(`${attendee.name} ainda não fez check-in. Confirme a presença para liberar o certificado.`, 'error');
        return;
    }
    $('cert-search').value = '';
    switchTab('certificados');
    populateCertificatesDropdown(id);
}

// =========================================================
// ABA RELATÓRIOS (feedback lido pelo administrador após o evento)
// =========================================================
function loadFeedbacks() {
    try {
        const raw = localStorage.getItem(FEEDBACK_KEY);
        if (raw) {
            const data = JSON.parse(raw);
            if (Array.isArray(data)) return data;
        }
    } catch (e) { /* ignora: começa sem feedbacks */ }
    return [];
}

function saveFeedbacks() {
    try { localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedbacks)); } catch (e) { /* ignora */ }
}

function initFeedback() {
    $('fb-event').innerHTML = startedEvents().map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('');
    updateFeedbackCounter();
    renderFeedbackList();
}

function updateFeedbackCounter() {
    $('fb-counter').textContent = `${$('fb-message').value.length}/1000`;
}

function handleFeedbackSubmit(event) {
    event.preventDefault();
    const message = $('fb-message').value.trim();
    if (!message) {
        toast('Escreva seu feedback antes de enviar.', 'error');
        $('fb-message').focus();
        return;
    }
    const ev = EVENTS.find((e) => e.id === $('fb-event').value) || EVENTS[0];
    feedbacks.push({
        id: feedbacks.length ? Math.max(...feedbacks.map((f) => f.id)) + 1 : 1,
        eventId: ev.id,
        eventName: ev.name,
        author: $('fb-author').value.trim(),
        message,
        createdAt: new Date().toISOString()
    });
    saveFeedbacks();

    $('feedback-form').reset();
    updateFeedbackCounter();
    renderFeedbackList();
    if (settings.notif.feedback) toast('Feedback enviado. O administrador poderá lê-lo após o evento.', 'ok');
}

function renderFeedbackList() {
    const list = [...feedbacks].sort((a, b) => b.id - a.id); // mais recentes primeiro
    $('reports-count').textContent = list.length;
    $('reports-count').classList.toggle('hidden', list.length === 0);
    $('reports-panel-title').textContent = `Feedbacks recebidos (${list.length})`;

    $('reports-list').innerHTML = list.length === 0
        ? `<div class="fb-empty"><i data-lucide="inbox"></i>Nenhum feedback enviado ainda.</div>`
        : list.map((f) => {
            const when = new Date(f.createdAt).toLocaleString(settings.ui.language, { dateStyle: 'short', timeStyle: 'short' });
            return `
            <article class="fb-item">
                <div class="fb-event">${esc(f.eventName)}</div>
                <p class="fb-msg">${esc(f.message)}</p>
                <div class="fb-meta">${esc(f.author || 'Anônimo')} • ${esc(when)}</div>
            </article>`;
        }).join('');
    refreshIcons();
}

function toggleReportsPanel(force) {
    const panel = $('reports-panel');
    if (!panel) return;
    const open = typeof force === 'boolean' ? force : panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !open);
    $('reports-toggle').setAttribute('aria-expanded', String(open));
    $('reports-toggle-label').textContent = open ? 'Fechar relatórios' : 'Abrir relatórios';
    if (open) renderFeedbackList();
}

// =========================================================
// ABA HOME (carrossel de eventos passados)
// Para usar fotos reais, salve os arquivos na pasta img/ com os nomes abaixo
// (ou troque os caminhos). Sem a imagem, o degradê da slide aparece no lugar.
// =========================================================
const HOME_SLIDES = [
    { img: 'img/reinvent-2024.jpg', title: 'AWS re:Invent 2024', meta: 'Las Vegas • 2 a 6 de dezembro de 2024',   tint: 'linear-gradient(135deg,#1e1b4b,#4338ca 55%,#ff9900)' },
    { img: 'img/reinvent-2023.jpg', title: 'AWS re:Invent 2023', meta: 'Las Vegas • 27 de novembro a 1 de dezembro de 2023', tint: 'linear-gradient(135deg,#0c4a6e,#0ea5e9 55%,#6366f1)' },
    { img: 'img/reinvent-2022.jpg', title: 'AWS re:Invent 2022', meta: 'Las Vegas • novembro e dezembro de 2022', tint: 'linear-gradient(135deg,#312e81,#7c3aed 55%,#fb923c)' },
    { img: 'img/summit-sao-paulo.jpg', title: 'AWS Summit São Paulo', meta: 'Evento anual da AWS no Brasil',   tint: 'linear-gradient(135deg,#064e3b,#10b981 55%,#38bdf8)' }
];

let heroIndex = 0;
let heroTimer = null;

function initHome() {
    $('hero-slides').innerHTML = HOME_SLIDES.map((s, i) =>
        `<div class="hero-slide" style="background-image:url('${s.img}'),${s.tint}" aria-hidden="${i !== 0}"></div>`
    ).join('');
    $('hero-dots').innerHTML = HOME_SLIDES.map((s, i) =>
        `<button type="button" class="hero-dot" onclick="goToSlide(${i})" aria-label="Ir para ${esc(s.title)}"></button>`
    ).join('');
    showSlide(0);
}

function showSlide(i) {
    const n = HOME_SLIDES.length;
    heroIndex = (i + n) % n;
    document.querySelectorAll('.hero-slide').forEach((el, k) => {
        el.classList.toggle('is-active', k === heroIndex);
        el.setAttribute('aria-hidden', k !== heroIndex);
    });
    document.querySelectorAll('.hero-dot').forEach((el, k) => el.classList.toggle('is-active', k === heroIndex));
    $('hero-caption-title').textContent = HOME_SLIDES[heroIndex].title;
    $('hero-caption-meta').textContent = HOME_SLIDES[heroIndex].meta;
}

function goToSlide(i) { showSlide(i); startHero(); }

function startHero() {
    stopHero();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || settings.ui.reduceMotion) return;
    heroTimer = setInterval(() => showSlide(heroIndex + 1), 5500);
}

function stopHero() { clearInterval(heroTimer); heroTimer = null; }

// =========================================================
// ABA CONFIGURAÇÕES
// Rascunho (draft) é editado no formulário; "Salvar" confirma.
// Opções visuais (tema, tamanhos, cor) são pré-visualizadas ao vivo.
// =========================================================
const PANE_SECTIONS = {
    sistema: ['ui', 'event'], perfil: ['profile'], email: ['email'],
    certificado: ['cert'], notificacoes: ['notif'], seguranca: ['security']
};

function applyUI(ui) {
    const root = document.documentElement;
    const theme = resolveTheme(ui.theme);
    const acc = ACCENTS[ui.accent] || ACCENTS.orange;

    root.dataset.theme = theme;
    root.dataset.contrast = ui.highContrast ? 'high' : 'normal';
    root.dataset.motion = ui.reduceMotion ? 'reduce' : 'normal';
    root.dataset.fx = ui.bgEffects ? 'on' : 'off';
    root.dataset.density = ui.density;
    root.lang = ui.language;
    root.style.fontSize = `${ui.text}px`;
    root.style.setProperty('--hud-zoom', String(Number(ui.hud) / 100));
    root.style.setProperty('--aws-orange', acc.main);
    root.style.setProperty('--aws-orange-soft', theme === 'light' ? acc.light : acc.soft);
    root.style.setProperty('--on-accent', acc.on);

    if (ui.reduceMotion) stopHero();
    else if (document.body.dataset.tab === 'home') startHero();
}

function currentUI() {
    return (document.body.dataset.tab === 'configuracoes' ? draft : settings).ui;
}

function shortName(full) {
    const parts = String(full).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'Usuário';
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

function initials(full) {
    const parts = String(full).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function fillAvatar(el, profile) {
    if (profile.avatar) {
        el.innerHTML = `<img src="${esc(profile.avatar)}" alt="" class="w-full h-full object-cover">`;
    } else {
        el.textContent = initials(profile.name);
    }
}

function applyProfile(p) {
    fillAvatar($('user-avatar'), p);
    $('user-name').textContent = shortName(p.name);
    $('user-role').textContent = p.role;
}

function applyCertificateSettings() {
    const c = settings.cert;
    $('sig1-name').textContent = c.sign1Name;
    $('sig1-role').textContent = c.sign1Role;
    $('sig2-name').textContent = c.sign2Name;
    $('sig2-role').textContent = c.sign2Role;
    $('certificate-print-area').classList.toggle('no-qr', !c.qr);
}

function applyToastPosition() {
    $('toast-area').dataset.pos = settings.notif.position;
}

function applyAll() {
    applyUI(settings.ui);
    applyProfile(settings.profile);
    applyCertificateSettings();
    applyToastPosition();
}

// ---------- Formulário <-> rascunho ----------
const getPath = (obj, path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);
function setPath(obj, path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    keys.reduce((o, k) => o[k], obj)[last] = value;
}

function loadForm() {
    document.querySelectorAll('#cfg-panel [data-cfg]').forEach((el) => {
        const v = getPath(draft, el.dataset.cfg);
        if (el.type === 'checkbox') el.checked = !!v;
        else if (el.type === 'radio') el.checked = String(v) === el.value;
        else el.value = v ?? '';
    });
    refreshProfileCard();
    refreshDirty();
    if (!$('cfg-mail-preview').classList.contains('hidden')) renderMailPreview();
}

function onCfgInput(e) {
    const el = e.target.closest('[data-cfg]');
    if (!el) return;
    if (el.type === 'radio' && !el.checked) return;

    let value;
    if (el.type === 'checkbox') value = el.checked;
    else if (el.dataset.type === 'number') value = el.value === '' ? '' : Number(el.value);
    else value = el.value;
    setPath(draft, el.dataset.cfg, value);

    if (el.dataset.cfg.startsWith('ui.')) applyUI(draft.ui);
    if (el.dataset.cfg.startsWith('profile.')) refreshProfileCard();
    if (!$('cfg-mail-preview').classList.contains('hidden')) renderMailPreview();
    refreshDirty();
}

function isDirty() {
    return JSON.stringify(draft) !== JSON.stringify(settings);
}

function refreshDirty() {
    const dirty = isDirty();
    $('cfg-dirty').classList.toggle('hidden', !dirty);
    // Rodapé (Salvar / Descartar) só aparece enquanto houver alterações pendentes
    $('cfg-footer').classList.toggle('is-clean', !dirty);
    document.querySelectorAll('.cfg-tab').forEach((tab) => {
        const changed = PANE_SECTIONS[tab.dataset.cfgTab].some(
            (s) => JSON.stringify(draft[s]) !== JSON.stringify(settings[s])
        );
        tab.classList.toggle('changed', changed);
    });
}

function showCfgPane(name) {
    document.querySelectorAll('.cfg-pane').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== name));
    document.querySelectorAll('.cfg-tab').forEach((t) => {
        const on = t.dataset.cfgTab === name;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
    });
}

function openSettings(pane) {
    switchTab('configuracoes');
    if (pane) showCfgPane(pane);
}

// Chamado pelo switchTab ao entrar na aba
function openConfigTab() {
    draft = clone(settings);
    loadForm();
    refreshIcons();
}

// ---------- Perfil ----------
function refreshProfileCard() {
    fillAvatar($('cfg-avatar'), draft.profile);
    $('cfg-profile-name').textContent = draft.profile.name || 'Seu nome';
    $('cfg-profile-role').textContent = [draft.profile.role, draft.profile.company].filter(Boolean).join(' • ');
}

function handleAvatarFile(input) {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast('Escolha um arquivo de imagem.', 'error'); return; }
    if (file.size > 8 * 1024 * 1024) { toast('A imagem deve ter até 8 MB.', 'error'); return; }

    const reader = new FileReader();
    reader.onload = () => {
        const img = new Image();
        img.onload = () => {
            // Recorta o centro em quadrado e reduz, para caber no armazenamento local
            const size = 160;
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = size;
            const side = Math.min(img.width, img.height);
            canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
            draft.profile.avatar = canvas.toDataURL('image/jpeg', 0.85);
            refreshProfileCard();
            refreshDirty();
        };
        img.onerror = () => toast('Não foi possível ler a imagem.', 'error');
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
}

function removeAvatar() {
    draft.profile.avatar = '';
    refreshProfileCard();
    refreshDirty();
}

// ---------- E-mail: modelo e pré-visualização ----------
function renderTemplate(tpl, vars) {
    return String(tpl).replace(/\{(nome|evento|data|local)\}/g, (_, k) => vars[k]);
}

function renderMailPreview() {
    const box = $('cfg-mail-preview');
    const vars = {
        nome: 'Ana Paula Silva',
        evento: draft.event.name,
        data: formatDateBR(draft.event.start) || '--/--/----',
        local: draft.event.location || 'a definir'
    };
    box.innerHTML = `
        <div class="text-xs text-muted mb-2">
            <div><strong>De:</strong> ${esc(draft.email.sender)}</div>
            <div><strong>Para:</strong> anapsilva@email.com</div>
            <div><strong>Assunto:</strong> ${esc(renderTemplate(draft.email.subject, vars))}</div>
        </div>
        <div>${esc(renderTemplate(draft.email.template, vars))}</div>`;
}

function toggleMailPreview() {
    const box = $('cfg-mail-preview');
    box.classList.toggle('hidden');
    if (!box.classList.contains('hidden')) renderMailPreview();
}

function insertTemplateVar(token) {
    const ta = $('cfg-mail-template');
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    ta.setRangeText(token, start, end, 'end');
    ta.focus();
    draft.email.template = ta.value;
    if (!$('cfg-mail-preview').classList.contains('hidden')) renderMailPreview();
    refreshDirty();
}

// ---------- Notificações ----------
function testNotification() {
    // Usa o rascunho atual para o usuário ouvir/ver como ficará
    const backup = settings.notif;
    settings.notif = draft.notif;
    applyToastPosition();
    toast('Assim os avisos vão aparecer.', 'ok', true);
    settings.notif = backup;
}

let audioCtx = null;
function playBeep(type) {
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = type === 'error' ? 220 : type === 'ok' ? 880 : 660;
        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.18);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    } catch (e) { /* sem áudio disponível */ }
}

// ---------- Salvar / descartar / restaurar ----------
function trimSettings(s) {
    ['profile', 'event', 'email', 'cert'].forEach((sec) => {
        Object.keys(s[sec]).forEach((k) => {
            if (typeof s[sec][k] === 'string' && k !== 'avatar') {
                s[sec][k] = k === 'template' ? s[sec][k].trimEnd() : s[sec][k].trim();
            }
        });
    });
    return s;
}

function validateSettings(s) {
    const mailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const fail = (pane, field, message) => ({ pane, field, message });

    if (!s.profile.name.trim()) return fail('perfil', 'profile.name', 'Informe o seu nome.');
    if (s.profile.email.trim() && !mailRx.test(s.profile.email.trim())) return fail('perfil', 'profile.email', 'O e-mail do perfil é inválido.');
    if (!s.event.name.trim()) return fail('sistema', 'event.name', 'Informe o nome do evento principal.');
    if (s.event.start && s.event.end && s.event.end < s.event.start) return fail('sistema', 'event.end', 'A data de término deve ser igual ou posterior à de início.');
    if (!Number.isInteger(s.event.capacity) || s.event.capacity < 1 || s.event.capacity > 100000) return fail('sistema', 'event.capacity', 'A capacidade deve ser um número inteiro entre 1 e 100.000.');
    if (!mailRx.test(s.email.sender.trim())) return fail('email', 'email.sender', 'Informe um e-mail de remetente válido.');
    if (!s.email.subject.trim()) return fail('email', 'email.subject', 'Informe o assunto padrão.');
    if (!s.email.template.trim()) return fail('email', 'email.template', 'O modelo de e-mail não pode ficar vazio.');
    if (!/^[A-Za-z0-9_-]{0,20}$/.test(s.cert.prefix.trim())) return fail('certificado', 'cert.prefix', 'Use no prefixo só letras, números, hífen e sublinhado (até 20 caracteres).');
    if (!Number.isInteger(s.cert.hours) || s.cert.hours < 1 || s.cert.hours > 99) return fail('certificado', 'cert.hours', 'A carga horária deve ser um número inteiro entre 1 e 99.');
    return null;
}

function saveSettings(event) {
    event.preventDefault();
    const candidate = trimSettings(clone(draft));
    const problem = validateSettings(candidate);
    if (problem) {
        showCfgPane(problem.pane);
        const el = document.querySelector(`[data-cfg="${problem.field}"]`);
        if (el) el.focus();
        toast(problem.message, 'error');
        return;
    }

    settings = candidate;
    draft = clone(settings);
    persistSettings();
    applyAll();
    loadForm();

    // Atualiza as telas que dependem das opções
    $('page-title').textContent = TAB_META.configuracoes.title;
    document.title = `${TAB_META.configuracoes.title} - ${settings.event.name}`;
    renderTable();
    updateCertificatePreview();
    toast('Configurações salvas com sucesso.', 'ok', true);
}

function discardSettings(silent = false) {
    draft = clone(settings);
    applyUI(settings.ui);
    loadForm();
    if (!silent) toast('Alterações descartadas.', 'info', true);
}

function resetSettings() {
    if (!confirm('Restaurar todas as configurações para o padrão? Você ainda precisará clicar em Salvar Alterações.')) return;
    draft = clone(DEFAULT_SETTINGS);
    applyUI(draft.ui);
    loadForm();
    toast('Padrões carregados. Clique em Salvar Alterações para confirmar.', 'info', true);
}

function clearAllData() {
    if (!confirm('Apagar inscritos, feedbacks e configurações deste navegador? Esta ação não pode ser desfeita.')) return;
    try {
        [STORAGE_KEY, FEEDBACK_KEY, SETTINGS_KEY, CUSTOM_KEY].forEach((k) => localStorage.removeItem(k));
    } catch (e) { /* ignora */ }
    location.reload();
}

// ---------- Exportar / importar ----------
function downloadFile(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportAttendeesCSV() {
    const cell = (v) => {
        let t = String(v ?? '');
        if (/^[=+\-@]/.test(t)) t = `'${t}`; // evita execução de fórmulas no Excel
        return `"${t.replace(/"/g, '""')}"`;
    };
    const rows = [['ID', 'Nome', 'CPF', 'E-mail', 'Empresa', 'Setor', 'Status']]
        .concat(attendees.map((a) => [a.id, a.name, a.cpf, a.email, a.company, a.sector || '', a.status]));
    const csv = '\uFEFF' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
    downloadFile('inscritos.csv', csv, 'text/csv;charset=utf-8');
    toast(`${attendees.length} inscritos exportados.`, 'ok');
}

function exportSettings() {
    downloadFile('configuracoes-eventos.json', JSON.stringify(settings, null, 2), 'application/json');
    toast('Configurações exportadas.', 'ok');
}

function importSettings(input) {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const merged = deepMerge(DEFAULT_SETTINGS, JSON.parse(reader.result));
            draft = merged;
            applyUI(draft.ui);
            loadForm();
            toast('Configurações importadas. Revise e clique em Salvar Alterações.', 'info', true);
        } catch (e) {
            toast('Arquivo inválido. Use um JSON exportado por esta tela.', 'error');
        }
    };
    reader.readAsText(file);
}

function initSettings() {
    applyAll();
    const panel = $('cfg-panel');
    panel.addEventListener('input', onCfgInput);
    panel.addEventListener('change', onCfgInput);
    // No tema "automático", acompanha o sistema operacional
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyUI(currentUI()));
}

// =========================================================
// ABA EVENTOS e ABA CALENDÁRIO
// =========================================================
const STATUS_META = {
    'Em andamento': { key: 'andamento' },
    'Agendado':     { key: 'agendado' },
    'Rascunho':     { key: 'rascunho' },
    'Concluído':    { key: 'concluido' }
};
const STATUS_ORDER = ['Em andamento', 'Agendado', 'Rascunho', 'Concluído'];
const FORMAT_ORDER = ['Presencial', 'Online', 'Híbrido'];

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const uiLang = () => settings.ui.language;

function eventEnd(e) { return e.endDate || e.date; }

function eventStatus(e) {
    if (e.draft) return 'Rascunho';
    const t = todayISO();
    if (t < e.date) return 'Agendado';
    if (t <= eventEnd(e)) return 'Em andamento';
    return 'Concluído';
}

// Certificados e feedback só fazem sentido para eventos que já começaram
function startedEvents() {
    const list = EVENTS.filter((e) => ['Em andamento', 'Concluído'].includes(eventStatus(e)));
    return list.length ? list : EVENTS;
}

function dateRangeText(e) {
    const end = eventEnd(e);
    return end === e.date ? formatDateBR(e.date) : `${formatDateBR(e.date)} a ${formatDateBR(end)}`;
}

function relativeLabel(e) {
    const t = todayISO();
    const status = eventStatus(e);
    if (status === 'Em andamento') return 'Acontecendo agora';
    if (e.date > t) {
        const n = diffDays(e.date, t);
        return n === 1 ? 'Amanhã' : `Em ${n} dias`;
    }
    const n = diffDays(t, eventEnd(e));
    return n === 1 ? 'Ontem' : `Há ${n} dias`;
}

// "Mais próximo": em andamento, depois os próximos (do mais perto ao mais longe), depois os já realizados (do mais recente)
function nearKey(e) {
    const t = todayISO();
    if (e.date <= t && t <= eventEnd(e)) return [0, 0];
    if (e.date > t) return [1, diffDays(e.date, t)];
    return [2, diffDays(t, eventEnd(e))];
}
const EV_SORTERS = {
    near: (a, b) => { const [ga, da] = nearKey(a), [gb, db] = nearKey(b); return ga - gb || da - db || a.name.localeCompare(b.name, 'pt-BR'); },
    asc:  (a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, 'pt-BR'),
    desc: (a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name, 'pt-BR'),
    name: (a, b) => a.name.localeCompare(b.name, 'pt-BR')
};

// ---------- Lista de eventos ----------
const evState = { format: 'all', status: 'all' };

function setEvFilter(kind, value) {
    evState[kind] = value;
    renderEvents();
    const chip = document.querySelector(`[data-chip="${kind}:${value}"]`);
    if (chip) chip.focus(); // mantém o foco no filtro após redesenhar (teclado)
}

function clearEvFilters() {
    evState.format = 'all';
    evState.status = 'all';
    $('ev-search').value = '';
    renderEvents();
}

function chipHTML(kind, value, label, count) {
    const active = evState[kind] === value;
    return `<button type="button" class="chip-filter ${active ? 'is-active' : ''}" data-chip="${kind}:${esc(value)}"
                aria-pressed="${active}" onclick="setEvFilter('${kind}','${value}')">${esc(label)} <b>${count}</b></button>`;
}

function eventRow(e) {
    const status = eventStatus(e);
    const key = STATUS_META[status].key;
    const s = fromISO(e.date);
    const nf = new Intl.NumberFormat(uiLang());
    const mon = s.toLocaleDateString(uiLang(), { month: 'short' }).replace('.', '').toUpperCase();

    let stats;
    if (e.draft) stats = 'Rascunho • não publicado';
    else if (status === 'Agendado') stats = `${nf.format(e.enrolled)} inscritos`;
    else stats = `${nf.format(e.enrolled)} inscritos • ${nf.format(e.checkins)} check-ins`;

    return `
    <li class="ev-item st-${key} ${status === 'Concluído' ? 'is-past' : ''}">
        <div class="ev-date" aria-hidden="true">
            <span class="ev-day">${s.getDate()}</span>
            <span class="ev-mon">${esc(mon)}</span>
            <span class="ev-year">${s.getFullYear()}</span>
        </div>
        <div class="ev-main">
            <h3 class="ev-title">${esc(e.name)}</h3>
            <div class="ev-meta">
                <span><i data-lucide="calendar"></i>${esc(dateRangeText(e))}</span>
                <span><i data-lucide="clock"></i>${esc(e.time)} • ${e.hours}h</span>
                <span><i data-lucide="map-pin"></i>${esc(e.location)}</span>
            </div>
            <div class="ev-meta">
                <span><i data-lucide="users"></i>${esc(stats)}</span>
                <span class="ev-rel">${esc(relativeLabel(e))}</span>
            </div>
        </div>
        <div class="ev-side">
            <div class="ev-badges">
                <span class="badge badge-format">${esc(e.format)}</span>
                <span class="badge badge-status">${esc(status)}</span>
            </div>
            <button type="button" class="btn-row" onclick="showInCalendar('${e.id}')">
                <i data-lucide="calendar-days"></i> Ver no calendário
            </button>
        </div>
    </li>`;
}

function renderEvents() {
    const q = normalize($('ev-search').value.trim());
    const sortKey = $('ev-sort').value;
    const bySearch = EVENTS.filter((e) => normalize(`${e.name} ${e.location} ${e.format}`).includes(q));
    const okFormat = (e) => evState.format === 'all' || e.format === evState.format;
    const okStatus = (e) => evState.status === 'all' || eventStatus(e) === evState.status;

    // Contagem de cada filtro considera a busca e o outro filtro ativo
    const fBase = bySearch.filter(okStatus);
    $('ev-format-chips').innerHTML =
        chipHTML('format', 'all', 'Todos', fBase.length) +
        FORMAT_ORDER.map((f) => chipHTML('format', f, f, fBase.filter((e) => e.format === f).length)).join('');

    const sBase = bySearch.filter(okFormat);
    $('ev-status-chips').innerHTML =
        chipHTML('status', 'all', 'Todos', sBase.length) +
        STATUS_ORDER.map((st) => chipHTML('status', st, st, sBase.filter((e) => eventStatus(e) === st).length)).join('');

    const list = bySearch.filter((e) => okFormat(e) && okStatus(e)).sort(EV_SORTERS[sortKey] || EV_SORTERS.near);

    $('ev-summary').textContent = `${list.length} de ${EVENTS.length} eventos` +
        (sortKey === 'near' ? ' • ordem: em andamento, próximos e depois os já realizados' : '');

    $('ev-list').innerHTML = list.length
        ? list.map(eventRow).join('')
        : `<li class="ev-empty"><i data-lucide="calendar-x"></i><p>Nenhum evento encontrado com esses filtros.</p>
               <button type="button" class="btn-outline !w-auto mt-3" onclick="clearEvFilters()">Limpar filtros</button></li>`;
    refreshIcons();
}

// ---------- Calendário ----------
let calYear, calMonth, calSelected;

function initCalendar() {
    const t = new Date();
    calYear = t.getFullYear();
    calMonth = t.getMonth();
    calSelected = todayISO();
}

// { 'AAAA-MM-DD': [eventos] } incluindo todos os dias de eventos com mais de um dia
function eventsByDate() {
    const map = {};
    EVENTS.forEach((e) => {
        const end = eventEnd(e);
        let d = e.date, guard = 0;
        while (d <= end && guard++ < 400) {
            (map[d] = map[d] || []).push(e);
            d = addDaysISO(d, 1);
        }
    });
    Object.values(map).forEach((arr) => arr.sort((a, b) => a.time.localeCompare(b.time)));
    return map;
}

function shiftMonth(delta) {
    const d = new Date(calYear, calMonth + delta, 1);
    calYear = d.getFullYear();
    calMonth = d.getMonth();
    if (calSelected) {
        const sel = fromISO(calSelected);
        if (sel.getFullYear() !== calYear || sel.getMonth() !== calMonth) calSelected = null;
    }
    renderCalendar();
}

function goToToday() {
    initCalendar();
    renderCalendar();
}

function selectCalDay(iso) {
    const d = fromISO(iso);
    calYear = d.getFullYear();
    calMonth = d.getMonth();
    calSelected = iso;
    renderCalendar();
    const cell = document.querySelector('.cal-cell.is-selected');
    if (cell) cell.focus();
}

// Botão "Ver no calendário" da lista
function showInCalendar(id) {
    const e = EVENTS.find((x) => x.id === id);
    if (!e) return;
    const t = todayISO();
    const day = e.date <= t && t <= eventEnd(e) ? t : e.date; // em andamento: abre em hoje
    const d = fromISO(day);
    calYear = d.getFullYear();
    calMonth = d.getMonth();
    calSelected = day;
    switchTab('calendario');
}

function statusBadge(status) {
    return `<span class="badge badge-status st-${STATUS_META[status].key}">${esc(status)}</span>`;
}

function calEventCard(e) {
    const status = eventStatus(e);
    return `
    <article class="cal-ev st-${STATUS_META[status].key}">
        <h4>${esc(e.name)}</h4>
        <div class="ev-meta">
            <span><i data-lucide="clock"></i>${esc(e.time)} • ${e.hours}h</span>
            <span><i data-lucide="map-pin"></i>${esc(e.location)}</span>
        </div>
        <div class="ev-badges mt-2">
            <span class="badge badge-format">${esc(e.format)}</span>${statusBadge(status)}
        </div>
    </article>`;
}

function renderCalendar() {
    if (calYear === undefined) initCalendar();
    const lang = uiLang();
    const map = eventsByDate();
    const today = todayISO();

    $('cal-title').textContent = cap(new Date(calYear, calMonth, 1).toLocaleDateString(lang, { month: 'long', year: 'numeric' }));

    // Dias da semana (começa no domingo; 01/01/2023 foi um domingo)
    $('cal-weekdays').innerHTML = Array.from({ length: 7 }, (_, i) =>
        `<span>${esc(cap(new Date(2023, 0, 1 + i).toLocaleDateString(lang, { weekday: 'short' }).replace('.', '')))}</span>`
    ).join('');

    // Sempre 6 semanas (42 dias) para a altura não "pular" entre os meses
    const offset = new Date(calYear, calMonth, 1).getDay();
    let cells = '';
    for (let i = 0; i < 42; i++) {
        const d = new Date(calYear, calMonth, 1 - offset + i);
        const iso = toISO(d);
        const evs = map[iso] || [];
        const out = d.getMonth() !== calMonth;
        const label = d.toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }) +
            (evs.length ? `, ${evs.length} ${evs.length === 1 ? 'evento' : 'eventos'}` : ', sem eventos');
        const pills = evs.slice(0, 2).map((e) =>
            `<span class="cal-pill st-${STATUS_META[eventStatus(e)].key}" title="${esc(e.name)}">${esc(e.name)}</span>`).join('');
        const more = evs.length > 2 ? `<span class="cal-more">+${evs.length - 2} mais</span>` : '';
        const dots = evs.map((e) => `<i class="st-${STATUS_META[eventStatus(e)].key}"></i>`).join('');

        cells += `
        <button type="button" class="cal-cell ${out ? 'is-out' : ''} ${iso === today ? 'is-today' : ''} ${iso === calSelected ? 'is-selected' : ''} ${evs.length ? 'has-events' : ''}"
                onclick="selectCalDay('${iso}')" aria-label="${esc(label)}" aria-pressed="${iso === calSelected}">
            <span class="cal-num">${d.getDate()}</span>
            ${evs.length ? `<span class="cal-pills">${pills}${more}</span><span class="cal-dots">${dots}</span>` : ''}
        </button>`;
    }
    $('cal-grid').innerHTML = cells;

    $('cal-legend').innerHTML = STATUS_ORDER.map((st) =>
        `<span class="st-${STATUS_META[st].key}"><i></i>${esc(st)}</span>`).join('');

    // Painel: eventos do dia selecionado
    if (calSelected) {
        const evs = map[calSelected] || [];
        $('cal-day-title').textContent = cap(fromISO(calSelected).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' }));
        $('cal-day-list').innerHTML = evs.length
            ? `<div class="space-y-3">${evs.map(calEventCard).join('')}</div>`
            : `<p class="cal-empty">Nenhum evento neste dia.</p>`;
    } else {
        $('cal-day-title').textContent = 'Selecione um dia';
        $('cal-day-list').innerHTML = `<p class="cal-empty">Clique em um dia do calendário para ver os eventos.</p>`;
    }

    // Painel: lista do mês exibido
    const mStart = toISO(new Date(calYear, calMonth, 1));
    const mEnd = toISO(new Date(calYear, calMonth + 1, 0));
    const inMonth = EVENTS.filter((e) => e.date <= mEnd && eventEnd(e) >= mStart).sort(EV_SORTERS.asc);
    $('cal-month-title').textContent = `Neste mês (${inMonth.length})`;
    $('cal-month-list').innerHTML = inMonth.length
        ? inMonth.map((e) => {
            const first = e.date < mStart ? mStart : e.date;
            return `<button type="button" class="cal-mini st-${STATUS_META[eventStatus(e)].key}" onclick="selectCalDay('${first}')">
                        <i></i><span class="cal-mini-day">${fromISO(first).getDate()}</span><span class="cal-mini-name">${esc(e.name)}</span>
                    </button>`;
        }).join('')
        : `<p class="cal-empty">Nenhum evento em ${esc(cap(new Date(calYear, calMonth, 1).toLocaleDateString(lang, { month: 'long' })))}.</p>`;

    refreshIcons();
}

// =========================================================
// ABA VISÃO GERAL (resumo: destaques, tabela recente e criação de evento)
// =========================================================
const CUSTOM_KEY = 'aws-events-custom-v1';

function loadCustomEvents() {
    try {
        const raw = localStorage.getItem(CUSTOM_KEY);
        const list = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) return;
        list.forEach((c) => {
            if (!c || !c.id || !c.name || !/^\d{4}-\d{2}-\d{2}$/.test(c.date || '') || EVENTS.some((x) => x.id === c.id)) return;
            EVENTS.push({
                id: String(c.id), name: String(c.name), date: c.date,
                endDate: /^\d{4}-\d{2}-\d{2}$/.test(c.endDate || '') ? c.endDate : c.date,
                time: String(c.time || '09:00'),
                format: FORMAT_ORDER.includes(c.format) ? c.format : 'Presencial',
                location: String(c.location || 'A definir'),
                hours: Number(c.hours) || 8, enrolled: Number(c.enrolled) || 0, checkins: Number(c.checkins) || 0,
                draft: !!c.draft, topics: String(c.topics || 'os temas do evento'), custom: true
            });
        });
    } catch (e) { /* ignora: segue só com os eventos de exemplo */ }
}

function saveCustomEvents() {
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(EVENTS.filter((e) => e.custom))); } catch (e) { /* ignora */ }
}

// Até 3 destaques: um em andamento, um agendado e um rascunho (se existirem); completa com os mais próximos
function featuredEvents(list) {
    const sorted = [...list].sort(EV_SORTERS.near);
    const picks = [];
    ['Em andamento', 'Agendado', 'Rascunho'].forEach((st) => {
        const e = sorted.find((x) => eventStatus(x) === st);
        if (e) picks.push(e);
    });
    sorted.forEach((e) => { if (picks.length < 3 && !picks.includes(e)) picks.push(e); });
    return picks;
}

function geralCard(e) {
    const status = eventStatus(e);
    const key = STATUS_META[status].key;
    const nf = new Intl.NumberFormat(uiLang());
    const line = (icon, text, cls = '') => `<li class="${cls}"><i data-lucide="${icon}"></i><span>${esc(text)}</span></li>`;

    let stats = line('users', `${nf.format(e.enrolled)} Inscritos`);
    if (e.draft) stats += line('circle', 'Rascunho - Não publicado', 'is-draft');
    else {
        stats += status === 'Agendado'
            ? line('check', 'Status: Inscrições Abertas', 'is-ok')
            : line('check', `${nf.format(e.checkins)} Check-ins realizados`, 'is-ok');
        stats += line('clock', `Carga Horária: ${e.hours}h`);
    }

    return `
    <article class="geral-card st-${key}">
        <span class="badge badge-status geral-badge">${esc(status)}</span>
        <h3 class="geral-card-title">${esc(e.name)}</h3>
        <ul class="geral-info">
            ${line('calendar', `${formatDateBR(e.date)} - ${e.time}`)}
            ${line('map-pin', e.location)}
        </ul>
        <ul class="geral-info geral-stats">${stats}</ul>
        ${e.draft ? '' : `
        <div class="geral-actions">
            <button type="button" class="btn-aws px-4 py-2 text-sm" onclick="manageEvent('${e.id}')">Gerenciar Evento</button>
            <button type="button" class="btn-outline !w-auto !py-2 !text-sm" onclick="switchTab('inscritos')">Ver Inscritos</button>
            <button type="button" class="btn-row ml-auto" onclick="editEventPrompt('${e.id}')" title="Editar evento">
                <i data-lucide="pencil"></i> Editar
            </button>
            <button type="button" class="btn-danger" onclick="deleteEvent('${e.id}')" title="Excluir evento">
                <i data-lucide="trash-2"></i> Excluir
            </button>
        </div>`}
    </article>`;
}

function renderGeral() {
    const q = normalize($('geral-search').value.trim());
    const list = EVENTS.filter((e) => normalize(`${e.name} ${e.location} ${e.format}`).includes(q));

    const feat = featuredEvents(list);
    $('geral-cards').innerHTML = feat.length
        ? feat.map(geralCard).join('')
        : `<div class="ev-empty" style="grid-column:1/-1"><i data-lucide="calendar-x"></i><p>Nenhum evento encontrado.</p></div>`;

    const recent = list.filter((e) => ['Em andamento', 'Concluído'].includes(eventStatus(e)))
        .sort(EV_SORTERS.desc).slice(0, 5);
    const nf = new Intl.NumberFormat(uiLang());
    $('geral-table-body').innerHTML = recent.length
        ? recent.map((e) => `
        <tr>
            <td class="font-medium">${esc(e.name)}</td>
            <td>${nf.format(e.enrolled)}</td>
            <td>${nf.format(e.checkins)}</td>
            <td>${esc(formatDateBR(eventEnd(e)))}</td>
            <td class="whitespace-nowrap">
                <button type="button" class="btn-row" onclick="switchTab('relatorios')">Ver Relatórios</button>
                <button type="button" class="btn-row ml-2" onclick="switchTab('certificados')">Certificados Emitidos</button>
            </td>
        </tr>`).join('')
        : `<tr><td colspan="5" class="text-center text-muted !py-8">Nenhum evento recente.</td></tr>`;
    refreshIcons();
}

// "Gerenciar Evento": abre a lista de eventos já filtrada por esse evento
function manageEvent(id) {
    const e = EVENTS.find((x) => x.id === id);
    if (!e) return;
    evState.format = 'all';
    evState.status = 'all';
    $('ev-search').value = e.name;
    switchTab('eventos');
}

// --- Criar novo evento ---
function toggleNewEvent(force) {
    const pop = $('new-popover');
    if (!pop) return;
    const open = typeof force === 'boolean' ? force : pop.classList.contains('hidden');
    pop.classList.toggle('hidden', !open);
    if (open) $('new-name').focus();
}

async function handleCreateEvent(event) {
    event.preventDefault();
    const name = $('new-name').value.trim();
    const date = $('new-date').value;
    const end = $('new-end').value || date;
    const hours = Number($('new-hours').value);
    if (!name) { toast('Informe o nome do evento.', 'error'); $('new-name').focus(); return; }
    if (!date) { toast('Informe a data de início.', 'error'); $('new-date').focus(); return; }
    if (end < date) { toast('O término deve ser igual ou posterior ao início.', 'error'); $('new-end').focus(); return; }
    if (!Number.isInteger(hours) || hours < 1 || hours > 99) { toast('A carga horária deve ser um número inteiro entre 1 e 99.', 'error'); $('new-hours').focus(); return; }

        const time = $('new-time').value || '09:00';
    const dataInicio = `${date}T${time}:00`;
    let dataFim;
    if (end === date) {
        const inicioObj = new Date(dataInicio);
        inicioObj.setHours(inicioObj.getHours() + hours);
        const pad = (n) => String(n).padStart(2, '0');
        dataFim = `${inicioObj.getFullYear()}-${pad(inicioObj.getMonth() + 1)}-${pad(inicioObj.getDate())}T${pad(inicioObj.getHours())}:${pad(inicioObj.getMinutes())}:00`;
    } else {
        dataFim = `${end}T23:59:00`;
    }

    const payload = {
        nome: name,
        descricao: 'os temas do evento',
        data_inicio: dataInicio,
        data_fim: dataFim,
        local: $('new-location').value.trim() || 'A definir',
        carga_horaria: hours,
        capacidade_maxima: 100,
        status: $('new-draft').checked ? 'rascunho' : 'publicado'
    };

    const submitBtn = event.submitter || $('new-popover').querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Salvando...';
    }

    try {
        const res = await fetch('/api/eventos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Falha ao salvar no servidor');
        await loadEventsFromAPI();
        $('new-popover').reset();
        toggleNewEvent(false);
        $('geral-search').value = '';
        toast(`Evento "${name}" salvo no Supabase.`, 'ok');
    } catch (e) {
        toast('Erro ao criar evento no servidor.', 'error');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    }

}
// Cria e exibe um modal no padrão visual do sistema (Esc ou clique fora fecha)
function openSystemModal({ title, bodyHTML, onMount }) {
    closeSystemModal();

    const backdrop = document.createElement('div');
    backdrop.id = 'sys-modal-backdrop';
    backdrop.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm';
    backdrop.innerHTML = `
        <div role="dialog" aria-modal="true"
             class="w-full max-w-md rounded-xl border border-slate-700/80 bg-[#0f172a] p-6 shadow-2xl text-slate-100">
            <div class="flex items-center justify-between mb-4">
                <h3 class="text-lg font-semibold text-slate-50">${esc(title)}</h3>
                <button type="button" id="sys-modal-close" class="text-slate-400 hover:text-slate-100" aria-label="Fechar">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            <div id="sys-modal-body">${bodyHTML}</div>
        </div>
    `;

    document.body.appendChild(backdrop);
    refreshIcons();

    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeSystemModal();
    });
    backdrop.querySelector('#sys-modal-close').addEventListener('click', closeSystemModal);

    if (onMount) onMount(backdrop);
}

function closeSystemModal() {
    const existing = $('sys-modal-backdrop');
    if (existing) existing.remove();
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('sys-modal-backdrop')) closeSystemModal();
});

// Cria e exibe um modal no padrão visual do sistema (Esc ou clique fora fecha)
function openSystemModal({ title, bodyHTML, onMount }) {
    closeSystemModal();

    const backdrop = document.createElement('div');
    backdrop.id = 'sys-modal-backdrop';
    backdrop.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm';
    backdrop.innerHTML = `
        <div role="dialog" aria-modal="true"
             class="w-full max-w-md rounded-xl border border-slate-700/80 bg-[#0f172a] p-6 shadow-2xl text-slate-100">
            <div class="flex items-center justify-between mb-4">
                <h3 class="text-lg font-semibold text-slate-50">${esc(title)}</h3>
                <button type="button" id="sys-modal-close" class="text-slate-400 hover:text-slate-100" aria-label="Fechar">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            <div id="sys-modal-body">${bodyHTML}</div>
        </div>
    `;

    document.body.appendChild(backdrop);
    refreshIcons();

    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeSystemModal();
    });
    backdrop.querySelector('#sys-modal-close').addEventListener('click', closeSystemModal);

    if (onMount) onMount(backdrop);
}

function closeSystemModal() {
    const existing = $('sys-modal-backdrop');
    if (existing) existing.remove();
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('sys-modal-backdrop')) closeSystemModal();
});

function editEventPrompt(id) {
    const ev = EVENTS.find((x) => x.id === id);
    if (!ev) return;

    openSystemModal({
        title: 'Editar evento',
        bodyHTML: `
            <form id="edit-event-form" class="space-y-3">
                <div>
                    <label class="block text-xs text-slate-400 mb-1" for="mod-ev-name">Nome do evento</label>
                    <input id="mod-ev-name" type="text" class="field w-full" value="${esc(ev.name)}" required>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs text-slate-400 mb-1" for="mod-ev-date">Data de início</label>
                        <input id="mod-ev-date" type="date" class="field w-full" value="${esc(ev.date)}" required>
                    </div>
                    <div>
                        <label class="block text-xs text-slate-400 mb-1" for="mod-ev-end">Término</label>
                        <input id="mod-ev-end" type="date" class="field w-full" value="${esc(ev.endDate || ev.date)}" required>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs text-slate-400 mb-1" for="mod-ev-time">Horário</label>
                        <input id="mod-ev-time" type="time" class="field w-full" value="${esc(ev.time || '09:00')}">
                    </div>
                    <div>
                        <label class="block text-xs text-slate-400 mb-1" for="mod-ev-hours">Carga horária (h)</label>
                        <input id="mod-ev-hours" type="number" min="1" max="99" class="field w-full" value="${ev.hours}" required>
                    </div>
                </div>
                <div>
                    <label class="block text-xs text-slate-400 mb-1" for="mod-ev-location">Local</label>
                    <input id="mod-ev-location" type="text" class="field w-full" value="${esc(ev.location)}">
                </div>
                <label class="flex items-center gap-2 text-xs text-slate-300 pt-1">
                    <input id="mod-ev-draft" type="checkbox" ${ev.draft ? 'checked' : ''}>
                    Salvar como rascunho (não publicado)
                </label>
                <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                    <button type="button" id="mod-ev-cancel" class="btn-outline !w-auto !py-2 !px-4 text-sm">Cancelar</button>
                    <button type="submit" id="mod-ev-save" class="btn-aws !py-2 !px-4 text-sm">Salvar alterações</button>
                </div>
            </form>
        `,
        onMount: (backdrop) => {
            const nameInput = backdrop.querySelector('#mod-ev-name');
            nameInput.focus();
            nameInput.select();

            backdrop.querySelector('#mod-ev-cancel').addEventListener('click', closeSystemModal);

            backdrop.querySelector('#edit-event-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                const nome = backdrop.querySelector('#mod-ev-name').value.trim();
                const date = backdrop.querySelector('#mod-ev-date').value;
                const end = backdrop.querySelector('#mod-ev-end').value || date;
                const time = backdrop.querySelector('#mod-ev-time').value || '09:00';
                const carga_horaria = Number(backdrop.querySelector('#mod-ev-hours').value);
                const local = backdrop.querySelector('#mod-ev-location').value.trim() || 'A definir';
                const status = backdrop.querySelector('#mod-ev-draft').checked ? 'rascunho' : 'publicado';

                if (!nome) { toast('Informe o nome do evento.', 'error'); return; }
                if (end < date) { toast('O término deve ser igual ou posterior ao início.', 'error'); return; }
                if (!Number.isInteger(carga_horaria) || carga_horaria < 1 || carga_horaria > 99) {
                    toast('A carga horária deve ser um número inteiro entre 1 e 99.', 'error');
                    return;
                }

                const dataInicio = `${date}T${time}:00`;
                let dataFim;
                if (end === date) {
                    const obj = new Date(dataInicio);
                    obj.setHours(obj.getHours() + carga_horaria);
                    const pad = (n) => String(n).padStart(2, '0');
                    dataFim = `${obj.getFullYear()}-${pad(obj.getMonth() + 1)}-${pad(obj.getDate())}T${pad(obj.getHours())}:${pad(obj.getMinutes())}:00`;
                } else {
                    dataFim = `${end}T23:59:00`;
                }

                const saveBtn = backdrop.querySelector('#mod-ev-save');
                saveBtn.disabled = true;
                saveBtn.textContent = 'Salvando...';

                try {
                    const res = await fetch(`/api/eventos/${id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ nome, local, carga_horaria, data_inicio: dataInicio, data_fim: dataFim, status })
                    });
                    if (!res.ok) throw new Error('Falha ao atualizar');
                    await loadEventsFromAPI();
                    closeSystemModal();
                    toast('Evento atualizado no Supabase.', 'ok');
                } catch (err) {
                    toast('Erro ao atualizar evento.', 'error');
                    saveBtn.disabled = false;
                    saveBtn.textContent = 'Salvar alterações';
                }
            });
        }
    });
}

function deleteEvent(id) {
    const ev = EVENTS.find((x) => x.id === id);
    if (!ev) return;

    openSystemModal({
        title: 'Excluir evento',
        bodyHTML: `
            <p class="text-sm text-slate-300 leading-relaxed mb-5">
                Tem certeza que deseja excluir <strong class="text-slate-50">${esc(ev.name)}</strong>?
                Esta ação não pode ser desfeita.
            </p>
            <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button type="button" id="mod-del-cancel" class="btn-outline !w-auto !py-2 !px-4 text-sm">Cancelar</button>
                <button type="button" id="mod-del-confirm" class="btn-danger !py-2 !px-4 text-sm">Excluir evento</button>
            </div>
        `,
        onMount: (backdrop) => {
            backdrop.querySelector('#mod-del-cancel').addEventListener('click', closeSystemModal);

            backdrop.querySelector('#mod-del-confirm').addEventListener('click', async () => {
                const delBtn = backdrop.querySelector('#mod-del-confirm');
                delBtn.disabled = true;
                delBtn.textContent = 'Excluindo...';

                try {
                    const res = await fetch(`/api/eventos/${id}`, { method: 'DELETE' });
                    if (!res.ok) throw new Error('Falha ao excluir');

                    const idx = EVENTS.findIndex((x) => x.id === id);
                    if (idx !== -1) EVENTS.splice(idx, 1);

                    await loadEventsFromAPI();
                    renderGeral();
                    renderEvents();
                    renderCalendar();
                    closeSystemModal();
                    toast(`Evento "${ev.name}" excluído.`, 'ok');
                } catch (err) {
                    toast('Erro ao excluir evento.', 'error');
                    delBtn.disabled = false;
                    delBtn.textContent = 'Excluir evento';
                }
            });
        }
    });
}
document.addEventListener('click', (e) => {
    const w = $('new-wrapper');
    if (w && !w.contains(e.target)) toggleNewEvent(false);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleNewEvent(false); });

// Converte o formato do Supabase (evt_evento) para o formato que as telas já usam
function mapEventoFromAPI(row) {
    const ini = String(row.data_inicio || '');
    const fim = String(row.data_fim || ini);
    return {
        id: String(row.id_evento),
        name: row.nome,
        date: ini.slice(0, 10),
        endDate: fim.slice(0, 10),
        time: ini.includes('T') ? ini.slice(11, 16) : '09:00',
        format: row.formato || 'Presencial',
        location: row.local || 'A definir',
        hours: Number(row.carga_horaria) || 8,
        enrolled: Number(row.inscritos) || 0,
        checkins: Number(row.checkins) || 0,
        draft: row.status === 'rascunho',
        topics: row.descricao || 'os temas do evento'
    };
}

// Busca os eventos reais no FastAPI e atualiza todas as abas
async function loadEventsFromAPI() {
    try {
        const res = await fetch('/api/eventos');
        if (!res.ok) return;
        const rows = await res.json();
        if (!Array.isArray(rows) || rows.length === 0) return;

        EVENTS.length = 0;
        rows.forEach((r) => EVENTS.push(mapEventoFromAPI(r)));

        initCertificateForm();
        initFeedback();
        renderGeral();
        renderEvents();
        renderCalendar();
    } catch (e) {
        console.warn('API indisponível, mantendo dados locais:', e);
    }
}

// ---------- Inicialização ----------
document.addEventListener('DOMContentLoaded', () => {
    loadCustomEvents();
    initSettings();
    initCertificateForm();
    populateCertificatesDropdown();
    initHome();
    initFeedback();
    initCalendar();
    switchTab('home');
    refreshIcons();
    switchTab('home');
    refreshIcons();
    loadEventsFromAPI();


    const hero = document.querySelector('.hero');
    hero.addEventListener('mouseenter', stopHero);
    hero.addEventListener('mouseleave', () => { if (document.body.dataset.tab === 'home') startHero(); });
});
