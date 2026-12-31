import { I18N, MODULE } from './constants.js';
import { setting } from './utils.js';

const LANGUAGES = ['en', 'es'];

/** Registered on `init`, before the HUD exists, because its value decides which texts are loaded. */
export function registerLanguage () {
    game.settings.register(MODULE.ID, 'language', {
        name: `${I18N}.settings.language.name`,
        hint: `${I18N}.settings.language.hint`,
        scope: 'client',
        config: true,
        requiresReload: true,
        type: String,
        choices: { auto: `${I18N}.settings.language.auto`, en: 'English', es: 'Español' },
        default: 'auto'
    });
}

/** Replace this module's texts with those of the chosen language. */
export async function applyLanguage () {
    const language = setting('language', 'auto');
    if (!LANGUAGES.includes(language) || language === game.i18n.lang) return;
    try {
        const path = `modules/${MODULE.ID}/languages/${language}.json`;
        const response = await fetch(foundry.utils.getRoute(path));
        if (!response.ok) throw new Error(`${response.status} ${path}`);
        foundry.utils.mergeObject(game.i18n.translations, foundry.utils.expandObject(await response.json()));
    } catch (error) {
        console.error(`${MODULE.ID} | could not load the texts in "${language}"`, error);
    }
}

export function register (coreUpdate) {
    game.settings.register(MODULE.ID, 'skills', {
        name: `${I18N}.settings.skills.name`,
        hint: `${I18N}.settings.skills.hint`,
        scope: 'client',
        config: true,
        type: String,
        choices: {
            usable: `${I18N}.settings.skills.usable`,
            trained: `${I18N}.settings.skills.trained`,
            all: `${I18N}.settings.skills.all`
        },
        default: 'usable',
        onChange: (value) => coreUpdate(value)
    });
    game.settings.register(MODULE.ID, 'showUnequipped', {
        name: `${I18N}.settings.showUnequipped.name`,
        hint: `${I18N}.settings.showUnequipped.hint`,
        scope: 'client',
        config: true,
        type: Boolean,
        default: true,
        onChange: (value) => coreUpdate(value)
    });
}
