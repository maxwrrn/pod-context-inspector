#!/bin/sh
# Packs the plugin with extension.json at the root of the zip, as SAP DM expects.
set -e
cd "$(dirname "$0")/.."
mkdir -p dist
rm -f dist/pod-selection-checker.zip
zip -r dist/pod-selection-checker.zip extension.json widget util i18n
