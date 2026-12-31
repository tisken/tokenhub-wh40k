import { createActionHandler } from './action-handler.js';
import { createRollHandler } from './roll-handler.js';
import { buildDefaults } from './defaults.js';
import { register } from './settings.js';

export const createSystemManager = (coreModule) => {
    const ActionHandler = createActionHandler(coreModule);
    const RollHandler = createRollHandler(coreModule);

    return class SystemManager extends coreModule.api.SystemManager {
        /** @override */
        getActionHandler () {
            return new ActionHandler();
        }

        /** @override */
        getAvailableRollHandlers () {
            return { core: 'WH40K RPG' };
        }

        /** @override */
        getRollHandler () {
            return new RollHandler();
        }

        /** @override */
        async registerDefaults () {
            return buildDefaults();
        }

        /** @override */
        registerSettings (coreUpdate) {
            register(coreUpdate);
        }
    };
};
