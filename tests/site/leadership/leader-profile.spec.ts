import { scenario } from '@framework';
import { DMITRY_BALYASNY } from '@site/data/founders';
import { test } from '@site/fixtures';
import { Area, Owner } from '@site/site-info';

const profileJourney = scenario({
  id: 'LD-02',
  title: 'A founder card opens the profile of this founder, and the profile links lead to profiles that agree with their cards',
  suite: 'regression',
  severity: 'high',
  area: Area.leadership,
  owner: Owner.vladislavPraskov,
  requirement: 'Task, scenario 3: Additional scenario LD-02 (docs/test-scenarios.md)',
});

/** The expected values come from the cards: a card and a profile are two views of one record. */
test(profileJourney.title, profileJourney.details, async ({ navigation, leadership, leaderProfile }) => {
  // Arrange
  await navigation.openHomePage();
  await navigation.hoverOverAboutUs();
  await navigation.openLeadershipFromAboutUsMenu();
  const directory = await leadership.readDirectory();
  const founder = directory.byName(DMITRY_BALYASNY);

  // Act
  await leadership.openFounderProfile(founder);

  // Assert
  await leaderProfile.expectProfileOf(founder);
  await leaderProfile.expectPhotoOf(founder);

  // Act
  const nextAddress = await leaderProfile.openNextProfile();

  // Assert
  await leaderProfile.expectNotProfileOf(founder);
  await leaderProfile.expectProfileOf(directory.byProfilePath(nextAddress));

  // Act
  await leaderProfile.openPreviousProfile();

  // Assert
  await leaderProfile.expectProfileOf(founder);

  // Act
  await leaderProfile.openLeadershipPage();

  // Assert
  await leadership.expectOpened();
});
