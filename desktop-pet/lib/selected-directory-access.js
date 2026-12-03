'use strict';

const fs = require('node:fs');
const path = require('node:path');
const DIRECT_ACCESS = 'direct-selected-v1';

// A website grant records explicit selection, not a native sandbox bookmark.
// Callers retain their own purpose validation, cancellation and revocation rules.
function createSelectedDirectoryAccess({ app, mas = false, directDistribution = false } = {}) {
  const direct = directDistribution === true && mas === false;
  const supported = direct || (mas === true && typeof app?.startAccessingSecurityScopedResource === 'function');
  function matches(grant) {
    if (!grant) return false;
    return direct
      ? grant.accessKind === DIRECT_ACCESS && !Object.hasOwn(grant, 'bookmark')
      : !Object.hasOwn(grant, 'accessKind') && typeof grant.bookmark === 'string' && grant.bookmark.length > 0;
  }
  function fromSelection(selection) {
    if (selection?.filePaths?.length !== 1) return null;
    if (direct) {
      if (selection.bookmarks?.length) return null;
      return { directory: selection.filePaths[0], accessKind: DIRECT_ACCESS };
    }
    if (selection.bookmarks?.length !== 1 || typeof selection.bookmarks[0] !== 'string' || !selection.bookmarks[0]) return null;
    return { directory: selection.filePaths[0], bookmark: selection.bookmarks[0] };
  }
  function start(grant) {
    if (!supported || !matches(grant)) throw Error('DIRECTORY_ACCESS_REQUIRED');
    if (direct) {
      if (typeof grant.directory !== 'string' || !path.isAbsolute(grant.directory) || grant.directory.includes('\0')) throw Error('DIRECTORY_ACCESS_REQUIRED');
      const info = fs.lstatSync(grant.directory);
      if (!info.isDirectory() || info.isSymbolicLink() || fs.realpathSync(grant.directory) !== path.resolve(grant.directory)) throw Error('DIRECTORY_ACCESS_REQUIRED');
      fs.accessSync(grant.directory, fs.constants.R_OK | fs.constants.X_OK);
      return () => {};
    }
    return app.startAccessingSecurityScopedResource(grant.bookmark);
  }
  return { direct, supported, matches, fromSelection, start,
    dialogOptions: direct ? {} : { securityScopedBookmarks: true } };
}

module.exports = { createSelectedDirectoryAccess };
