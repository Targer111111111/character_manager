const escapeHTML = (str) => {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
};

const parseEmojis = (text) => {
    if (!text) return '';
    return text.replace(/:([a-zA-Z0-9_\-а-яА-ЯёЁ]+):/g, (match, iconName) => {
        return `<img src="emojis/${iconName}.png" alt="${iconName}" />`;
    });
};

// Извлечение бонуса регена во время отдыха из записи библиотеки
// Поддерживает: regen: [hp, en], regen: { hp, en }, а также regenHp / regenEn
const extractRegenFromLibItem = (item) => {
    if (!item || typeof item !== 'object') return { hp: 0, en: 0 };
    let hp = 0;
    let en = 0;

    if (Array.isArray(item.regen)) {
        hp += Number(item.regen[0]) || 0;
        en += Number(item.regen[1]) || 0;
    } else if (item.regen && typeof item.regen === 'object') {
        hp += Number(item.regen.hp) || 0;
        en += Number(item.regen.en) || 0;
    }

    if (item.regenHp !== undefined) hp += Number(item.regenHp) || 0;
    if (item.regenEn !== undefined) en += Number(item.regenEn) || 0;
    if (item.regen_hp !== undefined) hp += Number(item.regen_hp) || 0;
    if (item.regen_en !== undefined) en += Number(item.regen_en) || 0;

    return { hp, en };
};

const formatRegenMetaText = (item) => {
    const { hp, en } = extractRegenFromLibItem(item);
    if (hp === 0 && en === 0) return '';
    const parts = [];
    if (hp !== 0) parts.push(`${hp > 0 ? '+' : ''}${hp} ХП`);
    if (en !== 0) parts.push(`${en > 0 ? '+' : ''}${en} ЕН`);
    return `Отдых: ${parts.join(', ')}`;
};

const isLeafLibraryObject = (obj) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    return (
        obj.description !== undefined ||
        obj.regen !== undefined ||
        obj.regenHp !== undefined ||
        obj.regenEn !== undefined ||
        obj.regen_hp !== undefined ||
        obj.regen_en !== undefined
    );
};

// Общий индекс для глобального поиска по всем библиотекам
window.unifiedSearchLibrary = [];
const unifiedSearchMap = new Map();

const registerSearchEntry = (kind, name, pathArr, data) => {
    const key = name.trim().toLowerCase();
    const mapKey = `${kind}:${key}`;
    const pathStr = pathArr.filter(Boolean).join(' → ');

    if (unifiedSearchMap.has(mapKey)) {
        const existing = unifiedSearchMap.get(mapKey);
        if (pathStr && !existing.paths.includes(pathStr)) {
            existing.paths.push(pathStr);
        }
        return;
    }

    const entry = {
        kind,
        key,
        name: name.trim(),
        paths: pathStr ? [pathStr] : [],
        data
    };
    unifiedSearchMap.set(mapKey, entry);
    window.unifiedSearchLibrary.push(entry);
};

// База 1: Навыки и Заклинания
window.flatLibrary = {};
window.flatLibraryFull = {};

const rawSkillLibrary = typeof window.parsedDndLibrary !== 'undefined' 
    ? window.parsedDndLibrary 
    : (typeof window.dndLibrary !== 'undefined' ? window.dndLibrary : undefined);

if (rawSkillLibrary) {
    const processLibrary = (obj, path = []) => {
        for (const key in obj) {
            const item = obj[key];
            if (typeof item === 'string') {
                const k = key.trim().toLowerCase();
                window.flatLibrary[k] = item;
                registerSearchEntry('ability', key, path, { description: item });
            } else if (isLeafLibraryObject(item)) {
                const k = key.trim().toLowerCase();
                window.flatLibrary[k] = item.description || '';
                window.flatLibraryFull[k] = item;
                registerSearchEntry('ability', key, path, item);
            } else if (typeof item === 'object' && item !== null) {
                processLibrary(item, [...path, key]);
            }
        }
    };
    processLibrary(rawSkillLibrary);
}

// База 2: Предметы и Экипировка (поддерживает и строки, и объекты с description / regen)
window.flatItemLibrary = {};
window.flatItemLibraryFull = {};
if (typeof window.dndItemLibrary !== 'undefined') {
    const processItemLibrary = (obj, path = []) => {
        for (const key in obj) {
            const item = obj[key];
            if (typeof item === 'string') {
                const k = key.trim().toLowerCase();
                window.flatItemLibrary[k] = item;
                registerSearchEntry('item', key, path, { description: item });
            } else if (isLeafLibraryObject(item)) {
                const k = key.trim().toLowerCase();
                window.flatItemLibrary[k] = item.description || '';
                window.flatItemLibraryFull[k] = item;
                registerSearchEntry('item', key, path, item);
            } else if (typeof item === 'object' && item !== null) {
                processItemLibrary(item, [...path, key]);
            }
        }
    };
    processItemLibrary(window.dndItemLibrary);
}

// База 3: Оружие (главные массивы: сил, лов, рзм)
window.flatWeaponsLibrary = {};
if (typeof window.weaponsLibrary !== 'undefined') {
    const processWeaponsLibrary = (obj) => {
        for (const statCategory in obj) {
            const normalizedStat = statCategory.trim().toLowerCase();
            for (const weaponName in obj[statCategory]) {
                const weaponObj = obj[statCategory][weaponName];
                const enriched = {
                    ...weaponObj,
                    stat: weaponObj.stat || normalizedStat
                };
                window.flatWeaponsLibrary[weaponName.trim().toLowerCase()] = enriched;
                registerSearchEntry('weapon', weaponName, ['Оружие', statCategory.toUpperCase()], enriched);
            }
        }
    };
    processWeaponsLibrary(window.weaponsLibrary);
}

// Пересчет суммы бонусов регена (regenCurrent) по всем навыкам, действиям, чертам и экипировке персонажа
const recalculateCharRegen = (char) => {
    if (!char) return { hp: 0, en: 0 };
    let totalHp = 0;
    let totalEn = 0;

    const addFromItem = (libItem) => {
        if (!libItem) return;
        const { hp, en } = extractRegenFromLibItem(libItem);
        totalHp += hp;
        totalEn += en;
    };

    ['skills', 'actions', 'traits'].forEach(field => {
        const list = Array.isArray(char[field]) ? char[field] : [];
        list.forEach(entry => {
            const rawName = typeof entry === 'string' ? entry : (entry?.name || '');
            const key = rawName.trim().toLowerCase();
            if (!key) return;
            if (window.flatLibraryFull && window.flatLibraryFull[key]) {
                addFromItem(window.flatLibraryFull[key]);
            }
        });
    });

    const eqList = Array.isArray(char.equipment) ? char.equipment : [];
    eqList.forEach(entry => {
        const rawName = typeof entry === 'string' ? entry : (entry?.name || '');
        const key = rawName.trim().toLowerCase();
        if (!key) return;

        if (window.flatItemLibraryFull && window.flatItemLibraryFull[key]) {
            addFromItem(window.flatItemLibraryFull[key]);
        } else if (window.flatWeaponsLibrary && window.flatWeaponsLibrary[key]) {
            addFromItem(window.flatWeaponsLibrary[key]);
        } else if (window.flatLibraryFull && window.flatLibraryFull[key]) {
            addFromItem(window.flatLibraryFull[key]);
        }
    });

    char.regenCurrent = { hp: totalHp, en: totalEn };
    return char.regenCurrent;
};

// Конфигурация параметров отдыха
// Конфигурация параметров отдыха
const getRestConfig = (restType) => {
    if (restType === 'long') {
        return {
            label: 'Большой отдых',
            hoursPerStep: 12,
            baseHp: 5,
            baseEnFlat: 2,
            allowCampfire: false
        };
    }
    return {
        label: 'Средний отдых',
        hoursPerStep: 12,
        baseHp: 2,
        baseEnFlat: 0,
        allowCampfire: true
    };
};

// Математика характеристик и уровней
const calculateLevel = (exp) => {
    const e = Number(exp) || 0;
    if (e >= 8000) return 12;
    if (e >= 6000) return 11;
    if (e >= 4800) return 10;
    if (e >= 4000) return 9;
    if (e >= 3500) return 8;
    if (e >= 3000) return 7;
    if (e >= 2600) return 6;
    if (e >= 2000) return 5;
    if (e >= 1200) return 4;
    if (e >= 800) return 3;
    if (e >= 300) return 2;
    return 1;
};

// Расчет модификатора Тело (ТЕЛ) от актуального ХП
const calculateBodyMod = (hpCurrent) => {
    if (hpCurrent === '' || hpCurrent === null || hpCurrent === undefined) return 0;
    const hp = Number(hpCurrent);
    if (Number.isNaN(hp)) return 0;
    if (hp > 14) return Math.floor((hp - 14) / 2);
    if (hp < 10) {
        const penalty = Math.floor((10 - hp) / 2);
        return penalty > 0 ? -penalty : 0;
    }
    return 0;
};

const formatBodyMod = (hpCurrent) => {
    const mod = calculateBodyMod(hpCurrent);
    return mod > 0 ? `+${mod}` : String(mod);
};

const getBuffForStat = (char, field) => {
    const map = { strength: 'сил', dexterity: 'лов', mind: 'рзм', hpMax: 'хп', enMax: 'ен' };
    const statName = map[field];
    if (!statName) return 0;
    return (char.buffs || []).reduce((acc, curr) => {
        if (curr.stat === statName && curr.val) return acc + parseInt(curr.val);
        return acc;
    }, 0);
};

const getStatTotalByShortName = (char, statShort) => {
    if (!statShort) return 0;
    const s = statShort.trim().toLowerCase();
    if (s === 'сил') return (parseInt(char.strength) || 0) + getBuffForStat(char, 'strength');
    if (s === 'лов') return (parseInt(char.dexterity) || 0) + getBuffForStat(char, 'dexterity');
    if (s === 'рзм') return (parseInt(char.mind) || 0) + getBuffForStat(char, 'mind');
    if (s === 'тел') return calculateBodyMod(char.hpCurrent);
    return 0;
};

const computeActionFieldsFromLib = (char, libItem) => {
    let sl = '';
    if (libItem.difficulty !== undefined && libItem.difficulty !== null && libItem.difficulty !== '') {
        let diff = Number(libItem.difficulty);
        if (!Number.isNaN(diff)) {
            if (libItem.difficultyType && char) {
                const statMod = getStatTotalByShortName(char, libItem.difficultyType);
                diff = diff + (-1 * statMod);
            }
            sl = String(diff);
        } else {
            sl = String(libItem.difficulty);
        }
    }

    let cost = '';
    if (libItem.cost !== undefined && libItem.cost !== null && libItem.cost !== '') {
        cost = `${libItem.cost}${libItem.costType || ''}`;
    }

    let type = (libItem.actionType && libItem.actionType !== '-') ? String(libItem.actionType).toLowerCase() : '';
    return { sl, cost, type };
};

// Форматирование тултипов
const formatActionTooltip = (char, libItem) => {
    if (!libItem) return '';
    if (typeof libItem === 'string') return parseEmojis(escapeHTML(libItem));

    const { sl, cost, type } = computeActionFieldsFromLib(char, libItem);
    const metaParts = [];

    if (type) metaParts.push(`Тип: ${type}`);
    if (cost) metaParts.push(`Затраты: ${cost}`);
    if (sl !== '') {
        const statSuffix = libItem.difficultyType ? ` (${String(libItem.difficultyType).toUpperCase()})` : '';
        metaParts.push(`СЛ: ${sl}${statSuffix}`);
    }
    const regenText = formatRegenMetaText(libItem);
    if (regenText) metaParts.push(regenText);

    const descHtml = libItem.description ? parseEmojis(escapeHTML(libItem.description)) : '';
    let metaHtml = '';

    if (metaParts.length > 0) {
        const borderStyle = descHtml ? 'margin-top:6px; padding-top:4px; border-top:1px solid #3d3d3d;' : '';
        metaHtml = `<span style="color:#999; font-size:0.75rem; display:block; ${borderStyle}">${parseEmojis(escapeHTML(metaParts.join(' | ')))}</span>`;
    }

    return descHtml + metaHtml;
};

const formatItemTooltip = (itemData) => {
    if (!itemData) return '';
    if (typeof itemData === 'string') return parseEmojis(escapeHTML(itemData));

    const descHtml = itemData.description ? parseEmojis(escapeHTML(itemData.description)) : '';
    const regenText = formatRegenMetaText(itemData);
    let metaHtml = '';

    if (regenText) {
        const borderStyle = descHtml ? 'margin-top:6px; padding-top:4px; border-top:1px solid #3d3d3d;' : '';
        metaHtml = `<span style="color:#999; font-size:0.75rem; display:block; ${borderStyle}">${escapeHTML(regenText)}</span>`;
    }

    return descHtml + metaHtml;
};

const formatWeaponTooltip = (weaponData) => {
    if (!weaponData) return '';
    const distanceType = weaponData.type || weaponData.range || '';
    const regenText = formatRegenMetaText(weaponData);
    const metaParts = [
        weaponData.stat ? `Хар-ка: ${weaponData.stat.toUpperCase()}` : '',
        distanceType ? `Тип: ${distanceType}` : '',
        weaponData.weight ? `Вес: ${weaponData.weight}` : '',
        regenText
    ].filter(Boolean);

    const descHtml = weaponData.description ? parseEmojis(escapeHTML(weaponData.description)) : '';
    let metaHtml = '';

    if (metaParts.length > 0) {
        const borderStyle = descHtml ? 'margin-top:6px; padding-top:4px; border-top:1px solid #3d3d3d;' : '';
        metaHtml = `<span style="color:#999; font-size:0.75rem; display:block; ${borderStyle}">${escapeHTML(metaParts.join(' | '))}</span>`;
    }

    return descHtml + metaHtml;
};

// Отрисовка результатов глобального поиска по всем библиотекам
const renderSearchResultsHTML = (query, char) => {
    const q = (query || '').trim().toLowerCase();
    if (!q) {
        return `<p class="text-xs text-[#666] px-1 pt-1">Введите название действия, навыка, оружия или предмета из библиотеки...</p>`;
    }

    const matches = window.unifiedSearchLibrary
        .filter(entry => entry.key.includes(q))
        .sort((a, b) => {
            const aExact = a.key === q ? 0 : (a.key.startsWith(q) ? 1 : 2);
            const bExact = b.key === q ? 0 : (b.key.startsWith(q) ? 1 : 2);
            if (aExact !== bExact) return aExact - bExact;
            return a.name.localeCompare(b.name, 'ru');
        });

    if (matches.length === 0) {
        return `<p class="text-sm text-[#777] px-1 py-2">Ничего не найдено по запросу «${escapeHTML(query.trim())}».</p>`;
    }

    const MAX_SHOWN = 15;
    const shown = matches.slice(0, MAX_SHOWN);

    const cardsHtml = shown.map(entry => {
        const d = entry.data || {};
        let badgeText = 'Запись';
        let badgeClass = 'bg-[#2e2e2e] text-[#aaa] border-[#444]';
        const tags = [];

        if (entry.kind === 'weapon') {
            badgeText = 'Оружие';
            badgeClass = 'bg-amber-900/30 text-amber-300 border-amber-700/50';

            if (d.stat) tags.push(`Хар-ка: ${d.stat.toUpperCase()}`);
            if (d.type) tags.push(`Тип: ${d.type}`);
            if (d.weight) tags.push(`Вес: ${d.weight}`);

            const hasDamage = d.damage && d.damage !== '0' && d.damage !== '-';
            if (hasDamage) {
                const baseMod = d.damage_mod || 0;
                const baseModStr = baseMod > 0 ? `+${baseMod}` : (baseMod < 0 ? `${baseMod}` : '');
                tags.push(`Баз. урон: ${d.damage}${baseModStr}`);

                if (char) {
                    const statMod = getStatTotalByShortName(char, d.stat);
                    const totalMod = baseMod + statMod;
                    const totalModStr = totalMod > 0 ? `+${totalMod}` : (totalMod < 0 ? `${totalMod}` : '');
                    tags.push(`Ваш урон: ${d.damage}${totalModStr}`);
                }
            }
        } else if (entry.kind === 'item') {
            badgeText = 'Предмет';
            badgeClass = 'bg-emerald-900/30 text-emerald-300 border-emerald-700/50';
        } else {
            const isSkill = String(d.type || '').toLowerCase() === 'skill';
            badgeText = isSkill ? 'Навык' : 'Действие';
            badgeClass = isSkill
                ? 'bg-purple-900/30 text-purple-300 border-purple-700/50'
                : 'bg-blue-900/30 text-blue-300 border-blue-700/50';

            const { sl, cost, type } = computeActionFieldsFromLib(char, d);
            if (type) tags.push(`Тип: ${type}`);
            if (cost) tags.push(`Затраты: ${cost}`);
            if (d.difficulty !== undefined && d.difficulty !== null && d.difficulty !== '') {
                const statSuffix = d.difficultyType ? ` ${String(d.difficultyType).toUpperCase()}` : '';
                if (char && d.difficultyType && sl !== String(d.difficulty)) {
                    tags.push(`СЛ: ${sl} (база ${d.difficulty}${statSuffix})`);
                } else {
                    tags.push(`СЛ: ${d.difficulty}${statSuffix}`);
                }
            }
            if (d.modifier) tags.push(`Модификатор: ${d.modifier}`);
        }

        const regenText = formatRegenMetaText(d);
        if (regenText) tags.push(regenText);

        const pathHtml = entry.paths.length > 0
            ? `<div class="text-[11px] text-[#777] mb-1.5">${escapeHTML(entry.paths.join('  •  '))}</div>`
            : '';

        const tagsHtml = tags.length > 0
            ? `<div class="flex flex-wrap gap-1.5 mb-2">
                ${tags.map(t => `<span class="text-xs font-mono bg-[#181818] border border-[#383838] text-[#ccc] px-2 py-0.5 rounded">${escapeHTML(t)}</span>`).join('')}
               </div>`
            : '';

        const descHtml = d.description
            ? `<div class="text-sm text-[#ddd] leading-relaxed [&_img]:inline-block [&_img]:h-[1.2em] [&_img]:align-text-bottom [&_img]:mx-0.5">${parseEmojis(escapeHTML(d.description))}</div>`
            : `<div class="text-xs text-[#666] italic">Описание отсутствует</div>`;

        return `
            <div class="bg-[#232323] border border-[#383838] rounded-lg p-3 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span class="font-semibold text-base text-white">${escapeHTML(entry.name)}</span>
                    <span class="text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded border ${badgeClass}">${badgeText}</span>
                </div>
                ${pathHtml}
                ${tagsHtml}
                ${descHtml}
            </div>
        `;
    }).join('');

    const footerHtml = matches.length > MAX_SHOWN
        ? `<p class="text-xs text-[#777] text-center pt-1">Найдено совпадений: ${matches.length} (показаны первые ${MAX_SHOWN}, уточните запрос)</p>`
        : '';

    return `<div class="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">${cardsHtml}${footerHtml}</div>`;
};