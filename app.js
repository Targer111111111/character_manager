const updateSearchResults = () => {
    const resultsBox = document.getElementById('global-search-results');
    if (!resultsBox) return;
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    resultsBox.innerHTML = renderSearchResultsHTML(state.searchQuery, char);
};

const updateRestPreview = () => {
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    if (!char) return;
    recalculateCharRegen(char);
    const p = computeRestPreviewData(char);

    const durationLabel = document.getElementById('rest-duration-label');
    if (durationLabel) durationLabel.textContent = `${p.hours}ч (×${p.mult})`;

    const hpEl = document.getElementById('rest-preview-hp');
    if (hpEl) hpEl.textContent = p.hpPreviewText;

    const enEl = document.getElementById('rest-preview-en');
    if (enEl) enEl.textContent = p.enPreviewText;

    const sourcesEl = document.getElementById('rest-sources-tooltip');
    if (sourcesEl) sourcesEl.innerHTML = renderRestSourcesTooltipHTML(p.sources);
};

const addDiseaseToChar = (char, diseaseName) => {
    if (!Array.isArray(char.skills)) char.skills = [];
    const targetKey = diseaseName.trim().toLowerCase();
    const alreadyHas = char.skills.some(s => (s?.name || '').trim().toLowerCase() === targetKey);
    if (alreadyHas) {
        return `Болезнь «${diseaseName}» уже есть в списке навыков.`;
    }

    const emptySlot = char.skills.find(s => !s?.name || !s.name.trim());
    if (emptySlot) {
        emptySlot.name = diseaseName;
        emptySlot.status = 3; // 🦠
        return `Болезнь «${diseaseName}» добавлена в список навыков.`;
    }

    if (char.skills.length < 15) {
        char.skills.push({ name: diseaseName, val: '', status: 3 });
        return `Болезнь «${diseaseName}» добавлена в список навыков.`;
    }

    return `Нет свободных слотов в «Навыках» — добавьте болезнь «${diseaseName}» вручную.`;
};

const performRest = () => {
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    if (!char) return;

    recalculateCharRegen(char);
    const p = computeRestPreviewData(char);

    const hpRoll = rollDiceExpression(p.totalHpParsed);
    const enRoll = rollDiceExpression(p.totalEnParsed);

    let totalHpGain = Math.max(0, hpRoll.total);
    let totalEnGain = Math.max(0, enRoll.total);

    // Бросок d20 на случайное событие (для сна длительностью <= 12ч)
    const shouldRollEvent = p.hours <= 12;
    const d20Roll = shouldRollEvent ? (Math.floor(Math.random() * 20) + 1) : null;
    const event = d20Roll !== null ? getSleepEventByRoll(d20Roll) : null;

    if (event) {
        if (event.cancelRest) {
            totalHpGain = 0;
            totalEnGain = 0;
        } else {
            if (event.cancelHp) totalHpGain = 0;
            if (event.hpMult) totalHpGain = totalHpGain * event.hpMult;
        }
        if (event.hpDelta > 0) totalHpGain += event.hpDelta;
        if (event.enDelta > 0) totalEnGain += event.enDelta;
    }

    const curHp = Number(char.hpCurrent) || 0;
    const curEn = Number(char.enCurrent) || 0;
    const curStrs = Number(char.strsCurrent) || 0;
    const strsMax = Number(char.strsMax) || 10;

    let newHp = curHp + Math.max(0, totalHpGain);
    if (char.hpMax !== '' && char.hpMax !== null && char.hpMax !== undefined) {
        const hpMaxTotal = (Number(char.hpMax) || 0) + getBuffForStat(char, 'hpMax');
        newHp = curHp >= hpMaxTotal ? curHp : Math.min(hpMaxTotal, newHp);
    }
    if (event && event.hpDelta < 0) {
        newHp = Math.max(0, newHp + event.hpDelta);
    }

    let newEn = curEn + Math.max(0, totalEnGain);
    if (char.enMax !== '' && char.enMax !== null && char.enMax !== undefined) {
        const enMaxTotal = (Number(char.enMax) || 0) + getBuffForStat(char, 'enMax');
        newEn = curEn >= enMaxTotal ? curEn : Math.min(enMaxTotal, newEn);
    }
    if (event && event.enDelta < 0) {
        newEn = Math.max(0, newEn + event.enDelta);
    }

    let newStrs = curStrs;
    if (event && event.strsDelta) {
        newStrs = Math.max(0, Math.min(strsMax, curStrs + event.strsDelta));
    }

    let diseaseNote = '';
    if (event && event.addDisease) {
        diseaseNote = addDiseaseToChar(char, event.addDisease);
        recalculateCharRegen(char);
    }

    const actualHpGain = newHp - curHp;
    const actualEnGain = newEn - curEn;
    const actualStrsDelta = newStrs - curStrs;

    char.hpCurrent = newHp;
    char.enCurrent = newEn;
    char.strsCurrent = newStrs;
    state.isRestModalOpen = false;

    const hpDetail = (!event?.cancelRest && !event?.cancelHp && hpRoll.hasDice) ? `ХП: ${hpRoll.breakdown}` : '';
    const enDetail = (!event?.cancelRest && enRoll.hasDice) ? `ЕН: ${enRoll.breakdown}` : '';
    const rollDetails = [hpDetail, enDetail].filter(Boolean).join(' • ');

    if (event) {
        state.restResult = {
            roll: d20Roll,
            event,
            restLabel: p.cfg.label,
            hours: p.hours,
            actualHpGain,
            actualEnGain,
            actualStrsDelta,
            diseaseNote,
            rollDetails
        };
        render();
    } else {
        const fmt = (n) => (n >= 0 ? `+${n}` : String(n));
        const d20Suffix = d20Roll !== null ? ` • 🎲 d20: ${d20Roll}` : '';
        showToast(`ХП ${fmt(actualHpGain)}, ЕН ${fmt(actualEnGain)}${d20Suffix}`);
    }
};

const updateBodyDisplay = () => {
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    if (!char) return;

    const mod = calculateBodyMod(char.hpCurrent);
    const formatted = formatBodyMod(char.hpCurrent);

    const bodyInput = document.getElementById('body-display');
    if (bodyInput) {
        bodyInput.value = formatted;
        bodyInput.classList.remove('text-green-400', 'text-red-400', 'text-[#e0e0e0]');
        bodyInput.classList.add(mod > 0 ? 'text-green-400' : (mod < 0 ? 'text-red-400' : 'text-[#e0e0e0]'));
    }

    const bodyPreview = document.querySelector('#add-stat-menu [data-stat-preview="body"]');
    if (bodyPreview) {
        bodyPreview.textContent = formatted;
    }
};

const updateActionDisplays = () => {
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    if (!char) return;

    if (char.actions) {
        char.actions.forEach((act, idx) => {
            const searchKey = (act.name || '').trim().toLowerCase();
            const libItem = window.flatLibraryFull && window.flatLibraryFull[searchKey];
            if (libItem) {
                if (libItem.difficulty !== undefined && libItem.difficulty !== null && libItem.difficulty !== '' && libItem.difficultyType) {
                    const { sl } = computeActionFieldsFromLib(char, libItem);
                    act.sl = sl;
                    const slInput = document.querySelector(`input[data-field="actions"][data-index="${idx}"][data-subfield="sl"]`);
                    if (slInput) slInput.value = sl;
                }
                const tooltipBox = document.querySelector(`.tooltip-box[data-tooltip-id="actions-${idx}"]`);
                if (tooltipBox) tooltipBox.innerHTML = formatActionTooltip(char, libItem);
            }
        });
    }

    ['skills', 'traits'].forEach(field => {
        if (!char[field]) return;
        char[field].forEach((item, idx) => {
            const nameVal = typeof item === 'string' ? item : (item.name || '');
            const searchKey = nameVal.trim().toLowerCase();
            const libItem = window.flatLibraryFull && window.flatLibraryFull[searchKey];
            if (libItem) {
                const tooltipBox = document.querySelector(`.tooltip-box[data-tooltip-id="${field}-${idx}"]`);
                if (tooltipBox) tooltipBox.innerHTML = formatActionTooltip(char, libItem);
            }
        });
    });
};

const updateDamageDisplays = () => {
    const char = state.characters.find(c => c.id === state.currentCharacterId);
    if (!char) return;

    for (let i = 0; i < 2; i++) {
        const input = document.querySelector(`input[data-field="equipment"][data-index="${i}"]`);
        const damageBox = document.getElementById(`damage-display-${i}`);
        
        if (input && damageBox) {
            const searchKey = input.value.trim().toLowerCase();
            let boxContent = '-';
            let boxTitle = '';
            let boxClass = 'w-[70px] sm:w-[85px] bg-[#1a1a1a] border border-[#333] rounded px-1 py-2 text-[#666] text-sm text-center flex-shrink-0 cursor-default flex items-center justify-center';
            
            if (window.flatWeaponsLibrary && window.flatWeaponsLibrary[searchKey]) {
                const weaponData = window.flatWeaponsLibrary[searchKey];
                const hasDamage = weaponData.damage && weaponData.damage !== '0' && weaponData.damage !== '-';
                
                if (hasDamage) {
                    const statMod = getStatTotalByShortName(char, weaponData.stat);
                    const modTotal = (weaponData.damage_mod || 0) + statMod;
                    const modString = modTotal > 0 ? `+${modTotal}` : (modTotal < 0 ? `${modTotal}` : '');
                    boxContent = `${weaponData.damage}${modString}`;
                    boxTitle = `Урон: ${boxContent}${weaponData.stat ? ` (${weaponData.stat.toUpperCase()})` : ''}`;
                    boxClass = 'w-[70px] sm:w-[85px] bg-[#232323] border border-[#444] rounded px-1 py-2 text-[#e0e0e0] text-sm text-center flex-shrink-0 cursor-default flex items-center justify-center font-mono';
                } else {
                    boxClass = 'w-[70px] sm:w-[85px] bg-[#232323] border border-[#444] rounded px-1 py-2 text-[#666] text-sm text-center flex-shrink-0 cursor-default flex items-center justify-center';
                }
            }
            
            damageBox.className = boxClass;
            damageBox.innerHTML = boxContent;
            damageBox.title = boxTitle;
        }
    }

    // Синхронизация тултипов для всех слотов экипировки
    const eqInputs = document.querySelectorAll('input[data-field="equipment"]');
    eqInputs.forEach(input => {
        const searchKey = input.value.trim().toLowerCase();
        const tooltipBox = input.nextElementSibling;
        if (window.flatWeaponsLibrary && window.flatWeaponsLibrary[searchKey]) {
            input.classList.add('lib-matched');
            if (tooltipBox && tooltipBox.classList.contains('tooltip-box')) {
                tooltipBox.innerHTML = formatWeaponTooltip(window.flatWeaponsLibrary[searchKey]);
            }
        }
    });
};

window.addEventListener('beforeunload', (e) => {
    e.preventDefault();
    e.returnValue = ''; 
});

document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyF') {
        e.preventDefault();
        if (!state.isSearchOpen) {
            state.isSearchOpen = true;
            render();
        }
        const input = document.getElementById('global-search-input');
        if (input) {
            input.focus();
            input.select();
        }
        return;
    }

if (e.key === 'Escape') {
        if (state.restResult) {
            state.restResult = null;
            render();
            return;
        }
        if (state.isRestModalOpen) {
            state.isRestModalOpen = false;
            render();
            return;
        }
        if (state.isSearchOpen) {
            state.isSearchOpen = false;
            render();
            return;
        }
        if (state.isAddStatMenuOpen || state.isEditingStats) {
            state.isAddStatMenuOpen = false;
            state.isEditingStats = false;
            render();
            return;
        }
    }

    if (e.shiftKey && e.code === 'KeyX') {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
        const char = state.characters.find(c => c.id === state.currentCharacterId);
        if (char && char.buffs && char.buffs.length > 0) {
            e.preventDefault();
            char.buffs = []; 
            render();
        }
    }
});

document.getElementById('app').addEventListener('input', (e) => {
    if (e.target.id === 'global-search-input') {
        state.searchQuery = e.target.value;
        updateSearchResults();
        return;
    }

    if (e.target.id === 'rest-multiplier-slider') {
        state.restMultiplier = parseInt(e.target.value) || 1;
        updateRestPreview();
        return;
    }

    const field = e.target.getAttribute('data-field');
    if (!field) return;

    const char = state.characters.find(c => c.id === state.currentCharacterId);
    if (!char) return;

    const index = e.target.getAttribute('data-index');
    const subfield = e.target.getAttribute('data-subfield');
    let value = e.target.value;

    const checkLibrary = (val) => {
        const searchKey = val.trim().toLowerCase();
        const tooltipBox = e.target.nextElementSibling;
        let isMatched = false;
        
        const isItemField = field === 'inventory' || field === 'equipment';
        const targetLibrary = isItemField ? window.flatItemLibrary : window.flatLibrary;
        
        if (targetLibrary && targetLibrary[searchKey] !== undefined) {
            e.target.classList.add('lib-matched');
            if (tooltipBox && tooltipBox.classList.contains('tooltip-box')) {
                if (!isItemField && window.flatLibraryFull && window.flatLibraryFull[searchKey]) {
                    tooltipBox.innerHTML = formatActionTooltip(char, window.flatLibraryFull[searchKey]);
                } else if (isItemField && window.flatItemLibraryFull && window.flatItemLibraryFull[searchKey]) {
                    tooltipBox.innerHTML = formatItemTooltip(window.flatItemLibraryFull[searchKey]);
                } else {
                    tooltipBox.innerHTML = parseEmojis(escapeHTML(targetLibrary[searchKey]));
                }
            }
            isMatched = true;

            if (field === 'actions' && window.flatLibraryFull && window.flatLibraryFull[searchKey]) {
                const idx = parseInt(index);
                const libItem = window.flatLibraryFull[searchKey];
                const { sl, cost, type } = computeActionFieldsFromLib(char, libItem);

                char.actions[idx].sl = sl;
                char.actions[idx].cost = cost;
                char.actions[idx].type = type;

                const slInput = document.querySelector(`input[data-field="actions"][data-index="${idx}"][data-subfield="sl"]`);
                const costInput = document.querySelector(`input[data-field="actions"][data-index="${idx}"][data-subfield="cost"]`);
                const typeInput = document.querySelector(`input[data-field="actions"][data-index="${idx}"][data-subfield="type"]`);

                if (slInput) {
                    slInput.value = sl;
                    slInput.readOnly = true;
                    slInput.classList.add('cursor-not-allowed', 'opacity-70');
                }
                if (costInput) costInput.value = cost;
                if (typeInput) {
                    typeInput.value = type;
                    typeInput.readOnly = !!libItem.actionType;
                    typeInput.classList.toggle('cursor-not-allowed', !!libItem.actionType);
                    typeInput.classList.toggle('opacity-70', !!libItem.actionType);
                }
                e.target.setAttribute('data-was-matched', 'true');
            }
        } 
        
        if (field === 'equipment' && window.flatWeaponsLibrary && window.flatWeaponsLibrary[searchKey]) {
            e.target.classList.add('lib-matched');
            if (tooltipBox && tooltipBox.classList.contains('tooltip-box')) {
                tooltipBox.innerHTML = formatWeaponTooltip(window.flatWeaponsLibrary[searchKey]);
            }
            isMatched = true;
        }

        if (!isMatched) {
            e.target.classList.remove('lib-matched');
            if (tooltipBox && tooltipBox.classList.contains('tooltip-box')) tooltipBox.innerHTML = '';

            if (field === 'actions') {
                const idx = parseInt(index);
                const wasMatched = e.target.getAttribute('data-was-matched') === 'true';
                const isEmpty = val.trim() === '';

                const slInput = document.querySelector(`input[data-field="actions"][data-index="${idx}"][data-subfield="sl"]`);
                const costInput = document.querySelector(`input[data-field="actions"][data-index="${idx}"][data-subfield="cost"]`);
                const typeInput = document.querySelector(`input[data-field="actions"][data-index="${idx}"][data-subfield="type"]`);

                if (isEmpty || wasMatched) {
                    char.actions[idx].sl = '';
                    char.actions[idx].cost = '';
                    char.actions[idx].type = '';
                    if (slInput) slInput.value = '';
                    if (costInput) costInput.value = '';
                    if (typeInput) typeInput.value = '';
                    e.target.removeAttribute('data-was-matched');
                }

                if (slInput) {
                    slInput.readOnly = false;
                    slInput.classList.remove('cursor-not-allowed', 'opacity-70');
                }
                if (typeInput) {
                    typeInput.readOnly = false;
                    typeInput.classList.remove('cursor-not-allowed', 'opacity-70');
                }
            }
        }
        
        if (field === 'equipment') updateDamageDisplays();
        if (['skills', 'actions', 'traits', 'equipment'].includes(field)) {
            recalculateCharRegen(char);
        }
    };

    if (index !== null) {
        if (subfield) {
            char[field][parseInt(index)][subfield] = value;
            if (subfield === 'name') checkLibrary(value);
        } else {
            char[field][parseInt(index)] = value;
            checkLibrary(value); 
        }
    } else {
        let buffAmount = getBuffForStat(char, field);

        if (field === 'hpMax' || field === 'enMax') {
            char[field] = value === '' ? '' : Number(value) - buffAmount;
        } 
        else if (['strength', 'dexterity', 'mind'].includes(field)) {
            if (value === '') char[field] = '';
            else {
                let num = (parseInt(value) || 0) - buffAmount;
                char[field] = num > 0 ? '+' + num : num.toString();
            }
            updateDamageDisplays();
            updateActionDisplays();
            if (state.isSearchOpen) updateSearchResults();
        }
        else if (e.target.type === 'number') {
            char[field] = value === '' ? '' : Number(value);
            
            if (field === 'hpCurrent') {
                updateBodyDisplay();
                updateActionDisplays();
            }
            else if (field === 'exp') {
                const oldLevel = char.level || 1;
                const newLevel = calculateLevel(char.exp);
                
                if (oldLevel !== newLevel) {
                    char.level = newLevel;
                    const levelDisplay = document.getElementById(`level-display-${char.id}`);
                    
                    if (levelDisplay) {
                        levelDisplay.value = char.level;
                        if (newLevel > 1) {
                            levelDisplay.classList.remove('bg-[#161616]', 'border-[#333]', 'text-[#888]');
                            levelDisplay.classList.add('bg-yellow-900/50', 'border-yellow-500', 'text-yellow-400', 'shadow-[0_0_15px_rgba(234,179,8,0.2)]');
                            setTimeout(() => {
                                if (document.body.contains(levelDisplay)) {
                                    levelDisplay.classList.remove('bg-yellow-900/50', 'border-yellow-500', 'text-yellow-400', 'shadow-[0_0_15px_rgba(234,179,8,0.2)]');
                                    levelDisplay.classList.add('bg-[#161616]', 'border-[#333]', 'text-[#888]');
                                }
                            }, 2000);
                        }
                    }
                }
            }
        }
        else {
            char[field] = value;
        }
    }
});

document.getElementById('app').addEventListener('wheel', (e) => {
    const field = e.target.getAttribute('data-field');
    if (field && ['hpCurrent', 'enCurrent', 'strsCurrent', 'consCurrent'].includes(field)) {
        e.preventDefault(); 
        const char = state.characters.find(c => c.id === state.currentCharacterId);
        if (!char) return;

        let value = (Number(e.target.value) || 0) + (e.deltaY < 0 ? 1 : (e.deltaY > 0 ? -1 : 0));
        e.target.value = value;
        char[field] = value - getBuffForStat(char, field);

        if (field === 'hpCurrent') {
            updateBodyDisplay();
            updateActionDisplays();
        }
    }
}, { passive: false });

document.getElementById('app').addEventListener('change', (e) => {
    if (e.target.id === 'global-search-input' || e.target.id === 'rest-multiplier-slider') return;

    if (e.target.id === 'rest-campfire-checkbox') {
        state.restCampfire = e.target.checked;
        updateRestPreview();
        return;
    }

    if (e.target.id === 'import-file') {
        handleImport(e.target.files[0]);
        e.target.value = '';
    } else if (e.target.getAttribute('data-action') === 'add-st') {
        const char = state.characters.find(c => c.id === state.currentCharacterId);
        if (char) {
            if (!char.savingThrows) char.savingThrows = [];
            char.savingThrows.push({ name: e.target.value, active: char.savingThrows.length === 0 });
            render();
        }
    } else if (['INPUT', 'SELECT'].includes(e.target.tagName)) {
        const field = e.target.getAttribute('data-field');
        const index = e.target.getAttribute('data-index');
        if (e.target.tagName === 'SELECT' && field && index === null) {
            const char = state.characters.find(c => c.id === state.currentCharacterId);
            if (char) char[field] = e.target.value;
        }
        render();
    }
});

// Закрытие выпадающего меню добавления модификаторов при клике вне него
document.addEventListener('click', (e) => {
    if (state.isAddStatMenuOpen && !e.target.closest('#add-stat-wrapper')) {
        state.isAddStatMenuOpen = false;
        const menu = document.getElementById('add-stat-menu');
        if (menu) menu.remove();
        const addBtn = document.querySelector('[data-action="toggle-add-stat-menu"]');
        if (addBtn) {
            addBtn.classList.remove('bg-[#3b3b3b]', 'border-[#666]', 'text-white');
            addBtn.classList.add('bg-[#232323]', 'hover:bg-[#2e2e2e]', 'border-[#333]', 'hover:border-[#555]', 'text-[#aaa]');
        }
    }
});

document.getElementById('app').addEventListener('click', (e) => {
    if (e.target.getAttribute('data-rest-backdrop') === 'true') {
        state.isRestModalOpen = false;
        render();
        return;
    }

    if (e.target.getAttribute('data-rest-result-backdrop') === 'true') {
        state.restResult = null;
        render();
        return;
    }

    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;

    const action = actionBtn.getAttribute('data-action');
    const char = state.characters.find(c => c.id === state.currentCharacterId);

    if (action === 'export') handleExport();
    else if (action === 'open-rest') {
        if (!char) {
            showError('Сначала создайте или выберите персонажа.');
            return;
        }
        recalculateCharRegen(char);
        state.restType = 'medium';
        state.restMultiplier = 1;
        state.restCampfire = false;
        state.isRestModalOpen = true;
        render();
    }
    else if (action === 'close-rest') {
        state.isRestModalOpen = false;
        render();
    }

    else if (action === 'close-rest-result') {
        state.restResult = null;
        render();
    }
  else if (action === 'set-rest-type') {
        const nextType = actionBtn.getAttribute('data-rest-type');
        if (nextType === 'medium' || nextType === 'long') {
            state.restType = nextType;
            if (nextType === 'long') state.restCampfire = false;
            render();
        }
    }
    else if (action === 'confirm-rest') {
        performRest();
    }
    else if (action === 'toggle-search') {
        state.isSearchOpen = !state.isSearchOpen;
        render();
        if (state.isSearchOpen) {
            const input = document.getElementById('global-search-input');
            if (input) {
                input.focus();
                input.setSelectionRange(input.value.length, input.value.length);
            }
        }
    }
    else if (action === 'clear-search') {
        state.searchQuery = '';
        const input = document.getElementById('global-search-input');
        if (input) {
            input.value = '';
            input.focus();
        }
        updateSearchResults();
    }
    else if (action === 'toggle-edit-stats') {
        state.isEditingStats = !state.isEditingStats;
        state.isAddStatMenuOpen = false;
        render();
    }
    else if (action === 'toggle-add-stat-menu' && char) {
        if (!Array.isArray(char.hiddenStats)) char.hiddenStats = [...DEFAULT_HIDDEN_STATS];
        const hasHidden = TOGGLEABLE_STATS.some(item => char.hiddenStats.includes(item.key));
        state.isAddStatMenuOpen = hasHidden ? !state.isAddStatMenuOpen : false;
        render();
    }
    else if (action === 'hide-stat' && char) {
        const key = actionBtn.getAttribute('data-stat-key');
        if (!Array.isArray(char.hiddenStats)) char.hiddenStats = [...DEFAULT_HIDDEN_STATS];
        if (key && !char.hiddenStats.includes(key)) {
            char.hiddenStats.push(key);
        }
        render();
    }
    else if (action === 'show-stat' && char) {
        const key = actionBtn.getAttribute('data-stat-key');
        if (!Array.isArray(char.hiddenStats)) char.hiddenStats = [...DEFAULT_HIDDEN_STATS];
        char.hiddenStats = char.hiddenStats.filter(k => k !== key);
        const stillHidden = TOGGLEABLE_STATS.some(item => char.hiddenStats.includes(item.key));
        if (!stillHidden) state.isAddStatMenuOpen = false;
        render();
    }
    else if (action === 'open-modal') { state.isModalOpen = true; render(); }
    else if (action === 'close-modal') { state.isModalOpen = false; render(); }
    else if (action === 'create-new') handleCreateNew();
    else if (action === 'delete-char') handleDelete(actionBtn.getAttribute('data-id'));
    else if (action === 'select-char') {
        state.currentCharacterId = actionBtn.getAttribute('data-id');
        state.isModalOpen = false;
        state.isEditingStats = false;
        state.isAddStatMenuOpen = false;
        state.isRestModalOpen = false;
        render();
    }
    else if (action === 'toggle-buffs') { state.showBuffs = !state.showBuffs; render(); }
    else if (action === 'toggle-status' && char) {
        const field = actionBtn.getAttribute('data-field');
        const index = parseInt(actionBtn.getAttribute('data-index'));
        if (char[field] && char[field][index] !== undefined) {
            const level = calculateLevel(char.exp);
            const isActions = field === 'actions';
            const statusCount = isActions ? 5 : 4; // 0: пусто, 1: ✅, 2: 🧬, 3: 🦠, (для действий 4: 🔥)

            const maxChecks = 5 + ((isActions ? level >= 3 : level >= 4) ? 2 : 0);
            const maxFires = 1 + (level >= 4 ? 2 : 0);

            let nextStatus = ((char[field][index].status || 0) + 1) % statusCount;

            if (nextStatus === 1) {
                const checkCount = char[field].reduce((c, item) => item.status === 1 ? c + 1 : c, 0);
                if (checkCount >= maxChecks) nextStatus = 2;
            }

            if (isActions && nextStatus === 4) {
                const fireCount = char[field].reduce((c, item) => item.status === 4 ? c + 1 : c, 0);
                if (fireCount >= maxFires) nextStatus = 0;
            }

            char[field][index].status = nextStatus;
            render();
        }
    }
    else if (action === 'adjust-array' && char) {
        const field = actionBtn.getAttribute('data-field');
        const isAdd = actionBtn.getAttribute('data-add') === 'true';
        const min = parseInt(actionBtn.getAttribute('data-min'));
        const max = parseInt(actionBtn.getAttribute('data-max'));
        
        if (char[field]) {
            if (isAdd && char[field].length < max) {
                const templates = {
                    skills: { name: '', val: '', status: 0 },
                    inventory: { name: '', val: '' },
                    actions: { name: '', sl: '', cost: '', type: '', status: 0 },
                    buffs: { name: '', val: '', stat: '' }
                };
                char[field].push(templates[field] || '');
            } else if (!isAdd && char[field].length > min) {
                char[field].pop();
            }
            if (['skills', 'actions', 'traits', 'equipment'].includes(field)) {
                recalculateCharRegen(char);
            }
            render();
        }
    }
    else if (action === 'toggle-st' && char?.savingThrows) {
        const index = parseInt(actionBtn.getAttribute('data-index'));
        char.savingThrows.forEach(st => st.active = false);
        char.savingThrows[index].active = true;
        render();
    }
    else if (action === 'remove-st' && char?.savingThrows) {
        const index = parseInt(actionBtn.getAttribute('data-index'));
        char.savingThrows.splice(index, 1);
        if (char.savingThrows.length === 1) char.savingThrows[0].active = true;
        render();
    }
});

tailwind.config = {
    theme: {
        extend: {
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0', transform: 'translateY(10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                }
            }
        }
    }
};

// Автоматически обновляем плашки урона и тултипы после каждого вызова render()
const appContainer = document.getElementById('app');
if (appContainer) {
    const observer = new MutationObserver(() => {
        updateDamageDisplays();
    });
    observer.observe(appContainer, { childList: true });
}

render();
updateDamageDisplays();