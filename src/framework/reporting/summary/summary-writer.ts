import { copyFile, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import type { CollectedRun, EvidenceFile } from './collected-run';
import { forEachLimited } from './for-each-limited';
import { SUMMARY_DATA, SUMMARY_PAGE, TESTS_FOLDER, testPagePath } from './summary-layout';
import { renderSummary, renderTestPage } from './summary-renderer';

/** How many files are written at the same time. Enough to be fast, far below the limit of open files of any system. */
const FILES_AT_ONCE = 16;

/**
 * Writes the report to its folder. This class is the only one that touches the disk.
 *
 * The folder belongs to the report: every run deletes it and writes it again, so a file of an old run never
 * stays next to the new ones. Nothing outside the folder is touched, for example the HTML report next to it.
 * Every link in the pages is relative, so the folder can be copied to any place.
 */
export class SummaryWriter {
  private readonly folder: string;

  constructor(folder: string) {
    this.folder = resolve(folder);
  }

  /**
   * Writes the whole report and returns the full path of `summary.md`. The order of the files matters.
   * `summary.json` is the first file: from this moment the folder is marked as a folder of the report (see `emptyOwnFolder`).
   * Every folder is made once, before the files, so two files of one test never race to make the same folder.
   * A page is made right before it is written, so the texts of all pages are never in memory together.
   * `summary.md` goes last: when it is there, every file it links to is there too.
   */
  async write({ run, files }: CollectedRun): Promise<string> {
    await this.emptyOwnFolder();

    await this.writeText(SUMMARY_DATA, `${JSON.stringify(run, null, 2)}\n`);

    const folders = [...new Set([this.pathOf(TESTS_FOLDER), ...files.map((file) => dirname(this.pathOf(file.path)))])];
    await forEachLimited(folders, FILES_AT_ONCE, async (folder) => {
      await mkdir(folder, { recursive: true });
    });
    await forEachLimited(run.tests, FILES_AT_ONCE, (test) => this.writeText(testPagePath(test.key), renderTestPage(test)));
    await forEachLimited(files, FILES_AT_ONCE, (file) => this.writeEvidence(file));

    await this.writeText(SUMMARY_PAGE, renderSummary(run));
    return this.pathOf(SUMMARY_PAGE);
  }

  /**
   * Deletes the folder of the last report and makes a new empty one.
   *
   * A wrong `outputFolder` in the config must not delete somebody's files. So a folder that has files
   * is deleted only when `summary.json` is among them: this is the mark that the report wrote it.
   * The mark is deleted last and written first. When the work stops in the middle (Windows does not delete
   * a file that a program keeps open), the folder still has its mark, and the next run can clean it.
   */
  private async emptyOwnFolder(): Promise<void> {
    const entries = await this.entries();
    if (entries.length > 0 && !entries.includes(SUMMARY_DATA)) {
      throw new Error(
        `Folder "${this.folder}" has files but no ${SUMMARY_DATA}, so it is not a folder of the summary report. ` +
          'Nothing was deleted. Give the reporter an empty folder or a folder of its own.',
      );
    }
    for (const entry of entries.filter((name) => name !== SUMMARY_DATA)) {
      await rm(this.pathOf(entry), { recursive: true, force: true });
    }
    await rm(this.folder, { recursive: true, force: true });
    await mkdir(this.folder, { recursive: true });
  }

  /** The names in the folder. A folder that does not exist yet has none. */
  private async entries(): Promise<string[]> {
    try {
      return await readdir(this.folder);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  private async writeText(relativePath: string, text: string): Promise<void> {
    await writeFile(this.pathOf(relativePath), text, 'utf8');
  }

  private async writeEvidence(file: EvidenceFile): Promise<void> {
    const target = this.pathOf(file.path);
    if ('body' in file.source) {
      await writeFile(target, file.source.body);
    } else {
      await copyFile(file.source.file, target);
    }
  }

  /** The full path of a file of the report. A path that leaves the folder is a bug, and it is stopped here. */
  private pathOf(relativePath: string): string {
    const full = resolve(this.folder, relativePath);
    if (!full.startsWith(this.folder + sep)) {
      throw new Error(`"${relativePath}" is outside the report folder "${this.folder}".`);
    }
    return full;
  }
}
