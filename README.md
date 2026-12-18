# Needle

Swipe to discover music. Open Catalog to search the built-in metadata, or select Fresh mix for a new batch. Your likes, skips and imported files are saved in browser storage, scoped to that browser and origin. Media plays through official embeds only when opened. Buttons marked “search” open a provider query when a direct ID is missing. The artwork and waveform are decorative.

## Run

Build and serve the site as described below. Open http://localhost:8000. No streaming credentials are required. Select GitHub Actions as the Pages source. A modern browser with Workers and DecompressionStream is required for catalog searches.

## Metadata

The 879,456 built-in entries include 139 starter cards, 81,092 Spotify dataset entries, 153,159 standalone recordings and 645,066 tagged release entries. Catalog search returns up to 180 matches. The description box ranks the current session. The ChatGPT flow uses a manually transferred prompt and response. RYM imports use personal CSV exports or chart metadata.

* [MusicBrainz contributors](https://musicbrainz.org/) and [Meilisearch](https://huggingface.co/datasets/meilisearch/musicbrainz-songs), including the 2026-12-16 standalone export. The app uses selected fields, artist tags where needed, artist/title deduplication and compressed batches. Core metadata is CC0. Adapted supplementary data remains under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/).
* [Spotify Tracks Dataset by Maharshi Pandya](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset), listed as BSD by the publisher. Audio feature values rescaled to 0–100. Popularity is historical. Unmeasured features are set to 50. Embedded players and availability are controlled by their providers.
* Optional [Spotify Huge Track Analysis Dataset by Gildas Le Drogoff](https://huggingface.co/datasets/GildasLeDrogoff/spotify-huge-track-analysis-dataset), artist-credit metadata adapted into sorted, compressed arrays under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
* Optional historical chart example from [rymscraper](https://github.com/dbeley/rymscraper). No live RYM scraping.

This is a personal, noncommercial discovery tool. No audio files, API keys, user histories or user-provided exports are included.

## Archive search

Use Catalog → Attach archives and select original Needle ZIP files together, without extraction. Search by the beginning of an artist name. The worker reads only blocks matching the requested prefix. Files stay on your device. Reattach after reload. Distinct artists on one collaboration have separate rows. Album releases may repeat recordings. A new selection replaces the attached set.

## Library

Make a mix from the first 25 recommendations, all likes, or an empty list. Add individual tracks through their player or details. Mixes support CSV export. Stations save filters, seeds and search text. Recently opened tracks show the last 100 distinct player opens, including previews that may not have played. Everything stays in the current browser. Clearing site storage clears this library.

## Building the full catalog

Run `python -m pip install duckdb==2.0.1` with Python 3.12, then `python build_catalog.py`. Serve the generated directory with `python -m http.server 8000 --directory _site`. The build verifies SHA-256 digests for each metadata source. It requires about 1.2 GB of input downloads and several GB of temporary space. GitHub Pages uses the included Actions workflow. The raw data, generated batches and attached personal archives stay outside Git.
