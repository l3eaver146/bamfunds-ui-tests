import { scenario } from '@framework';
import { FOUNDERS } from '@site/data/founders';
import { test } from '@site/fixtures';
import { Area, Owner } from '@site/site-info';

const founders = scenario({
  id: 'LD-01',
  title: 'The Leadership page shows the three founders of the firm',
  suite: 'smoke',
  severity: 'critical',
  area: Area.leadership,
  owner: Owner.vladislavPraskov,
  requirement: 'Task, scenario 1 "Founders"',
});

test(founders.title, founders.details, async ({ navigation, leadership }) => {
  // Arrange
  await navigation.openHomePage();

  // Act
  await navigation.hoverOverAboutUs();
  await navigation.openLeadershipFromAboutUsMenu();

  // Assert
  await leadership.expectFounders(FOUNDERS);
});
