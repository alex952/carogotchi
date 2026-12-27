# Contracts for the test track – story 1.8

What the acceptance tests of story 1.8 can use without reading `src`. Shapes are in `contract.yaml` and the rule in AD-28 of `arch-epic-entrar-en-el-clan.md`. No route and no migration is added.

## State at the contracts commit

| Behaviour                            | Now                                    | After the implementation                 |
| ------------------------------------ | -------------------------------------- | ---------------------------------------- |
| `clanName` in the bootstrap request  | Optional, **only for this one commit** | **Required**                             |
| Bootstrap without `clanName`         | 201, stores a built-in name            | 422 `validation_failed`, nothing created |
| Bootstrap with an invalid `clanName` | 422 `validation_failed`                | The same                                 |
| `clanName` given                     | Normalised, stored and returned        | The same                                 |
| `clanName` in `Me`                   | Read from the stored Clan              | The same                                 |
| `familyName` of 13 to 24 characters  | Accepted                               | The same                                 |

`bootstrapRequestSchema` is shared with the tests, so its `BootstrapRequest` type also lets `clanName` out until then. Send it in every bootstrap from now on.

## Shapes

`POST /api/operator/bootstrap`, schemas from `@caromagotchi/contracts/clan`:

```
request  bootstrapRequestSchema  { clanName, familyName, adminDisplayName, adminAvatarId }
201      bootstrapResponseSchema { clanName, familyId, memberId, familyCode, temporaryPin }
```

`GET /api/me` and `POST /api/session/login`, `meSchema` from `@caromagotchi/contracts/auth`:

```
200 { id, displayName, avatarId, role, family: { id, name }, clanName, mustChoosePin }
```

All these objects are strict. `clanName` in a response is the value of `clans.name`, already normalised. No other response carries it, and none without a session except the answer to the operator's bootstrap (INV-1).

## Name rules

| Names                 | Schema (`clan`)     | Length, in code points |
| --------------------- | ------------------- | ---------------------- |
| Clan and Family       | `groupNameSchema`   | 1 to 24                |
| Member and Carogotchi | `displayNameSchema` | 1 to 12                |

Both normalise first: NFC, trimmed, repeated U+0020 as one, `’` as `'`. The length is counted afterwards. Then only `\p{L}`, `\p{N}`, U+0020, `-` and `'` are accepted, and no code point with `Default_Ignorable_Code_Point` (such as U+3164, U+115F or U+1160). A tab or a line break inside a name is invalid. Anything else answers 422 `validation_failed` with the field in `details.fields`, for example `['clanName']`, and creates no row.

## Invented names

Clan «Los Olivos», Families «Olivo Uno» and «Olivo Dos».

- API tests: `INVENTED_CLAN_NAME` and `INVENTED_FAMILY_NAMES` from `apps/api/test/support/invented-names.ts`, which re-exports those of `apps/api/scripts/invented-names.ts`.
- Browser tests: the same two constants from `e2e/support/invented-names.ts`.

The test track replaced the earlier names in `apps/api/test/**` and `e2e/**`. The unit tests under `apps/api/src` belong to the implementation track.

`pnpm seed:invented` inserts invented Families of its own beside the one of the bootstrap. Its output is not part of this story's contract: read the names from what it prints and stores.

## E01-REQ-164 and E01-REQ-167: what can be tested now

No screen built so far shows the name of the Clan or of a Family.

- E01-REQ-164 is verified through `Me`: bootstrap with an invented name, sign in and read `GET /api/me`.
- E01-REQ-167 has nothing visual to check until story 1.2. **Flagged:** the shared text styles (`h1` and `.title`) break a word only when it does not fit in a line of its own and clip nothing, so the screens of 1.2 can use them. This was read in the styles, not measured in a browser, and no test of it is asked of this story.

## E01-REQ-165: no built-in names

A test cannot know every real family name, so it can check this much:

- No tracked file under `apps/`, `packages/` or `e2e/` has the word `Caro`, in any case: `/\bcaro\b/i`. The brands Caromagotchi, Carogotchi and Carodex do not match it.
- Excluded: historical documents (`apps/api/test/CONTRACTS-*.md`, this one included) and the file of the scan itself. `_bmad-output/` and `docs/` are outside those folders.
- **Flagged:** that no source file (`apps/*/src`, `packages/*/src`, `apps/api/scripts`, unit tests apart) holds any Clan name of its own is best shown by behaviour: two different names given at bootstrap come back unchanged in `Me`. The rest is a review of the diff.

The scan is `apps/api/test/node/no-built-in-names.test.ts`. It reads the files that `git ls-files` lists under the three folders, their paths included.

## Pinned here

Each is **flagged**: the planning documents do not say it in these words.

- A missing `clanName` puts `clanName` in `details.fields`, like any other missing field: an empty object gives `adminAvatarId`, `adminDisplayName`, `clanName` and `familyName`.
- The schema is checked before the command, so a second bootstrap without a valid `clanName` answers `validation_failed`, not `state_changed`.
- `familyName` of 24 characters is accepted from the contracts commit, so the case «a name of 13 characters» of `entry/operator-bootstrap.test.ts` now sends 25.
- `clanName` was added to the `toEqual` of `Me` in `entry/operator-bootstrap.test.ts`, `entry/me.test.ts` and `entry/session-login.test.ts`.
- A refused `clanName` answers with `details.fields` equal to `['clanName']` when every other field is valid.
