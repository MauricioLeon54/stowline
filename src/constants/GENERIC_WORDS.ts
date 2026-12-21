/** Words that say what a name does, not what it is about; they never make two names related. */
export const GENERIC_WORDS: ReadonlySet<string> = new Set(
  (
    'api request response vm type types get filter create update list record save check result results total totals delete my change start verify read open reserve release ' +
    'confirm import export item items own set reverse install assign unlink approve status state build find run send is has can map to with by for of and'
  ).split(' ')
);
