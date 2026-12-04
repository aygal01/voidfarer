// Mission tracking: the 24-mission catalogue, completion checks against
// the live game state, and reward payout.

import { MISSIONS } from './config.js';

export function missionList() {
  return MISSIONS;
}

export function activeMissions(state) {
  return MISSIONS.filter((m) => !state.missionsDone.includes(m.id)).slice(0, 5);
}

export function completedCount(state) {
  return state.missionsDone.length;
}

export function applyReward(state, reward) {
  if (!reward) return;
  if (reward.credits) state.credits += reward.credits;
  if (reward.data) state.data += reward.data;
  if (reward.artifacts) state.artifacts += reward.artifacts;
  if (reward.ore) state.ore = Math.min(state.cargoMax, state.ore + reward.ore);
}

// Check every unfinished mission against the state; returns the missions
// that just completed (and pays their rewards).
export function checkMissions(state) {
  const done = [];
  for (const m of MISSIONS) {
    if (state.missionsDone.includes(m.id)) continue;
    if (missionSatisfied(m, state)) {
      state.missionsDone.push(m.id);
      applyReward(state, m.reward);
      done.push(m);
    }
  }
  return done;
}

export function missionSatisfied(m, state) {
  switch (m.type) {
    case 'survey':
      return state.surveyedSystems.includes(m.target);
    case 'mine':
      return (state.minedByPlanet[m.target] || 0) >= m.amount;
    case 'carry':
      return state.delivered.includes(`${m.from}>${m.to}`);
    case 'rescue':
      return state.rescued.includes(m.target);
    case 'contact':
      return state.contacts.includes(m.target);
    case 'chart':
      return state.visitedSystems.length >= 5;
    case 'rich':
      return state.credits >= m.amount;
    case 'orebaron':
      return state.ore >= m.amount;
    case 'grand':
      return state.missionsDone.length >= m.amount;
    default:
      return false;
  }
}

// Progress text for one mission, shown in the mission panel.
export function missionProgress(m, state) {
  switch (m.type) {
    case 'survey':
      return state.surveyedSystems.includes(m.target) ? 'done' : 'survey a world here';
    case 'mine': {
      const got = state.minedByPlanet[m.target] || 0;
      return `${Math.min(got, m.amount)}/${m.amount} ore`;
    }
    case 'carry': {
      if (state.delivered.includes(`${m.from}>${m.to}`)) return 'done';
      if (state.carrying === `${m.from}>${m.to}`) return 'cargo aboard — deliver it';
      return `pick up at ${planetName(m.from)}`;
    }
    case 'rescue':
      return state.rescued.includes(m.target) ? 'done' : 'find the beacon';
    case 'contact':
      return state.contacts.includes(m.target) ? 'done' : 'answer the beacon';
    case 'chart':
      return `${state.visitedSystems.length}/5 systems`;
    case 'rich':
      return `${Math.min(state.credits, m.amount)}/${m.amount} cr`;
    case 'orebaron':
      return `${Math.min(state.ore, m.amount)}/${m.amount} ore`;
    case 'grand':
      return `${state.missionsDone.length}/${m.amount} missions`;
    default:
      return '';
  }
}

function planetName(id) {
  const names = {
    haven: 'Haven', husk: 'Husk', anvil: 'Anvil', lantern: 'Lantern', keel: 'Keel',
    cinder: 'Cinder', spore: 'Spore', choir: 'Choir', relic: 'Relic',
  };
  return names[id] || id;
}
