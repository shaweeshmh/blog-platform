import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import { adjacencyGraphs, dictionary } from "@zxcvbn-ts/language-common";

// Common passwords and keyboard layouts. The English word lists would more
// than triple what the sign-up page downloads and barely change the scores.
const zxcvbn = new ZxcvbnFactory({ graphs: adjacencyGraphs, dictionary });

// zxcvbn scores from 0 to 4. A 3 takes about 10^8 guesses, which is out of
// reach of online attacks and slow against bcrypt even if the hashes leak.
export const MIN_PASSWORD_SCORE = 3;

const SITE_WORDS = ["blog", "platform", "blogplatform"];

const warnings: Record<string, string> = {
  straightRow: "Rows of keys are easy to guess.",
  keyPattern: "Keyboard patterns are easy to guess.",
  simpleRepeat: 'Repeated characters like "aaa" are easy to guess.',
  extendedRepeat: 'Repeated patterns like "abcabc" are easy to guess.',
  sequences: 'Sequences like "abc" or "123" are easy to guess.',
  recentYears: "Recent years are easy to guess.",
  dates: "Dates are easy to guess.",
  topTen: "This is one of the most used passwords.",
  topHundred: "This is a commonly used password.",
  common: "This is a commonly used password.",
  similarToCommon: "This is too close to a commonly used password.",
  wordByItself: "A single word is easy to guess.",
  namesByThemselves: "Names are easy to guess.",
  commonNames: "Names are easy to guess.",
  userInputs: "Leave out your name, your email and the site's name.",
};

export type PasswordStrength = {
  score: number;
  strongEnough: boolean;
  /** What makes a weak password weak, with a way to fix it. */
  problem?: string;
};

/** Estimates how hard the password is to guess. `userInputs` are words an
 * attacker would try first for this account, like the name and email. */
export function checkPasswordStrength(
  password: string,
  userInputs: string[] = [],
): PasswordStrength {
  // zxcvbn matches each input as a whole, so "Layla Haddad" alone wouldn't
  // catch "layla2026". Every word of the name and email is added too.
  const words = userInputs.flatMap((input) =>
    input.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length >= 3),
  );
  const { score, feedback } = zxcvbn.check(password, [
    ...userInputs,
    ...words,
    ...SITE_WORDS,
  ]);
  const strongEnough = score >= MIN_PASSWORD_SCORE;
  if (strongEnough) return { score, strongEnough };

  const reason =
    (feedback.warning && warnings[feedback.warning]) ??
    "This password is too easy to guess.";
  return { score, strongEnough, problem: `${reason} Add another word or two.` };
}
