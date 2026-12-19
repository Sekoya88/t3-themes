# T3 themes

Import the JSON in T3 Code’s appearance settings on desktop or web. All artwork is embedded.
Animated interactions depend on the composer layout and respect reduced motion.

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

Click any of the eight heroes five times quickly to launch their special. Wait for the
monster’s reply, then click **the same hero once more** between 1.2 and 2.65 seconds
after the fifth click. **FATALITY** ends the fight and a different monster appears.
If you miss the window, let the charge clear before trying again.
The party also takes turns attacking while the agent works.

Click two different heroes within two seconds for one of 28 duos. Try Matteo,
Matthieu and Léo together to discover a secret trio. Click the transformed monster
for a chest, or click the center outside a combo to cycle through the monsters.

Choose **Light** for Iris with larger, higher-contrast messages or **Dark** for the lanterns.
Both scenes follow the weather when enabled. At rest the heroes trade pets and race in pairs.
During a run the boss evolves after 48 seconds and again after two minutes.
Seven secret trios and the full party have a coordinated attack.

**Optional Paris weather on macOS** · The JSON works offline. For automatic updates,
publish the theme in T3 Code as `citadelle-la-speciale` in `~/.t3/userdata/themes`.
From this checkout with Node.js 22 or newer, run `node scripts/iris-weather.mjs install`.
A per-user LaunchAgent runs a local copy at login and every 30 minutes. It requests
[weather data from Open-Meteo](https://open-meteo.com/) for central Paris only, including
sunrise and sunset. Open-Meteo sees your IP address. No GPS location or chat content is sent.
The default job only updates the sky and time of day.

**Automatic light and dark mode** · Run `node scripts/iris-weather.mjs install --solar`
instead to switch to Iris at sunrise and dark mode at sunset. While the environment theme
is La Spéciale, a local check every minute updates T3's default appearance and timestamp
in `~/.t3/userdata/settings.json` when needed. This also applies to the connected web app.
Weather requests still run every 30 minutes. A local appearance change in the T3 interface
lasts until the next solar switch. Reinstall without `--solar` for permanent manual control.

Offline, the last sky stays and the Paris clock approximates twilight. Reinstall after
changing your Node path. Run `node scripts/iris-weather.mjs uninstall` to remove the job
and its copy of the script, leaving the last sky in place. Errors are logged in
`~/.local/share/t3-iris/weather-errors.log`.

| Dark | Iris · Light |
| --- | --- |
| ![La Spéciale at night](themes/citadelle-la-speciale/dark.png) | ![La Spéciale with Iris](themes/citadelle-la-speciale/light.png) |

[Previous text size](themes/citadelle-la-speciale/reading-before.png) · [Read a sample conversation in Iris](themes/citadelle-la-speciale/reading.png)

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
