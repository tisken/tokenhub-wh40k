import { GROUP, I18N, LAYOUT } from './constants.js';

/** The default layout, built when the core asks for it so that it uses the chosen language. */
export function buildDefaults () {
    const groups = Object.fromEntries(Object.values(GROUP).map(({ id, name, type }) => {
        const text = game.i18n.localize(name);
        return [id, { id, name: text, listName: `${game.i18n.localize(`${I18N}.groupPrefix`)}: ${text}`, type }];
    }));
    const layout = Object.entries(LAYOUT).map(([id, groupIds]) => ({
        nestId: id,
        id,
        name: game.i18n.localize(`${I18N}.category.${id}`),
        groups: groupIds.map((groupId) => ({ ...groups[groupId], nestId: `${id}_${groupId}` }))
    }));
    return { layout, groups: Object.values(groups) };
}
