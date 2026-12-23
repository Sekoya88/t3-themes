# T3 themes

Download a theme JSON, then import it in the appearance settings of T3 Code for desktop or web.
Each file includes its artwork. The previews use sample conversations.

## Austin · Quick Draw

[Download Austin](https://raw.githubusercontent.com/Sekoya88/t3-themes/main/themes/austin-quick-draw/theme.json) · [View the JSON](themes/austin-quick-draw/theme.json)

Click either cowboy to start a duel above the composer. Eight riders cycle through
28 shuffled matchups against the Austin skyline. The timing of the draw decides
who wins. While the agent works, the riders also duel automatically.
Reduced motion keeps the riders still and disables duels.

| Sunset · Dark | Daylight · Light |
| --- | --- |
| ![Austin at sunset](themes/austin-quick-draw/dark.png) | ![Austin in daylight](themes/austin-quick-draw/light.png) |

![The eight riders](themes/austin-quick-draw/roster.png)

## Citadelle · La Spéciale

[Download the theme](https://raw.githubusercontent.com/Sekoya88/t3-themes/main/themes/citadelle-la-speciale/theme.json) · [View the JSON](themes/citadelle-la-speciale/theme.json)

Matteo joins the seven heroes from [Astra](#citadelle--astra). Click a hero five times
in quick succession to launch their special. Watch for the monster's reply, then let the charge clear
before trying again. The party also takes turns attacking while the agent works.

Click two different heroes within two seconds for one of 28 duos. Try Matteo,
Matthieu and Léo together to discover a secret trio. Click the transformed monster
for a chest, or click the center outside a combo to cycle through the monsters.

Choose **Light** for Iris or **Dark** for the lanterns. Both scenes follow the weather when
enabled. At rest the heroes trade pets and race in pairs. During a run the boss evolves after
48 seconds and again after two minutes.
Seven secret trios and the full party have a coordinated attack.

Bapt, Gauthier and Eugenia each get one visit per 4 minutes and 10 seconds.
The first guest arrives after 10 or 28 seconds, even while you type or the
agent responds. The order and timing vary each cycle. Browsers with CSS
`random()` also shuffle the starting schedule when the composer opens.

To call a guest right away, click the two heroes in the order shown, less than
two seconds apart.

| Guest | First encounter | Second encounter |
| --- | --- | --- |
| Bapt | Nicolas → Marwan · Hot potato | Aubin → Matteo · Double trouble |
| Gauthier | Matthieu → Matteo · One last hit point | Pierre → Matthieu · The sheep approves |
| Eugenia | Léo → Pierre · Live demo | Marwan → Nicolas · Switch roles |

Each scene lasts eight seconds. For the original Strava joke, click Nicolas and
Marwan in either order, then click the center before the two-second combo ends.
Focusing the editor or running the agent quiets the other automatic dialogue.
Clicks take priority over a visit and keep the schedule running.
Reduced motion turns off the encounters and their click targets.

<details>
<summary>Composer previews · original party, then Bapt, Gauthier and Eugenia</summary>

| Dark | Iris · Light |
| --- | --- |
| ![Guest encounters at night](themes/citadelle-la-speciale/guests-dark.png) | ![Guest encounters in Iris](themes/citadelle-la-speciale/guests-light.png) |

</details>

**Optional Paris weather on macOS** · The JSON works offline. For automatic updates,
publish the theme in T3 Code as `citadelle-la-speciale` in `~/.t3/userdata/themes`.
From this checkout with Node.js 22 or newer, run `node scripts/iris-weather.mjs install`.
A per-user LaunchAgent runs a local copy at login and every 30 minutes. It requests
[weather data from Open-Meteo](https://open-meteo.com/) for central Paris only, including
sunrise and sunset. Open-Meteo sees your IP address. No GPS location or chat content is sent.
The job updates two CSS values without changing your appearance settings.
Offline, the last sky stays and the Paris clock approximates twilight. Reinstall after
changing your Node path. Run `node scripts/iris-weather.mjs uninstall` to remove the job
and its copy of the script, leaving the last sky in place. Errors are logged in
`~/.local/share/t3-iris/weather-errors.log`.

| Dark | Iris · Light |
| --- | --- |
| ![La Spéciale at night](themes/citadelle-la-speciale/dark.png) | ![La Spéciale with Iris](themes/citadelle-la-speciale/light.png) |

## AI Dungeon · Claude

[Download the theme](https://raw.githubusercontent.com/Sekoya88/t3-themes/main/themes/leo-dungeon-claude/theme.json) · [View the JSON](themes/leo-dungeon-claude/theme.json)

After import, select **Léo Dungeon · Claude** in T3 Code.
Click Claude to make the little coral creature jump. Click two different heroes within three
seconds to try one of 21 combinations. Click the transformed creature to open a chest.
Use the appearance setting in T3 Code to switch between day and night.

| Dark | Light |
| --- | --- |
| ![Claude and the party at night](themes/leo-dungeon-claude/dark.png) | ![Claude and the party at sunrise](themes/leo-dungeon-claude/light.png) |

## AI Dungeon · Citadelle V5

[Download the theme](https://raw.githubusercontent.com/Sekoya88/t3-themes/main/themes/ai-dungeon-citadelle-v5/theme.json) · [View the JSON](themes/ai-dungeon-citadelle-v5/theme.json)

The seven heroes and their companions share the composer with a slime, a ghost or a bat.
Try Nicolas and Pierre together to open a portal.

![Citadelle V5 in dark mode](themes/ai-dungeon-citadelle-v5/dark.png)

## Citadelle · Astra

[Download the theme](https://raw.githubusercontent.com/Sekoya88/t3-themes/main/themes/citadelle-astra/theme.json) · [View the JSON](themes/citadelle-astra/theme.json)

Based on Citadelle V5 and Léo Dungeon · Claude, with the same sunrise and moonlit scenes.
While the agent works, the heroes take turns attacking. Seven hits empty the health bar.
Click one hero five times quickly to finish the fight early. After the FATALITY banner,
a different creature appears with full health.

Click Claude to make it jump. Try two different heroes in quick succession, then click
the transformed creature to open a chest.

| Dark | Light |
| --- | --- |
| ![Citadelle battle at night](themes/citadelle-astra/dark.png) | ![Citadelle battle at sunrise](themes/citadelle-astra/light.png) |

All themes respect reduced motion. Animated interactions depend on the T3 Code composer layout.

## Share a theme

1. Start from the latest `main`. Use a branch such as `alex/THEME-12-add-aurora` for issue #12.
   Use `TECH-000` for a contribution without a ticket. Fork the repo if you need write access.
2. Add `themes/<id>/theme.json` and a preview for each supported appearance, named
   `dark.png` or `light.png`. Keep the ID stable when updating a theme.
   The CSS limit is 100,000 characters, including embedded artwork.
3. Add a download link and previews above. Only share artwork you have permission to publish.
   Use sample text and remove account details, paths, workspace IDs and private links.
4. Run `node scripts/check.mjs` with Node.js 22 or newer and import the file in T3 Code.
   Check the composer in an empty chat, an active worktree and a narrow pane.
5. Use scoped Conventional Commits. Open a focused pull request against `main` with a title
   like `feat(themes): add Aurora - THEME-12`. Link the public issue in the description.
   Include before and after images for visual changes. Keep the diff under 400 lines
   excluding generated files and tests.

One approving review, resolved conversations and passing checks are required. Squash merge
the PR when ready. The repository deletes merged branches automatically.
