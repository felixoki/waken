#!/bin/sh
set -eu
cd "$(dirname "$0")"

install -m 755 waken-backup /usr/local/bin/waken-backup
install -d -m 2750 -o root -g waken /var/backups/waken
install -m 644 waken-backup.cron /etc/cron.d/waken-backup
/usr/local/bin/waken-backup
