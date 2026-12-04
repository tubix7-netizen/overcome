// The Workshop preset keys stay independent of gameplay roles and save data.
const residents = Object.freeze({
  trainer:'hananiah', reader:'courtyard-reader', merchant:'merchant', artisan:'bezalel',
  traveller:'travelling-sister', traveler:'travelling-sister', watchman:'guard',
  lampkeeper:'lampkeeper', publican:'publican',
});

const figures = Object.freeze({
  elder:'ezra', smith:'uri', villager:'villager', john:'john', radiant:'radiant',
  antipas:'antipas', nicolas:'nicolas', balaam:'balaam', balak:'balak', jezebel:'jezebel',
  harlot:'babylon-harlot', ten_kings:'horned-king', eighth_king:'eighth-king',
  fallen_angel:'fallen-angel', congregation:'accuser-shadow', publican:'publican',
  opening_archer:'opening-archer', demetrius:'demetrius', elymas:'elymas',
  cinder_keeper:'ephesus-ash-lantern', spring_archer:'pergamum-spring-watchman',
  furnace_keeper:'thyatira-kiln-keeper', bell_keeper:'sardis-drowsy-sentry',
  gate_lancer:'philadelphia-gatekeeper', steam_oracle:'laodicea-ash-merchant',
  mirror_echo:'mirror-echo', gilded_guard:'gilded-guard',
});

const wardens = Object.freeze({
  smyrna:'smyrna-executioner', sardis:'sardis-watchman',
  philadelphia:'philadelphia-guardian', laodicea:'laodicea-warden',
});
const seers = Object.freeze({
  ephesus:'ephesus-ash-lantern', smyrna:'smyrna-chain-keeper',
  pergamum:'pergamum-spring-watchman', thyatira:'thyatira-kiln-keeper',
  sardis:'sardis-drowsy-sentry', philadelphia:'philadelphia-gatekeeper',
  laodicea:'laodicea-ash-merchant',
});

function entry(table, key) {
  return Object.hasOwn(table, key) ? table[key] : null;
}

export function workshopHeadId(actor, role = actor.role) {
  if (actor.modelId) return actor.modelId;
  const feminine = actor.gender === 'female';
  if (role === 'hero') return feminine ? 'pilgrim-sister' : 'pilgrim-brother';
  if (role === 'old_self') return feminine ? 'old-self-sister' : 'old-self-brother';
  const specified = entry(figures, actor.fieldRole) || entry(residents, actor.appearance) || entry(residents, role);
  if (specified) return specified;
  if (role === 'seer') return entry(seers, actor.church) || 'false-shepherd';
  if (role === 'warden') return entry(wardens, actor.church);
  return entry(figures, role);
}
