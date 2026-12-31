# lk.sh "scenes" frame : old and new look side by side
cd /home/user/work/bench; export SF_MODULES=/home/user/work; L=""
echo "$1" | tr ' ' '\n' | xargs -P 4 -I{} sh -c '[ -f /tmp/s/f8{}_'$2'.rgba ] || node shot.js /home/user/work/f8 {} /tmp/s/f8{} '$2'; node shot.js /home/user/work/g1 {} /tmp/s/g1{} '$2
for s in $1; do L="$L /tmp/s/f8${s}_$2.rgba /tmp/s/g1${s}_$2.rgba"; done; node sheet.js /tmp/look.png 2 $L
