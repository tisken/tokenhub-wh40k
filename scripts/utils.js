import { I18N, MODULE } from './constants.js';

export const setting = (key, fallback = null) => {
    try {
        return game.settings.get(MODULE.ID, key) ?? fallback;
    } catch {
        return fallback;
    }
};

export const t = (key, data) => (data ? game.i18n.format(`${I18N}.${key}`, data) : game.i18n.localize(`${I18N}.${key}`));

/** This module's text for `key`, or `fallback` (the system's own label) when it has none. */
export const label = (key, fallback) => {
    const path = `${I18N}.${key}`;
    const text = game.i18n.localize(path);
    return text === path ? game.i18n.localize(String(fallback ?? key)) : text;
};

export const escapeHTML = (text) => String(text ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** A derived value from a system getter; a getter that fails must not take the whole HUD down. */
export const safe = (read, fallback = null) => {
    try {
        return read() ?? fallback;
    } catch {
        return fallback;
    }
};

const role = (actor) => String(actor?.type ?? '').split('-').pop();
export const isCharacter = (actor) => role(actor) === 'character';
export const isNpc = (actor) => role(actor) === 'npc';
export const isShip = (actor) => ['voidcraft', 'starship'].includes(role(actor));
export const isVehicle = (actor) => ['vehicle', 'terracraft', 'aircraft', 'watercraft'].includes(role(actor));

/** The function a document's sheet binds to one of its buttons, or null. */
export const sheetHandler = (document, action) => {
    const entry = document?.sheet?.options?.actions?.[action];
    return (typeof entry === 'function' ? entry : entry?.handler) ?? null;
};

/**
 * Press a button of a document's sheet without opening the sheet. The system keeps many of its actions
 * (reloading, firing ship weapons, stances, Fate...) only as sheet button handlers.
 * @param {Document} document  Actor or item.
 * @param {string} action      The button's data-action.
 * @param {object} dataset     The button's other data attributes.
 * @param {boolean} shiftKey   Whether to press it with Shift.
 */
export async function pressSheetButton (document, action, dataset = {}, shiftKey = false) {
    const handler = sheetHandler(document, action);
    if (!handler) {
        ui.notifications.warn(t('notice.unavailable', { name: document?.name ?? '' }));
        return;
    }
    const button = globalThis.document.createElement('button');
    button.type = 'button';
    button.dataset.action = action;
    for (const [key, value] of Object.entries(dataset)) button.dataset[key] = String(value);
    const event = new MouseEvent('click', { shiftKey, cancelable: true });
    await handler.call(document.sheet, event, button);
}
