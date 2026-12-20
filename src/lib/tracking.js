import { percentProp } from "../util/util";

const MODULES_MAP = {
  Fox: "Fire",
  Badger: "Freeze",
  Ocelot: "Isida",
  Weasel: "Tesla",
  Wolf: "Hammer",
  Panther: "Twins",
  Lion: "Rico",
  Dolphin: "Smoky",
  Orka: "Strike",
  Shark: "Vulcan",
  Grizzly: "Thunder",
  Falcon: "Rail",
  Griffin: "Magnum",
  Owl: "Gauss",
  Eagle: "Shaft",
  Spider: "Mines",
  Vulture: "Scorp"
}

function getNormalModuleName(name) {
  const turret = MODULES_MAP[name]
  return turret ? `m${turret}` : name.replace("Spectrum ", "Spectr-");
}

function humanizeTrackModuleNames(track) {
  if (track.activities && track.activities.modules) {
    for (const m of track.activities.modules) {
      // So, Opex, fuck you
      m.name = getNormalModuleName(m.name)
    }
  }
}


function unionSkinsEquipmentWithDefault(track) {
  if(track.targetId != 1) {
    return;
  }
  let groupedActivities = {};
  for (const h of track.activities.hulls) {
    const baseName = h.name.split(" ")[0];
    if (!groupedActivities[baseName]) {
      groupedActivities[baseName] = {
        name: baseName,
        score: 0,
        scorePercent: 0,
        sh: 0,
        time: 0,
        timePercent: 0,
        count: 0
      };
    }
    groupedActivities[baseName].score += h.score;
    groupedActivities[baseName].scorePercent += h.scorePercent;
    groupedActivities[baseName].sh += h.sh;
    groupedActivities[baseName].time += h.time;
    groupedActivities[baseName].timePercent += h.timePercent;
    groupedActivities[baseName].count++;
    h.name = baseName;
  }
  track.activities.hulls = Object.values(groupedActivities);

  groupedActivities = {};
  for (const t of track.activities.turrets) {
    const baseName = t.name.split(" ")[0];
    if (!groupedActivities[baseName]) {
      groupedActivities[baseName] = {
        name: baseName,
        score: 0,
        scorePercent: 0,
        sh: 0,
        time: 0,
        timePercent: 0,
        count: 0
      };
    }
    groupedActivities[baseName].score += t.score;
    groupedActivities[baseName].scorePercent += t.scorePercent;
    groupedActivities[baseName].sh += t.sh;
    groupedActivities[baseName].time += t.time;
    groupedActivities[baseName].timePercent += t.timePercent;
    groupedActivities[baseName].count++;
    t.name = baseName;
  }
  
  track.activities.turrets = Object.values(groupedActivities);
}

function addAdditionalTrackProperties(track) {
  track.kd = track.deaths ? track.kills / track.deaths : null;
  track.kh = track.time ? Math.round(track.kills * 3600 / track.time) : null;

  if (track.activities) {
    for (const k in track.activities) {
      for (const entry of track.activities[k]) {
        const total = track.activities[k].reduce((acc, curr) => ({
          time: acc.time + curr.time, 
          score: acc.score + curr.score
        }), {time: 0,score: 0})  
        entry.sh = entry.time ? Math.round(entry.score * 3600 * 100 / entry.time) / 100 : 0
        entry[percentProp('time')] = total.time === 0 ? 0 : entry.time / total.time
        entry[percentProp('score')] = total.score === 0 ? 0 : entry.score / total.score
      }
    }
  }

}

export function postProcessTrack(track) {
  // humanizeTrackModuleNames(track)
  unionSkinsEquipmentWithDefault(track)
  addAdditionalTrackProperties(track)
}

export function getSupplyUsages(tracking, name) {
  const supply = tracking.supplies
    .filter(s => s.name === name)[0]
  return supply?.usages ?? 0
}

export function getTrackActivityNames(tracks, category, property) {
  var names = new Map()
  for (const track of tracks) {
    for (const activity of track.activities[category]) {
      if (activity.time) {
        const existedTime = names.get(activity.name) || 0
        names.set(activity.name, existedTime + activity[property])
      }
    }
  }
  return [...names.entries()].sort(([k1, v1], [k2, v2]) => v2 - v1).map(pair => pair[0])
}

export function makeItemsTracks(tracks, category, property, items) {
  
  function makeItemsTrack(track) {
    const {periodStart, periodEnd, trackStart, trackEnd, activities} = track
    
    const trackMap = activities[category].reduce((acc, curr) => {
      acc[curr.name] = curr[property]
      acc[percentProp(curr.name)] = curr[percentProp(property)]
      return acc
    }, {})

    return items.reduce((acc, item) => {
      acc[item.value] = trackMap[item.value] || 0
      acc[percentProp(item.value)] = trackMap[percentProp(item.value)] || 0
      return acc
    }, {periodStart, periodEnd, trackStart, trackEnd})    
  }

  return tracks.map(makeItemsTrack)
}

// https://ru.tankiforum.com/topic/317423/
const BATTERY_REMOVED_DATE = new Date("2023-04-13T00:00:00.000")
export function batteryEnabled(date) {
  return BATTERY_REMOVED_DATE - date > 0;
}

export function calcSummaryTime(summary) {
  return summary.activities.modes.map(m => m.time).reduce((fst, snd) => fst + snd, 0)
}