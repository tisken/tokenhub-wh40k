import { pressSheetButton, t } from './utils.js';

const SHIELD_BUTTON = { raise: 'raiseVoidShield', lower: 'lowerVoidShield', restore: 'restoreVoidShields' };

/** Action types whose id is an item of the actor. */
const ITEM_ACTIONS = new Set(['attack', 'power', 'inventory', 'feature', 'forceField', 'shipWeapon', 'reload', 'unjam']);

export const createRollHandler = (coreModule) => class RollHandler extends coreModule.api.RollHandler {
    /** @override */
    async handleActionClick () {
        const { actionType, actionId } = this.action?.system ?? {};
        if (!actionType) return;
        try {
            if (this.actor) {
                await this.#act(this.actor, actionType, actionId, this.action.system);
            } else {
                await this.#actOnAll(actionType, actionId);
            }
        } catch (error) {
            console.error('tokenhub-wh40k |', error);
            ui.notifications.error(t('notice.failed', { name: this.action.fullName ?? this.action.name }));
        }
        // Token flags and combat stances do not refresh the HUD by themselves.
        Hooks.callAll('forceUpdateTokenActionHud');
    }

    /** Several tokens selected: roll initiative for each, or leave them all in the same condition. */
    async #actOnAll (type, id) {
        const { isShift } = this;
        const actors = coreModule.api.Utils.getControlledTokens().map((token) => token.actor).filter((actor) => actor?.isOwner);
        const active = !actors.every((actor) => actor.statuses.has(id));
        for (const actor of actors) {
            if (type === 'condition') await actor.toggleStatusEffect(id, { active });
            else if (type === 'initiative') await actor.rollInitiative({ createCombatants: true, rerollInitiative: isShift });
        }
    }

    async #act (actor, type, id, data) {
        if (ITEM_ACTIONS.has(type)) return this.#item(actor, actor.items.get(id), type);

        switch (type) {
            case 'characteristic':
                return actor.rollCharacteristic(id);
            case 'skill':
                return actor.rollSkill(data.skill, data.index);
            case 'reaction':
                return actor.rollSkill(id);
            case 'simpleAttack':
                return actor.rollSimpleWeapon(Number(id));
            case 'acquisition':
                return pressSheetButton(actor, 'openAcquisitionDialog');
            case 'combatAction':
                // On the sheet, Shift+click is what performs the action; a plain click only describes it.
                return pressSheetButton(actor, 'vocalizeCombatAction', { actionKey: id }, true);
            case 'movement':
                return pressSheetButton(actor, 'setMovementMode', { movementType: id });
            case 'fate':
                return pressSheetButton(actor, 'spendFate', { fateAction: id });
            case 'warp':
                return id === 'perils' ? game.wh40k.rollPerilsOfTheWarp(actor) : game.wh40k.rollPsychicPhenomena(actor);
            case 'test':
                if (id === 'pinning') return actor.rollPinningTest();
                if (id === 'fear') return game.wh40k.prompts.openFearTestDialog();
                return actor.rollMalignancyTest();
            case 'initiative':
                if (id === 'endTurn') return game.combat?.nextTurn();
                return actor.rollInitiative({ createCombatants: true, rerollInitiative: this.isShift });
            case 'condition':
                return actor.toggleStatusEffect(id);
            case 'effect': {
                const effect = actor.effects.get(id);
                return this.isRightClick ? effect?.sheet.render(true) : effect?.update({ disabled: !effect.disabled });
            }
            case 'shield':
                return pressSheetButton(actor, SHIELD_BUTTON[id]);
            case 'shipAction': {
                const button = data.rollable && !this.isAlt ? 'rollShipAction' : data.cardAction;
                return pressSheetButton(actor, button, { actionUuid: data.uuid, actionId: data.itemId });
            }
            case 'assault':
                return pressSheetButton(actor, 'openShipAssault', { assault: id });
            case 'shipCritical':
                return actor.rollShipCriticalHit();
            case 'vehicleTest':
                return actor.rollVehicleTest(id);
        }
    }

    async #item (actor, item, type) {
        if (!item) return;
        if (this.isRenderItem()) return this.renderItem(actor, item.id);
        const press = (button) => pressSheetButton(actor, button, { itemId: item.id });
        if (this.isAlt) return item.sendToChat();

        switch (type) {
            case 'attack':
                if (this.isShift && typeof actor.damageItem === 'function') return actor.damageItem(item.id);
                // The sheet's button also knows which grenades open their own dialog.
                return press('itemRoll');
            case 'reload':
                return pressSheetButton(item, 'reload', {}, this.isShift);
            case 'unjam':
                return pressSheetButton(item, 'clearJam');
            case 'power':
                if (this.isShift && item.type === 'psychicPower' && typeof actor.damageItem === 'function') return actor.damageItem(item.id);
                return actor.rollItem(item.id);
            case 'forceField':
                if (item.system.state.activated !== true || this.isShift) return press('toggleActivate');
                return actor.rollItem(item.id);
            case 'inventory':
                if (item.scanner) return actor.rollItem(item.id);
                if (item.system.consumable === true && typeof item.system.consume === 'function') return press('useItem');
                if (item.type !== 'ammunition' && item.system.state?.equipped !== undefined) return press('toggleEquip');
                return item.sendToChat();
            case 'shipWeapon':
                return press('fireShipWeapon');
            default:
                return item.performAction();
        }
    }
};
