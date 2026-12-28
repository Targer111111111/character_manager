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
// Парсер и математика формул с костями (например: 2, -1, "1d4", "-1d4", "2d4+2", "1к6-1")
const parseDiceExpression = (expr) => {
    if (expr && typeof expr === 'object' && !Array.isArray(expr) && expr.dice) {
        return { flat: Number(expr.flat) || 0, dice: { ...expr.dice } };
    }
    const result = { flat: 0, dice: {} };
    if (expr === null || expr === undefined || expr === '') return result;
    if (typeof expr === 'number') {
        result.flat = Number.isNaN(expr) ? 0 : expr;
        return result;
    }

    const clean = String(expr).replace(/\s+/g, '');
    if (!clean || clean === '-') return result;

    const tokenRegex = /([+-]?)(\d*[dDкК]\d+|\d+)/g;
    let match;
    while ((match = tokenRegex.exec(clean)) !== null) {
        const sign = match[1] === '-' ? -1 : 1;
        const body = match[2];
        if (/[dDкК]/.test(body)) {
            const [countStr, sidesStr] = body.split(/[dDкК]/);
            const count = countStr === '' ? 1 : parseInt(countStr, 10);
            const sides = parseInt(sidesStr, 10);
            if (count > 0 && sides > 0) {
                result.dice[sides] = (result.dice[sides] || 0) + sign * count;
                if (result.dice[sides] === 0) delete result.dice[sides];
            }
        } else {
            result.flat += sign * parseInt(body, 10);
        }
    }
    return result;
};

const addDiceExpressions = (a, b) => {
    const pa = parseDiceExpression(a);
    const pb = parseDiceExpression(b);
    const dice = { ...pa.dice };
    for (const sides in pb.dice) {
        dice[sides] = (dice[sides] || 0) + pb.dice[sides];
        if (dice[sides] === 0) delete dice[sides];
    }
    return { flat: pa.flat + pb.flat, dice };
};

const multiplyDiceExpression = (expr, mult) => {
    const p = parseDiceExpression(expr);
    const m = Number(mult) || 0;
    const dice = {};
    if (m !== 0) {
        for (const sides in p.dice) {
            const val = p.dice[sides] * m;
            if (val !== 0) dice[sides] = val;
        }
    }
    return { flat: p.flat * m, dice };
};

const isDiceZero = (expr) => {
    const p = parseDiceExpression(expr);
    return p.flat === 0 && Object.keys(p.dice).length === 0;
};

const formatDiceExpression = (expr, { signed = false, spaced = false } = {}) => {
    const p = parseDiceExpression(expr);
    const sidesList = Object.keys(p.dice).map(Number).sort((a, b) => a - b);
    const posDice = sidesList.filter(s => p.dice[s] > 0);
    const negDice = sidesList.filter(s => p.dice[s] < 0);

    const terms = [];
    posDice.forEach(s => terms.push({ sign: 1, text: `${p.dice[s]}d${s}` }));
    if (posDice.length === 0 && p.flat > 0) {
        terms.push({ sign: 1, text: String(p.flat) });
    }
    negDice.forEach(s => terms.push({ sign: -1, text: `${Math.abs(p.dice[s])}d${s}` }));
    if (p.flat < 0 || (posDice.length > 0 && p.flat > 0)) {
        terms.push({ sign: p.flat > 0 ? 1 : -1, text: String(Math.abs(p.flat)) });
    }

    if (terms.length === 0) return signed ? '+0' : '0';

    const plusSep = spaced ? ' + ' : '+';
    const minusSep = spaced ? ' - ' : '-';

    return terms.map((t, idx) => {
        if (idx === 0) return `${t.sign < 0 ? '-' : (signed ? '+' : '')}${t.text}`;
        return `${t.sign < 0 ? minusSep : plusSep}${t.text}`;
    }).join('');
};

const rollDiceExpression = (expr) => {
    const p = parseDiceExpression(expr);
    const sidesList = Object.keys(p.dice).map(Number).sort((a, b) => a - b);
    const posDice = sidesList.filter(s => p.dice[s] > 0);
    const negDice = sidesList.filter(s => p.dice[s] < 0);

    let total = p.flat;
    let hasDice = false;
    const terms = [];

    const rollGroup = (sides, sign) => {
        hasDice = true;
        const absCount = Math.abs(p.dice[sides]);
        const rolls = [];
        for (let i = 0; i < absCount; i++) {
            const r = Math.floor(Math.random() * sides) + 1;
            rolls.push(r);
            total += sign * r;
        }
        terms.push({ sign, text: `${absCount}d${sides}[${rolls.join('+')}]` });
    };

    posDice.forEach(s => rollGroup(s, 1));
    if (posDice.length === 0 && p.flat > 0) {
        terms.push({ sign: 1, text: String(p.flat) });
    }
    negDice.forEach(s => rollGroup(s, -1));
    if (p.flat < 0 || (posDice.length > 0 && p.flat > 0)) {
        terms.push({ sign: p.flat > 0 ? 1 : -1, text: String(Math.abs(p.flat)) });
    }

    const breakdown = terms.length === 0
        ? '0'
        : terms.map((t, idx) => {
            if (idx === 0) return `${t.sign < 0 ? '-' : ''}${t.text}`;
            return `${t.sign < 0 ? ' - ' : ' + '}${t.text}`;
        }).join('');

    return { total, hasDice, breakdown };
};

// Извлечение бонуса регена во время отдыха из записи библиотеки
// Поддерживает числа и кости: regen: ["1d4", "2d4+2"], regen: { hp: "-1d4", en: 2 }, regenHp / regenEn
const extractRegenFromLibItem = (item) => {
    let hp = { flat: 0, dice: {} };
    let en = { flat: 0, dice: {} };
    if (!item || typeof item !== 'object') return { hp, en };

    if (Array.isArray(item.regen)) {
        hp = addDiceExpressions(hp, item.regen[0]);
        en = addDiceExpressions(en, item.regen[1]);
    } else if (item.regen && typeof item.regen === 'object') {
        hp = addDiceExpressions(hp, item.regen.hp);
        en = addDiceExpressions(en, item.regen.en);
    }

    if (item.regenHp !== undefined) hp = addDiceExpressions(hp, item.regenHp);
    if (item.regenEn !== undefined) en = addDiceExpressions(en, item.regenEn);
    if (item.regen_hp !== undefined) hp = addDiceExpressions(hp, item.regen_hp);
    if (item.regen_en !== undefined) en = addDiceExpressions(en, item.regen_en);

    return { hp, en };
};

const formatRegenMetaText = (item) => {
    const { hp, en } = extractRegenFromLibItem(item);
    if (isDiceZero(hp) && isDiceZero(en)) return '';
    const parts = [];
    if (!isDiceZero(hp)) parts.push(`${formatDiceExpression(hp, { signed: true })} ХП`);
    if (!isDiceZero(en)) parts.push(`${formatDiceExpression(en, { signed: true })} ЕН`);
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
// Пересчет суммы бонусов регена (regenCurrent) по всем навыкам, действиям, чертам и экипировке персонажа
// Список источников бонусов/штрафов регена (для всплывающей подсказки в окне отдыха)
const getCharRegenSources = (char) => {
    if (!char) return [];
    const sources = [];

    const collectFromItem = (rawName, libItem) => {
        if (!libItem) return;
        const { hp, en } = extractRegenFromLibItem(libItem);
        if (isDiceZero(hp) && isDiceZero(en)) return;
        sources.push({ name: rawName.trim(), hp, en });
    };

    ['skills', 'actions', 'traits'].forEach(field => {
        const list = Array.isArray(char[field]) ? char[field] : [];
        list.forEach(entry => {
            const rawName = typeof entry === 'string' ? entry : (entry?.name || '');
            const key = rawName.trim().toLowerCase();
            if (!key) return;
            if (window.flatLibraryFull && window.flatLibraryFull[key]) {
                collectFromItem(rawName, window.flatLibraryFull[key]);
            }
        });
    });

    const eqList = Array.isArray(char.equipment) ? char.equipment : [];
    eqList.forEach(entry => {
        const rawName = typeof entry === 'string' ? entry : (entry?.name || '');
        const key = rawName.trim().toLowerCase();
        if (!key) return;

        if (window.flatItemLibraryFull && window.flatItemLibraryFull[key]) {
            collectFromItem(rawName, window.flatItemLibraryFull[key]);
        } else if (window.flatWeaponsLibrary && window.flatWeaponsLibrary[key]) {
            collectFromItem(rawName, window.flatWeaponsLibrary[key]);
        } else if (window.flatLibraryFull && window.flatLibraryFull[key]) {
            collectFromItem(rawName, window.flatLibraryFull[key]);
        }
    });

    return sources;
};

// Пересчет суммы бонусов регена (regenCurrent) по всем навыкам, действиям, чертам и экипировке персонажа
const recalculateCharRegen = (char) => {
    if (!char) return { hp: '0', en: '0' };
    let totalHp = { flat: 0, dice: {} };
    let totalEn = { flat: 0, dice: {} };

    getCharRegenSources(char).forEach(({ hp, en }) => {
        totalHp = addDiceExpressions(totalHp, hp);
        totalEn = addDiceExpressions(totalEn, en);
    });

    char.regenCurrent = {
        hp: formatDiceExpression(totalHp),
        en: formatDiceExpression(totalEn)
    };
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

// Таблица случайных событий после сна (бросок d20)
const SLEEP_EVENTS_TABLE = [
    {
        min: 1,
        max: 1,
        title: 'Бессонная ночь',
        tone: 'bad',
        text: 'Ваше тело по ведомой только вам причине отказывается принимать сон — вы не смогли уснуть сегодня.',
        effectLabel: 'Ничего не восстановлено, −5 ЕН',
        cancelRest: true,
        enDelta: -5
    },
    {
        min: 2,
        max: 3,
        title: 'Надвигающаяся инсомния',
        tone: 'bad',
        text: 'Ваши глаза слезятся, веки отказываются закрываться, хоть тело и ломит от усталости, а шумы усиливаются.',
        effectLabel: '+Болезнь: Инсомния',
        addDisease: 'Инсомния'
    },
    {
        min: 4,
        max: 5,
        title: 'Ноющая боль',
        tone: 'bad',
        text: 'Ваши раны всю ночь болели, и вы то и дело просыпались посреди ночи от боли.',
        effectLabel: 'ХП за этот отдых не восстановлено',
        cancelHp: true
    },
    {
        min: 6,
        max: 7,
        title: 'Тревожные шорохи',
        tone: 'bad',
        text: 'Ваши веки постоянно нервно открывались посреди ночи, а тело содрогалось от посторонних тихих шумов. Это место точно безопасное?',
        effectLabel: '+1 СТРС, −2 ЕН',
        strsDelta: 1,
        enDelta: -2
    },
    {
        min: 8,
        max: 9,
        title: 'Тоска по дому',
        tone: 'warn',
        text: 'Во сне вы видели своих близких, старые родные места, а проснулись с чувством тоски.',
        effectLabel: '+1 СТРС',
        strsDelta: 1
    },
    {
        min: 17,
        max: 18,
        title: 'Лавандовая мгла',
        tone: 'mystic',
        text: 'Беспроглядная тёплая мгла сновидений, неведомый шёпот неизвестных языков из несуществующих уст, еле заметный запах лаванды. Открывая веки, вы не сразу узнаёте место вокруг вас, свои руки, своих... друзей?',
        effectLabel: 'Восстанавливаемое ХП ×2',
        hpMult: 2
    },
    {
        min: 19,
        max: 20,
        title: 'Бодрое пробуждение',
        tone: 'good',
        text: 'Сегодня вы проснулись раньше всех, и вы переполнены силами на новый день!',
        effectLabel: '+2 ХП, +3 ЕН, −1 СТРС',
        hpDelta: 2,
        enDelta: 3,
        strsDelta: -1
    }
];

const getSleepEventByRoll = (roll) => {
    return SLEEP_EVENTS_TABLE.find(ev => roll >= ev.min && roll <= ev.max) || null;
};

// Математика характеристик и уровней
const calculateLevel = (exp) => {
    const e = Number(exp) || 0;
    if (e >= 4500) return 8;
    if (e >= 3600) return 7;
    if (e >= 2800) return 6;
    if (e >= 2100) return 5;
    if (e >= 1400) return 4;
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
           const rawType = String(d.type || '').toLowerCase();
            if (rawType === 'skill') {
                badgeText = 'Навык';
                badgeClass = 'bg-blue-900/30 text-purple-300 border-purple-700/50';
            } else if (rawType === 'disease') {
                badgeText = 'Болезнь';
                badgeClass = 'bg-red-900/30 text-green-300 border-red-700/50';
            } else {
                badgeText = 'Действие';
                badgeClass = 'bg-blue-900/30 text-blue-300 border-blue-700/50';
            }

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