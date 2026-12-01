#!/bin/bash

npm run dist

flatpak run net.cozic.joplin_desktop "/app/joplin-desktop/joplin" --env dev
