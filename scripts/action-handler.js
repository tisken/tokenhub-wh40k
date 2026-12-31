import {
    FATE_USES, FEATURE_GROUP, HIDDEN_COMBAT_ACTIONS, INVENTORY_GROUP, MOVEMENT_MODES, POWER_GROUP,
    SHIP_PART_GROUP, SYSTEM_ID, VEHICLE_PART_GROUP, VEHICLE_TESTS
} from './constants.js';
import { escapeHTML, isCharacter, isNpc, isShip, isVehicle, label, safe, setting, sheetHandler, t } from './utils.js';

export const createActionHandler = (coreModule) => class ActionHandler extends coreModule.api.ActionHandler {
    /** @override */
    async buildSystemActions () {
        if (!this.actor) {
            this.#buildShared(this.actors.filter(Boolean));
            return;
        }
        this.items = [...this.actor.items].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.name.localeCompare(b.name));

        const steps = [() => this.#buildInitiative(), () => this.#buildConditions([this.actor]), () => this.#buildEffects()];
        if (isCharacter(this.actor) || isNpc(this.actor)) steps.push(() => this.#buildCreature());
        else if (isShip(this.actor)) steps.push(() => this.#buildShip());
        else if (isVehicle(this.actor)) steps.push(() => this.#buildVehicle());
        else return;

        for (const step of steps) {
            try {
                await step();
            } catch (error) {
                coreModule.api.Logger.error('Could not build part of the HUD', false, error);
            }
        }
    }

    /** Several tokens selected: only what makes sense for all of them at once. */
    #buildShared (actors) {
        if (!actors.length) return;
        this.#buildInitiative();
        this.#buildConditions(actors);
    }

    /**
     * Add one kind of action to a group.
     * @param {string} group  Group id.
     * @param {string} type   Action type, resolved by the roll handler.
     * @param {Array} list    Actions: { id, name, info, info2, tooltip, img, active, value }.
     */
    #add (group, type, list) {
        const { Utils } = coreModule.api;
        const typeName = t(`type.${type}`);
        const info = (text) => (text === undefined || text === null || text === '' ? undefined : { text: String(text) });
        this.addActions(list.map((entry) => ({
            id: `${type}-${entry.id}`,
            name: entry.name,
            listName: `${typeName}: ${entry.name}`,
            img: entry.img ? Utils.getImage(entry.img) : '',
            cssClass: entry.active === undefined ? '' : `toggle${entry.active ? ' active' : ''}`,
            info1: info(entry.info),
            info2: info(entry.info2),
            tooltip: entry.tooltip ? { content: `<strong>${escapeHTML(entry.name)}</strong><br>${entry.tooltip}` } : undefined,
            system: { actionType: type, actionId: entry.id, ...entry.data }
        })), { id: group, type: 'system' });
    }

    /** Items whose type is in `groups`, each kind added to its group. */
    #addItems (type, groups, describe = () => ({})) {
        const byGroup = new Map();
        for (const item of this.items) {
            const group = groups[item.type];
            if (!group) continue;
            const extra = describe(item);
            if (!extra) continue;
            if (!byGroup.has(group)) byGroup.set(group, []);
            byGroup.get(group).push({ id: item.id, name: item.name, img: item.img, ...extra });
        }
        for (const [group, list] of byGroup) this.#add(group, type, list);
    }

    /* ---------------------------------------- */
    /*  Characters and NPCs                     */
    /* ---------------------------------------- */

    #buildCreature () {
        this.#buildCharacteristics();
        this.#buildSkills();
        this.#buildAttacks();
        this.#buildReactions();
        this.#buildCombatActions();
        this.#buildMovement();
        this.#buildPowers();
        this.#buildInventory();
        this.#addItems('feature', FEATURE_GROUP, (item) => ({ info: this.#level(item) }));
        this.#buildFate();
        this.#buildTests();
    }

    #level (item) {
        const { level, specialization } = item.system;
        if (typeof specialization === 'string' && specialization !== '' && !item.name.includes(specialization)) return specialization;
        return Number(level) > 0 ? level : null;
    }

    #buildCharacteristics () {
        const config = CONFIG.wh40k?.characteristics ?? {};
        const own = this.actor.characteristics ?? this.actor.system.characteristics ?? {};
        const list = Object.keys(config).filter((key) => own[key]).map((key) => ({
            id: key,
            name: label(`characteristic.${key}`, config[key].label),
            info: own[key].total,
            info2: own[key].bonus
        }));
        this.#add('characteristics', 'characteristic', list);

        const { rogueTrader } = this.actor.system;
        if (this.actor.system.gameSystem === 'rt' && rogueTrader && sheetHandler(this.actor, 'openAcquisitionDialog')) {
            this.#add('resources', 'acquisition', [{ id: 'acquisition', name: t('action.acquisition'), info: rogueTrader.profitFactor?.current }]);
        }
    }

    #buildSkills () {
        const mode = setting('skills', 'usable');
        const lists = { basicSkills: [], advancedSkills: [], specialistSkills: [] };
        const seen = new Set();
        const push = (group, { key, index, name, value, tooltip }) => {
            let id = index === undefined ? key : `${key}-${name.slugify?.({ strict: true }) ?? index}`;
            // A sheet can list the same speciality twice; every action needs an id of its own.
            if (seen.has(id)) id = `${id}-${index ?? seen.size}`;
            seen.add(id);
            lists[group].push({ id, name, info: value, tooltip, data: { skill: key, index } });
        };

        for (const skill of this.#skills()) {
            const name = label(`skill.${skill.key}`, skill.label);
            const original = game.i18n.localize(String(skill.label ?? skill.key));
            const tooltip = original === name ? undefined : escapeHTML(original);
            skill.entries.forEach((entry, index) => {
                const speciality = entry.name || entry.specialization;
                if (!speciality) return;
                if (mode !== 'all' && !(entry.rank > 0)) return;
                push('specialistSkills', { key: skill.key, index, name: `${name}: ${speciality}`, value: entry.value, tooltip });
            });
            if (skill.specialist && !skill.trained) continue;
            const shown = mode === 'all' || skill.trained || (mode === 'usable' && !skill.advanced);
            if (shown) push(skill.advanced ? 'advancedSkills' : 'basicSkills', { key: skill.key, name, value: skill.value, tooltip });
        }

        for (const [group, list] of Object.entries(lists)) {
            list.sort((a, b) => a.name.localeCompare(b.name));
            this.#add(group, 'skill', list);
        }
    }

    /** Characters and NPCs keep their skills in different places; give both the same shape. */
    #skills () {
        const { system } = this.actor;
        if (isNpc(this.actor)) {
            return Object.entries(system.trainedSkills ?? {}).filter(([, skill]) => skill).map(([key, skill]) => {
                const entries = Array.isArray(skill.entries) ? skill.entries : [];
                const rank = safe(() => system.skillDisplay(key).rank, 0);
                return {
                    key,
                    label: skill.name || key,
                    // The sheet of an NPC only lists the skills it has.
                    trained: rank > 0 || entries.length === 0,
                    advanced: false,
                    specialist: entries.length > 0,
                    value: safe(() => system.getSkillTarget(key)),
                    entries: entries.map((entry, index) => {
                        const test = safe(() => system.skillEntryTest(key, index), {});
                        return { ...entry, rank: test.rank ?? 1, value: test.current };
                    })
                };
            });
        }
        const allowed = safe(() => this.actor.systemSkillKeys());
        return Object.entries(system.skills ?? {}).filter(([key]) => !allowed || allowed.has(key)).map(([key, skill]) => ({
            key,
            label: skill.label ?? key,
            trained: Number(skill.rank) > 0,
            advanced: skill.advanced === true,
            specialist: Array.isArray(skill.entries),
            value: skill.current,
            entries: (skill.entries ?? []).map((entry) => ({ name: entry.name, specialization: entry.specialization, rank: entry.rank, value: entry.current }))
        }));
    }

    #weaponTooltip (item) {
        const { system } = item;
        const lines = [];
        const damage = safe(() => system.fullDamageFormula) || safe(() => system.damage?.formula);
        if (damage) lines.push(`${t('tooltip.damage')}: ${escapeHTML(damage)} ${escapeHTML(safe(() => system.damageTypeLabel, ''))}`);
        const penetration = safe(() => system.effectivePenetration, safe(() => system.damage?.penetration));
        if (penetration !== null) lines.push(`${t('tooltip.penetration')}: ${escapeHTML(penetration)}`);
        const range = safe(() => system.attack?.range?.value);
        if (range) lines.push(`${t('tooltip.range')}: ${escapeHTML(range)} m`);
        lines.push(`<em>${t('tooltip.weapon')}</em>`);
        return lines.join('<br>');
    }

    #ammo (item) {
        const { system } = item;
        if (!safe(() => system.usesAmmo, false)) return null;
        return `${system.clip?.value ?? 0}/${safe(() => system.effectiveClipMax, system.clip?.max ?? 0)}`;
    }

    #buildAttacks () {
        const weapons = this.items.filter((item) => item.type === 'weapon');
        // A character must have the weapon in hand to attack with it; NPCs are not asked to.
        const ready = isNpc(this.actor) ? weapons : weapons.filter((item) => item.system.state?.equipped === true);
        this.#add('attacks', 'attack', ready.map((item) => ({
            id: item.id,
            name: item.name,
            img: item.img,
            info: safe(() => this.actor.characteristics[item.system.effectiveCharacteristic]?.total),
            info2: this.#ammo(item),
            tooltip: this.#weaponTooltip(item)
        })));

        const simple = this.actor.system.weapons?.simple;
        if (isNpc(this.actor) && this.actor.system.weapons?.mode !== 'embedded' && Array.isArray(simple)) {
            this.#add('attacks', 'simpleAttack', simple.map((weapon, index) => ({ id: String(index), name: weapon.name })));
        }

        this.#add('reload', 'reload', ready.filter((item) => safe(() => item.system.usesAmmo, false)).map((item) => ({
            id: item.id, name: t('action.reload', { name: item.name }), info: this.#ammo(item)
        })));
        this.#add('reload', 'unjam', ready.filter((item) => safe(() => item.system.isJammed, false)).map((item) => ({
            id: item.id, name: t('action.unjam', { name: item.name })
        })));

        if (isCharacter(this.actor)) {
            const fields = this.items.filter((item) => item.type === 'forceField' && item.system.state?.equipped === true);
            this.#add('forceFields', 'forceField', fields.map((item) => ({
                id: item.id,
                name: item.name,
                img: item.img,
                info: item.system.protectionRating,
                active: item.system.state.activated === true,
                tooltip: t('tooltip.forceField')
            })));
        }
    }

    #buildReactions () {
        const value = (key) => (isNpc(this.actor)
            ? safe(() => this.actor.system.getSkillTarget(key))
            : safe(() => this.actor.system.skills[key].current));
        this.#add('reactions', 'reaction', ['dodge', 'parry'].map((key) => ({ id: key, name: label(`skill.${key}`, key), info: value(key) })));
    }

    #buildCombatActions () {
        if (!sheetHandler(this.actor, 'vocalizeCombatAction')) return;
        const config = CONFIG.wh40k?.combatActions ?? {};
        for (const [group, list] of [['combatActions', config.utility], ['movementActions', config.movement]]) {
            this.#add(group, 'combatAction', (list ?? []).filter((action) => !HIDDEN_COMBAT_ACTIONS.has(action.key)).map((action) => ({
                id: action.key,
                name: label(`combatAction.${action.key}`, action.label),
                info: label(`cost.${action.type}`, action.type),
                tooltip: `${escapeHTML(game.i18n.localize(action.description))}<br><em>${t('tooltip.combatAction')}</em>`
            })));
        }
    }

    #buildMovement () {
        const movement = this.actor.system.movement;
        if (!movement || !this.token || !sheetHandler(this.actor, 'setMovementMode')) return;
        const current = this.token.document?.getFlag?.(SYSTEM_ID, 'movementAction');
        this.#add('movement', 'movement', MOVEMENT_MODES.filter((mode) => movement[mode] !== undefined).map((mode) => ({
            id: mode, name: t(`movement.${mode}`), info: `${movement[mode]} m`, active: current === mode
        })));
    }

    #buildPowers () {
        this.#addItems('power', POWER_GROUP);
        const casts = this.items.some((item) => item.type === 'psychicPower') || safe(() => this.actor.system.psy.rating, 0) > 0;
        if (!casts) return;
        const { rollPsychicPhenomena, rollPerilsOfTheWarp } = game.wh40k ?? {};
        const list = [];
        if (rollPsychicPhenomena) list.push({ id: 'phenomena', name: t('action.phenomena') });
        if (rollPerilsOfTheWarp) list.push({ id: 'perils', name: t('action.perils') });
        this.#add('warp', 'warp', list);
    }

    #buildInventory () {
        const showUnequipped = setting('showUnequipped', true);
        this.#addItems('inventory', INVENTORY_GROUP, (item) => {
            const equipped = item.system.state?.equipped;
            const consumable = item.system.consumable === true;
            if (!showUnequipped && equipped === false && !consumable && item.type !== 'ammunition') return null;
            const quantity = Number(item.system.quantity);
            const { max, value } = item.system.uses ?? {};
            return {
                active: consumable || item.type === 'ammunition' ? undefined : equipped,
                info: quantity > 1 || item.type === 'ammunition' ? `x${quantity}` : null,
                info2: max > 0 ? `${value}/${max}` : null,
                tooltip: t(consumable ? 'tooltip.consumable' : 'tooltip.inventory')
            };
        });
    }

    #buildFate () {
        const { fate } = this.actor.system;
        if (!(fate?.max > 0) || !sheetHandler(this.actor, 'spendFate')) return;
        this.#add('fate', 'fate', FATE_USES.map((use, index) => ({
            id: use, name: t(`fate.${use}`), info: index === 0 ? `${fate.value}/${fate.max}` : null
        })));
    }

    #buildTests () {
        const list = [];
        if (typeof this.actor.rollPinningTest === 'function') list.push({ id: 'pinning', name: t('action.pinning') });
        if (typeof game.wh40k?.prompts?.openFearTestDialog === 'function') list.push({ id: 'fear', name: t('action.fear') });
        if (safe(() => this.actor.usesMalignancyTest, false)) list.push({ id: 'malignancy', name: t('action.malignancy') });
        this.#add('tests', 'test', list);
    }

    /* ---------------------------------------- */
    /*  Starships and vehicles                  */
    /* ---------------------------------------- */

    async #buildShip () {
        const { system, sheet } = this.actor;
        this.#add('shipWeapons', 'shipWeapon', this.items.filter((item) => item.type === 'shipWeapon').map((item) => ({
            id: item.id,
            name: item.name,
            img: item.img,
            info: label(`location.${item.system.location}`, item.system.location),
            info2: item.system.strength,
            tooltip: [
                `${t('tooltip.strength')}: ${escapeHTML(item.system.strength)}`,
                `${t('tooltip.damage')}: ${escapeHTML(item.system.damage)}`,
                `${t('tooltip.crit')}: ${escapeHTML(item.system.crit)}`,
                `${t('tooltip.range')}: ${escapeHTML(item.system.range)}`
            ].join('<br>')
        })));

        if (system.voidShields > 0) {
            const status = `${system.voidShieldsStatus?.active ?? 0}/${system.voidShields}`;
            this.#add('shields', 'shield', ['raise', 'lower', 'restore'].map((id, index) => ({
                id, name: t(`shield.${id}`), info: index === 0 ? status : null
            })));
        }

        // The sheet gathers these from the ship's own orders and from the compendiums of its game line.
        const orders = {
            manoeuvres: ['manoeuvre', 'dispatchManoeuvreAction', '_prepareManoeuvreActions'],
            extendedActions: ['extended', 'dispatchExtendedAction', '_prepareExtendedActions']
        };
        for (const [group, [tab, cardAction, prepare]] of Object.entries(orders)) {
            if (typeof sheet?.[prepare] === 'function') {
                const rows = await sheet[prepare]();
                this.#add(group, 'shipAction', rows.map((row) => ({
                    id: row.uuid.replaceAll('.', '-'),
                    name: row.name,
                    img: row.img,
                    data: { uuid: row.uuid, itemId: row.id, cardAction, rollable: row.rollable === true }
                })));
            }
            if (typeof sheet?._prepareShipAssaults === 'function') {
                this.#add('assaults', 'assault', sheet._prepareShipAssaults(tab).map((row) => ({
                    id: row.id, name: label(`assault.${row.id}`, row.label), tooltip: escapeHTML(row.hint)
                })));
            }
        }

        if (typeof this.actor.rollShipCriticalHit === 'function') {
            this.#add('shipDamage', 'shipCritical', [{ id: 'critical', name: t('action.shipCritical') }]);
        }
        this.#addItems('feature', { ...SHIP_PART_GROUP, trait: 'traits' });
    }

    #buildVehicle () {
        this.#add('attacks', 'attack', this.items.filter((item) => item.type === 'weapon').map((item) => ({
            id: item.id, name: item.name, img: item.img, info2: this.#ammo(item), tooltip: this.#weaponTooltip(item)
        })));
        this.#add('reload', 'reload', this.items.filter((item) => item.type === 'weapon' && safe(() => item.system.usesAmmo, false)).map((item) => ({
            id: item.id, name: t('action.reload', { name: item.name }), info: this.#ammo(item)
        })));
        if (typeof this.actor.rollVehicleTest === 'function') {
            this.#add('vehicleTests', 'vehicleTest', VEHICLE_TESTS.map((id) => ({ id, name: t(`vehicleTest.${id}`) })));
        }
        this.#addItems('feature', { ...VEHICLE_PART_GROUP, trait: 'traits', vehicleTrait: 'traits', specialAbility: 'abilities' });
    }

    /* ---------------------------------------- */
    /*  Every token                             */
    /* ---------------------------------------- */

    #buildInitiative () {
        const combatant = this.actor ? this.#combatant() : null;
        const list = [{ id: 'roll', name: t('action.initiative'), info: combatant?.initiative ?? null, tooltip: t('tooltip.initiative') }];
        if (combatant && game.combat.started && game.combat.combatant?.id === combatant.id) list.push({ id: 'endTurn', name: t('action.endTurn') });
        this.#add('initiative', 'initiative', list);
    }

    #combatant () {
        const tokenId = this.token?.id;
        return game.combat?.combatants.find((combatant) => (tokenId ? combatant.tokenId === tokenId : combatant.actorId === this.actor.id)) ?? null;
    }

    #buildConditions (actors) {
        const conditions = Object.values(CONFIG.statusEffects ?? {}).filter((status) => status?.id && status.hud !== false);
        this.#add('conditions', 'condition', conditions.map((status) => {
            const active = actors.every((actor) => actor.statuses?.has(status.id));
            return { id: status.id, name: game.i18n.localize(status.name ?? status.label ?? status.id), img: status.img ?? status.icon, active };
        }));
    }

    #buildEffects () {
        const statusIds = new Set(Object.values(CONFIG.statusEffects ?? {}).map((status) => status?.id));
        const effects = [...this.actor.effects].filter((effect) => ![...(effect.statuses ?? [])].some((id) => statusIds.has(id)));
        this.#add('effects', 'effect', effects.map((effect) => ({ id: effect.id, name: effect.name, img: effect.img, active: !effect.disabled })));
    }
};
