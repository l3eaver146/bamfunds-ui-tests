/**
 * The public surface of the framework.
 *
 * The framework knows nothing about the site under test. The site layer and the tests import
 * only from this file (`@framework`), never from a file inside the folder.
 */

// Controls: one class for one kind of element.
export { Button } from './controls/button';
export { Control } from './controls/control';
export { Dropdown } from './controls/dropdown';
export { FormField } from './controls/form-field';
export { HoverMenu, type HoverMenuParts } from './controls/hover-menu';
export { ItemList } from './controls/item-list';
export { Link } from './controls/link';
export { Picture } from './controls/picture';
export { TextBlock } from './controls/text-block';
export { TextInput, type InputValidity } from './controls/text-input';

// Pages.
export { BasePage } from './pages/base-page';

// Report and log.
export type { Logger } from './reporting/logger';
export type { ActionLog, StepOptions, StepRunner } from './reporting/report';
export { ANNOTATION } from './reporting/report-contract';
export { step, type StepHost } from './reporting/step';
export type { StepScreenshots } from './reporting/test-report';

// Test data.
export { LoggingSqlClient } from './data/logging-sql-client';
export { RowReader } from './data/row-reader';
export type { SqlClient, SqlRow, SqlValue } from './data/sql-client';
export { StubSqlClient, type CannedQuery } from './data/stub-sql-client';

// Network safety.
export type { BlockedRequest, NetworkLock, WriteGuardRules } from './network/write-guard';

// Tests: fixtures, tags and annotations.
export { test, type FrameworkFixtures, type FrameworkOptions } from './fixtures';
export { scenario, type Scenario, type ScenarioCard, type Severity, type Suite } from './meta/scenario';
