import { icon } from './icons.js';

const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const recipientModal = document.querySelector('#recipient-drawer');
const toastRegion = document.querySelector('#toast-region');

const statusMeta = {
  ready: { label: 'Готов к отправке', className: 'status-ready', note: 'Подпишите и отправьте документ' },
  error: { label: 'Содержит ошибки', className: 'status-error', note: 'Проверьте данные и исправьте ошибки' },
  waiting: { label: 'Ожидается приёмка', className: 'status-waiting', note: 'Документ отправлен контрагенту' },
  draft: { label: 'Черновик', className: 'status-draft', note: 'Документ сохранён как черновик' }
};

const documents = [
  {
    id: '4', title: 'Транспортная накладная №4 от 20.08.2025', shortTitle: '№4 от 20.08.2025',
    shipper: 'ИП Сидоров Алексей Николаевич', carrier: 'ООО ЛОГИСТИКА', receiver: 'ООО «Кафе Солнечное»',
    status: 'ready', date: '14.12.2026 в 16:14', roles: ['shipper', 'carrier']
  },
  {
    id: '3', title: 'Транспортная накладная №3 от 20.08.2025', shortTitle: '№3 от 20.08.2025',
    shipper: '—', carrier: '—', receiver: '—', status: 'error', date: '13.12.2026 в 15:13', roles: ['shipper', 'carrier']
  },
  {
    id: '2', title: 'Транспортная накладная №2 от 20.08.2025', shortTitle: '№2 от 20.08.2025',
    shipper: 'ИП Козельская Анна Владимировна', carrier: 'ООО ЛОГИСТИКА', receiver: 'ООО «Кафе Зайнулино»',
    status: 'waiting', date: '12.12.2026 в 12:12', roles: ['shipper', 'carrier']
  }
];

const state = {
  view: 'registry', activeId: '4', role: 'shipper', query: '', statusFilters: new Set(),
  filterOpen: false, menuFor: null, menuAnchor: null, orgOpen: false, profileOpen: false,
  sidebarOpen: false, sidebarCollapsed: false, organization: 'ИП Козельская Анна Владимировна', pageSize: '20',
  recipientDocId: null, recipientQuery: ''
};

const roles = [
  { id: 'shipper', label: 'Грузоотправитель', count: 2 },
  { id: 'carrier', label: 'Перевозчик', count: 2 },
  { id: 'receiver', label: 'Грузополучатель' },
  { id: 'other', label: 'Иной получатель' }
];

const recipients = [
  {
    id: 'mnp-astral', name: 'ГРУППА МНП(ООО)', uid: '2AE1D52E-B07-30A0-4991-A786-194B62D7EEA3',
    inn: '5263038941', kpp: '526301001', operator: 'АО Калуга Астрал', comment: 'Работаю в Доки', documents: 'ЭДО, ЭПД'
  },
  {
    id: 'mnp-kontur', name: 'ГРУППА МНП(ООО)', uid: '2BM-7C9F4A12-6E83-4D05-9B21-F8A36C6E7254',
    inn: '5263038941', kpp: '526301001', operator: 'СКБ Контур', comment: '', documents: 'Информация отсутствует'
  },
  {
    id: 'opora-astral', name: 'Общество с ограниченной ответственностью « (ООО) Опора вашей жизни на две строки', uid: '2AE1D52E-B07-30A0-4991-A786-194B62D7EEA3',
    inn: '5263038941', kpp: '526301001', operator: 'АО Калуга Астрал', comment: 'Работаю в Доки', documents: 'ЭДО, ЭПД'
  }
];

const esc = value => String(value ?? '').replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
const currentDocument = () => documents.find(doc => doc.id === state.activeId) || documents[0];
const statusTag = status => `<span class="status-tag ${statusMeta[status].className}">${statusMeta[status].label}</span>`;

function topbar() {
  return `<header class="topbar">
    <div class="topbar-left">
      <button class="icon-button mobile-menu" type="button" data-action="toggle-sidebar" aria-label="Открыть меню">${icon('menu')}</button>
      <button class="icon-button apps-button" type="button" data-action="apps" aria-label="Все приложения">${icon('grid')}</button>
      <button class="brand" type="button" data-action="back-registry" aria-label="Доки — на главную">
        <span class="brand-symbol">${icon('doc', 18)}</span><span>Доки</span>
      </button>
    </div>
    <div class="topbar-right">
      <button class="icon-button top-action" type="button" data-action="notifications" aria-label="Уведомления">${icon('bell', 19)}</button>
      <button class="icon-button top-action" type="button" data-action="help" aria-label="Справка">${icon('help', 19)}</button>
      <button class="icon-button top-action" type="button" data-action="support" aria-label="Поддержка">${icon('support', 19)}</button>
      <div class="popover-anchor org-anchor">
        <button class="org-switch" type="button" data-action="toggle-org" aria-expanded="${state.orgOpen}">
          <span class="org-switch-text"><strong>${esc(state.organization)}</strong><small>ИНН 456789456192 · КПП 456789456</small></span>${icon('chevronDown', 16)}
        </button>
        ${state.orgOpen ? `<div class="dropdown org-dropdown"><strong>Мои организации</strong>
          ${['ИП Козельская Анна Владимировна', 'ООО «Логистика»'].map(org => `<button type="button" data-action="select-org" data-org="${esc(org)}"><span>${esc(org)}</span>${org === state.organization ? icon('check', 17) : ''}</button>`).join('')}
        </div>` : ''}
      </div>
      <div class="popover-anchor profile-anchor">
        <button class="profile-switch" type="button" data-action="toggle-profile" aria-expanded="${state.profileOpen}">
          <span class="avatar">ГВ</span><span class="profile-text"><strong>Григорьев Виталий</strong><small>vitaliy.grigoriev@mail.ru</small></span>${icon('chevronDown', 16)}
        </button>
        ${state.profileOpen ? `<div class="dropdown profile-dropdown"><button type="button" data-action="profile">Профиль пользователя</button><button type="button" data-action="logout">Выйти</button></div>` : ''}
      </div>
    </div>
  </header>`;
}

function navButton(label, iconName, badge = '') {
  return `<button class="nav-item" type="button" data-action="nav" data-label="${esc(label)}"><span class="nav-icon">${icon(iconName, 19)}</span><span class="nav-label">${label}</span>${badge ? `<span class="nav-badge">${badge}</span>` : ''}</button>`;
}

function sidebar() {
  return `<aside class="sidebar ${state.sidebarOpen ? 'is-open' : ''} ${state.sidebarCollapsed ? 'is-collapsed' : ''}" aria-label="Основная навигация">
    <div class="sidebar-main">
      <button class="button button-primary add-document" type="button" data-action="new-document">${icon('plus', 18)}<span>Добавить документ</span></button>
      <nav class="side-nav">
        <div class="nav-section">${navButton('Документы', 'docs')}<span class="nav-caret">${icon('chevronDown', 13)}</span></div>
        <div class="nav-subgroup">
          ${navButton('Входящие', 'doc')}${navButton('Исходящие', 'doc')}${navButton('Черновики', 'doc')}${navButton('Ожидают обработки', 'doc')}
        </div>
        <div class="nav-section">${navButton('Логистика', 'logistics', '3')}<span class="nav-caret">${icon('chevronDown', 13)}</span></div>
        <div class="nav-subgroup logistics-links">
          ${navButton('Заказы и заявки', 'orders')}
          <button class="nav-item is-active" type="button" data-action="back-registry" aria-current="page"><span class="nav-icon">${icon('waybill', 19)}</span><span class="nav-label">Накладные</span><span class="nav-badge">1</span></button>
          ${navButton('Поручения экспедитору', 'assignment')}${navButton('Экспедиторские расписки', 'receipt')}${navButton('Складские расписки', 'receipt')}
        </div>
        ${navButton('Контрагенты', 'users')}${navButton('Мои организации', 'org')}
      </nav>
    </div>
    <button class="pin-sidebar" type="button" data-action="collapse-sidebar">${icon('pin', 17)}<span>${state.sidebarCollapsed ? 'Закрепить меню' : 'Открепить меню'}</span></button>
  </aside><button class="sidebar-scrim ${state.sidebarOpen ? 'is-visible' : ''}" type="button" data-action="close-sidebar" aria-label="Закрыть меню"></button>`;
}

function filteredDocuments() {
  const query = state.query.trim().toLocaleLowerCase('ru');
  return documents.filter(doc => {
    const roleMatch = doc.roles.includes(state.role);
    const statusMatch = !state.statusFilters.size || state.statusFilters.has(doc.status);
    const queryMatch = !query || [doc.title, doc.shipper, doc.carrier, doc.receiver, statusMeta[doc.status].label].join(' ').toLocaleLowerCase('ru').includes(query);
    return roleMatch && statusMatch && queryMatch;
  });
}

function rowMenu(doc) {
  if (state.menuFor !== doc.id) return '';
  return `<div class="row-menu ${state.view === 'registry' ? 'row-menu-floating' : ''}" role="menu">
    ${doc.id === '2' ? '' : `<button type="button" role="menuitem" data-action="send-draft" data-id="${doc.id}">${icon('send', 17)}Отправить как черновик</button>`}
    <button type="button" role="menuitem" data-action="delete-document" data-id="${doc.id}">${icon('trash', 17)}Удалить</button>
    <button type="button" role="menuitem" data-action="change-department" data-id="${doc.id}">${icon('department', 17)}Сменить подразделение</button>
    <button type="button" role="menuitem" data-action="export-archive" data-id="${doc.id}">${icon('archive', 17)}Выгрузить архив документооборота</button>
  </div>`;
}

function documentRow(doc) {
  return `<tr class="document-row" data-action="open-document" data-id="${doc.id}" tabindex="0" aria-label="Открыть ${esc(doc.title)}">
    <td><button class="document-link" type="button" data-action="open-document" data-id="${doc.id}">${esc(doc.shortTitle)}</button></td>
    <td>${esc(doc.shipper)}</td><td>${esc(doc.carrier)}</td><td>${esc(doc.receiver)}</td>
    <td>${statusTag(doc.status)}</td><td class="date-cell">${doc.date}</td>
    <td class="actions-cell">${doc.id === '2' ? '' : `<button class="icon-button more-button" type="button" data-action="open-row-menu" data-id="${doc.id}" aria-label="Действия с документом ${esc(doc.shortTitle)}" aria-expanded="${state.menuFor === doc.id}">${icon('more', 19)}</button>${rowMenu(doc)}`}</td>
  </tr>`;
}

function registryContent() {
  const rows = filteredDocuments();
  return `<main class="registry-page">
    <div class="registry-heading"><h1>Накладные</h1></div>
    <div class="role-tabs" role="group" aria-label="Роль в документе">
      ${roles.map(role => `<span class="role-tab ${state.role === role.id ? 'is-active' : ''}">${role.label}</span>`).join('')}
    </div>
    <div class="registry-toolbar">
      <label class="search-field"><span class="sr-only">Поиск по наименованию документа</span>${icon('search', 17)}<input id="registry-search" type="search" value="${esc(state.query)}" placeholder="Поиск по наименованию документа" autocomplete="off">${state.query ? `<button type="button" data-action="clear-search" aria-label="Очистить поиск">${icon('close', 15)}</button>` : ''}</label>
      <div class="popover-anchor filter-anchor">
        <button class="icon-button filter-button ${state.filterOpen ? 'is-active' : ''}" type="button" data-action="toggle-filter" aria-label="Фильтры" aria-expanded="${state.filterOpen}">${icon('filter', 18)}</button>
        ${state.filterOpen ? `<div class="filter-popover"><strong>Статус документа</strong>${Object.entries(statusMeta).filter(([key]) => key !== 'draft').map(([key, meta]) => `<label><input type="checkbox" value="${key}" ${state.statusFilters.has(key) ? 'checked' : ''}><span>${meta.label}</span></label>`).join('')}<div class="filter-actions"><button class="button button-quiet" type="button" data-action="reset-filter">Сбросить</button><button class="button button-primary" type="button" data-action="apply-filter">Применить</button></div></div>` : ''}
      </div>
    </div>
    <section class="registry-table-wrap" aria-label="Реестр накладных">
      <table class="registry-table"><thead><tr><th>Наименование документа</th><th>Грузоотправитель</th><th>Перевозчик</th><th>Грузополучатель</th><th>Статус</th><th>Изменён</th><th><span class="sr-only">Действия</span></th></tr></thead>
      <tbody>${rows.map(documentRow).join('')}</tbody></table>
      ${!rows.length ? `<div class="empty-state">${icon('search', 28)}<h2>Накладные не найдены</h2><p>Измените запрос, выберите другую роль или сбросьте фильтры.</p><button class="button button-secondary" type="button" data-action="reset-registry">Сбросить условия</button></div>` : ''}
    </section>
    <footer class="registry-footer"><label>Строк на странице<select id="page-size"><option ${state.pageSize === '20' ? 'selected' : ''}>20</option><option ${state.pageSize === '50' ? 'selected' : ''}>50</option><option ${state.pageSize === '100' ? 'selected' : ''}>100</option></select></label><div class="pagination"><button class="icon-button" type="button" disabled aria-label="Предыдущая страница">${icon('back', 16)}</button><span>1</span><button class="icon-button" type="button" disabled aria-label="Следующая страница"><span class="flip">${icon('back', 16)}</span></button></div></footer>
  </main>`;
}

function documentRail() {
  return `<aside class="document-rail" aria-label="Разделы документа">
    <button class="rail-logo" type="button" data-action="back-registry" aria-label="Вернуться к накладным">${icon('doc', 23)}</button>
    ${[['docs', 'Документы'], ['truck', 'Логистика'], ['assignment', 'Поручения'], ['receipt', 'Расписки'], ['building', 'Организация']].map(([name, label], index) => `<button type="button" class="rail-item ${index === 1 ? 'is-active' : ''}" data-action="nav" data-label="${label}" aria-label="${label}">${icon(name, 20)}</button>`).join('')}
  </aside>`;
}

function detailRow(label, value, wide = false) {
  return `<div class="detail-row ${wide ? 'is-wide' : ''}"><dt>${label}</dt><dd>${value}</dd></div>`;
}

function documentContent(doc) {
  const meta = statusMeta[doc.status];
  const isError = doc.status === 'error';
  return `<main class="document-page">
    <header class="document-header">
      <div class="document-title-wrap"><button class="icon-button back-button" type="button" data-action="back-registry" aria-label="Назад к накладным">${icon('back', 18)}</button><h1>${esc(doc.title)}</h1></div>
      <div class="document-actions">
        <button class="icon-button" type="button" data-action="open-full" aria-label="Открыть в новой вкладке">${icon('external', 18)}</button>
        <button class="icon-button" type="button" data-action="edit-document" data-id="${doc.id}" aria-label="Редактировать документ">${icon('edit', 18)}</button>
        <div class="popover-anchor document-more-anchor">
          <button class="icon-button" type="button" data-action="document-more" data-id="${doc.id}" aria-label="Другие действия" aria-haspopup="menu" aria-expanded="${state.menuFor === doc.id}">${icon('more', 19)}</button>
          ${rowMenu(doc)}
        </div>
        <button class="button button-primary sign-button" type="button" data-action="sign-send" data-id="${doc.id}">${isError ? 'Проверить документ' : doc.status === 'waiting' ? 'Открыть статус' : 'Подписать и отправить'}</button>
      </div>
    </header>
    <div class="document-layout">
      <article class="document-body">
        <section class="document-summary" aria-label="Основные сведения">
          <div class="summary-column">
            ${detailRow('Отправитель:', esc(doc.shipper))}${detailRow('Перевозчик:', esc(doc.carrier))}${detailRow('Получатель:', esc(doc.receiver))}${detailRow('Заказ (заявка):', '<button class="inline-link" type="button" data-action="order-info">№ 1 от 06.02.2026</button>')}
          </div>
          <div class="summary-column summary-transport">
            ${detailRow('Транспорт:', 'Грузовой фургон Мерседес-Бенц Актрос, Е444КХ777')}${detailRow('Водитель:', 'Бурякова-Теплякова Вячеслава Игоревна,<br>+7 950 000 34 56')}${detailRow('Водитель:', 'Кожевников Фёдор Петрович, +7 443 344 43 56')}${detailRow('Адрес доставки:', '142008, Московская обл, г Домодедово, мкр. Южный, ул Батырева,<br>д 29')}
          </div>
          <div class="summary-column">
            ${detailRow('№ контейнера:', 'J739204827480, J739204827480')}${detailRow('Масса брутто груза, кг:', '200')}${detailRow('Количество грузовых мест:', '4')}${detailRow('УИД перевозки:', '<span class="uid-value">550e8400-e29b-41d4-a716-446655440000</span><button class="inline-icon" type="button" data-action="copy-uid" aria-label="Скопировать УИД">' + icon('copy', 16) + '</button>')}
          </div>
        </section>
        <ol class="shipment-steps" aria-label="Этапы перевозки">
          <li class="is-complete"><span>${icon('check', 13)}</span>Отгрузка</li><li><span></span>Погрузка</li><li><span></span>Приёмка</li><li><span></span>Подтверждение доставки</li>
        </ol>
        <section class="detail-section" id="shipper-details"><h2>Грузоотправитель</h2><dl>
          ${detailRow('Грузоотправитель является экспедитором', 'Да')}${detailRow('Наименование', 'ИП Всеволодов Пётр Спиридонович')}${detailRow('ИНН', '700759528123')}
        </dl></section>
        <section class="detail-section" id="loading-address"><h2>Адрес места погрузки</h2><dl>
          ${detailRow('Адрес', '142008, Московская обл, г Домодедово, мкр. Южный, ул Батырева, д 29')}${detailRow('Комментарий к адресу', 'Въезд со двора, напротив арки')}${detailRow('GLN места', '5325685324789')}${detailRow('Координаты места', '59.834438, 30.502664')}
        </dl></section>
        <section class="detail-section" id="receiver-details"><h2>Грузополучатель</h2><dl>
          ${detailRow('Наименование', 'ООО «КАФЕ ПОДОЛЬСК»')}${detailRow('ИНН', '700759528123')}${detailRow('КПП', '530243956')}
        </dl></section>
        <section class="detail-section" id="delivery-address"><h2>Адрес доставки</h2><dl>
          ${detailRow('Адрес', '142008, Московская обл, г Домодедово, мкр. Южный, ул Батырева, д 29')}${detailRow('Комментарий к адресу', 'Въезд со двора, напротив арки')}${detailRow('Глобальный номер места нахождения (GLN места)', '5325685324789')}${detailRow('Координаты места', '59.834438, 30.502664')}
        </dl></section>
      </article>
      <aside class="document-status-panel">${statusTag(doc.status)}<p>${meta.note}</p>${isError ? '<button class="text-button" type="button" data-action="edit-document" data-id="' + doc.id + '">Исправить документ</button>' : ''}</aside>
    </div>
  </main>`;
}

const editorSections = [
  ['title', 'Титульный лист'], ['shipper', 'Грузоотправитель'], ['carrier', 'Перевозчик и водитель'], ['cargo', 'Перечень грузов'],
  ['transport', 'Транспортное средство'], ['loading', 'Погрузка и отгрузка'], ['receiver', 'Грузополучатель'], ['other', 'Особые отметки'], ['cost', 'Стоимость перевозки']
];

function inputField(id, label, value = '', options = {}) {
  const { required = false, placeholder = '', wide = false, type = 'text', hint = '' } = options;
  return `<label class="form-field ${wide ? 'is-wide' : ''}" for="${id}"><span class="field-label">${label}${required ? '<span class="required">*</span>' : ''}</span><input id="${id}" name="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? 'data-required="true"' : ''}>${hint ? `<small>${hint}</small>` : ''}<span class="error-text">Заполните поле</span></label>`;
}

function selectField(id, label, values, selected = '', wide = false) {
  return `<label class="form-field ${wide ? 'is-wide' : ''}" for="${id}"><span class="field-label">${label}</span><select id="${id}" name="${id}">${values.map(value => `<option ${value === selected ? 'selected' : ''}>${esc(value)}</option>`).join('')}</select>${icon('chevronDown', 16)}</label>`;
}

function cargoRow(index = 1) {
  return `<div class="cargo-row"><span class="cargo-number">${index}</span>${inputField(`cargo-name-${index}`, 'Наименование груза', index === 1 ? 'Товарные запасы' : '', { required: true })}${inputField(`cargo-count-${index}`, 'Количество мест', index === 1 ? '4' : '1', { type: 'number' })}${inputField(`cargo-weight-${index}`, 'Масса брутто, кг', index === 1 ? '200' : '', { type: 'number' })}<button class="icon-button cargo-delete" type="button" data-action="remove-cargo" aria-label="Удалить строку груза">${icon('trash', 17)}</button></div>`;
}

function editorContent(doc) {
  const isNew = doc.id === 'new';
  return `<main class="editor-page">
    <header class="editor-header">
      <div class="document-title-wrap"><button class="icon-button back-button" type="button" data-action="back-registry" aria-label="Назад к накладным">${icon('back', 18)}</button><h1>${isNew ? 'Новая транспортная накладная' : 'Транспортная накладная, информация грузоотправителя'}</h1></div>
      <div class="editor-actions"><button class="icon-button" type="button" data-action="save-draft" aria-label="Сохранить черновик">${icon('save', 19)}</button><button class="icon-button" type="button" data-action="print" aria-label="Печать">${icon('print', 19)}</button><button class="icon-button" type="button" data-action="download-document" aria-label="Скачать документ">${icon('download', 19)}</button><button class="button button-send" type="button" data-action="send-editor">Отправить${icon('send', 18)}</button></div>
    </header>
    <div class="editor-layout">
      <nav class="editor-outline" aria-label="Разделы документа">${editorSections.map(([id, label], index) => `<button type="button" class="${index === 0 ? 'is-active' : ''}" data-action="scroll-section" data-target="editor-${id}">${label}</button>`).join('')}</nav>
      <form class="editor-form" id="waybill-form" novalidate>
        <section class="form-section" id="editor-title"><span class="section-kicker">Титульный лист</span><h2>Транспортная накладная, информация грузоотправителя</h2>
          <div class="form-grid">${inputField('document-number', 'Номер документа', isNew ? '' : doc.id, { required: true, placeholder: 'Например, 5' })}${inputField('document-date', 'Дата составления', '20.08.2025', { required: true })}${selectField('document-kind', 'Вид перевозки', ['Автомобильная перевозка', 'Смешанная перевозка'])}</div>
        </section>
        <section class="form-section" id="editor-shipper"><h2>Грузоотправитель</h2><div class="form-grid">
          ${inputField('shipper-name', 'Наименование', isNew ? '' : 'ИП Всеволодов Пётр Спиридонович', { required: true, wide: true, placeholder: 'Наименование организации или ИП' })}${inputField('shipper-inn', 'ИНН', isNew ? '' : '700759528123', { required: true, hint: '10 или 12 цифр' })}${inputField('shipper-kpp', 'КПП', '530243956')}${inputField('shipper-address', 'Адрес места погрузки', '142008, Московская обл, г Домодедово, мкр. Южный, ул Батырева, д 29', { required: true, wide: true })}${inputField('shipper-comment', 'Комментарий к адресу', 'Въезд со двора, напротив арки', { wide: true })}
        </div></section>
        <section class="form-section" id="editor-carrier"><h2>Перевозчик и водитель</h2><div class="form-grid">
          ${inputField('carrier-name', 'Перевозчик', isNew ? '' : 'ООО ЛОГИСТИКА', { required: true, wide: true })}${inputField('driver-name', 'ФИО водителя', 'Бурякова-Теплякова Вячеслава Игоревна', { required: true })}${inputField('driver-phone', 'Телефон водителя', '+7 950 000 34 56', { required: true, type: 'tel' })}${inputField('transport-name', 'Транспортное средство', 'Грузовой фургон Мерседес-Бенц Актрос', { wide: true })}${inputField('transport-number', 'Государственный номер', 'Е444КХ777')}
        </div></section>
        <section class="form-section" id="editor-cargo"><div class="section-heading-row"><h2>Перечень грузов</h2><button class="text-button" type="button" data-action="add-cargo">${icon('plus', 16)}Добавить наименование</button></div><div id="cargo-list">${cargoRow(1)}</div></section>
        <section class="form-section" id="editor-transport"><h2>Транспортное средство</h2><div class="form-grid">
          ${inputField('trailer-number', 'Номер прицепа', 'А123БВ777')}${inputField('container-number', 'Номер контейнера', 'J739204827480')}${selectField('transport-owner', 'Принадлежность транспортного средства', ['Перевозчику', 'Грузоотправителю', 'Третьему лицу'])}
        </div></section>
        <section class="form-section" id="editor-loading"><h2>Погрузка и отгрузка</h2><div class="form-grid">
          ${inputField('loading-date', 'Планируемая дата погрузки', '21.08.2025', { type: 'text' })}${inputField('loading-time', 'Время погрузки', '09:00', { type: 'time' })}${inputField('loading-gln', 'GLN места', '5325685324789')}${inputField('loading-coordinates', 'Координаты места', '59.834438, 30.502664')}
        </div></section>
        <section class="form-section" id="editor-receiver"><h2>Грузополучатель</h2><div class="form-grid">
          ${inputField('receiver-name', 'Наименование', isNew ? '' : 'ООО «КАФЕ ПОДОЛЬСК»', { required: true, wide: true })}${inputField('receiver-inn', 'ИНН', '700759528123', { required: true })}${inputField('receiver-kpp', 'КПП', '530243956')}${inputField('delivery-address', 'Адрес доставки', '142008, Московская обл, г Домодедово, мкр. Южный, ул Батырева, д 29', { required: true, wide: true })}
        </div></section>
        <section class="form-section" id="editor-other"><h2>Особые отметки</h2><label class="form-field" for="document-comment"><span class="field-label">Комментарий к документу</span><textarea id="document-comment" rows="4" placeholder="Дополнительная информация для участников перевозки"></textarea></label></section>
        <section class="form-section" id="editor-cost"><h2>Стоимость перевозки</h2><div class="form-grid">
          ${inputField('shipping-cost', 'Стоимость без НДС, ₽', '25 000', { type: 'text' })}${selectField('cost-currency', 'Валюта', ['RUB — Российский рубль'])}${inputField('cost-vat', 'Сумма НДС, ₽', '5 000', { type: 'text' })}${inputField('cost-total', 'Итого, ₽', '30 000', { type: 'text' })}
        </div></section>
        <div class="form-bottom-actions"><button class="button button-secondary" type="button" data-action="save-draft">Сохранить черновик</button><button class="button button-primary" type="button" data-action="send-editor">Проверить и отправить</button></div>
      </form>
    </div>
  </main>`;
}

function render() {
  state.menuFor = state.view === 'editor' ? null : state.menuFor;
  const content = state.view === 'registry' ? `${sidebar()}${registryContent()}` : state.view === 'document' ? `${documentRail()}${documentContent(currentDocument())}` : editorContent(currentDocument());
  app.innerHTML = `<div class="app-shell ${state.view === 'registry' ? 'registry-view' : 'document-view'}">${topbar()}<div class="app-content">${content}</div></div>`;
  const floatingMenu = app.querySelector('.document-row .row-menu-floating');
  if (floatingMenu) {
    app.append(floatingMenu);
    if (state.menuAnchor) {
      const anchor = state.menuAnchor;
      const width = Math.min(270, window.innerWidth - 16);
      const left = Math.max(8, Math.min(anchor.right - width, window.innerWidth - width - 8));
      floatingMenu.style.width = `${width}px`;
      floatingMenu.style.left = `${left}px`;
      floatingMenu.style.top = `${anchor.bottom + 4}px`;
      const height = floatingMenu.offsetHeight;
      const top = anchor.bottom + 4 + height <= window.innerHeight - 8 ? anchor.bottom + 4 : Math.max(8, anchor.top - height - 4);
      floatingMenu.style.top = `${top}px`;
    }
  }
  document.title = state.view === 'registry' ? 'Доки — Накладные' : `${currentDocument().title} — Доки`;
}

let modalConfirmHandler = null;

function openModal({ title, text = '', body = '', confirmText = 'Подтвердить', cancelText = 'Отмена', danger = false, onConfirm = null, confirmOnly = true }) {
  modalConfirmHandler = onConfirm;
  modal.innerHTML = `<div class="modal-header"><h2 id="modal-title">${esc(title)}</h2><button class="icon-button" type="button" data-modal-close aria-label="Закрыть">${icon('close', 19)}</button></div>
    ${text ? `<p class="modal-text">${esc(text)}</p>` : ''}${body}
    <div class="modal-actions"><button class="button button-quiet" type="button" data-modal-close>${esc(cancelText)}</button>${confirmOnly ? `<button class="button ${danger ? 'button-danger' : 'button-primary'}" type="button" data-modal-confirm>${esc(confirmText)}</button>` : ''}</div>`;
  if (!modal.open) modal.showModal();
}

function closeModal() {
  modalConfirmHandler = null;
  if (modal.open) modal.close();
}

function toast(message, type = 'success', details = '') {
  const item = document.createElement('div');
  item.className = `toast toast-${type}`;
  item.innerHTML = `${icon(type === 'error' ? 'alert' : 'check', 18)}<span><strong>${esc(message)}</strong>${details ? `<small>${esc(details)}</small>` : ''}</span><button type="button" aria-label="Закрыть уведомление">${icon('close', 15)}</button>`;
  item.querySelector('button').addEventListener('click', () => item.remove());
  toastRegion.append(item);
  window.setTimeout(() => item.remove(), 4500);
}

function downloadFile(name, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportArchive(id) {
  const doc = documents.find(item => item.id === id);
  if (!doc) return;
  downloadFile(`Архив документооборота ${doc.shortTitle}.txt`, `${doc.title}\nСтатус: ${statusMeta[doc.status].label}\nГрузоотправитель: ${doc.shipper}\nПеревозчик: ${doc.carrier}\nГрузополучатель: ${doc.receiver}\nПоследнее изменение: ${doc.date}\nУИД перевозки: 550e8400-e29b-41d4-a716-446655440000`);
  toast('Архив документооборота сформирован');
}

function confirmDelete(id) {
  const doc = documents.find(item => item.id === id);
  if (!doc) return;
  openModal({ title: 'Удалить документ?', text: `${doc.title} будет удалён из реестра. Это действие нельзя отменить.`, confirmText: 'Удалить', danger: true, onConfirm: () => {
    const index = documents.findIndex(item => item.id === id);
    if (index >= 0) documents.splice(index, 1);
    state.menuFor = null;
    state.view = 'registry';
    render();
    toast('Документ удалён');
  }});
}

function changeDepartment(id) {
  const doc = documents.find(item => item.id === id);
  if (!doc) return;
  openModal({ title: 'Сменить подразделение', text: doc.title, body: `<label class="form-field modal-field"><span class="field-label">Подразделение</span><select id="department-select"><option>Основное подразделение</option><option>Отдел логистики</option><option>Склад №1</option></select>${icon('chevronDown', 16)}</label>`, confirmText: 'Сохранить', onConfirm: () => {
    const department = document.querySelector('#department-select')?.value || 'Основное подразделение';
    state.menuFor = null;
    render();
    toast(`Подразделение изменено: ${department}`);
  }});
}

function recipientCard(recipient) {
  return `<article class="recipient-card">
    <h3>${esc(recipient.name)}</h3>
    <p class="recipient-uid">${esc(recipient.uid)}</p>
    <p class="recipient-tax">ИНН ${esc(recipient.inn)} <span>КПП ${esc(recipient.kpp)}</span></p>
    <dl class="recipient-details">
      <div><dt>Оператор</dt><dd>${esc(recipient.operator)}</dd></div>
      ${recipient.comment ? `<div><dt>Комментарий</dt><dd>${esc(recipient.comment)}</dd></div>` : ''}
      <div><dt>Документы</dt><dd>${esc(recipient.documents)}${recipient.documents === 'Информация отсутствует' ? ` <span class="recipient-info" title="Оператор не передал сведения о документах">i</span>` : ''}</dd></div>
    </dl>
    <div class="recipient-card-actions"><button class="button button-secondary" type="button" data-recipient-send="${recipient.id}">Отправить</button></div>
  </article>`;
}

function renderRecipientDrawer() {
  const query = state.recipientQuery.trim().toLocaleLowerCase('ru');
  const matches = recipients.filter(recipient => [recipient.name, recipient.uid, recipient.inn, recipient.operator].join(' ').toLocaleLowerCase('ru').includes(query));
  recipientModal.innerHTML = `<div class="recipient-shell">
    <header class="recipient-header"><div><h2 id="recipient-title">Отправка черновика</h2><p>Выберите контрагента, для которого подготовлен черновик документа</p></div><button class="icon-button" type="button" data-recipient-close aria-label="Закрыть">${icon('close', 19)}</button></header>
    <div class="recipient-search-wrap"><label class="recipient-search"><span class="sr-only">Поиск получателя</span>${icon('search', 17)}<input id="recipient-search" type="search" value="${esc(state.recipientQuery)}" placeholder="Поиск контрагента" autocomplete="off">${state.recipientQuery ? `<button type="button" data-recipient-clear aria-label="Очистить поиск">${icon('close', 16)}</button>` : ''}</label></div>
    <div class="recipient-list" aria-live="polite">${matches.length ? matches.map(recipientCard).join('') : `<div class="recipient-empty">${icon('search', 26)}<h3>Получатели не найдены</h3><p>Измените запрос или очистите поиск.</p><button class="button button-secondary" type="button" data-recipient-clear>Очистить поиск</button></div>`}</div>
  </div>`;
}

function openRecipientDrawer(id) {
  if (!documents.some(doc => doc.id === id)) return;
  state.recipientDocId = id;
  state.recipientQuery = '';
  state.menuFor = null;
  state.menuAnchor = null;
  render();
  renderRecipientDrawer();
  if (!recipientModal.open) recipientModal.showModal();
  const input = document.querySelector('#recipient-search');
  input?.focus();
  input?.setSelectionRange(input.value.length, input.value.length);
}

function closeRecipientDrawer() {
  state.recipientDocId = null;
  if (recipientModal.open) recipientModal.close();
}

function sendDraftToRecipient(recipientId) {
  const doc = documents.find(item => item.id === state.recipientDocId);
  const recipient = recipients.find(item => item.id === recipientId);
  if (!doc || !recipient) return;
  closeRecipientDrawer();
  const index = documents.findIndex(item => item.id === doc.id);
  if (index >= 0) documents.splice(index, 1);
  state.view = 'registry';
  state.activeId = documents[0]?.id || null;
  state.menuFor = null;
  state.menuAnchor = null;
  render();
  toast('Документ отправлен как черновик', 'success', `Документ ${doc.title} отправлен контрагенту`);
}

function collectEditor(doc) {
  const value = id => document.querySelector(`#${id}`)?.value.trim() || '';
  if (!document.querySelector('#waybill-form')) return;
  doc.shipper = value('shipper-name') || '—';
  doc.carrier = value('carrier-name') || '—';
  doc.receiver = value('receiver-name') || '—';
  const number = value('document-number') || doc.id;
  const date = value('document-date') || '20.08.2025';
  doc.title = `Транспортная накладная №${number} от ${date}`;
  doc.shortTitle = `№${number} от ${date}`;
}

function validateEditor() {
  const form = document.querySelector('#waybill-form');
  if (!form) return false;
  let firstInvalid = null;
  form.querySelectorAll('[data-required="true"]').forEach(input => {
    const field = input.closest('.form-field');
    const invalid = !input.value.trim();
    field.classList.toggle('has-error', invalid);
    input.setAttribute('aria-invalid', String(invalid));
    if (invalid && !firstInvalid) firstInvalid = input;
  });
  if (firstInvalid) {
    firstInvalid.focus();
    firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast('Заполните обязательные поля', 'error');
    return false;
  }
  return true;
}

function saveDraft() {
  const doc = currentDocument();
  collectEditor(doc);
  if (doc.id === 'new') doc.status = 'draft';
  toast('Черновик сохранён в этом прототипе');
}

function sendEditor() {
  if (!validateEditor()) return;
  const doc = currentDocument();
  collectEditor(doc);
  openModal({ title: 'Отправить транспортную накладную?', text: 'Проверьте данные грузоотправителя, перевозчика и груза. После отправки документ будет ожидать приёмки.', confirmText: 'Отправить', onConfirm: () => {
    if (doc.id === 'new') doc.id = (document.querySelector('#document-number')?.value || '5').trim();
    doc.status = 'waiting';
    doc.date = '21.12.2026 в 18:40';
    doc.roles = ['shipper', 'carrier'];
    state.view = 'registry';
    state.activeId = doc.id;
    render();
    toast('Документ отправлен и ожидает приёмки');
  }});
}

app.addEventListener('click', event => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) {
    if (state.menuFor || state.orgOpen || state.profileOpen) {
      state.menuFor = null; state.orgOpen = false; state.profileOpen = false; render();
    }
    return;
  }
  const action = trigger.dataset.action;
  const id = trigger.dataset.id;
  if (!['open-row-menu', 'document-more'].includes(action)) state.menuFor = null;

  switch (action) {
    case 'back-registry': state.view = 'registry'; state.sidebarOpen = false; state.orgOpen = false; state.profileOpen = false; render(); break;
    case 'open-document': {
      const doc = documents.find(item => item.id === id);
      if (!doc) break;
      state.activeId = id;
      state.view = doc.status === 'error' ? 'editor' : 'document';
      state.menuFor = null;
      render();
      break;
    }
    case 'edit-document': state.activeId = id; state.view = 'editor'; render(); break;
    case 'new-document': {
      if (!documents.some(doc => doc.id === 'new')) documents.unshift({ id: 'new', title: 'Новая транспортная накладная', shortTitle: 'Новая накладная', shipper: '—', carrier: '—', receiver: '—', status: 'draft', date: 'Только что', roles: ['shipper', 'carrier'] });
      state.activeId = 'new'; state.view = 'editor'; state.sidebarOpen = false; render(); break;
    }
    case 'open-row-menu': {
      const opening = state.menuFor !== id;
      const rect = trigger.getBoundingClientRect();
      state.menuFor = opening ? id : null;
      state.menuAnchor = opening ? { top: rect.top, bottom: rect.bottom, right: rect.right } : null;
      state.filterOpen = false;
      render();
      break;
    }
    case 'send-draft': openRecipientDrawer(id); break;
    case 'delete-document': confirmDelete(id); break;
    case 'change-department': changeDepartment(id); break;
    case 'export-archive': state.menuFor = null; render(); exportArchive(id); break;
    case 'document-more': state.menuFor = state.menuFor === id ? null : id; state.filterOpen = false; render(); break;
    case 'select-role': state.role = trigger.dataset.role; state.filterOpen = false; render(); break;
    case 'clear-search': state.query = ''; render(); break;
    case 'toggle-filter': state.filterOpen = !state.filterOpen; state.menuFor = null; render(); break;
    case 'reset-filter': state.statusFilters.clear(); render(); break;
    case 'apply-filter': {
      state.statusFilters = new Set([...document.querySelectorAll('.filter-popover input:checked')].map(input => input.value));
      state.filterOpen = false; render(); break;
    }
    case 'reset-registry': state.query = ''; state.role = 'shipper'; state.statusFilters.clear(); state.filterOpen = false; render(); break;
    case 'toggle-sidebar': state.sidebarOpen = !state.sidebarOpen; render(); break;
    case 'close-sidebar': state.sidebarOpen = false; render(); break;
    case 'collapse-sidebar': state.sidebarCollapsed = !state.sidebarCollapsed; state.sidebarOpen = false; render(); break;
    case 'toggle-org': state.orgOpen = !state.orgOpen; state.profileOpen = false; render(); break;
    case 'select-org': state.organization = trigger.dataset.org; state.orgOpen = false; render(); toast('Организация переключена'); break;
    case 'toggle-profile': state.profileOpen = !state.profileOpen; state.orgOpen = false; render(); break;
    case 'apps': toast('Переключение приложений доступно в полной версии сервиса'); break;
    case 'notifications': toast('Новых уведомлений нет'); break;
    case 'help': toast('Справка откроется в полной версии сервиса'); break;
    case 'support': toast('Обращение в поддержку доступно в полной версии'); break;
    case 'profile': state.profileOpen = false; render(); toast('Профиль пользователя'); break;
    case 'logout': state.profileOpen = false; render(); toast('Выход не выполняется в демонстрационном прототипе'); break;
    case 'nav': toast(`Раздел «${trigger.dataset.label}» не входит в этот сценарий`); break;
    case 'order-info': toast('Заказ №1 от 06.02.2026'); break;
    case 'open-full': toast('Документ уже открыт в полноэкранном режиме'); break;
    case 'copy-uid': {
      const uid = '550e8400-e29b-41d4-a716-446655440000';
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(uid).then(() => toast('УИД перевозки скопирован')).catch(() => { downloadFile('УИД перевозки.txt', uid); toast('УИД перевозки скачан'); });
      else { downloadFile('УИД перевозки.txt', uid); toast('УИД перевозки скачан'); }
      break;
    }
    case 'sign-send': {
      const doc = documents.find(item => item.id === id);
      if (!doc) break;
      if (doc.status === 'error') { state.view = 'editor'; state.activeId = id; render(); break; }
      if (doc.status === 'waiting') { toast('Документ отправлен. Ожидается приёмка контрагентом'); break; }
      openModal({ title: 'Подписать и отправить документ?', text: doc.title, confirmText: 'Подписать и отправить', onConfirm: () => { doc.status = 'waiting'; doc.date = '21.12.2026 в 18:40'; render(); toast('Документ подписан и отправлен'); }});
      break;
    }
    case 'send-editor': sendEditor(); break;
    case 'save-draft': saveDraft(); break;
    case 'print': window.print(); break;
    case 'download-document': {
      const doc = currentDocument(); collectEditor(doc);
      downloadFile(`${doc.shortTitle}.txt`, `${doc.title}\nГрузоотправитель: ${doc.shipper}\nПеревозчик: ${doc.carrier}\nГрузополучатель: ${doc.receiver}\nСтатус: ${statusMeta[doc.status].label}`);
      toast('Описание документа скачано'); break;
    }
    case 'add-cargo': {
      const list = document.querySelector('#cargo-list');
      if (list) { const count = list.querySelectorAll('.cargo-row').length + 1; list.insertAdjacentHTML('beforeend', cargoRow(count)); list.lastElementChild.querySelector('input')?.focus(); }
      break;
    }
    case 'remove-cargo': {
      const rows = document.querySelectorAll('#cargo-list .cargo-row');
      if (rows.length <= 1) toast('В документе должна остаться хотя бы одна строка груза', 'error');
      else { trigger.closest('.cargo-row').remove(); document.querySelectorAll('#cargo-list .cargo-row').forEach((row, index) => row.querySelector('.cargo-number').textContent = index + 1); }
      break;
    }
    case 'scroll-section': {
      document.querySelectorAll('.editor-outline button').forEach(button => button.classList.toggle('is-active', button === trigger));
      document.querySelector(`#${trigger.dataset.target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
  }
});

app.addEventListener('input', event => {
  if (event.target.id === 'registry-search') {
    state.query = event.target.value;
    const position = event.target.selectionStart;
    render();
    const input = document.querySelector('#registry-search');
    input?.focus();
    input?.setSelectionRange(position, position);
  }
  if (event.target.matches('[data-required="true"]') && event.target.value.trim()) {
    event.target.closest('.form-field')?.classList.remove('has-error');
    event.target.setAttribute('aria-invalid', 'false');
  }
});

app.addEventListener('change', event => {
  if (event.target.id === 'page-size') { state.pageSize = event.target.value; toast(`Отображается по ${state.pageSize} строк на странице`); }
});

app.addEventListener('keydown', event => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('tr.document-row')) {
    event.preventDefault();
    const doc = documents.find(item => item.id === event.target.dataset.id);
    if (doc) { state.activeId = doc.id; state.view = doc.status === 'error' ? 'editor' : 'document'; render(); }
  }
  if (event.key === 'Escape' && (state.menuFor || state.orgOpen || state.profileOpen || state.filterOpen)) {
    state.menuFor = null; state.orgOpen = false; state.profileOpen = false; state.filterOpen = false; render();
  }
});

modal.addEventListener('click', event => {
  if (event.target === modal || event.target.closest('[data-modal-close]')) { closeModal(); return; }
  if (event.target.closest('[data-modal-confirm]')) {
    const handler = modalConfirmHandler;
    closeModal();
    handler?.();
    return;
  }
  const command = event.target.closest('[data-modal-command]');
  if (command) {
    const id = command.dataset.id;
    closeModal();
    if (command.dataset.modalCommand === 'export') exportArchive(id);
    if (command.dataset.modalCommand === 'department') changeDepartment(id);
    if (command.dataset.modalCommand === 'delete') confirmDelete(id);
  }
});

recipientModal.addEventListener('click', event => {
  if (event.target === recipientModal || event.target.closest('[data-recipient-close]')) { closeRecipientDrawer(); return; }
  if (event.target.closest('[data-recipient-clear]')) {
    state.recipientQuery = '';
    renderRecipientDrawer();
    document.querySelector('#recipient-search')?.focus();
    return;
  }
  const sendButton = event.target.closest('[data-recipient-send]');
  if (sendButton) sendDraftToRecipient(sendButton.dataset.recipientSend);
});

recipientModal.addEventListener('input', event => {
  if (event.target.id !== 'recipient-search') return;
  state.recipientQuery = event.target.value;
  const position = event.target.selectionStart;
  renderRecipientDrawer();
  const input = document.querySelector('#recipient-search');
  input?.focus();
  input?.setSelectionRange(position, position);
});

recipientModal.addEventListener('cancel', () => { state.recipientDocId = null; });

modal.addEventListener('cancel', () => { modalConfirmHandler = null; });

render();
