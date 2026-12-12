# CI/CD in action

This follows one change through the pipeline: [pull request #13](https://github.com/shaweeshmh/blog-platform/pull/13), which adds the reading time ("3 min read") to posts. Its first commit was pushed with a rounding bug on purpose, to show what happens when a check fails. Every other run is in the [Actions tab](https://github.com/shaweeshmh/blog-platform/actions).

How the pipeline is set up is in [System design, section 9](system-design.md#9-testing-cicd-and-deployment).

## 1. The check fails

![The failed run: "Lint, test and build" failed, "Deploy to production" was skipped, and the annotations list the two failing tests](images/ci-cd/1-failing-check.png)

The pull request runs the "Lint, test and build" job: ESLint, Prettier, TypeScript, the tests with coverage, and the production build. Two unit tests caught the bug: a post of a few words came out as "0 min read" instead of 1. GitHub lists each failure with the test's name and line. The deploy job was skipped, as on every pull request, since it only runs for `main` ([run #26](https://github.com/shaweeshmh/blog-platform/actions/runs/48987996884)).

## 2. The merge is blocked

![The merge box: "Some checks were not successful", the failed check marked Required, and a disabled Merge pull request button](images/ci-cd/2-merge-blocked.png)

`main` has a branch protection rule: a pull request can only be merged once "Lint, test and build" has passed, and that applies to admins too. So the merge button stays disabled while the check is red.

## 3. The fix passes

![The pull request's commits: the first has a red cross, the fix has a green tick](images/ci-cd/3-fixed.png)

The fix makes the reading time at least one minute, `Math.max(1, …)`. It was pushed as a second commit. The checks ran again on it and passed, and the merge button turned on.

## 4. Merging deploys

![The run on main: both "Lint, test and build" and "Deploy to production" passed, with a link to the live site](images/ci-cd/4-deployed.png)

Merging pushed to `main`, which ran the checks again and then the deploy job: 2 minutes 16 seconds in total ([run #28](https://github.com/shaweeshmh/blog-platform/actions/runs/48988628554)).

![The deploy job's steps: apply database migrations, build, deploy, check the live site](images/ci-cd/5-deploy-steps.png)

The deploy job applies new migrations to the production database, builds with Vercel's production settings, makes that build live, and then calls `/api/health` on the live site, which also queries the database.

## 5. Live

![The live home page, with "1 min read" next to the post's date](images/ci-cd/6-live.png)

A few minutes after the merge, the live site shows the reading time.
