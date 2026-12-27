#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p "$HOME/.config/systemd/user"
cat > "$HOME/.config/systemd/user/juthoor-review.service" <<EOF
[Unit]
Description=Juthoor private OpenAI review helper
[Service]
ExecStart=/usr/bin/python3 -B "$PWD/review_server.py"
Restart=on-failure
RestartSec=15
NoNewPrivileges=yes
UMask=0077
[Install]
WantedBy=default.target
EOF
systemctl --user daemon-reload
systemctl --user enable --now juthoor-review
systemctl --user restart juthoor-review
