export const MODULE = { ID: 'tokenhub-wh40k' };

export const SYSTEM_ID = 'wh40k-rpg';

/** Token Action HUD Core refuses to load a system module made for another major version. */
export const REQUIRED_CORE_MODULE_VERSION = '2';

/** Prefix of every text of this module in languages/*.json. */
export const I18N = 'tokenActionHud.wh40k';

const group = (id) => [id, { id, name: `${I18N}.group.${id}`, type: 'system' }];

export const GROUP = Object.fromEntries([
    'characteristics', 'resources',
    'basicSkills', 'advancedSkills', 'specialistSkills',
    'attacks', 'reload', 'forceFields', 'reactions', 'initiative', 'combatActions', 'movementActions', 'movement',
    'psychicPowers', 'navigatorPowers', 'rituals', 'orders', 'warp',
    'weapons', 'armour', 'gear', 'consumables', 'ammunition', 'cybernetics',
    'talents', 'traits', 'abilities', 'mutations', 'disorders', 'injuries',
    'shipWeapons', 'shields', 'manoeuvres', 'extendedActions', 'assaults', 'shipDamage', 'shipComponents', 'shipRoles',
    'vehicleTests', 'vehicleParts',
    'conditions', 'effects',
    'fate', 'tests'
].map(group));

/** Groups that Token Action HUD Core fills by itself. */
GROUP.token = { id: 'token', name: 'tokenActionHud.token', type: 'system' };
GROUP.utility = { id: 'utility', name: 'tokenActionHud.utility', type: 'system' };

/** Default layout: category id -> groups, in the order they are shown. Empty groups are hidden by the core. */
export const LAYOUT = {
    stats: ['characteristics', 'resources'],
    skills: ['basicSkills', 'advancedSkills', 'specialistSkills'],
    combat: ['attacks', 'reload', 'forceFields', 'reactions', 'initiative', 'combatActions', 'movementActions', 'movement'],
    ship: ['shipWeapons', 'shields', 'manoeuvres', 'extendedActions', 'assaults', 'shipDamage', 'shipComponents', 'shipRoles'],
    vehicle: ['vehicleTests', 'vehicleParts'],
    powers: ['psychicPowers', 'navigatorPowers', 'rituals', 'orders', 'warp'],
    inventory: ['weapons', 'armour', 'gear', 'consumables', 'ammunition', 'cybernetics'],
    features: ['talents', 'traits', 'abilities', 'mutations', 'disorders', 'injuries'],
    effects: ['conditions', 'effects'],
    utility: ['fate', 'tests', 'token', 'utility']
};

/** Item type -> group, for items that are used, shown in chat or rolled. */
export const FEATURE_GROUP = {
    talent: 'talents',
    trait: 'traits',
    vehicleTrait: 'traits',
    specialAbility: 'abilities',
    darkPact: 'abilities',
    mutation: 'mutations',
    malignancy: 'mutations',
    mentalDisorder: 'disorders',
    criticalInjury: 'injuries'
};

export const POWER_GROUP = {
    psychicPower: 'psychicPowers',
    navigatorPower: 'navigatorPowers',
    ritual: 'rituals',
    order: 'orders'
};

export const INVENTORY_GROUP = {
    weapon: 'weapons',
    armour: 'armour',
    forceField: 'armour',
    gear: 'gear',
    tool: 'gear',
    miscellaneous: 'gear',
    backpack: 'gear',
    consumable: 'consumables',
    drug: 'consumables',
    ammunition: 'ammunition',
    cybernetic: 'cybernetics'
};

export const VEHICLE_PART_GROUP = { vehicleUpgrade: 'vehicleParts' };

export const SHIP_PART_GROUP = {
    shipComponent: 'shipComponents',
    shipUpgrade: 'shipComponents',
    shipRole: 'shipRoles'
};

/** Categories the system accepts in Actor#rollVehicleTest. */
export const VEHICLE_TESTS = ['repair', 'difficultTerrain', 'floorIt', 'command'];

export const MOVEMENT_MODES = ['half', 'full', 'charge', 'run'];

/** Uses the character sheet offers for a Fate point. `burn` asks for confirmation. */
export const FATE_USES = ['reroll', 'bonus', 'dos', 'heal', 'avoid', 'burn'];

/** Combat actions that already have a button of their own on the HUD. */
export const HIDDEN_COMBAT_ACTIONS = new Set(['ready', 'reload']);
