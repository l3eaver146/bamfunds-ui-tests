import { scenario } from '@framework';
import { test } from '@site/fixtures';
import { Area, Owner } from '@site/site-info';

const newsPaging = scenario({
  id: 'NW-01',
  title: 'A visitor goes to page 2 of the news list, opens an article, and the Back button returns to page 2',
  suite: 'regression',
  severity: 'high',
  area: Area.news,
  owner: Owner.vladislavPraskov,
  requirement: 'Task, scenario 3: Additional scenario NW-01 (docs/test-scenarios.md)',
});

/** The expected values come from the card: a card and an article are two views of one record. */
test(newsPaging.title, newsPaging.details, async ({ navigation, news }) => {
  // Arrange
  await navigation.openHomePage();
  await navigation.openNewsFromHeader();
  const firstPage = await news.readArticles();

  // Act
  await news.goToPage(2);
  const secondPage = await news.readArticles();

  // Assert
  await news.expectAddressOfPage(2);
  await news.expectNoSharedArticles(firstPage, secondPage);

  // Act
  await news.openFirstArticle(secondPage);

  // Assert
  await news.expectArticleOf(secondPage.first());

  // Act
  await news.goBack();

  // Assert
  await news.expectListOnPage(2, secondPage);
});
