# shots.sh "versions" "scenes" frames : draws and compares each version with b0
cd /home/user/work/bench; for sc in $2; do for v in b0 $1; do [ $v = b0 -a -f /tmp/s/b0${sc}_${3##*,}.rgba -a -z "$NEW" ] || node shot.js /home/user/work/$v $sc /tmp/s/$v$sc $3; done; for v in $1; do node cmp.js /tmp/s/b0$sc /tmp/s/$v$sc $3 | sed "s/^/$v $sc /"; done; done
