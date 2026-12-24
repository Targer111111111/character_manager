const numberInputClass = "bg-[#161616] border border-[#333] hover:border-[#555] focus:border-[#777] rounded text-center outline-none text-[#e0e0e0] font-bold w-full transition-colors no-spinners";
const statBoxClass = "w-28 h-24 bg-[#232323] border border-[#333] rounded-lg shadow-sm flex flex-col items-center justify-center p-3 gap-2";
const sectionTitleClass = "flex items-center gap-2 mb-3 pb-2 border-b border-[#333] text-[#e0e0e0]";
const listInputClass = "w-full bg-[#1a1a1a] border border-[#333] rounded px-2 sm:px-3 py-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm transition-colors";

const renderError = () => {
    if (!state.errorMsg) return '';
    return `
        <div class="fixed top-5 left-1/2 -translate-x-1/2 bg-red-900/90 text-red-100 px-6 py-3 rounded-lg shadow-xl border border-red-700 z-[70] animate-bounce">
            ${escapeHTML(state.errorMsg)}
        </div>
    `;
};

const renderToast = () => {
    if (!state.toastMsg) return '';
    return `
        <div class="fixed top-5 left-1/2 -translate-x-1/2 bg-[#1c2536]/95 text-indigo-100 px-5 py-3 rounded-lg shadow-2xl border border-indigo-500/60 z-[70] text-sm font-medium text-center max-w-[90vw] animate-[fadeIn_0.2s_ease-out]">
            ${escapeHTML(state.toastMsg)}
        </div>
    `;
};

const renderTopBar = () => {
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    const searchBtnClass = state.isSearchOpen
        ? 'bg-[#3b3b3b] border-[#666] text-white'
        : 'bg-[#2a2a2a] hover:bg-[#333] border-[#444] text-[#e0e0e0]';

    const restBtnClass = state.isRestModalOpen
        ? 'bg-indigo-900/50 border-indigo-400 text-indigo-200'
        : 'bg-[#2a2a2a] hover:bg-[#333] border-[#444] text-[#e0e0e0]';

    const searchPanel = state.isSearchOpen ? `
        <div class="absolute left-0 top-full mt-2 z-[55] w-full md:w-1/2 bg-[#191919] border border-[#444] rounded-lg p-3 shadow-2xl flex flex-col gap-3 animate-[fadeIn_0.15s_ease-out]">
            <div class="flex items-center gap-2">
                <span class="text-[#888] pl-1 select-none">🔍</span>
                <input
                    type="text"
                    id="global-search-input"
                    value="${escapeHTML(state.searchQuery)}"
                    placeholder="Поиск по библиотекам..."
                    autocomplete="off"
                    class="w-full bg-[#121212] border border-[#333] focus:border-[#666] rounded px-3 py-2 outline-none text-[#e0e0e0] text-sm transition-colors"
                />
                <button
                    data-action="clear-search"
                    class="px-2.5 py-2 bg-[#262626] hover:bg-[#333] border border-[#3a3a3a] rounded text-xs text-[#aaa] hover:text-white transition-colors flex-shrink-0"
                    title="Очистить"
                >⌫</button>
                <button
                    data-action="toggle-search"
                    class="px-2.5 py-2 bg-[#262626] hover:bg-[#333] border border-[#3a3a3a] rounded text-xs text-[#aaa] hover:text-white transition-colors flex-shrink-0"
                    title="Закрыть поиск (Esc)"
                >✕</button>
            </div>
            <div id="global-search-results">
                ${renderSearchResultsHTML(state.searchQuery, char)}
            </div>
        </div>
    ` : '';

    return `
        <div class="relative w-full max-w-6xl mb-8 border-b border-[#333] pb-6 flex flex-col">
            <div class="flex flex-wrap gap-3 sm:gap-4 w-full justify-start items-center">
                <button data-action="export" class="flex items-center gap-2 px-4 py-2 bg-[#2a2a2a] hover:bg-[#333] border border-[#444] rounded-md transition-all active:scale-95 text-sm font-medium">
                    <span>📥</span> Скачать
                </button>
                
                <label class="flex items-center gap-2 px-4 py-2 bg-[#2a2a2a] hover:bg-[#333] border border-[#444] rounded-md transition-all active:scale-95 cursor-pointer text-sm font-medium">
                    <span>📤</span> Вставить
                    <input type="file" accept=".json" class="hidden" id="import-file" />
                </label>

                <button data-action="toggle-search" class="w-[38px] h-[38px] flex items-center justify-center border rounded-md transition-all active:scale-95 text-sm font-medium ${searchBtnClass}" title="Поиск по библиотеке (Ctrl+F)">
                    <span>🔍</span>
                </button>

                <button data-action="open-rest" class="w-[38px] h-[38px] flex items-center justify-center border rounded-md transition-all active:scale-95 text-sm font-medium ${restBtnClass}" title="Отдых">
                    <span>🌙</span>
                </button>
                
                <button data-action="open-modal" class="flex items-center gap-2 px-4 py-2 bg-[#333] hover:bg-[#444] border border-[#555] rounded-md transition-all active:scale-95 text-sm font-medium ml-auto">
                    <span>👥</span> Выбрать персонажа
                </button>
            </div>
            ${searchPanel}
        </div>
    `;
};

const renderArraySection = (char, field, icon, title, min, max) => {
    const arr = char[field] || [];
    const isComplexObj = ['skills', 'inventory', 'actions', 'buffs'].includes(field);
    
    const htmlItems = arr.map((item, index) => {
        const textVal = isComplexObj ? (item.name || '') : item;
        let extraInputs = '';
        let statusToggle = '';

        if (field === 'skills' || field === 'actions') {
            const status = item.status || 0;
            const statusIcons = [
                '<div class="w-3 h-3 border-2 border-[#555] rounded-sm"></div>',
                '✅', '🧬', '🦠', '🔥'
            ];
            const displayIcon = (field === 'skills' && status === 4)
                ? statusIcons[0]
                : (statusIcons[status] || statusIcons[0]);
            statusToggle = `
                <button data-action="toggle-status" data-field="${field}" data-index="${index}" class="w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0 flex items-center justify-center bg-[#1a1a1a] hover:bg-[#2a2a2a] border border-[#333] rounded transition-colors text-xs sm:text-sm focus:outline-none" title="Сменить статус">
                    ${displayIcon}
                </button>
            `;
        }

        let tooltipContent = '';
        let matchedClass = '';
        const searchKey = textVal.trim().toLowerCase();
        const isItemField = field === 'inventory' || field === 'equipment';
        const targetLibrary = isItemField ? window.flatItemLibrary : window.flatLibrary;
        
        if (targetLibrary && targetLibrary[searchKey] !== undefined) {
            if (!isItemField && window.flatLibraryFull && window.flatLibraryFull[searchKey]) {
                tooltipContent = formatActionTooltip(char, window.flatLibraryFull[searchKey]);
            } else if (isItemField && window.flatItemLibraryFull && window.flatItemLibraryFull[searchKey]) {
                tooltipContent = formatItemTooltip(window.flatItemLibraryFull[searchKey]);
            } else {
                tooltipContent = parseEmojis(escapeHTML(targetLibrary[searchKey]));
            }
            matchedClass = 'lib-matched'; 
        }

        if (field === 'equipment' && window.flatWeaponsLibrary && window.flatWeaponsLibrary[searchKey]) {
            const weaponData = window.flatWeaponsLibrary[searchKey];
            matchedClass = 'lib-matched';
            tooltipContent = formatWeaponTooltip(weaponData);
        }

        let damageDisplay = '';
        if (field === 'equipment' && index < 2) {
            let boxContent = '-';
            let boxTitle = '';
            let boxClass = 'w-[70px] sm:w-[85px] bg-[#1a1a1a] border border-[#333] rounded px-1 py-2 text-[#666] text-sm text-center flex-shrink-0 cursor-default flex items-center justify-center';

            if (window.flatWeaponsLibrary && window.flatWeaponsLibrary[searchKey]) {
                const weaponData = window.flatWeaponsLibrary[searchKey];
                const hasDamage = weaponData.damage && weaponData.damage !== '0' && weaponData.damage !== '-';
                
                if (hasDamage) {
                    const statMod = getStatTotalByShortName(char, weaponData.stat);
                    let modTotal = (weaponData.damage_mod || 0) + statMod;
                    let modString = modTotal > 0 ? `+${modTotal}` : (modTotal < 0 ? `${modTotal}` : '');
                    boxContent = `${weaponData.damage}${modString}`;
                    boxTitle = `Урон: ${boxContent}${weaponData.stat ? ` (${weaponData.stat.toUpperCase()})` : ''}`;
                    boxClass = 'w-[70px] sm:w-[85px] bg-[#232323] border border-[#444] rounded px-1 py-2 text-[#e0e0e0] text-sm text-center flex-shrink-0 cursor-default flex items-center justify-center font-mono';
                } else {
                    boxClass = 'w-[70px] sm:w-[85px] bg-[#232323] border border-[#444] rounded px-1 py-2 text-[#666] text-sm text-center flex-shrink-0 cursor-default flex items-center justify-center';
                }
            }
            damageDisplay = `<div id="damage-display-${index}" class="${boxClass}" title="${boxTitle}">${boxContent}</div>`;
        }
        
        if (field === 'skills' || field === 'inventory') {
            const extraVal = item.val || '';
            const placeholderVal = field === 'skills' ? 'Мод.' : 'Кол.';
            extraInputs = `
                <input type="text" data-field="${field}" data-index="${index}" data-subfield="val" value="${escapeHTML(extraVal)}" placeholder="${placeholderVal}" class="w-16 bg-[#1a1a1a] border border-[#333] rounded px-1 sm:px-2 py-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm text-center transition-colors flex-shrink-0" />
            `;
        } 
        else if (field === 'actions') {
            const libItem = window.flatLibraryFull && window.flatLibraryFull[searchKey];
            if (libItem) {
                const computed = computeActionFieldsFromLib(char, libItem);
                item.sl = computed.sl;
                if (libItem.actionType) {
                    item.type = computed.type;
                } else if (['action', 'skill', '-'].includes(item.type)) {
                    item.type = '';
                }
            }

            const slVal = item.sl || '';
            const costVal = item.cost || '';
            const typeVal = (item.type && item.type !== '-') ? item.type : '';

            const slReadOnly = libItem ? 'readonly' : '';
            const slClassExtra = libItem ? 'cursor-not-allowed opacity-70' : '';
            const typeReadOnly = (libItem && libItem.actionType) ? 'readonly' : '';
            const typeClassExtra = (libItem && libItem.actionType) ? 'cursor-not-allowed opacity-70' : '';
            const wasMatchedAttr = libItem ? 'data-was-matched="true"' : '';

            extraInputs = `
                <div class="flex items-center gap-1 flex-shrink-0">
                    <span class="text-[#888] text-xs font-bold pl-1">СЛ:</span>
                    <input type="text" maxlength="2" data-field="${field}" data-index="${index}" data-subfield="sl" value="${escapeHTML(slVal)}" placeholder="-" class="w-7 sm:w-8 bg-[#1a1a1a] border border-[#333] rounded px-1 py-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm text-center transition-colors ${slClassExtra}" ${slReadOnly} />
                </div>
                <input type="text" data-field="${field}" data-index="${index}" data-subfield="cost" value="${escapeHTML(costVal)}" placeholder="Затр" class="w-12 sm:w-14 bg-[#1a1a1a] border border-[#333] rounded px-1 py-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm text-center transition-colors flex-shrink-0" />
                <input type="text" data-field="${field}" data-index="${index}" data-subfield="type" value="${escapeHTML(typeVal)}" placeholder="Тип" class="w-[75px] sm:w-[90px] bg-[#1a1a1a] border border-[#333] rounded px-1 py-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm transition-colors flex-shrink-0 text-center ${typeClassExtra}" ${typeReadOnly} />
            `;
            
            return `
                <div class="flex items-center gap-1 sm:gap-2 w-full">
                    <span class="text-[#555] font-mono text-xs w-5 flex-shrink-0 text-center">${index + 1}.</span>
                    ${statusToggle}
                    <div class="tooltip-container">
                        <input type="text" data-field="${field}" data-index="${index}" data-subfield="name" ${wasMatchedAttr} value="${escapeHTML(textVal)}" placeholder="${title}..." class="${listInputClass} ${matchedClass}" />
                        <div class="tooltip-box" data-tooltip-id="${field}-${index}">${tooltipContent}</div>
                    </div>
                    ${damageDisplay}
                    ${extraInputs}
                </div>
            `;
        }
        else if (field === 'buffs') {
            const valVal = item.val || '';
            const statVal = item.stat || '';
            extraInputs = `
                <select data-field="${field}" data-index="${index}" data-subfield="val" class="w-[50px] sm:w-[55px] bg-[#1a1a1a] border border-[#333] rounded px-1 py-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm text-center transition-colors flex-shrink-0 cursor-pointer" title="Значение">
                    <option value="" ${valVal === '' ? 'selected' : ''} disabled hidden>-</option>
                    <option value="2" ${valVal === '2' ? 'selected' : ''}>+2</option>
                    <option value="1" ${valVal === '1' ? 'selected' : ''}>+1</option>
                    <option value="-1" ${valVal === '-1' ? 'selected' : ''}>-1</option>
                    <option value="-2" ${valVal === '-2' ? 'selected' : ''}>-2</option>
                </select>
                <select data-field="${field}" data-index="${index}" data-subfield="stat" class="w-[55px] sm:w-[65px] bg-[#1a1a1a] border border-[#333] rounded px-1 py-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm text-center transition-colors flex-shrink-0 cursor-pointer" title="Характеристика">
                    <option value="" ${statVal === '' ? 'selected' : ''} disabled hidden>-</option>
                    <option value="сил" ${statVal === 'сил' ? 'selected' : ''}>сил</option>
                    <option value="лов" ${statVal === 'лов' ? 'selected' : ''}>лов</option>
                    <option value="рзм" ${statVal === 'рзм' ? 'selected' : ''}>рзм</option>
                    <option value="хп" ${statVal === 'хп' ? 'selected' : ''}>хп</option>
                    <option value="ен" ${statVal === 'ен' ? 'selected' : ''}>ен</option>
                </select>
            `;
        }

        let indexDisplay = `${index + 1}.`;
        if (field === 'inventory' && (index + 1) >= 4) {
            indexDisplay = '🎒';
        } else if (field === 'equipment' && index < 2) {
            indexDisplay = '✋';
        }

        return `
            <div class="flex items-center gap-1 sm:gap-2 w-full">
                <span class="text-[#555] font-mono text-xs w-5 flex-shrink-0 text-center">${indexDisplay}</span>
                ${statusToggle}
                <div class="tooltip-container">
                    <input type="text" data-field="${field}" data-index="${index}" ${isComplexObj ? 'data-subfield="name"' : ''} value="${escapeHTML(textVal)}" placeholder="${title}..." class="${listInputClass} ${matchedClass}" />
                    <div class="tooltip-box" data-tooltip-id="${field}-${index}">${tooltipContent}</div>
                </div>
                ${damageDisplay}
                ${extraInputs}
            </div>
        `;
    }).join('');

    const hasLimits = min !== undefined && max !== undefined;
    const buttons = hasLimits ? `
        <div class="flex gap-2 mt-3">
            <button data-action="adjust-array" data-field="${field}" data-add="true" data-min="${min}" data-max="${max}" ${arr.length >= max ? 'disabled' : ''} class="flex-1 flex items-center justify-center py-1.5 bg-[#2a2a2a] hover:bg-[#333] disabled:opacity-30 rounded border border-[#333] transition-colors">➕</button>
            <button data-action="adjust-array" data-field="${field}" data-add="false" data-min="${min}" data-max="${max}" ${arr.length <= min ? 'disabled' : ''} class="flex-1 flex items-center justify-center py-1.5 bg-[#2a2a2a] hover:bg-[#333] disabled:opacity-30 rounded border border-[#333] transition-colors">➖</button>
        </div>
    ` : '';

    return `
        <div class="flex flex-col">
            <div class="${sectionTitleClass}">
                <span>${icon}</span>
                <h3 class="text-lg font-semibold tracking-wide uppercase">${title}</h3>
                ${hasLimits ? `<span class="ml-auto text-xs text-[#555]">${arr.length} / ${max}</span>` : ''}
            </div>
            <div class="flex flex-col gap-2">${htmlItems}</div>
            ${buttons}
        </div>
    `;
};

const renderCharacter = () => {
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    if (!char) return `<div class="flex flex-col items-center justify-center h-64 text-[#666] mt-20 w-full"><h2 class="text-xl font-medium mb-6">Список персонажей пуст</h2></div>`;

    const hpMaxBuff = getBuffForStat(char, 'hpMax');
    const enMaxBuff = getBuffForStat(char, 'enMax');
    const strBuff = getBuffForStat(char, 'strength');
    const dexBuff = getBuffForStat(char, 'dexterity');
    const mindBuff = getBuffForStat(char, 'mind');

    const hpMaxDisplay = char.hpMax === '' ? '' : char.hpMax + hpMaxBuff;
    const enMaxDisplay = char.enMax === '' ? '' : char.enMax + enMaxBuff;

    const formatStatDisplay = (baseVal, buffVal) => {
        if (baseVal === '') return '';
        let total = (parseInt(baseVal) || 0) + buffVal;
        return total > 0 ? '+' + total : total.toString();
    };

    const getStatColorClass = (buffAmount) => {
        if (buffAmount > 0) return 'text-green-400 border-green-700/50 shadow-[0_0_8px_rgba(74,222,128,0.15)]';
        if (buffAmount < 0) return 'text-red-400 border-red-700/50 shadow-[0_0_8px_rgba(248,113,113,0.15)]';
        return '';
    };

    const bodyMod = calculateBodyMod(char.hpCurrent);
    const bodyTextColor = bodyMod > 0 ? 'text-green-400' : (bodyMod < 0 ? 'text-red-400' : 'text-[#e0e0e0]');
    const bodyInputClass = numberInputClass.replace('text-[#e0e0e0]', bodyTextColor);

    const hiddenStats = Array.isArray(char.hiddenStats) ? char.hiddenStats : DEFAULT_HIDDEN_STATS;
    const isVisible = (key) => !hiddenStats.includes(key);
    const availableToAdd = TOGGLEABLE_STATS.filter(item => hiddenStats.includes(item.key));

    const getStatPreviewValue = (key) => {
        if (key === 'strength') return formatStatDisplay(char.strength, strBuff) || '0';
        if (key === 'dexterity') return formatStatDisplay(char.dexterity, dexBuff) || '0';
        if (key === 'mind') return formatStatDisplay(char.mind, mindBuff) || '0';
        if (key === 'body') return formatBodyMod(char.hpCurrent);
        if (key === 'charisma') return DICE_MODIFIER_OPTIONS.includes(char.charisma) ? char.charisma : '0';
        if (key === 'wisdom') return DICE_MODIFIER_OPTIONS.includes(char.wisdom) ? char.wisdom : '0';
        if (key === 'cons') return `${char.consCurrent ?? 0}/${char.consMax ?? 0}`;
        return '-';
    };

    const editBoxBorder = state.isEditingStats ? 'border-dashed border-amber-500/60' : '';
    const renderHideBtn = (key, title) => state.isEditingStats ? `
        <button
            data-action="hide-stat"
            data-stat-key="${key}"
            class="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-900/90 hover:bg-red-700 text-red-100 border border-red-500/70 flex items-center justify-center text-xs font-bold shadow-md transition-transform active:scale-90 z-10"
            title="Убрать ${title}"
        >×</button>
    ` : '';

    const renderDiceOptions = (currentVal) => {
        const val = DICE_MODIFIER_OPTIONS.includes(currentVal) ? currentVal : '0';
        return DICE_MODIFIER_OPTIONS.map(opt =>
            `<option value="${opt}" ${val === opt ? 'selected' : ''}>${opt}</option>`
        ).join('');
    };

    const editBtnClass = state.isEditingStats
        ? 'bg-amber-900/50 border-amber-500 text-amber-300'
        : 'bg-[#232323] hover:bg-[#2e2e2e] border-[#333] hover:border-[#555] text-[#aaa]';

    const addBtnClass = state.isAddStatMenuOpen
        ? 'bg-[#3b3b3b] border-[#666] text-white'
        : 'bg-[#232323] hover:bg-[#2e2e2e] border-[#333] hover:border-[#555] text-[#aaa]';

    const addMenuHtml = (state.isAddStatMenuOpen && availableToAdd.length > 0) ? `
        <div id="add-stat-menu" class="absolute left-0 top-full mt-2 z-50 w-60 bg-[#1c1c1c] border border-[#444] rounded-lg shadow-2xl p-1.5 flex flex-col gap-1 animate-[fadeIn_0.15s_ease-out]">
            <div class="text-[10px] uppercase tracking-wider text-[#777] px-2 py-1 font-semibold">Добавить на лист</div>
            ${availableToAdd.map(item => `
                <button
                    data-action="show-stat"
                    data-stat-key="${item.key}"
                    class="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#2d2d2d] text-sm text-[#e0e0e0] flex items-center justify-between gap-2 transition-colors"
                >
                    <span class="flex items-center gap-1.5">
                        <span>${item.fullName}</span>
                        <span class="text-[10px] font-mono text-[#777]">${item.label}</span>
                    </span>
                    <span data-stat-preview="${item.key}" class="text-xs font-mono font-bold text-[#ccc] bg-[#141414] border border-[#333] px-1.5 py-0.5 rounded">${escapeHTML(getStatPreviewValue(item.key))}</span>
                </button>
            `).join('')}
        </div>
    ` : '';

    return `
        <div class="w-full max-w-7xl flex flex-col gap-6 animate-[fadeIn_0.5s_ease-out]">
            <div class="w-full max-w-2xl relative flex items-center group">
                <span class="absolute left-0 text-[#666] hidden sm:block text-2xl">👤</span>
                <input type="text" data-field="name" value="${escapeHTML(char.name)}" placeholder="Имя персонажа" class="w-full bg-transparent border-b border-[#444] focus:border-[#888] text-3xl md:text-4xl font-bold outline-none py-2 pl-0 sm:pl-10 transition-colors placeholder:text-[#555] text-white" />
            </div>

            <div class="flex flex-wrap gap-4 items-center w-full max-w-4xl">
                <div class="flex-1 min-w-[120px] bg-[#232323] border border-[#333] rounded-lg p-2.5 flex flex-col justify-center shadow-sm">
                    <span class="text-[10px] uppercase tracking-wider text-[#888] font-semibold mb-1">Раса</span>
                    <input type="text" data-field="race" value="${escapeHTML(char.race)}" placeholder="-" class="w-full bg-[#161616] border border-[#333] rounded px-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm py-1 transition-colors" />
                </div>
                <div class="flex-1 min-w-[120px] bg-[#232323] border border-[#333] rounded-lg p-2.5 flex flex-col justify-center shadow-sm">
                    <span class="text-[10px] uppercase tracking-wider text-[#888] font-semibold mb-1">Путь</span>
                    <input type="text" data-field="path" value="${escapeHTML(char.path)}" placeholder="-" class="w-full bg-[#161616] border border-[#333] rounded px-2 outline-none focus:border-[#666] text-[#e0e0e0] text-sm py-1 transition-colors" />
                </div>
                <div class="flex-1 min-w-[120px] bg-[#232323] border border-[#333] rounded-lg p-2.5 flex items-center justify-between shadow-sm h-full">
                    <span class="text-xs uppercase tracking-wider text-[#888] font-semibold">Уровень</span>
                    <input type="text" id="level-display-${char.id}" value="${calculateLevel(char.exp)}" readonly class="w-12 sm:w-16 bg-[#161616] border border-[#333] rounded text-center outline-none text-[#888] font-bold py-1 no-spinners cursor-not-allowed select-none transition-all duration-500" title="Уровень рассчитывается автоматически от опыта" />
                </div>
                <div class="flex-1 min-w-[120px] bg-[#232323] border border-[#333] rounded-lg p-2.5 flex items-center justify-between shadow-sm h-full">
                    <span class="text-xs uppercase tracking-wider text-[#888] font-semibold">Опыт</span>
                    <input type="number" data-field="exp" value="${char.exp ?? 0}" class="w-16 sm:w-20 bg-[#161616] border border-[#333] rounded text-center outline-none text-[#e0e0e0] font-bold py-1 no-spinners" />
                </div>
            </div>

            <div class="flex flex-wrap gap-4 items-center">
                <div class="${statBoxClass}">
                    <img src="emojis/heart_icon.png" alt="ХП" title="ХП" class="h-5 w-5 object-contain select-none [image-rendering:pixelated]" />
                    <div class="flex items-center gap-1 w-full h-10">
                        <input type="number" data-field="hpCurrent" value="${char.hpCurrent}" class="${numberInputClass} text-lg h-full" />
                        <span class="text-[#555]">/</span>
                        <input type="number" data-field="hpMax" value="${hpMaxDisplay}" class="${numberInputClass} ${getStatColorClass(hpMaxBuff)} transition-all text-lg h-full opacity-70" title="${hpMaxBuff ? (hpMaxBuff > 0 ? '+'+hpMaxBuff : hpMaxBuff) + ' от баффов' : ''}" />
                    </div>
                </div>
                <div class="${statBoxClass}">
                    <img src="emojis/enerdy_icon.png" alt="ЕН" title="ЕН" class="h-5 w-5 object-contain select-none [image-rendering:pixelated]" />
                    <div class="flex items-center gap-1 w-full h-10">
                        <input type="number" data-field="enCurrent" value="${char.enCurrent}" class="${numberInputClass} text-lg h-full" />
                        <span class="text-[#555]">/</span>
                        <input type="number" data-field="enMax" value="${enMaxDisplay}" class="${numberInputClass} ${getStatColorClass(enMaxBuff)} transition-all text-lg h-full opacity-70" title="${enMaxBuff ? (enMaxBuff > 0 ? '+'+enMaxBuff : enMaxBuff) + ' от баффов' : ''}" />
                    </div>
                </div>
                <div class="${statBoxClass}">
                    <span class="text-[10px] uppercase tracking-widest text-purple-400 font-semibold">СТРС</span>
                    <div class="flex items-center gap-1 w-full h-10">
                        <input type="number" data-field="strsCurrent" value="${char.strsCurrent}" class="${numberInputClass} text-lg h-full" />
                        <span class="text-[#555]">/</span>
                        <input type="number" value="10" readonly class="${numberInputClass} text-lg h-full opacity-70 cursor-not-allowed select-none" title="Максимальный стресс зафиксирован на 10" />
                    </div>
                </div>

                ${isVisible('strength') ? `
                    <div class="relative ${statBoxClass} ${editBoxBorder}">
                        ${renderHideBtn('strength', 'СИЛ')}
                        <span class="text-[10px] uppercase tracking-widest text-[#ee4444] font-semibold">СИЛ</span>
                        <input type="text" data-field="strength" value="${formatStatDisplay(char.strength, strBuff)}" class="${numberInputClass} ${getStatColorClass(strBuff)} transition-all text-2xl h-10" title="${strBuff ? (strBuff > 0 ? '+'+strBuff : strBuff) + ' от баффов' : ''}" />
                    </div>
                ` : ''}

                ${isVisible('dexterity') ? `
                    <div class="relative ${statBoxClass} ${editBoxBorder}">
                        ${renderHideBtn('dexterity', 'ЛОВ')}
                        <span class="text-[10px] uppercase tracking-widest text-[#f0b845] font-semibold">ЛОВ</span>
                        <input type="text" data-field="dexterity" value="${formatStatDisplay(char.dexterity, dexBuff)}" class="${numberInputClass} ${getStatColorClass(dexBuff)} transition-all text-2xl h-10" title="${dexBuff ? (dexBuff > 0 ? '+'+dexBuff : dexBuff) + ' от баффов' : ''}" />
                    </div>
                ` : ''}

                ${isVisible('mind') ? `
                    <div class="relative ${statBoxClass} ${editBoxBorder}">
                        ${renderHideBtn('mind', 'РЗМ')}
                        <span class="text-[10px] uppercase tracking-widest text-[#e472da] font-semibold">РЗМ</span>
                        <input type="text" data-field="mind" value="${formatStatDisplay(char.mind, mindBuff)}" class="${numberInputClass} ${getStatColorClass(mindBuff)} transition-all text-2xl h-10" title="${mindBuff ? (mindBuff > 0 ? '+'+mindBuff : mindBuff) + ' от баффов' : ''}" />
                    </div>
                ` : ''}

                ${isVisible('body') ? `
                    <div class="relative ${statBoxClass} ${editBoxBorder}">
                        ${renderHideBtn('body', 'ТЕЛ')}
                        <span class="text-[10px] uppercase tracking-widest text-emerald-400 font-semibold">ТЕЛ</span>
                        <input type="text" id="body-display" value="${formatBodyMod(char.hpCurrent)}" readonly class="${bodyInputClass} text-2xl h-10 cursor-not-allowed select-none" title="Рассчитывается автоматически от текущего ХП" />
                    </div>
                ` : ''}

                ${isVisible('charisma') ? `
                    <div class="relative ${statBoxClass} ${editBoxBorder}">
                        ${renderHideBtn('charisma', 'ХАР')}
                        <span class="text-[10px] uppercase tracking-widest text-[#e43b8f] font-semibold">ХАР</span>
                        <select data-field="charisma" class="${numberInputClass} text-base h-10 cursor-pointer px-1">
                            ${renderDiceOptions(char.charisma)}
                        </select>
                    </div>
                ` : ''}

                ${isVisible('wisdom') ? `
                    <div class="relative ${statBoxClass} ${editBoxBorder}">
                        ${renderHideBtn('wisdom', 'МДР')}
                        <span class="text-[10px] uppercase tracking-widest text-teal-400 font-semibold">МДР</span>
                        <select data-field="wisdom" class="${numberInputClass} text-base h-10 cursor-pointer px-1">
                            ${renderDiceOptions(char.wisdom)}
                        </select>
                    </div>
                ` : ''}

                ${isVisible('cons') ? `
                    <div class="relative ${statBoxClass} ${editBoxBorder}">
                        ${renderHideBtn('cons', 'КОНС')}
                        <span class="text-[10px] uppercase tracking-widest text-amber-400 font-semibold">КОНС</span>
                        <div class="flex items-center gap-1 w-full h-10">
                            <input type="number" data-field="consCurrent" value="${char.consCurrent ?? 0}" class="${numberInputClass} text-lg h-full" />
                            <span class="text-[#555]">/</span>
                            <input type="number" data-field="consMax" value="${char.consMax ?? 0}" class="${numberInputClass} text-lg h-full opacity-70" />
                        </div>
                    </div>
                ` : ''}

                <div class="flex flex-col gap-2 h-24 justify-center">
                    <button
                        data-action="toggle-edit-stats"
                        class="w-10 h-11 rounded-lg border flex items-center justify-center transition-all active:scale-95 text-sm ${editBtnClass}"
                        title="${state.isEditingStats ? 'Завершить редактирование' : 'Убрать модификаторы / КОНС'}"
                    >✏️</button>
                    <div id="add-stat-wrapper" class="relative">
                        <button
                            data-action="toggle-add-stat-menu"
                            ${availableToAdd.length === 0 ? 'disabled' : ''}
                            class="w-10 h-11 rounded-lg border flex items-center justify-center transition-all active:scale-95 text-sm disabled:opacity-30 disabled:cursor-not-allowed ${addBtnClass}"
                            title="${availableToAdd.length > 0 ? 'Добавить модификатор / КОНС' : 'Все модификаторы уже на листе'}"
                        >➕</button>
                        ${addMenuHtml}
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-1 xl:grid-cols-2 gap-10 w-full mt-4">
                <div class="flex flex-col gap-8">
                    ${renderArraySection(char, 'actions', '⚡', 'Действия', 4, 15)}
                    ${renderArraySection(char, 'inventory', '🎒', 'Инвентарь', 3, 8)}
                </div>
                <div class="flex flex-col gap-8">
                    ${renderArraySection(char, 'equipment', '⚔️', 'Экипировка', 4, 10)}
                    ${renderArraySection(char, 'skills', '📖', 'Навыки', 4, 15)}
                </div>
            </div>

            <div class="w-full mt-2">
                <div data-action="toggle-buffs" class="flex items-center gap-4 cursor-pointer text-[#666] hover:text-[#aaa] transition-colors mb-2 select-none group">
                    <div class="flex-1 h-px bg-[#333] group-hover:bg-[#555] transition-colors"></div>
                    <span class="text-xs font-bold uppercase tracking-widest">${state.showBuffs ? 'Свернуть' : 'Больше'}</span>
                    <div class="flex-1 h-px bg-[#333] group-hover:bg-[#555] transition-colors"></div>
                </div>
                
               ${state.showBuffs ? `
                    <div class="grid grid-cols-1 xl:grid-cols-2 gap-10 w-full animate-[fadeIn_0.3s_ease-out] mt-4">
                        <div class="flex flex-col relative">
                            <span class="absolute right-0 -top-6 text-[10px] text-[#555] font-mono">Shift+X - Сбросить всё</span>
                            ${renderArraySection(char, 'buffs', '⏳', 'Временные усиления', 0, 4)}
                        </div>
                        <div class="flex flex-col">
                            ${renderArraySection(char, 'traits', '✨', 'Черты', 2, 3)}
                        </div>
                    </div>
                    
                    <div class="w-full flex items-center gap-3 mt-8 animate-[fadeIn_0.3s_ease-out] bg-[#232323] p-3 rounded-lg border border-[#333]">
                        <span class="text-sm font-semibold tracking-wide uppercase text-[#888] flex items-center gap-2">🛡️ Спасброски</span>
                        <div class="flex flex-wrap items-center gap-2 flex-1">
                            ${(() => {
                                const throws = char.savingThrows || [];
                                const allOptions = ['сил', 'рзм', 'тел', 'лов', 'хар'];
                                const available = allOptions.filter(opt => !throws.find(t => t.name === opt));
                                
                                let tagsHtml = throws.map((st, index) => {
                                    const isActive = st.active || throws.length === 1; 
                                    const bgClass = isActive ? 'bg-blue-900/40 border-blue-500 text-blue-400' : 'bg-[#1a1a1a] border-[#444] text-[#888] hover:border-[#666]';
                                    return `<div class="flex items-stretch border rounded overflow-hidden transition-colors ${bgClass}">
                                        <button data-action="toggle-st" data-index="${index}" class="px-2.5 py-1 text-xs uppercase font-bold focus:outline-none">${st.name}</button>
                                        <button data-action="remove-st" data-index="${index}" class="px-2 py-1 bg-black/20 hover:bg-red-500/80 hover:text-white transition-colors focus:outline-none border-l border-inherit" title="Удалить">×</button>
                                    </div>`;
                                }).join('');

                                let addBtnHtml = '';
                                if (available.length > 0) {
                                    const optionsHtml = available.map(opt => `<option value="${opt}">${opt.toUpperCase()}</option>`).join('');
                                    addBtnHtml = `<select data-action="add-st" class="bg-[#1a1a1a] border border-[#444] rounded px-2 py-1 text-sm font-bold text-[#e0e0e0] cursor-pointer outline-none hover:border-[#666] transition-colors text-center h-[26px]">
                                        <option value="" disabled selected>+</option>${optionsHtml}
                                    </select>`;
                                }
                                return tagsHtml + addBtnHtml;
                            })()}
                        </div>
                    </div>

                    <div class="w-full flex flex-col mt-6 animate-[fadeIn_0.3s_ease-out]">
                        <div class="${sectionTitleClass}">
                            <span>📝</span>
                            <h3 class="text-lg font-semibold tracking-wide uppercase">Заметки</h3>
                        </div>
                        <textarea data-field="notes" class="w-full bg-[#1a1a1a] border border-[#333] rounded-lg p-3 outline-none focus:border-[#666] text-[#e0e0e0] text-sm transition-colors resize-y min-h-[120px]" placeholder="Ваши записи, квесты, контакты и важная информация...">${escapeHTML(char.notes || '')}</textarea>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
};

const renderModal = () => {
    if (!state.isModalOpen) return '';
    
    const listHtml = state.characters.length === 0 
        ? `<p class="text-center text-[#666] py-8 text-sm">Список пуст</p>`
        : state.characters.map(char => `
            <div class="flex justify-between items-center p-3 rounded-lg border transition-all ${state.currentCharacterId === char.id ? 'bg-[#2a2a2a] border-[#555]' : 'bg-[#1a1a1a] border-[#222] hover:border-[#444]'}">
                <button data-action="select-char" data-id="${char.id}" class="flex-1 text-left flex flex-col focus:outline-none">
                    <span class="font-semibold text-base mb-1 text-[#eee]">${escapeHTML(char.name) || 'Без имени'}</span>
                    <span class="text-xs text-[#888] flex gap-3 font-mono">
                        <span>СИЛ:${escapeHTML(char.strength)}</span>
                        <span>ЛОВ:${escapeHTML(char.dexterity)}</span>
                        <span>ХП:${char.hpCurrent}/${char.hpMax}</span>
                    </span>
                </button>
                <button data-action="delete-char" data-id="${char.id}" class="p-2 text-[#666] hover:text-red-400 hover:bg-[#333] rounded transition-colors" title="Удалить">🗑️</button>
            </div>
        `).join('');

    return `
        <div class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div class="bg-[#1e1e1e] w-full max-w-md rounded-xl shadow-2xl border border-[#333] overflow-hidden flex flex-col max-h-[85vh]">
                <div class="p-4 border-b border-[#333] flex justify-between items-center bg-[#232323]">
                    <h2 class="text-lg font-semibold text-[#e0e0e0]">Ваши персонажи</h2>
                    <button data-action="close-modal" class="p-1.5 hover:bg-[#333] rounded-md transition-colors text-[#888] hover:text-[#eee]">❌</button>
                </div>
                <div class="overflow-y-auto p-3 flex-1 flex flex-col gap-2">${listHtml}</div>
                <div class="p-3 border-t border-[#333] bg-[#232323]">
                    <button data-action="create-new" class="w-full flex justify-center items-center gap-2 py-2.5 bg-[#333] hover:bg-[#444] text-[#eee] rounded-md transition-colors font-medium text-sm border border-[#444]">
                        ➕ Новый персонаж
                    </button>
                </div>
            </div>
        </div>
    `;
};

const computeRestPreviewData = (char) => {
    const cfg = getRestConfig(state.restType);
    const mult = Math.max(1, parseInt(state.restMultiplier) || 1);
    const hours = cfg.hoursPerStep * mult;
    const regen = char?.regenCurrent || { hp: '0', en: '0' };

    const regenHpParsed = parseDiceExpression(regen.hp);
    const regenEnParsed = parseDiceExpression(regen.en);

    const hpPerStep = addDiceExpressions({ flat: cfg.baseHp, dice: {} }, regenHpParsed);
    const hpCyclesParsed = multiplyDiceExpression(hpPerStep, mult);
    const campfireHp = (cfg.allowCampfire && state.restCampfire) ? 2 : 0;
    const totalHpParsed = campfireHp
        ? addDiceExpressions(hpCyclesParsed, { flat: campfireHp, dice: {} })
        : hpCyclesParsed;

    const enPerStep = addDiceExpressions({ flat: cfg.baseEnFlat, dice: { 4: 1 } }, regenEnParsed);
    const totalEnParsed = multiplyDiceExpression(enPerStep, mult);

    const hpFormula = formatDiceExpression(totalHpParsed, { signed: true, spaced: true });
    const hpCyclesFormula = formatDiceExpression(hpCyclesParsed, { signed: false, spaced: false });
    const enFormula = formatDiceExpression(totalEnParsed, { signed: true, spaced: true });

    const hpPreviewText = `${hpFormula} ХП${campfireHp ? ` (${hpCyclesFormula} + ${campfireHp})` : ''}`;
    const enPreviewText = `${enFormula} ЕН`;

    return {
        cfg,
        mult,
        hours,
        regenHpParsed,
        regenEnParsed,
        hasRegenBonus: !isDiceZero(regenHpParsed) || !isDiceZero(regenEnParsed),
        regenHpLabel: formatDiceExpression(regenHpParsed, { signed: true }),
        regenEnLabel: formatDiceExpression(regenEnParsed, { signed: true }),
        campfireHp,
        totalHpParsed,
        totalEnParsed,
        hpPreviewText,
        enPreviewText
    };
};

const renderRestModal = () => {
    if (!state.isRestModalOpen) return '';
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    if (!char) return '';

    const p = computeRestPreviewData(char);
    const isMedium = state.restType === 'medium';

    const mediumBtnClass = isMedium
        ? 'bg-indigo-900/50 border-indigo-400 text-white shadow-[0_0_10px_rgba(129,140,248,0.2)]'
        : 'bg-[#1a1a1a] hover:bg-[#252525] border-[#333] text-[#999]';
    const longBtnClass = !isMedium
        ? 'bg-indigo-900/50 border-indigo-400 text-white shadow-[0_0_10px_rgba(129,140,248,0.2)]'
        : 'bg-[#1a1a1a] hover:bg-[#252525] border-[#333] text-[#999]';

    const ticks = [1, 2, 3, 4, 5, 6].map(n => `<span>${n * p.cfg.hoursPerStep}ч</span>`).join('');

    const heartIcon = '<img src="emojis/heart_icon.png" alt="ХП" class="inline-block h-3.5 w-3.5 align-text-bottom mx-0.5 [image-rendering:pixelated]" />';
    const energyIcon = '<img src="emojis/enerdy_icon.png" alt="ЕН" class="inline-block h-3.5 w-3.5 align-text-bottom mx-0.5 [image-rendering:pixelated]" />';

    return `
        <div data-rest-backdrop="true" class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
            <div class="relative mt-14 bg-[#1e1e1e] w-full max-w-md rounded-xl shadow-2xl border border-[#383838] flex flex-col animate-[fadeIn_0.15s_ease-out]">
                <img
                    src="emojis/sleeping_banner.png"
                    alt=""
                    class="absolute left-1/2 -translate-x-1/2 top-0 -translate-y-[45%] w-[106%] sm:w-[110%] max-w-none pointer-events-none select-none z-20 [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                />

                <div class="px-4 pb-3 pt-[82px] sm:pt-[90px] border-b border-[#333] flex justify-between items-center bg-[#232323] rounded-t-xl">
                    <div class="flex items-center gap-2">
                        <span class="text-lg">🌙</span>
                        <h2 class="text-lg font-semibold text-[#e0e0e0]">Отдохнуть?</h2>
                    </div>
                    <div class="relative group">
                        <button
                            type="button"
                            class="w-7 h-7 flex items-center justify-center bg-[#1a1a1a] hover:bg-[#333] border border-[#444] rounded text-[11px] font-bold font-mono tracking-tighter text-[#aaa] hover:text-white transition-colors focus:outline-none focus:border-indigo-400"
                            title="Стратегия отдыха"
                        >???</button>
                        <div class="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-all duration-150 absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-3rem)] bg-[#161616] border border-[#444] rounded-lg p-3 shadow-2xl text-xs text-[#d4d4d4] leading-relaxed z-30 pointer-events-none flex flex-col gap-1.5 text-left">
                            <div class="font-semibold text-white text-[13px] border-b border-[#333] pb-1">Стратегия отдыха</div>
                            <p><b class="text-[#eee]">Мелкий:</b> без регена статов; доступны крафт, предметы и действия отдыха.</p>
                            <p><b class="text-[#eee]">Средний (12ч):</b> +2${heartIcon} (+2${heartIcon} с костром) и +1d4${energyIcon}. Нужен сторож.</p>
                            <p><b class="text-[#eee]">Большой (12ч):</b> только в полностью безопасном месте. +5${heartIcon} и +1d4+2${energyIcon}, доступны неактивные навыки и действия.</p>
                            <p class="pt-1 border-t border-[#2c2c2c]"><b class="text-red-300">Сутки без сна:</b> −5${energyIcon} и проверка РЗМ (СЛ 5 + 3/сут) — провал даёт случайную псих. болезнь.</p>
                            <p><b class="text-amber-300">Опасность (0–4):</b> от мастера (0 — абсолютно безопасно, 4 — отдых невозможен).</p>
                        </div>
                    </div>
                </div>

                <div class="p-4 flex flex-col gap-4">
                    <div class="text-xs text-[#888] flex items-center justify-between bg-[#181818] border border-[#2d2d2d] rounded-lg px-3 py-2">
                        <span class="truncate font-medium text-[#ccc]">${escapeHTML(char.name) || 'Без имени'}</span>
                        <span class="font-mono flex-shrink-0">ХП: ${char.hpCurrent}/${char.hpMax === '' ? '-' : Number(char.hpMax) + getBuffForStat(char, 'hpMax')} • ЕН: ${char.enCurrent}/${char.enMax === '' ? '-' : Number(char.enMax) + getBuffForStat(char, 'enMax')}</span>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5">
                        <button data-action="set-rest-type" data-rest-type="medium" class="p-3 rounded-lg border text-left transition-all flex flex-col gap-1 ${mediumBtnClass}">
                            <span class="font-semibold text-sm">Средний</span>
                            <span class="text-[11px] opacity-80 font-mono">2 ХП, 1d4 ЕН / 12ч</span>
                        </button>
                        <button data-action="set-rest-type" data-rest-type="long" class="p-3 rounded-lg border text-left transition-all flex flex-col gap-1 ${longBtnClass}">
                            <span class="font-semibold text-sm">Большой</span>
                            <span class="text-[11px] opacity-80 font-mono">5 ХП, 1d4+2 ЕН / 12ч</span>
                        </button>
                    </div>

                    <div class="flex flex-col gap-2 bg-[#181818] border border-[#2d2d2d] rounded-lg p-3">
                        <div class="flex items-center justify-between text-xs">
                            <span class="text-[#999] uppercase tracking-wider font-semibold">Время отдыха</span>
                            <span id="rest-duration-label" class="font-mono font-bold text-indigo-300 text-sm">${p.hours}ч (×${p.mult})</span>
                        </div>
                        <input
                            type="range"
                            id="rest-multiplier-slider"
                            min="1"
                            max="6"
                            step="1"
                            value="${p.mult}"
                            class="w-full accent-indigo-400 cursor-pointer"
                        />
                        <div id="rest-slider-ticks" class="flex justify-between text-[10px] font-mono text-[#666] px-0.5">
                            ${ticks}
                        </div>
                    </div>

                    ${p.cfg.allowCampfire ? `
                        <label class="flex items-center gap-3 bg-[#181818] hover:bg-[#202020] border border-[#2d2d2d] rounded-lg px-3 py-2.5 cursor-pointer select-none transition-colors">
                            <input
                                type="checkbox"
                                id="rest-campfire-checkbox"
                                ${state.restCampfire ? 'checked' : ''}
                                class="w-4 h-4 accent-amber-500 cursor-pointer rounded"
                            />
                            <span class="text-sm text-[#ddd] flex-1">🔥 У нас есть костер</span>
                            <span class="text-xs font-mono text-amber-400 font-semibold">+2 ХП</span>
                        </label>
                    ` : ''}

                    <div class="bg-[#161616] border border-[#333] rounded-lg p-3 flex flex-col gap-1.5">
                        <div class="flex items-center justify-between gap-2 text-xs text-[#888]">
                            <span>Будет восстановлено:</span>
                            <span class="font-mono text-right ${p.hasRegenBonus ? 'text-emerald-400' : 'text-[#555]'}">
                                Навыки/экип: ${escapeHTML(p.regenHpLabel)} ХП, ${escapeHTML(p.regenEnLabel)} ЕН
                            </span>
                        </div>
                        <div class="flex items-center justify-around pt-1 font-mono text-base font-bold">
                            <span id="rest-preview-hp" class="text-red-400">${escapeHTML(p.hpPreviewText)}</span>
                            <span class="text-[#444]">|</span>
                            <span id="rest-preview-en" class="text-amber-400">${escapeHTML(p.enPreviewText)}</span>
                        </div>
                    </div>
                </div>

                <div class="p-3 border-t border-[#333] bg-[#232323] flex gap-2 rounded-b-xl">
                    <button data-action="close-rest" class="flex-1 py-2.5 bg-[#2a2a2a] hover:bg-[#333] text-[#ccc] rounded-md transition-colors font-medium text-sm border border-[#3a3a3a]">
                        Отмена
                    </button>
                    <button data-action="confirm-rest" class="flex-1 py-2.5 bg-indigo-700 hover:bg-indigo-600 text-white rounded-md transition-colors font-semibold text-sm border border-indigo-500 active:scale-[0.98]">
                        🌙 Отдохнуть
                    </button>
                </div>
            </div>
        </div>
    `;
};

const renderRestResultModal = () => {
    const res = state.restResult;
    if (!res) return '';

    const toneMap = {
        bad: {
            border: 'border-red-700/60',
            badge: 'bg-red-900/40 border-red-500/50 text-red-300',
            icon: '👁️'
        },
        warn: {
            border: 'border-amber-700/60',
            badge: 'bg-amber-900/40 border-amber-500/50 text-amber-300',
            icon: '🕯️'
        },
        mystic: {
            border: 'border-purple-600/60',
            badge: 'bg-purple-900/40 border-purple-400/50 text-purple-200',
            icon: '✨'
        },
        good: {
            border: 'border-emerald-600/60',
            badge: 'bg-emerald-900/40 border-emerald-400/50 text-emerald-300',
            icon: '☀️'
        }
    };
    const style = toneMap[res.event.tone] || toneMap.warn;
    const fmtDelta = (val) => (val > 0 ? `+${val}` : String(val));

    const statsSummary = [
        `<span class="${res.actualHpGain > 0 ? 'text-green-400' : (res.actualHpGain < 0 ? 'text-red-400' : 'text-[#888]')}">ХП: ${fmtDelta(res.actualHpGain)}</span>`,
        `<span class="${res.actualEnGain > 0 ? 'text-amber-300' : (res.actualEnGain < 0 ? 'text-red-400' : 'text-[#888]')}">ЕН: ${fmtDelta(res.actualEnGain)}</span>`,
        res.actualStrsDelta !== 0
            ? `<span class="${res.actualStrsDelta > 0 ? 'text-red-400' : 'text-emerald-400'}">СТРС: ${fmtDelta(res.actualStrsDelta)}</span>`
            : ''
    ].filter(Boolean).join('<span class="text-[#444]">|</span>');

    return `
        <div data-rest-result-backdrop="true" class="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div class="bg-[#1e1e1e] w-full max-w-md rounded-xl shadow-2xl border ${style.border} overflow-hidden flex flex-col animate-[fadeIn_0.15s_ease-out]">
                <div class="p-4 border-b border-[#333] flex items-center justify-between bg-[#232323]">
                    <div class="flex items-center gap-2">
                        <span class="text-lg">${style.icon}</span>
                        <h2 class="text-base sm:text-lg font-semibold text-[#eee]">${escapeHTML(res.event.title)}</h2>
                    </div>
                    <span class="text-xs font-mono font-bold px-2 py-1 rounded border ${style.badge}">🎲 d20: ${res.roll}</span>
                </div>

                <div class="p-4 flex flex-col gap-3.5">
                    <blockquote class="bg-[#161616] border-l-2 border-[#555] rounded-r-lg px-3.5 py-3 text-sm text-[#e0e0e0] italic leading-relaxed">
                        «${escapeHTML(res.event.text)}»
                    </blockquote>

                    <div class="text-xs font-mono px-3 py-2 rounded-lg border ${style.badge} text-center font-semibold">
                        ${escapeHTML(res.event.effectLabel)}
                    </div>

                    ${res.diseaseNote ? `
                        <div class="text-xs text-amber-300 bg-amber-900/20 border border-amber-700/40 rounded-lg px-3 py-2 text-center">
                            🦠 ${escapeHTML(res.diseaseNote)}
                        </div>
                    ` : ''}

                    <div class="bg-[#161616] border border-[#333] rounded-lg p-3 flex flex-col gap-1.5">
                        <div class="text-[11px] text-[#777] text-center">
                            Итог (${escapeHTML(res.restLabel)}, ${res.hours}ч)
                        </div>
                        <div class="flex items-center justify-around font-mono text-sm font-bold">
                            ${statsSummary}
                        </div>
                        ${res.rollDetails ? `
                            <div class="text-[11px] text-[#666] font-mono text-center pt-1 border-t border-[#262626]">
                                ${escapeHTML(res.rollDetails)}
                            </div>
                        ` : ''}
                    </div>
                </div>

                <div class="p-3 border-t border-[#333] bg-[#232323]">
                    <button data-action="close-rest-result" class="w-full py-2.5 bg-[#333] hover:bg-[#444] text-white rounded-md transition-colors font-medium text-sm border border-[#4a4a4a] active:scale-[0.98]">
                        Проснуться
                    </button>
                </div>
            </div>
        </div>
    `;
};

const render = () => {
    const activeChar = state.characters.find(c => c.id === state.currentCharacterId);
    if (activeChar && typeof recalculateCharRegen === 'function') {
        recalculateCharRegen(activeChar);
    }
    localStorage.setItem('dndCharactersSave', JSON.stringify(state.characters));
    document.getElementById('app').innerHTML = `
        ${renderError()}
        ${renderToast()}
        ${renderTopBar()}
        ${renderCharacter()}
        ${renderModal()}
        ${renderRestModal()}
        ${renderRestResultModal()}
    `;
};