import { MODULE, REQUIRED_CORE_MODULE_VERSION } from './constants.js';
import { applyLanguage, registerLanguage } from './settings.js';
import { createSystemManager } from './system-manager.js';

Hooks.once('init', registerLanguage);

Hooks.once('tokenActionHudCoreApiReady', async (coreModule) => {
    await applyLanguage();
    const module = game.modules.get(MODULE.ID);
    module.api = {
        requiredCoreModuleVersion: REQUIRED_CORE_MODULE_VERSION,
        SystemManager: createSystemManager(coreModule)
    };
    Hooks.call('tokenActionHudSystemReady', module);
});
